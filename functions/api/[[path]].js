// Ödeme sunucusu (Cloudflare Pages Functions). Kurulum: KURULUM.md
//
// Akış:
//  1. POST /api/siparis            Sepet ve müşteri bilgisi gelir; tutar burada, js/data.js'teki fiyatlarla yeniden hesaplanır.
//  2. PUT  /api/foto/:id/:satir/:n  Müşterinin fotoğrafları (kırpılmış, baskıya hazır hali) yüklenir.
//  3. POST /api/odeme/:id           Shopier'de o tutarda tek adetlik bir ürün oluşturulur, müşteri ürünün sayfasına gider.
//  4. POST /api/shopier/webhook     Shopier "sipariş oluştu" bildirimi gelir: sipariş ÖDENDİ olur.
//  5. GET  /api/siparis/:id         Sitedeki sonuç sayfası durumu sorar (bekliyor / odendi / odenmedi / hata).
//     Süresi içinde ödenmeyen sipariş "odenmedi" olur ve Shopier'deki ürün silinir.
//  GET /api/katalog.js            Panelden yapılan fiyat/stok/kargo değişiklikleri (site açılırken yüklenir).
//  Yönetim (X-Admin-Key başlığı ile, sayfa: /yonetim):
//    GET  siparisler · PATCH siparis/:id (kargo durumu, takip no, not) · DELETE siparis/:id (yalnızca ödenmemiş)
//    GET  foto/:anahtar · GET/PUT katalog (ürün ekleme/düzenleme, kategoriler, ana sayfa bannerları) · PUT gorsel (ürün/banner görseli)
//    POST baski (fotoğrafları basıldı/basılmadı işaretle) · GET durum · POST shopier-test · POST webhook-kur
//  GET /api/gorsel/urun/:dosya      Panelden yüklenen ürün fotoğrafları (herkese açık)
//
// Gerekenler (Cloudflare Pages > Settings):
//  Ortam değişkenleri: SHOPIER_PAT ya da SHOPIER_TOKEN (gizli), ADMIN_KEY (gizli). İsteğe bağlı: SHOPIER_API (varsayılan https://api.shopier.com/v1),
//  PAY_TIMEOUT_MIN (ödeme bekleme süresi, varsayılan data.js'teki SHOP.payTimeoutMin)
//  Bağlantılar: KV ad alanı ORDERS, R2 kovası PHOTOS
import { PRODUCTS, SHOP, CAMPAIGNS, cartTotals, applyCatalog } from '../../server/shop.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (status, error) => json({ error }, status);
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const now = () => Date.now();
let OV = {}; // panelden yapılan katalog değişiklikleri (her istekte KV'den okunur)
const tmo = env => +OV.shop?.payTimeoutMin || +env.PAY_TIMEOUT_MIN || SHOP.payTimeoutMin || 30; // ödeme bekleme süresi (dakika)
const byId = id => PRODUCTS.find(p => p.id === +id);
const needsCustom = p => !!(p.custom || p.photo || p.letter || p.opts?.length || p.picks?.length);
// set içeriği seçimi (ör. "Sticker Sayfaları: Paris, Mint ×2 + 1 karışık")
const pickStr = g => `${g.items.map(x => x.name + (x.qty > 1 ? ' ×' + x.qty : '')).join(', ')}${g.rest ? (g.items.length ? ' + ' : '') + g.rest + ' adet karışık' : ''}`;
const optName = v => (Array.isArray(v) ? v[0] : v);
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const getOrder = async (env, id) => (/^AD-[A-Z0-9]{8}$/.test(id) ? env.ORDERS.get('o:' + id, 'json') : null);
const putOrder = (env, o) => env.ORDERS.put('o:' + o.id, JSON.stringify(o));
const safeEq = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };

export async function onRequest(ctx) {
  const { request: req, env } = ctx;
  if (!env.ORDERS) return fail(500, 'Sunucu kurulumu eksik: ORDERS (KV) bağlanmamış.');
  const url = new URL(req.url), parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean), m = req.method;
  try {
    OV = (await env.ORDERS.get('cfg:catalog', 'json')) || {};
    applyCatalog(OV);
    if (m === 'GET' && parts[0] === 'katalog.js') {
      const [sold, pages] = await Promise.all([env.ORDERS.get('cfg:sold', 'json'), readPages(env)]);
      const pub = { ...OV, sold: sold || {}, pages: Object.fromEntries(Object.entries(pages || {}).map(([k, v]) => [k, v.title])) };
      return new Response(`window.applyCatalog && applyCatalog(${JSON.stringify(pub).replace(/</g, '\\u003c')});`, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=60' } });
    }
    if (m === 'GET' && parts[0] === 'sayfa' && PAGE_SLUGS.includes(parts[1])) {
      const pg = await readPage(env, parts[1]);
      return pg ? new Response(JSON.stringify(pg), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' } }) : fail(404, 'Bu sayfa henüz hazırlanmadı.');
    }
    if (m === 'GET' && parts[0] === 'gorsel' && parts[1] === 'urun' && /^[a-z0-9]+\.(jpg|png|webp)$/.test(parts[2] || '')) {
      const obj = env.PHOTOS && await env.PHOTOS.get('urun/' + parts[2]);
      if (!obj) return fail(404, 'Görsel yok.');
      return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
    }
    if (m === 'POST' && parts[0] === 'siparis' && parts.length === 1) return await createOrder(req, env);
    if (m === 'PUT' && parts[0] === 'foto' && parts.length === 4) return await uploadPhoto(req, env, parts);
    if (m === 'POST' && parts[0] === 'odeme' && parts.length === 2) return await startPayment(req, env, parts[1], url.origin);
    if (m === 'GET' && parts[0] === 'siparis' && parts.length === 2) return await orderStatus(env, parts[1], url.searchParams.get('t'));
    if (m === 'POST' && parts[0] === 'shopier' && parts[1] === 'webhook') return await webhook(req, env);
    if (parts[0] === 'yonetim') return await admin(req, env, parts, url);
    return fail(404, 'Bulunamadı');
  } catch (e) {
    return fail(500, 'Sunucu hatası: ' + (e && e.message || e));
  }
}

// ---------- 1. Sipariş oluştur ----------
async function createOrder(req, env) {
  const b = await req.json().catch(() => null);
  if (!b || !Array.isArray(b.lines) || !b.lines.length || b.lines.length > 50) return fail(400, 'Sepet boş ya da geçersiz.');
  const lines = [], want = {};
  if (PRODUCTS.some(p => p.stock != null)) applyCatalog({ ...OV, sold: (await env.ORDERS.get('cfg:sold', 'json')) || {} }); // kalan stok için
  for (const l of b.lines) {
    const p = byId(l.id), qty = +l.qty;
    if (!p) return fail(400, 'Sepette artık satılmayan bir ürün var. Lütfen sepetinizi yenileyin.');
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return fail(400, 'Ürün adedi geçersiz.');
    if (p.out) return fail(400, `${p.name} şu an tükendi. Lütfen sepetinizden çıkarın.`);
    want[p.id] = (want[p.id] || 0) + qty;
    if (p.left != null && want[p.id] > p.left) return fail(400, `${p.name}: stokta ${p.left} adet kaldı. Lütfen adedi azaltın.`);
    const line = { id: p.id, qty, title: p.name, ...(p.print ? { print: p.print } : {}) };
    if (needsCustom(p)) {
      const sel = {};
      for (const o of p.opts || []) {
        const v = l.sel && l.sel[o.t];
        if (!o.v.some(x => optName(x) === v)) return fail(400, `${p.name}: "${o.t}" seçimi geçersiz.`);
        sel[o.t] = v;
      }
      line.sel = sel;
      if (p.custom) { line.name = str(l.name, 20); if (!line.name) return fail(400, `${p.name}: isim alanı boş.`) }
      if (p.letter) { line.text = str(l.text, 1500); if (line.text.length < 10) return fail(400, `${p.name}: mektup metni boş.`) }
      if (p.photos) {
        const n = +l.photoCount;
        if (!Number.isInteger(n) || n < Math.min(p.photos, p.minPhotos || 1) || n > p.photos) return fail(400, `${p.name}: fotoğraf sayısı geçersiz.`);
        line.photoCount = n; line.photos = [];
      }
      if (p.picks) { // set içeriği: mağazadaki ürünlerden seçim; seçilmeyen adetler karışık tamamlanır
        line.picks = [];
        for (const g of p.picks) {
          const m = l.picks && typeof l.picks === 'object' ? l.picks[g.t] || {} : {}, items = []; let s = 0;
          if (typeof m !== 'object' || Object.keys(m).length > 60) return fail(400, `${p.name}: "${g.t}" seçimi geçersiz.`);
          for (const [k, q0] of Object.entries(m)) {
            const q = +q0, x = byId(+k); if (!q) continue;
            if (!Number.isInteger(q) || q < 0 || !x || !x.tags.includes(g.tag)) return fail(400, `${p.name}: "${g.t}" seçimi geçersiz. Lütfen ürünü yeniden özelleştirin.`);
            s += q; items.push({ id: x.id, name: x.name, qty: q });
          }
          if (s > g.n) return fail(400, `${p.name}: "${g.t}" için en fazla ${g.n} adet seçilebilir.`);
          line.picks.push({ t: g.t, n: g.n, rest: g.n - s, items });
        }
      }
    }
    lines.push(line);
  }
  const c = b.customer || {};
  const cust = { name: str(c.name, 80), phone: str(c.phone, 20), email: str(c.email, 120), city: str(c.city, 40), district: str(c.district, 60), address: str(c.address, 400) };
  if (cust.name.length < 3) return fail(400, 'Ad soyad eksik.');
  if (!/^0?5\d{9}$/.test(cust.phone.replace(/\D/g, ''))) return fail(400, 'Telefon numarası geçersiz.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cust.email)) return fail(400, 'E-posta adresi geçersiz.');
  if (!cust.city || !cust.district || cust.address.length < 10) return fail(400, 'Teslimat adresi eksik.');
  const hasLetter = lines.some(l => byId(l.id).letter);
  let letter = null;
  if (hasLetter) {
    const r = b.letter || {};
    letter = r.same ? { same: true } : { name: str(r.name, 80), address: str(r.address, 400) };
    if (!letter.same && (letter.name.length < 3 || letter.address.length < 10)) return fail(400, 'Mektubun gideceği adres eksik.');
  }
  if (b.agree !== true) return fail(400, 'Sözleşmelerin onaylanması gerekiyor.');
  const t = cartTotals(lines);
  const o = {
    id: 'AD-' + rnd(8), token: rnd(24), uploadToken: rnd(24), created: now(), status: 'hazirlaniyor',
    lines: lines.map((l, i) => ({ ...l, price: t.lines[i].p.price, total: Math.round((t.lines[i].gross - t.lines[i].off) * 100) / 100 })),
    totals: { sub: t.sub, saving: t.saving, ship: t.ship, total: t.total }, customer: cust, letter, note: str(b.note, 500), origin: new URL(req.url).origin, history: [[now(), 'Sipariş oluşturuldu']]
  };
  // kötüye kullanım sınırı: aynı internet bağlantısından saatte en fazla 30 sipariş denemesi
  const ip = req.headers.get('cf-connecting-ip') || 'yerel', rk = 'rs:' + ip, made = +(await env.ORDERS.get(rk)) || 0;
  if (made >= 30) return fail(429, 'Çok fazla sipariş denemesi yapıldı. Lütfen biraz sonra tekrar deneyin.');
  await env.ORDERS.put(rk, String(made + 1), { expirationTtl: 3600 });
  await putOrder(env, o);
  const uploads = o.lines.flatMap((l, i) => Array.from({ length: l.photoCount || 0 }, (_, n) => ({ line: i, n })));
  return json({ id: o.id, token: o.token, uploadToken: o.uploadToken, total: t.total, uploads });
}

// ---------- 2. Fotoğraf yükle ----------
async function uploadPhoto(req, env, [, id, li, ni]) {
  const o = await getOrder(env, id);
  if (!o || !safeEq(req.headers.get('x-upload-token') || '', o.uploadToken)) return fail(403, 'Yetkisiz.');
  if (o.status === 'odendi') return fail(409, 'Bu sipariş ödendi, fotoğraf değiştirilemez.');
  const l = o.lines[+li], n = +ni;
  if (!l || !l.photoCount || !Number.isInteger(n) || n < 0 || n >= l.photoCount) return fail(400, 'Fotoğraf yeri geçersiz.');
  if (!env.PHOTOS) return fail(500, 'Sunucu kurulumu eksik: PHOTOS (R2) bağlanmamış.');
  const type = req.headers.get('content-type') || '';
  if (!/^image\/(jpeg|png|webp)$/.test(type)) return fail(415, 'Fotoğraf JPG, PNG ya da WEBP olmalı.');
  const len = +req.headers.get('content-length') || 0;
  if (!len) return fail(411, 'Fotoğraf boyutu okunamadı, lütfen tekrar deneyin.'); // boyutu bildirilmeyen yükleme sınırı aşabilir
  if (len > 15e6) return fail(413, 'Fotoğraf 15 MB\'tan büyük olamaz.');
  const key = `${o.id}/${+li + 1}-${String(n + 1).padStart(2, '0')}.${type.split('/')[1].replace('jpeg', 'jpg')}`;
  await env.PHOTOS.put(key, req.body, { httpMetadata: { contentType: type } });
  const fresh = await getOrder(env, id); // aynı anda yüklenen diğer fotoğrafları ezmemek için yeniden oku
  fresh.lines[+li].photos = [...new Set([...(fresh.lines[+li].photos || []), key])];
  await putOrder(env, fresh);
  return json({ ok: true, key });
}

// ---------- 3. Shopier'de ürünü oluştur, müşteriyi yönlendir ----------
// Shopier anahtarı yalnızca Cloudflare Pages ayarındaki gizli SHOPIER_PAT (ya da SHOPIER_TOKEN) değişkeninden okunur (panelde/tarayıcıda yer almaz)
const patOf = env => env.SHOPIER_PAT || env.SHOPIER_TOKEN || '';
async function shopier(env, path, init = {}) {
  if (!patOf(env)) throw new Error('SHOPIER_PAT tanımlı değil (Cloudflare > Settings > Variables and Secrets)');
  const r = await fetch((env.SHOPIER_API || 'https://api.shopier.com/v1') + path, {
    ...init, headers: { authorization: 'Bearer ' + patOf(env), accept: 'application/json', ...(init.body ? { 'content-type': 'application/json' } : {}) }
  });
  const text = await r.text();
  let data = null; try { data = JSON.parse(text) } catch {}
  return { ok: r.ok, status: r.status, data, text };
}
const shopierReason = r => {
  const d = r.data || {}, msg = d.message || d.error_description || d.error?.message || d.error || (Array.isArray(d.errors) ? d.errors.map(e => e.message || e).join(', ') : '') || r.text.slice(0, 200);
  const base = { 400: 'Shopier isteği kabul etmedi', 401: 'Shopier anahtarı (PAT) geçersiz ya da süresi dolmuş', 402: 'Shopier hesabında ödeme gerekiyor', 403: 'Shopier anahtarının bu işleme yetkisi yok', 429: 'Shopier şu an çok yoğun, birazdan tekrar deneyin' }[r.status] || `Shopier hatası (${r.status})`;
  return msg ? `${base}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}` : base;
};
async function startPayment(req, env, id, origin) {
  const o = await getOrder(env, id);
  if (!o || !safeEq(req.headers.get('x-order-token') || '', o.token)) return fail(403, 'Yetkisiz.');
  if (o.status === 'odendi') return fail(409, 'Bu sipariş zaten ödendi.');
  if (o.status === 'bekliyor' && o.shopier?.url && now() < o.expires) return json({ url: o.shopier.url });
  const missing = o.lines.reduce((a, l) => a + (l.photoCount ? l.photoCount - (l.photos || []).length : 0), 0);
  if (missing > 0) return fail(400, `${missing} fotoğraf henüz yüklenmedi.`);
  if (o.shopier?.productId) await dropProduct(env, o); // eski denemenin ürünü
  const summary = o.lines.map(l => `${l.qty} x ${l.title}${l.sel && Object.keys(l.sel).length ? ' (' + Object.values(l.sel).join(', ') + ')' : ''}`).join('\n');
  const r = await shopier(env, '/products', {
    method: 'POST',
    body: JSON.stringify({
      title: `${SHOP.name} Siparişi ${o.id}`,
      type: 'physical',
      media: [{ type: 'image', url: `${origin}/img/siparis.png`, placement: 1 }],
      priceData: { currency: 'TRY', price: o.totals.total.toFixed(2) },
      shippingPayer: 'sellerPays',
      stockQuantity: 1,
      dispatchDuration: 3,
      description: `Sipariş no: ${o.id}\n${summary}\nKargo ve paketleme dahildir.`,
      customNote: `Sipariş numaranız ${o.id} (bu alana bir şey yazmanız gerekmez)`
    })
  });
  if (!r.ok || !r.data?.id || !r.data?.url) {
    o.status = 'hata'; o.reason = shopierReason(r); o.history.push([now(), 'Ödeme başlatılamadı: ' + o.reason]);
    await putOrder(env, o);
    return json({ error: o.reason, status: 'hata' }, 502);
  }
  o.status = 'bekliyor'; o.reason = ''; o.expires = now() + tmo(env) * 60e3;
  o.shopier = { productId: String(r.data.id), url: r.data.url };
  o.history.push([now(), 'Shopier ödeme sayfası oluşturuldu: ' + r.data.url]);
  await env.ORDERS.put('p:' + o.shopier.productId, o.id);
  await putOrder(env, o);
  return json({ url: r.data.url });
}
async function dropProduct(env, o) {
  const pid = o.shopier?.productId;
  if (!pid) return;
  const r = await shopier(env, '/products/' + encodeURIComponent(pid), { method: 'DELETE' }).catch(() => ({ ok: false }));
  o.history.push([now(), r.ok ? 'Shopier ürünü silindi' : 'Shopier ürünü silinemedi, panelden silebilirsiniz']);
}

// ---------- 4. Shopier bildirimi ----------
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(data)));
}
const hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const b64 = u => btoa(String.fromCharCode(...u));
async function webhook(req, env) {
  const body = await req.text();
  const token = await env.ORDERS.get('cfg:webhookToken');
  if (!token) return fail(401, 'Bildirim anahtarı yok. /api/yonetim/webhook-kur çalıştırılmalı.');
  const sig = (req.headers.get('shopier-signature') || '').replace(/^sha256=/, ''), ts = req.headers.get('shopier-timestamp') || '';
  // Shopier'in örnek kodu: HMAC-SHA256(token, JSON gövde) hex. Gövde yeniden yazılırsa (boşluk/kaçış farkı) ve
  // ileride zaman damgası eklenirse diye birkaç eşdeğer biçim de denenir.
  let canon = body; try { canon = JSON.stringify(JSON.parse(body)) } catch {}
  const cands = [];
  for (const data of new Set([body, canon, `${ts}.${body}`, ts + body])) { const h = await hmac(token, data); cands.push(hex(h), b64(h)) }
  if (!cands.some(c => safeEq(c, sig) || safeEq(c.toLowerCase(), sig.toLowerCase()))) return fail(401, 'İmza doğrulanamadı.');
  const hookId = req.headers.get('shopier-webhook-id');
  if (hookId && await env.ORDERS.get('w:' + hookId)) return json({ ok: true, tekrar: true });
  const event = req.headers.get('shopier-event'), d = JSON.parse(body || '{}');
  if (event === 'order.created') {
    for (const li of d.lineItems || []) {
      const id = await env.ORDERS.get('p:' + li.productId);
      if (id) await markPaid(env, id, d);
    }
  }
  if (hookId) await env.ORDERS.put('w:' + hookId, '1', { expirationTtl: 7 * 86400 });
  return json({ ok: true });
}
// ---------- Müşteriye otomatik e-posta (Resend) ----------
// Anahtar: Cloudflare'de gizli RESEND_API_KEY (ya da "Resend"). Gönderen: MAIL_FROM (varsayılan siparis@aniidefterim.com).
// Yanıt adresi: paneldeki Mağaza bilgileri > E-posta. Anahtar yoksa e-posta gönderilmez, sipariş akışı etkilenmez.
const mailKey = env => env.RESEND_API_KEY || env.Resend || env.RESEND || '';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const trl = n => (+n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
function mailBody(o, kind) {
  const c = o.customer, first = (c.name || '').split(/\s+/)[0], link = `${o.origin || 'https://aniidefterim.com'}/#siparis-${o.id}~${o.token}`;
  const rows = o.lines.map(l => `<tr><td style="padding:6px 0">${l.qty > 1 ? l.qty + ' × ' : ''}${h(l.title)}${l.sel && Object.keys(l.sel).length ? `<br><span style="color:#777;font-size:13px">${h(Object.values(l.sel).join(' · '))}</span>` : ''}${l.name ? `<br><span style="color:#777;font-size:13px">Yazı: ${h(l.name)}</span>` : ''}${(l.picks || []).map(g => `<br><span style="color:#777;font-size:13px">${h(g.t)}: ${h(pickStr(g))}</span>`).join('')}</td><td style="padding:6px 0;text-align:right;white-space:nowrap">${trl(l.total)}</td></tr>`).join('');
  const sum = `<table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
    <tr><td style="padding:8px 0 2px;border-top:1px solid #eee;color:#555">Kargo</td><td style="padding:8px 0 2px;border-top:1px solid #eee;text-align:right;color:#555;white-space:nowrap">${o.totals.ship ? trl(o.totals.ship) : 'Ücretsiz'}</td></tr>
    <tr><td style="padding:2px 0"><b>Toplam</b></td><td style="padding:2px 0;text-align:right;white-space:nowrap"><b>${trl(o.totals.total)}</b></td></tr></table>`;
  const addr = `<p style="margin:18px 0 0;font-size:14px;color:#555"><b style="color:#222">Teslimat adresi</b><br>${h(c.name)}<br>${h(c.address)}<br>${h(c.district)} / ${h(c.city)}</p>`;
  let subject, intro, text;
  if (kind === 'alindi') {
    subject = `Siparişiniz alındı (${o.id})`;
    intro = `<p>Merhaba ${h(first)},</p><p>Siparişiniz için teşekkür ederiz. Ödemeniz alındı ve siparişiniz hazırlanmaya başladı. ${h(SHOP.shipNote || '')}</p><p>Kargoya verildiğinde takip numaranızı ayrıca e-postayla göndereceğiz.</p>`;
    text = `Merhaba ${first},\n\nSiparişiniz (${o.id}) alındı, ödemeniz onaylandı ve siparişiniz hazırlanmaya başladı. ${SHOP.shipNote || ''}\nKargoya verildiğinde takip numaranızı e-postayla göndereceğiz.\n\nToplam: ${trl(o.totals.total)}\nSiparişinizi görmek için: ${link}`;
  } else {
    const s = o.ship || {};
    subject = `Siparişiniz yola çıktı (${o.id})`;
    intro = `<p>Merhaba ${h(first)},</p><p>Siparişiniz kargoya verildi.</p>
      <div style="background:#f6f1ea;border-radius:10px;padding:14px 16px;margin:16px 0"><div style="font-size:13px;color:#777">Kargo firması</div><div style="font-size:16px;margin-bottom:8px"><b>${h(s.carrier)}</b></div><div style="font-size:13px;color:#777">Takip numaranız</div><div style="font-size:20px;letter-spacing:.04em"><b>${h(s.code)}</b></div></div>
      <p>Takip numaranızla kargo firmasının sitesinden ya da uygulamasından gönderinizi izleyebilirsiniz.</p>`;
    text = `Merhaba ${first},\n\nSiparişiniz (${o.id}) kargoya verildi.\nKargo firması: ${s.carrier}\nTakip numaranız: ${s.code}\n\nSiparişinizi görmek için: ${link}`;
  }
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#222">
  <div style="max-width:560px;margin:0 auto;padding:24px 14px"><div style="background:#fff;border-radius:12px;padding:26px 22px;line-height:1.5;font-size:15px">
  <div style="font-size:22px;font-weight:bold;color:#e2523a;margin-bottom:18px">${h(SHOP.name || 'Anı Defterim')}</div>
  <h1 style="font-size:20px;margin:0 0 12px">${h(subject.replace(/ \(.*/, ''))}</h1>${intro}
  <p style="font-size:13px;color:#777;margin:18px 0 6px">Sipariş no: <b style="color:#222">${h(o.id)}</b></p>${sum}${kind === 'alindi' ? addr : ''}
  <p style="margin:24px 0 6px"><a href="${h(link)}" style="display:inline-block;background:#e2523a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">Siparişimi Gör</a></p>
  </div><p style="text-align:center;font-size:12px;color:#999;margin-top:14px">Bu e-posta ${h(SHOP.name || 'Anı Defterim')} siparişiniz hakkında otomatik gönderilmiştir.</p></div></body></html>`;
  return { subject, html, text };
}
async function orderMail(env, o, kind) {
  const key = mailKey(env);
  if (!key || !o.customer?.email) return;
  const m = mailBody(o, kind), code = o.ship?.code || '';
  try {
    const r = await fetch((env.RESEND_API || 'https://api.resend.com') + '/emails', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json', 'idempotency-key': `${o.id}-${kind}-${code}`.slice(0, 256) },
      body: JSON.stringify({ from: env.MAIL_FROM || 'Anı Defterim <siparis@aniidefterim.com>', to: [o.customer.email], subject: m.subject, html: m.html, text: m.text, ...(OV.shop?.email ? { reply_to: OV.shop.email } : {}) })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.message || d.error || 'durum ' + r.status);
    o.mails = { ...o.mails, [kind]: { at: now(), id: d.id, ...(kind === 'yolda' ? { code } : {}) } };
    o.history.push([now(), `E-posta gönderildi: ${kind === 'alindi' ? 'Siparişiniz alındı' : 'Siparişiniz yola çıktı'} (${o.customer.email})`]);
  } catch (e) {
    o.history.push([now(), `E-posta gönderilemedi (${kind === 'alindi' ? 'sipariş alındı' : 'kargo'}): ${e && e.message || e}`]);
  }
}
async function markPaid(env, id, so) {
  const o = await getOrder(env, id);
  if (!o || o.status === 'odendi') return o;
  const paid = +(so.totals?.total ?? NaN);
  o.status = 'odendi'; o.reason = ''; o.paidAt = now();
  o.shopier = { ...o.shopier, orderId: so.id, paymentMethod: so.paymentMethod, installments: so.installments, paid: so.totals?.total, shippingInfo: so.shippingInfo, billingInfo: so.billingInfo, note: so.note };
  o.history.push([now(), `Ödeme alındı (Shopier sipariş ${so.id})`]);
  if (!Number.isNaN(paid) && Math.abs(paid - o.totals.total) > 0.01) { o.warning = `Ödenen tutar (${paid}) sipariş tutarından (${o.totals.total}) farklı, kontrol edin.`; o.history.push([now(), o.warning]) }
  await orderMail(env, o, 'alindi');
  await putOrder(env, o);
  // en çok satanlar: ödenen adetler ürün bazında sayılır (sitede "Çok Satanlar" sıralaması bundan yapılır)
  const sold = (await env.ORDERS.get('cfg:sold', 'json')) || {};
  o.lines.forEach(l => (sold[l.id] = (sold[l.id] || 0) + l.qty));
  await env.ORDERS.put('cfg:sold', JSON.stringify(sold));
  return o;
}

// ---------- 5. Durum ----------
async function orderStatus(env, id, t) {
  let o = await getOrder(env, id);
  if (!o || !safeEq(t || '', o.token)) return fail(404, 'Sipariş bulunamadı.');
  if (o.status === 'bekliyor') o = await refresh(env, o);
  return json({
    id: o.id, status: o.status, reason: o.reason || '', created: o.created, ship: o.status === 'odendi' ? o.ship || { state: 'yeni' } : undefined, totals: o.totals, url: o.status === 'bekliyor' ? o.shopier?.url : undefined,
    expires: o.expires, lines: o.lines.map(l => ({ id: l.id, qty: l.qty, title: l.title, sel: l.sel, name: l.name, picks: l.picks, photoCount: l.photoCount, total: l.total }))
  });
}
// Bildirim gecikirse ya da hiç gelmezse: Shopier'e ürünün siparişini sor; süre dolduysa "ödenmedi" yap
async function refresh(env, o) {
  if (now() - (o.checked || 0) > 20e3 && o.shopier?.productId) {
    o.checked = now();
    const r = await shopier(env, `/orders?productId=${encodeURIComponent(o.shopier.productId)}&limit=5`).catch(() => null);
    const so = r?.ok && Array.isArray(r.data) ? r.data.find(x => x.paymentStatus !== 'unpaid') : null;
    if (so) return markPaid(env, o.id, so);
    if (now() > o.expires) {
      o.status = 'odenmedi';
      o.reason = `Ödeme ${tmo(env)} dakika içinde tamamlanmadı. Kart bankanız tarafından reddedilmiş, 3D Secure doğrulaması yapılmamış ya da ödeme yarıda bırakılmış olabilir. Shopier başarısız ödemelerin sebebini bildirmiyor; kartınızdan para çekildiyse bizimle iletişime geçin.`;
      o.history.push([now(), 'Süre doldu, ödeme gelmedi']);
      await dropProduct(env, o);
    }
    await putOrder(env, o);
  }
  return o;
}

// ---------- Ürün doğrulama (panelden gelen ürünler) ----------
const PRINT_KINDS = ['photo', 'polaroid', 'strip', 'sticker'];
const IMG_RE = /^(api\/gorsel\/urun\/[A-Za-z0-9._-]+|img\/[A-Za-z0-9._\/-]+|https:\/\/[^\s"'<>()]+)$/;
// Ana sayfa bannerı (SLIDES biçimi)
const HEX6 = /^#([0-9a-fA-F]{3}){1,2}$/;
function cleanSlide(v, tags) {
  if (!v || typeof v !== 'object') return { error: 'geçersiz veri' };
  const s = { t: str(v.t, 80) };
  if (s.t.length < 2) return { error: 'başlık eksik' };
  if (!tags.has(v.tag)) return { error: 'bağlantı verilen kategori geçersiz' };
  s.tag = v.tag;
  for (const [k, n] of [['kicker', 40], ['p', 200], ['btn', 40]]) { const x = str(v[k], n); if (x) s[k] = x }
  for (const k of ['bg', 'fg']) { if (!HEX6.test(v[k] || '')) return { error: 'renk kodu geçersiz' }; s[k] = v[k] }
  if (v.img) {
    if (typeof v.img !== 'string' || !IMG_RE.test(v.img)) return { error: 'banner görseli geçersiz' };
    s.img = v.img;
    if (v.imgM) { if (typeof v.imgM !== 'string' || !IMG_RE.test(v.imgM)) return { error: 'telefon görseli geçersiz' }; s.imgM = v.imgM }
  }
  if (Array.isArray(v.art)) s.art = v.art.slice(0, 3).filter(a => a && /^[a-z]{2,20}$/.test(a.type)).map(a => {
    const x = { type: a.type, c: HEX6.test(a.c || '') ? a.c : '#e2453c', c2: HEX6.test(a.c2 || '') ? a.c2 : '#f2c14e' }, l = str(a.label, 16);
    if (l) x.label = l; return x;
  });
  if (v.hidden) s.hidden = true;
  return { s };
}
function cleanProduct(v, tags, isNew) {
  if (!v || typeof v !== 'object') return { error: 'geçersiz veri' };
  const p = {}, num = (x, lo, hi) => { const n = +x; return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 100) / 100 : NaN };
  const has = k => v[k] !== undefined && v[k] !== null;
  if (has('name') || isNew) { p.name = str(v.name, 120); if (p.name.length < 2) return { error: 'ürün adı eksik' } }
  if (has('desc')) p.desc = str(v.desc, 3000);
  if (has('price') || isNew) { p.price = num(v.price, 0.01, 1e6); if (Number.isNaN(p.price)) return { error: 'fiyat geçersiz' } }
  if (has('old') && v.old !== '') { p.old = num(v.old, 0, 1e6); if (Number.isNaN(p.old)) return { error: 'eski fiyat geçersiz' } }
  if (has('state') && v.state !== 'sale') { if (!['out', 'hidden'].includes(v.state)) return { error: 'durum geçersiz' }; p.state = v.state }
  if (has('tags') || isNew) {
    if (!Array.isArray(v.tags) || !v.tags.length || v.tags.length > 12 || v.tags.some(t => !tags.has(t))) return { error: 'en az bir geçerli kategori seçin' };
    p.tags = [...new Set(v.tags)];
  }
  if (has('type') || isNew) { p.type = /^[a-z]{2,20}$/.test(v.type) ? v.type : 'box' }
  for (const k of ['c', 'c2', 'bg']) if (has(k)) { if (!/^#[0-9a-fA-F]{3,8}$/.test(v[k])) return { error: 'renk kodu geçersiz' }; p[k] = v[k] }
  for (const [k, n] of [['label', 30], ['field', 60], ['slot', 40], ['unit', 20]]) if (has(k)) p[k] = str(v[k], n);
  if (has('camp')) { if (v.camp && !CAMPAIGNS[v.camp]) return { error: 'kampanya geçersiz' }; p.camp = v.camp || null }
  for (const k of ['free', 'isNew', 'custom', 'letter', 'photo', 'fixed']) if (has(k)) p[k] = !!v[k];
  if (has('photos')) {
    if (!v.photos) { p.photos = null; p.photo = false; p.print = null }
    else {
      p.photos = Math.round(num(v.photos, 1, 200)); if (!p.photos) return { error: 'fotoğraf sayısı 1-200 olmalı' };
      p.photo = true;
      p.minPhotos = has('minPhotos') && v.minPhotos ? Math.round(num(v.minPhotos, 1, p.photos)) : null;
      if (Number.isNaN(p.minPhotos)) return { error: 'en az fotoğraf sayısı geçersiz' };
      if (has('ratio')) { if (!/^\d{1,2}:\d{1,2}$/.test(v.ratio)) return { error: 'oran geçersiz (ör. 2:3)' }; p.ratio = v.ratio }
      if (has('minPx')) p.minPx = Math.round(num(v.minPx, 0, 10000)) || null;
      if (has('print') && v.print) {
        const pr = v.print, w = num(pr.w, 1, 200), h = num(pr.h, 1, 200);
        if (Number.isNaN(w) || Number.isNaN(h) || !PRINT_KINDS.includes(pr.kind)) return { error: 'baskı ölçüsü geçersiz' };
        p.print = { w, h, kind: pr.kind, label: str(pr.label, 40) || `${String(w).replace('.', ',')}x${String(h).replace('.', ',')}` };
        if (pr.copies > 1) p.print.copies = Math.round(num(pr.copies, 1, 100)) || 1;
      } else if (has('print')) p.print = null;
    }
  }
  if (has('opts')) {
    if (!Array.isArray(v.opts) || v.opts.length > 5) return { error: 'seçenekler geçersiz' };
    p.opts = [];
    for (const o of v.opts) {
      const t = str(o && o.t, 30);
      if (!t || !Array.isArray(o.v) || !o.v.length || o.v.length > 30) return { error: 'her seçenek grubunun adı ve en az bir değeri olmalı' };
      const vals = o.v.map(x => [str(x && x[0], 30), str(x && x[1], 80)]).filter(x => x[0]);
      if (!vals.length) return { error: `"${t}" seçeneğinin değerleri boş` };
      if (o.color && vals.some(x => !/^#[0-9a-fA-F]{3,8}$/.test(x[1]))) return { error: `"${t}" renk kodları geçersiz` };
      p.opts.push({ t, ...(o.color ? { color: true } : {}), v: vals });
    }
    if (!p.opts.length) p.opts = null;
  }
  if (has('picks')) { // set içeriği: müşteri bu kategorideki ürünlerden n adet seçer
    if (v.picks && (!Array.isArray(v.picks) || v.picks.length > 4)) return { error: 'set içeriği seçimi geçersiz' };
    p.picks = [];
    for (const g of v.picks || []) {
      const t = str(g && g.t, 40), n = num(g && g.n, 1, 50);
      if (!t || !tags.has(g.tag) || !Number.isInteger(n)) return { error: 'set içeriği: her satırda başlık, kategori ve 1-50 arası adet olmalı' };
      p.picks.push({ t, tag: g.tag, n });
    }
    if (!p.picks.length) p.picks = null;
  }
  if (has('stock')) { // stok adedi; boş = takip yok
    if (v.stock === '' || v.stock === false) p.stock = null;
    else { p.stock = num(v.stock, 0, 100000); if (Number.isNaN(p.stock) || p.stock % 1) return { error: 'stok adedi 0-100000 arası tam sayı olmalı' } }
  }
  if (has('imgs')) {
    if (!Array.isArray(v.imgs) || v.imgs.length > 8 || v.imgs.some(x => typeof x !== 'string' || !IMG_RE.test(x))) return { error: 'ürün fotoğrafları geçersiz' };
    p.imgs = v.imgs.length ? v.imgs : null;
  }
  if (isNew) { p.c ||= '#e2523a'; p.c2 ||= '#f2b84b'; p.bg ||= '#f6efe9'; p.desc ||= '' }
  if (p.custom && !p.letter && has('field') && !p.field) p.field = 'Yazılacak isim';
  return { p: JSON.parse(JSON.stringify(p)) }; // null = alan kaldırıldı
}

// ---------- Yönetim ----------
// İçerik ve yasal sayfalar (panelden yazılır, sitede #sayfa-... adresinde açılır)
const PAGE_SLUGS = ['hakkimizda', 'iletisim', 'sss', 'kargo', 'iade', 'gizlilik', 'mesafeli', 'onbilgi'];
// her sayfa ayrı kayıtta (pg:anahtar) tutulur; tek kayıtta tutmak art arda kaydetmede birbirinin üzerine yazabiliyordu.
// eski tek kayıt (cfg:pages) yalnızca okunur: ayrı kaydı olmayan sayfa için kullanılır.
async function readPage(env, slug) {
  const v = await env.ORDERS.get('pg:' + slug, 'json');
  if (v) return v.deleted ? null : v;
  return ((await env.ORDERS.get('cfg:pages', 'json')) || {})[slug] || null;
}
async function readPages(env) {
  const [legacy, ...vals] = await Promise.all([env.ORDERS.get('cfg:pages', 'json'), ...PAGE_SLUGS.map(s => env.ORDERS.get('pg:' + s, 'json'))]);
  const out = { ...(legacy || {}) };
  PAGE_SLUGS.forEach((s, i) => { const v = vals[i]; if (v) v.deleted ? delete out[s] : (out[s] = v) });
  return out;
}
const SHOP_TEXT = { phone: 20, whatsapp: 20, email: 120, address: 300, company: 160, announce: 160, shipNote: 120, instagram: 200, tiktok: 200, youtube: 200, facebook: 200, x: 200 };
const SHOP_TAG_KEYS = ['announceTag'];
const SHIP_STATES = { yeni: 'Basılmadı', basildi: 'Basıldı / hazırlandı', kargoda: 'Kargoya verildi', teslim: 'Teslim edildi', iptal: 'İptal edildi' };
// baskı işareti: satırları basıldı/basılmadı yapar; tüm fotoğraflı satırlar basılınca sipariş "Basıldı" olur
function markPrinted(o, lines, done) {
  const changed = [];
  for (const i of lines) { const l = o.lines[i]; if (!l || !l.photoCount || !!l.printedAt === !!done) continue; l.printedAt = done ? now() : undefined; changed.push(i + 1) }
  if (!changed.length) return false;
  o.history.push([now(), `${changed.join(', ')}. ürün ${done ? 'basıldı' : 'basılmadı olarak işaretlendi'}`]);
  const st = o.ship?.state || 'yeni', all = o.lines.filter(l => l.photoCount).every(l => l.printedAt);
  if (done && all && st === 'yeni') { o.ship = { ...(o.ship || {}), state: 'basildi', at: now() }; o.history.push([now(), 'Durum: Basıldı / hazırlandı']) }
  return true;
}
async function admin(req, env, parts, url) {
  // yanlış anahtar denemeleri: aynı IP'den 15 dakikada 10 hatalı denemeden sonra geçici olarak kilitlenir
  const ip = req.headers.get('cf-connecting-ip') || 'yerel', rlKey = 'rl:' + ip, tries = +(await env.ORDERS.get(rlKey)) || 0;
  if (tries >= 10) return fail(429, 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.');
  const given = req.headers.get('x-admin-key') || '';
  if (!env.ADMIN_KEY || !safeEq(given, env.ADMIN_KEY)) {
    if (given) await env.ORDERS.put(rlKey, String(tries + 1), { expirationTtl: 900 }); // anahtarsız yoklama sayılmaz
    return fail(401, env.ADMIN_KEY ? 'Yönetim anahtarı hatalı.' : 'Sunucuda ADMIN_KEY tanımlı değil (Cloudflare > Settings > Variables and Secrets).');
  }
  if (req.method === 'GET' && parts[1] === 'siparisler') {
    const list = [];
    let cursor;
    do { const r = await env.ORDERS.list({ prefix: 'o:', cursor }); list.push(...r.keys.map(k => k.name)); cursor = r.list_complete ? null : r.cursor } while (cursor && list.length < 1000);
    let orders = (await Promise.all(list.map(k => env.ORDERS.get(k, 'json')))).filter(Boolean);
    orders = await Promise.all(orders.map(o => (o.status === 'bekliyor' ? refresh(env, o) : o)));
    // 7 günden eski, ödenmemiş siparişler fotoğraflarıyla birlikte silinir (depo dolmasın, kişisel veri gereksiz tutulmasın)
    const old = orders.filter(o => o.status !== 'odendi' && o.status !== 'bekliyor' && now() - o.created > 7 * 864e5);
    for (const o of old) {
      const keys = o.lines.flatMap(l => l.photos || []);
      if (env.PHOTOS && keys.length) await env.PHOTOS.delete(keys).catch(() => {});
      if (o.shopier?.productId) await env.ORDERS.delete('p:' + o.shopier.productId);
      await env.ORDERS.delete('o:' + o.id);
    }
    orders = orders.filter(o => !old.includes(o));
    // ödenen siparişlerin fotoğrafları kargoya verildikten 90 gün sonra silinir (sipariş kaydı kalır)
    for (const o of orders.filter(o => o.status === 'odendi' && !o.photosPurged && ['kargoda', 'teslim', 'iptal'].includes(o.ship?.state) && now() - (o.ship.at || o.paidAt || o.created) > 90 * 864e5)) {
      const keys = o.lines.flatMap(l => l.photos || []);
      if (env.PHOTOS && keys.length) await env.PHOTOS.delete(keys).catch(() => {});
      o.photosPurged = now(); o.history.push([now(), 'Fotoğraflar 90 gün dolduğu için silindi']);
      await putOrder(env, o);
    }
    orders.sort((a, b) => b.created - a.created);
    return json(orders.map(({ token, uploadToken, ...o }) => o));
  }
  if (req.method === 'GET' && parts[1] === 'foto') {
    const key = decodeURIComponent(parts.slice(2).join('/'));
    const obj = env.PHOTOS && await env.PHOTOS.get(key);
    if (!obj) return fail(404, 'Fotoğraf yok.');
    return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType || 'image/jpeg', 'content-disposition': `inline; filename="${key.replace('/', '_')}"`, 'cache-control': 'private, max-age=3600' } });
  }
  if (parts[1] === 'siparis' && parts[2]) {
    const o = await getOrder(env, parts[2]);
    if (!o) return fail(404, 'Sipariş bulunamadı.');
    if (req.method === 'PATCH') {
      const b = await req.json().catch(() => ({}));
      if (b.ship) {
        if (o.status !== 'odendi') return fail(400, 'Ödenmemiş siparişin kargo durumu değiştirilemez.');
        const state = b.ship.state;
        if (!SHIP_STATES[state]) return fail(400, 'Durum geçersiz.');
        const carrier = str(b.ship.carrier, 40), code = str(b.ship.code, 60);
        if (state === 'kargoda' && !code) return fail(400, 'Kargoya verildi demek için takip numarası yazın.');
        const prev = o.ship || { state: 'yeni' };
        o.ship = { state, carrier, code, at: prev.state === state ? prev.at : now() };
        if (prev.state !== state) o.history.push([now(), 'Durum: ' + SHIP_STATES[state] + (state === 'kargoda' ? ` (${carrier} ${code})` : '')]);
        else if (prev.code !== code || prev.carrier !== carrier) o.history.push([now(), `Kargo bilgisi: ${carrier} ${code}`]);
        if (state === 'kargoda' && o.mails?.yolda?.code !== code) await orderMail(env, o, 'yolda');
      }
      if (b.print && Array.isArray(b.print.lines)) {
        if (o.status !== 'odendi') return fail(400, 'Ödenmemiş sipariş basılamaz.');
        markPrinted(o, b.print.lines.map(Number), !!b.print.done);
      }
      if (typeof b.adminNote === 'string') o.adminNote = str(b.adminNote, 2000);
      await putOrder(env, o);
      const { token, uploadToken, ...rest } = o;
      return json(rest);
    }
    if (req.method === 'DELETE') {
      if (o.status === 'odendi') return fail(400, 'Ödenmiş sipariş silinemez; gerekirse "İptal" durumuna alın.');
      if (o.status === 'bekliyor') await dropProduct(env, o);
      if (env.PHOTOS) { const keys = o.lines.flatMap(l => l.photos || []); if (keys.length) await env.PHOTOS.delete(keys) }
      if (o.shopier?.productId) await env.ORDERS.delete('p:' + o.shopier.productId);
      await env.ORDERS.delete('o:' + o.id);
      return json({ ok: true });
    }
  }
  if (parts[1] === 'katalog') {
    if (req.method === 'GET') return json({ ...OV, sold: (await env.ORDERS.get('cfg:sold', 'json')) || {} });
    if (req.method === 'PUT') {
      const b = await req.json().catch(() => null);
      if (!b) return fail(400, 'Geçersiz veri.');
      const out = { p: {}, np: {}, cats: {}, shop: {} };
      for (const [k, n] of Object.entries(b.cats || {})) {
        if (!/^[a-z0-9]{2,20}$/.test(k) || k in globalThis._CAT0.TAGN || ['all', 'best', 'firsat', 'kampanya', 'custom', 'new', 'fav'].includes(k)) return fail(400, `Kategori anahtarı geçersiz: ${k}`);
        const name = str(n, 40); if (name.length < 2) return fail(400, 'Kategori adı eksik.');
        out.cats[k] = name;
      }
      const tags = new Set([...Object.keys(globalThis._CAT0.TAGN), ...Object.keys(out.cats), 'custom']);
      const baseIds = new Set(globalThis._BASE.map(p => p.id));
      for (const [id, v] of Object.entries(b.p || {})) {
        if (!baseIds.has(+id)) continue;
        const r = cleanProduct(v, tags, false);
        if (r.error) return fail(400, `Ürün ${id}: ${r.error}`);
        if (Object.keys(r.p).length) out.p[id] = r.p;
      }
      for (const [id, v] of Object.entries(b.np || {})) {
        if (!(+id >= 1000 && +id < 1e6) || baseIds.has(+id)) return fail(400, `Yeni ürün numarası geçersiz: ${id}`);
        const r = cleanProduct(v, tags, true);
        if (r.error) return fail(400, `${str(v && v.name, 60) || 'Yeni ürün'}: ${r.error}`);
        out.np[id] = { ...r.p, id: +id };
      }
      const lim = { shippingFee: [0, 10000], freeShipping: [0, 1e6], payTimeoutMin: [5, 1440] };
      for (const [k, [lo, hi]] of Object.entries(lim)) {
        const v = (b.shop || {})[k];
        if (v === undefined || v === null || v === '') continue;
        if (!(+v >= lo && +v <= hi)) return fail(400, `${k}: ${lo} ile ${hi} arasında olmalı.`);
        out.shop[k] = +v;
      }
      for (const [k, n] of Object.entries(SHOP_TEXT)) {
        const v = str((b.shop || {})[k], n);
        if (!v) { if (k === 'announce' && (b.shop || {})[k] === '') out.shop[k] = ''; continue } // boş duyuru = şerit gizli
        if (['instagram', 'tiktok', 'youtube', 'facebook', 'x'].includes(k) && !/^https:\/\/[^\s"'<>]+$/.test(v)) return fail(400, `${k}: bağlantı https:// ile başlamalı.`);
        if (k === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return fail(400, 'E-posta adresi geçersiz.');
        out.shop[k] = v;
      }
      if (typeof (b.shop || {}).announceTag === 'string') out.shop.announceTag = tags.has(b.shop.announceTag) ? b.shop.announceTag : '';
      if (Array.isArray(b.slides)) { // yoksa sitede js/data.js'teki SLIDES kullanılır
        if (b.slides.length > 8) return fail(400, 'En fazla 8 banner eklenebilir.');
        const ok = new Set([...tags].filter(t => t !== 'fav'));
        out.slides = [];
        for (const [i, v] of b.slides.entries()) {
          const r = cleanSlide(v, ok);
          if (r.error) return fail(400, `${i + 1}. banner: ${r.error}`);
          out.slides.push(r.s);
        }
      }
      // stok: adet değiştiyse o anki satış sayısı not edilir; kalan = stok - (satış - stockAt)
      const soldNow = (await env.ORDERS.get('cfg:sold', 'json')) || {};
      for (const k of ['p', 'np']) for (const [id, p] of Object.entries(out[k])) {
        const prev = (OV[k] || {})[id] || {};
        if (p.stock == null) { delete p.stockAt; continue }
        p.stockAt = prev.stock === p.stock && Number.isFinite(prev.stockAt) ? prev.stockAt : soldNow[id] || 0;
      }
      await env.ORDERS.put('cfg:catalog', JSON.stringify(out));
      return json({ ...out, sold: soldNow });
    }
  }
  if (req.method === 'POST' && parts[1] === 'baski') { // toplu: { items: [{ id, line }], done }
    const b = await req.json().catch(() => null);
    if (!b || !Array.isArray(b.items) || b.items.length > 2000) return fail(400, 'Geçersiz veri.');
    const by = {};
    b.items.forEach(x => (by[x.id] ||= []).push(+x.line));
    const res = [];
    for (const [id, lines] of Object.entries(by)) {
      const o = await getOrder(env, id);
      if (!o || o.status !== 'odendi') continue;
      if (markPrinted(o, lines, !!b.done)) await putOrder(env, o);
      const { token, uploadToken, ...rest } = o; res.push(rest);
    }
    return json(res);
  }
  if (req.method === 'PUT' && parts[1] === 'gorsel') { // ürün fotoğrafı yükle
    if (!env.PHOTOS) return fail(500, 'Fotoğraf deposu (R2) bağlı değil.');
    const type = req.headers.get('content-type') || '';
    if (!/^image\/(jpeg|png|webp)$/.test(type)) return fail(415, 'Görsel JPG, PNG ya da WEBP olmalı.');
    if (+req.headers.get('content-length') > 8e6) return fail(413, 'Görsel 8 MB\'tan büyük olamaz.');
    const key = `urun/${rnd(12).toLowerCase()}.${type.split('/')[1].replace('jpeg', 'jpg')}`;
    await env.PHOTOS.put(key, req.body, { httpMetadata: { contentType: type } });
    return json({ url: 'api/gorsel/' + key });
  }
  if (req.method === 'GET' && parts[1] === 'durum')
    return json({ mail: !!mailKey(env), pat: !!patOf(env), webhook: !!(await env.ORDERS.get('cfg:webhookToken')), photos: !!env.PHOTOS, timeout: tmo(env), api: env.SHOPIER_API ? 'özel' : 'api.shopier.com' });
  if (req.method === 'POST' && parts[1] === 'shopier-test') {
    if (!patOf(env)) return fail(400, 'SHOPIER_PAT tanımlı değil (Cloudflare > Settings > Variables and Secrets).');
    const r = await shopier(env, '/orders?limit=1');
    return r.ok ? json({ ok: true }) : fail(502, shopierReason(r));
  }
  if (parts[1] === 'sayfalar') {
    const pages = await readPages(env);
    if (req.method === 'GET') return json(pages);
    if (req.method === 'PUT') { // { slug, title, body } ; body boşsa sayfa kaldırılır
      const b = await req.json().catch(() => null);
      if (!b || !PAGE_SLUGS.includes(b.slug)) return fail(400, 'Sayfa geçersiz.');
      const title = str(b.title, 80), body = str(b.body, 60000);
      if (!body) delete pages[b.slug];
      else {
        if (title.length < 2) return fail(400, 'Sayfa başlığı eksik.');
        const left = body.match(/\[[^\]\n]{2,60}\]/g);
        if (left) return fail(400, `Doldurulmamış alanlar var: ${[...new Set(left)].slice(0, 5).join(', ')}`);
        pages[b.slug] = { title, body, at: now() };
      }
      await env.ORDERS.put('pg:' + b.slug, JSON.stringify(pages[b.slug] || { deleted: true }));
      return json(pages);
    }
  }
  if (req.method === 'POST' && parts[1] === 'webhook-kur') {
    if (!patOf(env)) return fail(400, 'SHOPIER_PAT tanımlı değil (Cloudflare > Settings > Variables and Secrets).');
    const target = `${url.origin}/api/shopier/webhook`;
    // aynı adrese daha önce kurulmuş bildirimler silinir (eski anahtarla imzalanan bildirimler reddedilirdi)
    const ls = await shopier(env, '/webhooks?limit=50').catch(() => null);
    for (const w of Array.isArray(ls?.data) ? ls.data : []) if (w.url === target && w.id) await shopier(env, '/webhooks/' + encodeURIComponent(w.id), { method: 'DELETE' }).catch(() => {});
    const r = await shopier(env, '/webhooks', { method: 'POST', body: JSON.stringify({ event: 'order.created', url: target }) });
    if (!r.ok || !r.data?.token) return fail(502, shopierReason(r));
    await env.ORDERS.put('cfg:webhookToken', r.data.token);
    return json({ ok: true, url: target, id: r.data.id });
  }
  return fail(404, 'Bulunamadı');
}
