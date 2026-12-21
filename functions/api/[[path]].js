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
//    GET  foto/:anahtar · GET/PUT katalog · GET durum · POST shopier-test · POST webhook-kur
//
// Gerekenler (Cloudflare Pages > Settings):
//  Ortam değişkenleri: SHOPIER_PAT (gizli), ADMIN_KEY (gizli). İsteğe bağlı: SHOPIER_API (varsayılan https://api.shopier.com/v1),
//  PAY_TIMEOUT_MIN (ödeme bekleme süresi, varsayılan data.js'teki SHOP.payTimeoutMin)
//  Bağlantılar: KV ad alanı ORDERS, R2 kovası PHOTOS
import { PRODUCTS, SHOP, cartTotals, applyCatalog } from '../../server/shop.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (status, error) => json({ error }, status);
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const now = () => Date.now();
let OV = {}; // panelden yapılan katalog değişiklikleri (her istekte KV'den okunur)
const tmo = env => +OV.shop?.payTimeoutMin || +env.PAY_TIMEOUT_MIN || SHOP.payTimeoutMin || 30; // ödeme bekleme süresi (dakika)
const byId = id => PRODUCTS.find(p => p.id === +id);
const needsCustom = p => !!(p.custom || p.photo || p.letter || p.opts?.length);
const optName = v => (Array.isArray(v) ? v[0] : v);
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const getOrder = async (env, id) => (/^AR-[A-Z0-9]{8}$/.test(id) ? env.ORDERS.get('o:' + id, 'json') : null);
const putOrder = (env, o) => env.ORDERS.put('o:' + o.id, JSON.stringify(o));
const safeEq = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };

export async function onRequest(ctx) {
  const { request: req, env } = ctx;
  if (!env.ORDERS) return fail(500, 'Sunucu kurulumu eksik: ORDERS (KV) bağlanmamış.');
  const url = new URL(req.url), parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean), m = req.method;
  try {
    OV = (await env.ORDERS.get('cfg:catalog', 'json')) || {};
    applyCatalog(OV);
    if (m === 'GET' && parts[0] === 'katalog.js')
      return new Response(`window.applyCatalog && applyCatalog(${JSON.stringify(OV)});`, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=60' } });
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
  const lines = [];
  for (const l of b.lines) {
    const p = byId(l.id), qty = +l.qty;
    if (!p) return fail(400, 'Sepette artık satılmayan bir ürün var. Lütfen sepetinizi yenileyin.');
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return fail(400, 'Ürün adedi geçersiz.');
    if (p.out) return fail(400, `${p.name} şu an tükendi. Lütfen sepetinizden çıkarın.`);
    const line = { id: p.id, qty, title: p.name };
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
    id: 'AR-' + rnd(8), token: rnd(24), uploadToken: rnd(24), created: now(), status: 'hazirlaniyor',
    lines: lines.map((l, i) => ({ ...l, price: t.lines[i].p.price, total: Math.round((t.lines[i].gross - t.lines[i].off) * 100) / 100 })),
    totals: { sub: t.sub, saving: t.saving, ship: t.ship, total: t.total }, customer: cust, letter, note: str(b.note, 500), history: [[now(), 'Sipariş oluşturuldu']]
  };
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
  if (len > 15e6) return fail(413, 'Fotoğraf 15 MB\'tan büyük olamaz.');
  const key = `${o.id}/${+li + 1}-${String(n + 1).padStart(2, '0')}.${type.split('/')[1].replace('jpeg', 'jpg')}`;
  await env.PHOTOS.put(key, req.body, { httpMetadata: { contentType: type } });
  const fresh = await getOrder(env, id); // aynı anda yüklenen diğer fotoğrafları ezmemek için yeniden oku
  fresh.lines[+li].photos = [...new Set([...(fresh.lines[+li].photos || []), key])];
  await putOrder(env, fresh);
  return json({ ok: true, key });
}

// ---------- 3. Shopier'de ürünü oluştur, müşteriyi yönlendir ----------
async function shopier(env, path, init = {}) {
  if (!env.SHOPIER_PAT) throw new Error('SHOPIER_PAT tanımlı değil');
  const r = await fetch((env.SHOPIER_API || 'https://api.shopier.com/v1') + path, {
    ...init, headers: { authorization: 'Bearer ' + env.SHOPIER_PAT, accept: 'application/json', ...(init.body ? { 'content-type': 'application/json' } : {}) }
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
  // Belgelerde imzanın HMAC-SHA256 olduğu yazıyor; biçimi (hex/base64, zaman damgalı ya da değil) belirtilmediği için hepsi denenir.
  const cands = [];
  for (const data of [body, `${ts}.${body}`, ts + body]) { const h = await hmac(token, data); cands.push(hex(h), b64(h)) }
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
async function markPaid(env, id, so) {
  const o = await getOrder(env, id);
  if (!o || o.status === 'odendi') return o;
  const paid = +(so.totals?.total ?? NaN);
  o.status = 'odendi'; o.reason = ''; o.paidAt = now();
  o.shopier = { ...o.shopier, orderId: so.id, paymentMethod: so.paymentMethod, installments: so.installments, paid: so.totals?.total, shippingInfo: so.shippingInfo, billingInfo: so.billingInfo, note: so.note };
  o.history.push([now(), `Ödeme alındı (Shopier sipariş ${so.id})`]);
  if (!Number.isNaN(paid) && Math.abs(paid - o.totals.total) > 0.01) { o.warning = `Ödenen tutar (${paid}) sipariş tutarından (${o.totals.total}) farklı, kontrol edin.`; o.history.push([now(), o.warning]) }
  await putOrder(env, o);
  return o;
}

// ---------- 5. Durum ----------
async function orderStatus(env, id, t) {
  let o = await getOrder(env, id);
  if (!o || !safeEq(t || '', o.token)) return fail(404, 'Sipariş bulunamadı.');
  if (o.status === 'bekliyor') o = await refresh(env, o);
  return json({
    id: o.id, status: o.status, reason: o.reason || '', created: o.created, ship: o.status === 'odendi' ? o.ship || { state: 'yeni' } : undefined, totals: o.totals, url: o.status === 'bekliyor' ? o.shopier?.url : undefined,
    expires: o.expires, lines: o.lines.map(l => ({ id: l.id, qty: l.qty, title: l.title, sel: l.sel, name: l.name, photoCount: l.photoCount, total: l.total }))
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

// ---------- Yönetim ----------
const SHIP_STATES = { yeni: 'Yeni', hazirlaniyor: 'Hazırlanıyor', kargoda: 'Kargoya verildi', teslim: 'Teslim edildi', iptal: 'İptal edildi' };
async function admin(req, env, parts, url) {
  if (!env.ADMIN_KEY || !safeEq(req.headers.get('x-admin-key') || '', env.ADMIN_KEY)) return fail(401, 'Yönetim anahtarı hatalı.');
  if (req.method === 'GET' && parts[1] === 'siparisler') {
    const list = [];
    let cursor;
    do { const r = await env.ORDERS.list({ prefix: 'o:', cursor }); list.push(...r.keys.map(k => k.name)); cursor = r.list_complete ? null : r.cursor } while (cursor && list.length < 1000);
    let orders = (await Promise.all(list.map(k => env.ORDERS.get(k, 'json')))).filter(Boolean);
    orders = await Promise.all(orders.map(o => (o.status === 'bekliyor' ? refresh(env, o) : o)));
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
    if (req.method === 'GET') return json(OV);
    if (req.method === 'PUT') {
      const b = await req.json().catch(() => null);
      if (!b) return fail(400, 'Geçersiz veri.');
      const ids = new Set(globalThis._ALL.map(x => x.p.id)), out = { p: {}, shop: {} };
      for (const [id, v] of Object.entries(b.p || {})) {
        if (!ids.has(+id) || !v) continue;
        const e = {};
        if (v.price !== undefined && v.price !== null && v.price !== '') { const n = +v.price; if (!(n > 0 && n < 1e6)) return fail(400, `Ürün ${id}: fiyat geçersiz.`); e.price = Math.round(n * 100) / 100 }
        if (v.old !== undefined && v.old !== null && v.old !== '') { const n = +v.old; if (!(n >= 0 && n < 1e6)) return fail(400, `Ürün ${id}: eski fiyat geçersiz.`); e.old = Math.round(n * 100) / 100 }
        if (v.state && v.state !== 'sale') { if (!['out', 'hidden'].includes(v.state)) return fail(400, 'Durum geçersiz.'); e.state = v.state }
        if (Object.keys(e).length) out.p[id] = e;
      }
      const lim = { shippingFee: [0, 10000], freeShipping: [0, 1e6], payTimeoutMin: [5, 1440] };
      for (const [k, [lo, hi]] of Object.entries(lim)) {
        const v = (b.shop || {})[k];
        if (v === undefined || v === null || v === '') continue;
        if (!(+v >= lo && +v <= hi)) return fail(400, `${k}: ${lo} ile ${hi} arasında olmalı.`);
        out.shop[k] = +v;
      }
      await env.ORDERS.put('cfg:catalog', JSON.stringify(out));
      return json(out);
    }
  }
  if (req.method === 'GET' && parts[1] === 'durum')
    return json({ pat: !!env.SHOPIER_PAT, webhook: !!(await env.ORDERS.get('cfg:webhookToken')), photos: !!env.PHOTOS, timeout: tmo(env), api: env.SHOPIER_API ? 'özel' : 'api.shopier.com' });
  if (req.method === 'POST' && parts[1] === 'shopier-test') {
    if (!env.SHOPIER_PAT) return fail(400, 'SHOPIER_PAT tanımlı değil.');
    const r = await shopier(env, '/orders?limit=1');
    return r.ok ? json({ ok: true }) : fail(502, shopierReason(r));
  }
  if (req.method === 'POST' && parts[1] === 'webhook-kur') {
    const target = `${url.origin}/api/shopier/webhook`;
    const r = await shopier(env, '/webhooks', { method: 'POST', body: JSON.stringify({ event: 'order.created', url: target }) });
    if (!r.ok || !r.data?.token) return fail(502, shopierReason(r));
    await env.ORDERS.put('cfg:webhookToken', r.data.token);
    return json({ ok: true, url: target, id: r.data.id });
  }
  return fail(404, 'Bulunamadı');
}
