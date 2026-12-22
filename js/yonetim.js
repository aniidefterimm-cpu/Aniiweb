// Yönetim paneli: özet, siparişler, baskı (boyuta göre, baskıya hazır dosyalar), ürünler (ekle/düzenle), ayarlar.
// Sunucu uç noktaları: functions/api/[[path]].js (yonetim/...). Sayfa şablonları: js/sablonlar.js
{
  applyCatalog({}); // dosyadaki ürünlerin ilk hâlini sakla (_BASE)
  const $ = s => document.querySelector(s), app = $('#app');
  const clone = x => JSON.parse(JSON.stringify(x));
  const tl = n => (+n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
  const tl0 = n => (+n || 0).toLocaleString('tr-TR', { maximumFractionDigits: 0 }) + ' TL';
  const dt = t => new Date(t).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  const num = v => (v === '' || v === undefined || v === null || +v === 0 ? '' : String(v).replace('.', ','));
  const dec = v => { const s = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.'); return s === '' ? '' : +s };
  const slug = s => String(s).toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c])).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const BASEP = id => _BASE.find(p => p.id === +id);
  const I = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
    printer: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
    ref: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    alert: '<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18v.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const ic = (k, c = 'i') => `<svg class="${c}" viewBox="0 0 24 24">${I[k]}</svg>`;
  const SHIP = { yeni: 'Basılmadı', basildi: 'Basıldı', kargoda: 'Kargoda', teslim: 'Teslim', iptal: 'İptal' };
  const LBL = { ...SHIP, teslim: 'Teslim edildi', odeme: 'Ödeme bekleniyor', yarim: 'Ödenmedi' };
  const CARRIERS = ['Yurtiçi Kargo', 'Aras Kargo', 'MNG Kargo', 'PTT Kargo', 'Sürat Kargo', 'HepsiJet', 'Trendyol Express', 'Kolay Gelsin', 'DHL', 'Elden teslim', 'Diğer'];
  const stOf = o => { if (o.status !== 'odendi') return o.status === 'bekliyor' ? 'odeme' : 'yarim'; const s = o.ship?.state || 'yeni'; return s === 'hazirlaniyor' ? 'basildi' : s };
  const pill = o => `<span class="pill s-${stOf(o)}">${LBL[stOf(o)]}</span>`;
  const paid = o => o.status === 'odendi' && stOf(o) !== 'iptal';
  const CATS = () => Object.keys(SHORTN);

  let S = { key: localStorage.getItem('arm-admin') || sessionStorage.getItem('arm-admin') || '', orders: null, pages: {}, ov: null, edit: null, status: null,
    filter: 'yeni', q: '', pq: '', pf: 'all', ship: {}, pview: 'todo', unchecked: new Set(), form: null };
  const photoCache = new Map();

  // ---------- sunucu ----------
  class NoServer extends Error {}
  async function api(path, opt = {}) {
    let r;
    const isBlob = opt.body instanceof Blob;
    try { r = await fetch('api/yonetim/' + path, { ...opt, body: opt.body && (isBlob ? opt.body : JSON.stringify(opt.body)), headers: { 'x-admin-key': S.key, ...(opt.body ? { 'content-type': isBlob ? opt.body.type : 'application/json' } : {}) } }) }
    catch { throw new Error('İnternet bağlantınızı kontrol edin.') }
    if (opt.raw && r.ok) return r;
    const ct = r.headers.get('content-type') || '';
    if (!ct.includes('json')) throw new NoServer(`Sunucu yanıt vermedi (${r.status}). Site Cloudflare Pages'e Functions ile kurulmamış olabilir; KURULUM.md'ye bakın.`);
    const d = await r.json();
    if (r.status === 429) { logout(d.error); throw new Error('Yetkisiz') }
    if (r.status === 401) { logout('Anahtar hatalı ya da oturum sona erdi.'); throw new Error('Yetkisiz') }
    if (!r.ok) throw new Error(d.error || 'İşlem yapılamadı.');
    return d;
  }
  const normOv = ov => ({ p: ov.p || {}, np: ov.np || {}, cats: ov.cats || {}, shop: ov.shop || {}, ...(Array.isArray(ov.slides) ? { slides: ov.slides } : {}) });
  async function loadAll(force) {
    if (S.orders && !force) return;
    const [o, ov, st, pg] = await Promise.all([api('siparisler'), api('katalog'), api('durum'), api('sayfalar')]);
    S.orders = o; S.sold = ov.sold || {}; S.ov = normOv(ov); S.edit = clone(S.ov); S.status = st; S.pages = pg || {};
    applyCatalog(S.ov);
  }
  async function saveCatalog(msg = 'Kaydedildi · sitede en geç 1 dakikada görünür') {
    const r = await api('katalog', { method: 'PUT', body: S.edit });
    S.sold = r.sold || S.sold || {}; S.ov = normOv(r); S.edit = clone(S.ov); applyCatalog(S.ov); toast(msg);
  }
  const dirty = () => S.edit && JSON.stringify(S.edit) !== JSON.stringify(S.ov);
  function toast(msg) {
    document.querySelector('.toast')?.remove();
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t);
    setTimeout(() => t.remove(), 2800);
  }

  // ---------- giriş ----------
  function login(msg = '', noServer) {
    app.innerHTML = `<div class="login"><div class="logo"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e2523a" stroke-width="1.8" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/></svg><span>${esc(SHOP.name)} <b>yönetim</b></span></div>
      <form class="card" id="lf"><h1>Giriş</h1><p class="muted small" style="margin:0">Siparişleri, baskıları, ürünleri ve ayarları buradan yönetirsiniz.</p>
        <input type="text" name="u" autocomplete="username" value="yonetim" hidden><label class="fld"><span>Yönetim şifresi</span><input type="password" name="k" autocomplete="current-password" placeholder="Şifreniz" required></label>
        <label class="chk"><input type="checkbox" name="r" checked> Bu cihazda beni hatırla</label>
        <p class="err" id="lerr">${esc(msg)}</p>
        <button class="btn wide">Giriş Yap</button>
        ${noServer ? `<div class="demo"><b>Sunucuya ulaşılamadı.</b> Panel yalnızca site Cloudflare Pages'e kurulduktan sonra (Functions, KV ve R2 bağlıyken) çalışır. Adımlar KURULUM.md dosyasında.</div>` : ''}
      </form></div>`;
    $('#lf').onsubmit = async e => {
      e.preventDefault();
      const f = e.target; S.key = f.k.value.trim();
      const b = f.querySelector('.btn'); b.disabled = true; $('#lerr').textContent = '';
      try { await loadAll(true); (f.r.checked ? localStorage : sessionStorage).setItem('arm-admin', S.key); route() }
      catch (er) { if (er instanceof NoServer) login(er.message, true); else if (er.message !== 'Yetkisiz') $('#lerr').textContent = er.message }
      b.disabled = false;
    };
  }
  function logout(msg) { localStorage.removeItem('arm-admin'); sessionStorage.removeItem('arm-admin'); S = { ...S, key: '', orders: null }; login(msg) }

  // ---------- çerçeve ----------
  function frame(title, body, { tab, back, cls } = {}) {
    const todo = (S.orders || []).filter(o => ['yeni', 'basildi'].includes(stOf(o))).length, pr = printItems(false).length;
    app.innerHTML = `<header class="top">${back ? `<button class="back" data-back="${back}">${ic('back')}Geri</button>` : ''}<h1>${title}</h1><button class="ib" id="rf" aria-label="Yenile">${ic('ref')}</button></header>
      <main class="${cls || 'v-' + tab}">${body}</main>
      <nav class="nav"><div class="brand"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#e2523a" stroke-width="1.8" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/></svg>${esc(SHOP.name)} <b>yönetim</b></div>
        <a href="#ozet" class="${tab === 'ozet' ? 'on' : ''}">${ic('home')}Özet</a>
        <a href="#siparisler" class="${tab === 'siparisler' ? 'on' : ''}">${ic('box')}Siparişler${todo ? `<span class="dot">${todo}</span>` : ''}</a>
        <a href="#baski" class="${tab === 'baski' ? 'on' : ''}">${ic('printer')}Baskı${pr ? `<span class="dot">${pr}</span>` : ''}</a>
        <a href="#urunler" class="${tab === 'urunler' ? 'on' : ''}">${ic('tag')}Ürünler</a>
        <a href="#ayarlar" class="${tab === 'ayarlar' ? 'on' : ''}">${ic('cog')}Ayarlar</a>
      </nav>`;
    $('#rf').onclick = async () => {
      if (dirty() && !confirm('Kaydedilmemiş ürün değişiklikleri silinsin mi?')) return;
      app.querySelector('main').innerHTML = '<div class="spin"></div>'; try { await loadAll(true); S.form = null; route(); toast('Güncellendi') } catch (e) { toast(e.message) }
    };
    const b = app.querySelector('[data-back]'); if (b) b.onclick = () => (S.cameIn && history.length > 1 ? history.back() : (location.hash = b.dataset.back));
  }

  // ---------- özet ----------
  function vOzet() {
    const os = S.orders, now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), m0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const sum = l => l.reduce((a, o) => a + (+o.totals?.total || 0), 0);
    const today = os.filter(o => paid(o) && (o.paidAt || o.created) >= d0), month = os.filter(o => paid(o) && (o.paidAt || o.created) >= m0);
    const ready = os.filter(o => stOf(o) === 'basildi'), unprinted = printItems(false), waiting = os.filter(o => stOf(o) === 'odeme');
    const top = {}; month.forEach(o => o.lines.forEach(l => (top[l.title] = (top[l.title] || 0) + l.qty)));
    const topL = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const st = S.status || {};
    const warn = [!st.pat && 'Shopier anahtarı (SHOPIER_PAT) Cloudflare ayarlarında tanımlı değil, ödeme alınamaz.', st.pat && !st.webhook && 'Shopier ödeme bildirimi kurulmadı. Ayarlar\'dan bir kez kurun.', !st.photos && 'Fotoğraf deposu (R2) bağlı değil, fotoğraflı siparişler alınamaz.'].filter(Boolean);
    const miss = PAGES_REQUIRED.filter(k => !S.pages[k]), sh = S.ov.shop || {};
    if (miss.length) warn.push(`Yasal sayfalar eksik: ${miss.map(k => PAGE_TITLES[k]).join(', ')}. Satışa başlamadan önce Sayfalar'dan doldurun.`);
    if (!sh.phone && !sh.whatsapp && !sh.email) warn.push('Sitede iletişim bilgisi yok. Ayarlar > Mağaza bilgileri\'nden telefon, WhatsApp veya e-posta ekleyin.');
    const newOnes = os.filter(o => stOf(o) === 'yeni').sort((a, b) => a.created - b.created);
    frame('Özet', `
      ${warn.map(w => `<a class="alert" href="#${/Yasal/.test(w) ? 'sayfalar' : 'ayarlar'}">${ic('alert', '')}<span>${w}</span></a>`).join('')}
      <div class="tiles">
        <a class="tile hot" href="#baski"><small>Basılacak</small><b>${unprinted.reduce((a, x) => a + x.count, 0)}</b><span>baskı · ${new Set(unprinted.map(x => x.o.id)).size} sipariş</span></a>
        <a class="tile" href="#siparisler" data-f="basildi"><small>Kargoya verilecek</small><b>${ready.length}</b><span>sipariş (basıldı)</span></a>
        <div class="tile"><small>Bugün</small><b>${tl0(sum(today))}</b><span>${today.length} sipariş</span></div>
        <div class="tile"><small>Bu ay</small><b>${tl0(sum(month))}</b><span>${month.length} sipariş${waiting.length ? ` · ${waiting.length} ödeme bekliyor` : ''}</span></div>
      </div>
      <section class="card"><h2>Basılmamış siparişler <a href="#siparisler" data-f="yeni">Tümü</a></h2>
        ${newOnes.length ? newOnes.slice(0, 5).map(orow).join('') : '<p class="muted small" style="margin:0">Bekleyen sipariş yok.</p>'}</section>
      <section class="card"><h2>Bu ay en çok satanlar</h2>
        ${topL.length ? `<ul class="plain top5">${topL.map(([n, q]) => `<li><span>${esc(n)}</span><b>${q} adet</b></li>`).join('')}</ul>` : '<p class="muted small" style="margin:0">Bu ay henüz satış yok.</p>'}</section>`, { tab: 'ozet' });
    app.querySelectorAll('[data-f]').forEach(a => a.addEventListener('click', () => (S.filter = a.dataset.f)));
  }

  // ---------- siparişler ----------
  const FILTERS = [['yeni', 'Basılmadı'], ['basildi', 'Basıldı'], ['kargoda', 'Kargoda'], ['teslim', 'Teslim'], ['iptal', 'İptal'], ['odenmemis', 'Ödenmemiş'], ['hepsi', 'Tümü']];
  const inF = (o, f) => f === 'hepsi' || (f === 'odenmemis' ? ['odeme', 'yarim'].includes(stOf(o)) : stOf(o) === f);
  function orow(o) {
    const n = o.lines.reduce((a, l) => a + l.qty, 0), ph = o.lines.reduce((a, l) => a + (l.photoCount || 0), 0);
    return `<a class="orow" href="#siparis/${o.id}"><span class="id">${esc(o.id)}</span><span class="tot">${tl(o.totals?.total)}</span>
      <span class="sub">${dt(o.created)} · ${esc(o.customer?.name)} · ${esc(o.customer?.city)}</span>${pill(o)}
      <span class="sub" style="grid-column:1/-1">${n} ürün${ph ? ` · ${ph} fotoğraf` : ''} · ${esc(o.lines.map(l => l.title).join(', '))}</span></a>`;
  }
  function vSiparisler() {
    const q = S.q.toLocaleLowerCase('tr');
    const list = S.orders.filter(o => inF(o, S.filter) && (!q || [o.id, o.customer?.name, o.customer?.phone, o.customer?.email, o.customer?.city, o.ship?.code].join(' ').toLocaleLowerCase('tr').includes(q)));
    if (['yeni', 'basildi'].includes(S.filter)) list.sort((a, b) => a.created - b.created);
    frame('Siparişler', `
      <div class="search">${ic('search')}<input class="inp" id="q" type="search" placeholder="Sipariş no, isim, telefon, takip no" value="${esc(S.q)}"></div>
      <div class="chips">${FILTERS.map(([k, t]) => `<button class="chip${S.filter === k ? ' on' : ''}" data-chip="${k}">${t}<i>${S.orders.filter(o => inF(o, k)).length}</i></button>`).join('')}</div>
      <div id="ol">${list.length ? list.map(orow).join('') : '<p class="empty">Bu listede sipariş yok.</p>'}</div>`, { tab: 'siparisler' });
    app.querySelectorAll('[data-chip]').forEach(b => (b.onclick = () => { S.filter = b.dataset.chip; vSiparisler(); app.querySelector('.chip.on').scrollIntoView({ inline: 'center', block: 'nearest' }) }));
    $('#q').oninput = e => { S.q = e.target.value; const p = e.target.selectionStart; vSiparisler(); const i = $('#q'); i.focus(); i.setSelectionRange(p, p) };
  }

  // ---------- sipariş detayı ----------
  function vSiparis(id) {
    const o = S.orders.find(x => x.id === id);
    if (!o) return frame('Sipariş', '<p class="empty">Sipariş bulunamadı.</p>', { tab: 'siparisler', back: 'siparisler' });
    const c = o.customer || {}, s = o.shopier || {}, isPaid = o.status === 'odendi';
    const sh = S.ship[id] || (S.ship[id] = { state: stOf(o) in SHIP ? stOf(o) : 'yeni', carrier: o.ship?.carrier || CARRIERS[0], code: o.ship?.code || '' });
    const tel = (c.phone || '').replace(/\D/g, '').replace(/^0/, '90');
    const addr = `${c.name}\n${c.address}\n${c.district} / ${c.city}\n${c.phone}`;
    const printable = o.lines.some(l => (l.photos || []).length);
    frame(esc(o.id), `<div class="cols"><div class="c1">
      <section class="card"><div class="ohead"><div><div class="muted small">${dt(o.created)}</div><div style="margin-top:4px">${pill(o)}</div></div><div class="tot">${tl(o.totals?.total)}</div></div>
        ${o.warning ? `<p class="warn">${esc(o.warning)}</p>` : ''}${o.reason && !isPaid ? `<p class="warn">${esc(o.reason)}</p>` : ''}</section>
      ${isPaid ? `<section class="card"><h2>Sipariş durumu</h2>
        <div class="seg">${Object.entries(SHIP).map(([k, t]) => `<button data-st="${k}" class="${sh.state === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        ${sh.state === 'kargoda' ? `<div class="row2" style="margin-top:10px"><label class="fld" style="margin:0"><span>Kargo firması</span><select id="car">${CARRIERS.map(x => `<option${x === sh.carrier ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
          <label class="fld" style="margin:0"><span>Takip numarası</span><input id="code" value="${esc(sh.code)}" autocomplete="off"></label></div>` : ''}
        <button class="btn wide" id="saveSt" style="margin-top:10px">Durumu Kaydet</button>
        <p class="muted small" style="margin:8px 0 0">Müşteri sipariş sayfasında durumu ve takip numarasını görür. Tüm fotoğraflar "basıldı" işaretlenince sipariş kendiliğinden "Basıldı" olur.</p></section>` : ''}
      <section class="card"><h2>Ürünler ${printable && isPaid ? '<button id="pdl">Baskı dosyalarını indir</button>' : ''}</h2>
        ${o.lines.map((l, i) => { const p = PRODUCTS.find(x => x.id === l.id) || BASEP(l.id), sp = specOf(l), cp = (sp?.copies || 1) * l.qty; return `<div class="line"><span class="th" style="--bg-p:${p?.bg || '#f3efe9'}">${p ? art(p, l.name || undefined) : ''}</span><div>
          <b>${l.qty} × ${esc(l.title)}</b><span class="opt">${tl(l.total)}</span>
          ${Object.entries(l.sel || {}).map(([k, v]) => `<div class="opt">${esc(k)}: <b style="display:inline;color:var(--ink)">${esc(v)}</b></div>`).join('')}
          ${l.name ? `<div class="opt">${esc(p?.field || 'Yazı')}: <b style="display:inline;color:var(--ink)">${esc(l.name)}</b></div>` : ''}
          ${(l.picks || []).map(g => `<div class="opt">${esc(g.t)}: <b style="display:inline;color:var(--ink)">${esc(pickStr(g))}</b></div>`).join('')}
          ${l.text ? `<div class="letter">${esc(l.text)}</div><button class="btn gray sm" data-copy="${esc(l.text)}" style="margin-top:6px">Mektubu kopyala</button>` : ''}
          ${l.photoCount ? `<div>${sp ? `<span class="ptag sz">${esc(sp.label)}</span>` : ''}${isPaid ? `<span class="ptag ${l.printedAt ? 'ok' : 'no'}">${l.printedAt ? '✓ Basıldı' : 'Basılmadı'}</span>` : ''}</div>
            <div class="opt">${(l.photos || []).length} / ${l.photoCount} fotoğraf${cp > 1 ? ` · ${sp?.kind === 'strip' ? 'şerit' : 'her biri'} ${cp} adet` : ''}</div>
            <div class="phs">${(l.photos || []).map(k => `<a data-k="${esc(k)}" target="_blank" rel="noopener" aria-label="Fotoğraf"></a>`).join('')}</div>
            ${isPaid ? `<button class="btn ${l.printedAt ? 'gray' : 'dark'} sm" data-pr="${i}" style="margin-top:8px">${l.printedAt ? 'Basılmadı olarak işaretle' : 'Basıldı olarak işaretle'}</button>` : ''}` : ''}
        </div></div>` }).join('')}
        <p class="prog" id="prog"></p>
        <div class="kv" style="margin-top:6px"><span>Ara toplam</span><span>${tl(o.totals?.sub)}</span>${+o.totals?.saving ? `<span>Kampanya indirimi</span><span>−${tl(o.totals.saving)}</span>` : ''}<span>Kargo</span><span>${+o.totals?.ship ? tl(o.totals.ship) : 'Bedava'}</span><span class="t">Toplam</span><span class="t">${tl(o.totals?.total)}</span></div></section>
      </div><div class="c2"><section class="card"><h2>Müşteri</h2>
        <b>${esc(c.name)}</b><div class="small">${esc(c.phone)} · ${esc(c.email)}</div>
        <p style="margin:8px 0 0;white-space:pre-line">${esc(c.address)}\n${esc(c.district)} / ${esc(c.city)}</p>
        <div class="acts"><a class="btn gray sm" href="tel:${esc(c.phone)}">Ara</a><a class="btn gray sm" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(`Merhaba ${c.name}, ${SHOP.name} ${o.id} numaralı siparişiniz hakkında yazıyoruz.`)}">WhatsApp</a><button class="btn gray sm" data-copy="${esc(addr)}">Adresi kopyala</button></div>
        ${o.letter ? `<h2 style="margin-top:16px">Mektubun gideceği adres</h2>${o.letter.same ? '<p class="small" style="margin:0">Teslimat adresiyle aynı.</p>' : `<b>${esc(o.letter.name)}</b><p style="margin:4px 0 0;white-space:pre-line">${esc(o.letter.address)}</p>`}` : ''}
        ${o.note ? `<h2 style="margin-top:16px">Müşteri notu</h2><p style="margin:0;white-space:pre-wrap">${esc(o.note)}</p>` : ''}</section>
      <section class="card"><h2>Kendi notunuz</h2><textarea class="inp" id="an" rows="3" placeholder="Yalnızca siz görürsünüz">${esc(o.adminNote || '')}</textarea><button class="btn gray sm" id="saveNote" style="margin-top:8px">Notu Kaydet</button></section>
      ${s.orderId ? `<section class="card"><h2>Shopier</h2><div class="kv"><span>Shopier sipariş no</span><span>${esc(s.orderId)}</span><span>Ödenen</span><span>${tl(s.paid)}</span><span>Ödeme</span><span>${s.installments ? 'Taksitli' : 'Tek çekim'}</span></div></section>` : ''}
      <section class="card"><h2>Geçmiş</h2><ul class="plain hist">${(o.history || []).map(([t, m]) => `<li><time>${dt(t)}</time>${esc(m)}</li>`).join('')}</ul></section>
      <div class="acts"><button class="btn ghost" id="slip">Paket Fişi Yazdır</button>${!isPaid ? '<button class="btn gray" id="del">Siparişi Sil</button>' : ''}</div></div></div>`, { tab: 'siparisler', back: 'siparisler', cls: 'v-detail' });

    app.querySelectorAll('[data-st]').forEach(b => (b.onclick = () => { sh.state = b.dataset.st; vSiparis(id) }));
    const car = $('#car'), code = $('#code');
    if (car) car.onchange = () => (sh.carrier = car.value);
    if (code) code.oninput = () => (sh.code = code.value);
    const ss = $('#saveSt');
    if (ss) ss.onclick = async () => {
      if (sh.state === 'kargoda' && !sh.code.trim()) { toast('Takip numarasını yazın.'); code.focus(); return }
      ss.disabled = true;
      try { upd(await api('siparis/' + id, { method: 'PATCH', body: { ship: sh } })); delete S.ship[id]; toast('Durum kaydedildi'); vSiparis(id) } catch (e) { toast(e.message); ss.disabled = false }
    };
    app.querySelectorAll('[data-pr]').forEach(b => (b.onclick = async () => {
      const i = +b.dataset.pr; b.disabled = true;
      try { upd(await api('siparis/' + id, { method: 'PATCH', body: { print: { lines: [i], done: !o.lines[i].printedAt } } })); delete S.ship[id]; vSiparis(id) } catch (e) { toast(e.message); b.disabled = false }
    }));
    $('#saveNote').onclick = async () => { try { upd(await api('siparis/' + id, { method: 'PATCH', body: { adminNote: $('#an').value } })); toast('Not kaydedildi') } catch (e) { toast(e.message) } };
    app.querySelectorAll('[data-copy]').forEach(b => (b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast('Kopyalandı') } catch { toast('Kopyalanamadı') } }));
    $('#slip').onclick = () => printSlip(o);
    const del = $('#del');
    if (del) del.onclick = async () => {
      if (!confirm(`${id} silinsin mi? Bu işlem geri alınamaz.`)) return;
      try { await api('siparis/' + id, { method: 'DELETE' }); S.orders = S.orders.filter(x => x.id !== id); toast('Sipariş silindi'); location.hash = 'siparisler' } catch (e) { toast(e.message) }
    };
    const pdl = $('#pdl');
    if (pdl) pdl.onclick = () => exportPrints(o.lines.map((l, i) => ({ o, l, i })).filter(x => (x.l.photos || []).length), `${o.id}-baski`, pdl, $('#prog'), true);
    loadPhotos();
  }
  const upd = o => { const i = S.orders.findIndex(x => x.id === o.id); if (i >= 0) S.orders[i] = o };
  async function photoBlob(k) {
    if (photoCache.has(k)) return photoCache.get(k);
    const r = await api('foto/' + encodeURIComponent(k), { raw: true });
    const b = r instanceof Blob ? r : await r.blob(), u = { url: URL.createObjectURL(b), blob: b };
    photoCache.set(k, u); return u;
  }
  async function loadPhotos() {
    const q = [...app.querySelectorAll('[data-k]')];
    const run = async () => { for (let a; (a = q.shift());) try { const { url } = await photoBlob(a.dataset.k); a.href = url; a.style.backgroundImage = `url("${url}")` } catch {} };
    await Promise.all([run(), run(), run(), run()]);
  }
  function printSlip(o) {
    const c = o.customer || {};
    $('#print').innerHTML = `<h1>${esc(SHOP.name)} · ${esc(o.id)}</h1><div>${dt(o.created)}</div>
      <div class="addr"><b>ALICI</b><br>${esc(c.name)}<br>${esc(c.address)}<br>${esc(c.district)} / ${esc(c.city)}<br>Tel: ${esc(c.phone)}</div>
      ${o.letter && !o.letter.same ? `<div class="addr"><b>MEKTUP ALICISI</b><br>${esc(o.letter.name)}<br>${esc(o.letter.address)}</div>` : ''}
      <table><tr><th>Adet</th><th>Ürün</th><th>Ayrıntı</th></tr>${o.lines.map(l => `<tr><td>${l.qty}</td><td>${esc(l.title)}</td><td>${[...Object.entries(l.sel || {}).map(([k, v]) => `${esc(k)}: ${esc(v)}`), l.name ? 'Yazı: ' + esc(l.name) : '', ...(l.picks || []).map(g => esc(g.t) + ': ' + esc(pickStr(g))), l.photoCount ? (l.photos || []).length + ' fotoğraf' : ''].filter(Boolean).join('<br>')}</td></tr>`).join('')}</table>
      ${o.note ? `<p><b>Müşteri notu:</b> ${esc(o.note)}</p>` : ''}<p>Teşekkür ederiz! · ${esc(SHOP.phone)}</p>`;
    print();
  }

  // ---------- baskı: boyuta göre gruplama ----------
  const specOf = l => l.print || (PRODUCTS.find(p => p.id === l.id) || BASEP(l.id) || {}).print || null;
  const paperOf = l => Object.entries(l.sel || {}).find(([k]) => /kâğıt|kağıt|kagit/i.test(k))?.[1] || '';
  function printItems(done) {
    const out = [];
    (S.orders || []).forEach(o => {
      if (o.status !== 'odendi' || stOf(o) === 'iptal') return;
      o.lines.forEach((l, i) => {
        if (!(l.photos || []).length || !!l.printedAt !== done) return;
        if (done && Date.now() - l.printedAt > 30 * 864e5) return;
        const sp = specOf(l), copies = (sp?.copies || 1) * l.qty;
        const count = sp?.kind === 'strip' ? copies : l.photos.length * copies;
        out.push({ o, l, i, sp, paper: paperOf(l), count, key: `${sp ? sp.label : 'Ölçüsü tanımsız'}|${paperOf(l)}` });
      });
    });
    return out;
  }
  const kindName = { photo: 'Fotoğraf', polaroid: 'Polaroid (çerçeveli)', strip: 'Şerit (4 kare)', sticker: 'Sticker (A4 sayfaya dizilir)' };
  function vBaski() {
    const done = S.pview === 'done', items = printItems(done), groups = {};
    items.forEach(x => (groups[x.key] ||= []).push(x));
    const keys = Object.keys(groups).sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }));
    const nTodo = printItems(false).length, nDone = printItems(true).length;
    frame('Baskı', `
      <div class="chips"><button class="chip${done ? '' : ' on'}" data-pv="todo">Basılacak<i>${nTodo}</i></button><button class="chip${done ? ' on' : ''}" data-pv="done">Basıldı (son 30 gün)<i>${nDone}</i></button></div>
      ${!done && keys.length ? '<div class="info">Fotoğraflar <b>boyuta ve kâğıda göre</b> gruplandı. <b>Dosyaları İndir</b>, her fotoğrafı baskı ölçüsünde ve 300 DPI hazırlar: polaroid çerçevesi, şerit düzeni ve A4 sticker sayfası dahil. Çok fotoğraflı gruplarda bilgisayardan indirmeniz önerilir.</div>' : ''}
      ${keys.length ? '<div class="grps">' + keys.map((k, gi) => { const g = groups[k], sp = g[0].sp, total = g.reduce((a, x) => a + x.count, 0);
        return `<section class="card grp"><h2><span>${esc(sp ? sp.label : 'Ölçüsü tanımsız')}${g[0].paper ? ' · ' + esc(g[0].paper) : ''}</span><small>${total} baskı</small></h2>
          <div class="size">${sp ? `${kindName[sp.kind] || ''} · ${String(sp.w).replace('.', ',')} x ${String(sp.h).replace('.', ',')} cm` : 'Ürüne baskı ölçüsü girilmemiş; fotoğraflar olduğu gibi indirilir.'} · ${new Set(g.map(x => x.o.id)).size} sipariş</div>
          ${g.map(x => { const id = x.o.id + ':' + x.i; return `<label class="pitem"><input type="checkbox" data-it="${id}" ${S.unchecked.has(id) ? '' : 'checked'}>
            <span><a href="#siparis/${x.o.id}"><b>${esc(x.o.id)}</b></a> · ${esc(x.o.customer?.name)}<small>${esc(x.l.title)} · ${dt(x.o.paidAt || x.o.created)}${done ? ' · basıldı ' + dt(x.l.printedAt) : ''}</small></span><span class="n">${x.count} adet</span></label>` }).join('')}
          <div class="acts">${done ? `<button class="btn gray sm" data-undo="${gi}">Basılmadı'ya geri al</button>` : `<button class="btn ghost sm" data-dl="${gi}">Dosyaları İndir</button><button class="btn dark sm" data-mk="${gi}">Basıldı İşaretle</button>`}</div>
          <p class="prog" id="prog${gi}"></p></section>` }).join('') + '</div>' : `<p class="empty">${done ? 'Son 30 günde basılan fotoğraf yok.' : 'Basılacak fotoğraf yok.'}</p>`}`, { tab: 'baski' });
    app.querySelectorAll('[data-pv]').forEach(b => (b.onclick = () => { S.pview = b.dataset.pv; vBaski() }));
    app.querySelectorAll('[data-it]').forEach(c => (c.onchange = () => (c.checked ? S.unchecked.delete(c.dataset.it) : S.unchecked.add(c.dataset.it))));
    const sel = gi => groups[keys[gi]].filter(x => !S.unchecked.has(x.o.id + ':' + x.i));
    const mark = async (gi, val, btn) => {
      const list = sel(gi); if (!list.length) return toast('Önce sipariş seçin');
      btn.disabled = true;
      try { (await api('baski', { method: 'POST', body: { items: list.map(x => ({ id: x.o.id, line: x.i })), done: val } })).forEach(upd); toast(val ? `${list.length} kalem basıldı olarak işaretlendi` : 'Geri alındı'); vBaski() }
      catch (e) { toast(e.message); btn.disabled = false }
    };
    app.querySelectorAll('[data-mk]').forEach(b => (b.onclick = () => mark(+b.dataset.mk, true, b)));
    app.querySelectorAll('[data-undo]').forEach(b => (b.onclick = () => mark(+b.dataset.undo, false, b)));
    app.querySelectorAll('[data-dl]').forEach(b => (b.onclick = () => {
      const list = sel(+b.dataset.dl); if (!list.length) return toast('Önce sipariş seçin');
      exportPrints(list, `baski-${slug(keys[+b.dataset.dl].replace('|', ' '))}`, b, $('#prog' + b.dataset.dl));
    }));
  }

  // Baskıya hazır dosya üretimi (tarayıcıda; JPEG'e DPI bilgisi yazılır)
  const cm = (c, dpi) => Math.round(c / 2.54 * dpi);
  const dpiFor = (w, h) => Math.max(72, Math.min(300, Math.floor(Math.sqrt(15e6 / ((w / 2.54) * (h / 2.54))))));
  async function loadImg(blob) { const im = new Image(); im.src = URL.createObjectURL(blob); await im.decode(); return im }
  function cover(ctx, im, x, y, w, h, r = 0) {
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = im.naturalWidth * s, sh = im.naturalHeight * s;
    ctx.save(); ctx.beginPath(); r && ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(im, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh); ctx.restore();
  }
  function canvas(wcm, hcm, dpi) { const c = document.createElement('canvas'); c.width = cm(wcm, dpi); c.height = cm(hcm, dpi); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; return [c, x] }
  async function jpeg(c, dpi) {
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)), u = new Uint8Array(await b.arrayBuffer());
    if (u[2] === 0xff && u[3] === 0xe0 && u[6] === 0x4a && u[7] === 0x46 && u[8] === 0x49 && u[9] === 0x46) { u[13] = 1; u[14] = dpi >> 8; u[15] = dpi & 255; u[16] = dpi >> 8; u[17] = dpi & 255 }
    c.width = c.height = 0; return u;
  }
  const srcDpi = (im, wcm, hcm) => Math.floor(Math.min(Math.max(im.naturalWidth, im.naturalHeight) / (Math.max(wcm, hcm) / 2.54), Math.min(im.naturalWidth, im.naturalHeight) / (Math.min(wcm, hcm) / 2.54)));
  async function renderLine(x, add, notes, prog) {
    const { o, l, i } = x, sp = specOf(l), copies = (sp?.copies || 1) * l.qty, keys = [...(l.photos || [])].sort();
    const base = `${o.id}_${i + 1}`, tag = `_x${copies}`, nn = n => String(n).padStart(2, '0');
    const ims = [];
    for (let n = 0; n < keys.length; n++) { prog(`${o.id}: fotoğraf ${n + 1}/${keys.length} hazırlanıyor…`); const { blob } = await photoBlob(keys[n]); ims.push({ im: await loadImg(blob), blob, n: n + 1 }) }
    const low = (im, w, h, n) => { const q = srcDpi(im, w, h); if (q < 150) notes.push(`UYARI: ${o.id} ${i + 1}. ürün ${n}. fotoğraf düşük çözünürlüklü (yaklaşık ${q} DPI), baskı bulanık olabilir.`) };
    if (!sp) { for (const { blob, n } of ims) add(`${base}-${nn(n)}${tag}.${blob.type.includes('png') ? 'png' : 'jpg'}`, new Uint8Array(await blob.arrayBuffer())); return }
    if (sp.kind === 'photo') {
      for (const { im, n } of ims) { // fotoğraf yataysa kâğıt da yatay
        const land = im.naturalWidth > im.naturalHeight, w = land === (sp.w > sp.h) ? sp.w : sp.h, h = w === sp.w ? sp.h : sp.w, dpi = dpiFor(w, h);
        const [c, ctx] = canvas(w, h, dpi); cover(ctx, im, 0, 0, c.width, c.height); low(im, w, h, n);
        add(`${base}-${nn(n)}${tag}.jpg`, await jpeg(c, dpi));
      }
    } else if (sp.kind === 'polaroid') {
      const m = 0.45, side = sp.w - 2 * m, dpi = 300;
      for (const { im, n } of ims) {
        const [c, ctx] = canvas(sp.w, sp.h, dpi); cover(ctx, im, cm(m, dpi), cm(m, dpi), cm(side, dpi), cm(side, dpi));
        ctx.strokeStyle = '#e6e6e6'; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, c.width - 1, c.height - 1); low(im, side, side, n);
        add(`${base}-${nn(n)}${tag}.jpg`, await jpeg(c, dpi));
      }
    } else if (sp.kind === 'strip') {
      const dpi = 300, m = 0.3, gap = 0.2, fw = sp.w - 2 * m, [rw, rh] = ((PRODUCTS.find(p => p.id === l.id) || BASEP(l.id) || {}).ratio || '4:3').split(':').map(Number), fh = fw * rh / rw;
      const [c, ctx] = canvas(sp.w, sp.h, dpi);
      ims.forEach(({ im, n }, k) => { cover(ctx, im, cm(m, dpi), cm(m + k * (fh + gap), dpi), cm(fw, dpi), cm(fh, dpi)); low(im, fw, fh, n) });
      await document.fonts.load(`600 ${cm(0.55, dpi)}px Caveat`).catch(() => {});
      const end = m + ims.length * (fh + gap), ty = end + (sp.h - end) / 2;
      ctx.fillStyle = '#333'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `600 ${cm(0.55, dpi)}px Caveat, cursive`;
      if (sp.h - end > 0.5) ctx.fillText(SHOP.name.toLocaleLowerCase('tr'), c.width / 2, cm(ty, dpi));
      ctx.strokeStyle = '#e6e6e6'; ctx.strokeRect(0.5, 0.5, c.width - 1, c.height - 1);
      add(`${base}-serit${tag}.jpg`, await jpeg(c, dpi));
    } else if (sp.kind === 'sticker') { // A4 sayfaya diz, kesim çizgisiyle
      const dpi = 300, A4 = [21, 29.7], mg = 1, gap = 0.5, cols = Math.max(1, Math.floor((A4[0] - 2 * mg + gap) / (sp.w + gap))), rows = Math.max(1, Math.floor((A4[1] - 2 * mg - 0.6 + gap) / (sp.h + gap)));
      const all = []; for (let k = 0; k < copies; k++) all.push(...ims);
      const per = cols * rows, pages = Math.ceil(all.length / per);
      ims.forEach(({ im, n }) => low(im, sp.w, sp.h, n));
      for (let pg = 0; pg < pages; pg++) {
        const [c, ctx] = canvas(A4[0], A4[1], dpi);
        all.slice(pg * per, pg * per + per).forEach(({ im }, k) => {
          const x = cm(mg + (k % cols) * (sp.w + gap), dpi), y = cm(mg + Math.floor(k / cols) * (sp.h + gap), dpi), w = cm(sp.w, dpi), h = cm(sp.h, dpi);
          cover(ctx, im, x, y, w, h, cm(0.3, dpi));
          ctx.strokeStyle = '#c8c8c8'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 6, y - 6, w + 12, h + 12, cm(0.35, dpi)) : ctx.rect(x - 6, y - 6, w + 12, h + 12); ctx.stroke(); ctx.setLineDash([]);
        });
        ctx.fillStyle = '#999'; ctx.font = `${cm(0.3, dpi)}px sans-serif`; ctx.fillText(`${o.id} · ${l.title} · sayfa ${pg + 1}/${pages}`, cm(mg, dpi), cm(A4[1] - 0.5, dpi));
        add(`${base}-sticker-sayfa${pg + 1}_x1.jpg`, await jpeg(c, dpi));
      }
    }
  }
  async function exportPrints(list, name, btn, progEl, perOrder) {
    const files = [], notes = [];
    const prog = t => { if (progEl) progEl.textContent = t };
    btn.disabled = true;
    try {
      for (const x of list) {
        const sp = specOf(x.l), dir = perOrder ? `${slug(sp ? sp.label : 'olcusuz')}${paperOf(x.l) ? '-' + slug(paperOf(x.l)) : ''}/` : '';
        await renderLine(x, (fn, data) => files.push({ name: `${name}/${dir}${fn}`, data }), notes, prog);
      }
      const rows = list.map(x => { const sp = specOf(x.l), cp = (sp?.copies || 1) * x.l.qty; return `${x.o.id}  ${x.o.customer?.name || ''}  ·  ${x.i + 1}. ürün: ${x.l.title}${paperOf(x.l) ? ' (' + paperOf(x.l) + ')' : ''}  ·  ${sp ? sp.label : 'ölçüsüz'}  ·  ${(x.l.photos || []).length} fotoğraf, ${sp?.kind === 'strip' ? 'şerit' : 'her biri'} ${cp} adet` });
      const txt = [`${SHOP.name} baskı listesi · ${dt(Date.now())}`, '', ...rows, '', 'Dosya adındaki _x2 gibi ek: o dosyadan kaç adet basılacağını gösterir.', 'Dosyalar baskı ölçüsündedir ve DPI bilgisi içerir (çoğunlukla 300 DPI). Açık gri çizgiler kesim içindir.', ...(notes.length ? ['', ...notes] : [])].join('\r\n');
      files.push({ name: `${name}/baski-listesi.txt`, data: new TextEncoder().encode(txt) });
      prog('ZIP hazırlanıyor…');
      const a = document.createElement('a'); a.href = URL.createObjectURL(zip(files)); a.download = `${name}.zip`; document.body.append(a); a.click(); a.remove();
      prog(`${files.length - 1} dosya indirildi${notes.length ? ` · ${notes.length} düşük çözünürlük uyarısı (baski-listesi.txt)` : ''}`);
    } catch (e) { prog('Hazırlanamadı: ' + e.message) }
    btn.disabled = false;
  }
  // ZIP (sıkıştırmasız)
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
  const crc32 = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0 };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
    const w = (dv, list) => list.forEach(([o, v, n]) => (n === 4 ? dv.setUint32(o, v, true) : dv.setUint16(o, v, true)));
    for (const f of files) {
      const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length, h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      w(h, [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, sz, 4], [22, sz, 4], [26, nm.length, 2], [28, 0, 2]]);
      w(c, [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, sz, 4], [24, sz, 4], [28, nm.length, 2], [42, off, 4]]);
      parts.push(h, nm, f.data); cd.push(c, nm); off += 30 + nm.length + sz;
    }
    const size = cd.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    w(e, [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, off, 4]]);
    return new Blob([...parts, ...cd, e], { type: 'application/zip' });
  }

  // ---------- ürünler: liste ----------
  const allIds = () => [..._BASE.map(p => p.id), ...Object.keys(S.edit.np).map(Number)];
  const isNewP = id => !!S.edit.np[id];
  const pOf = id => (isNewP(id) ? S.edit.np[id] : { ...BASEP(id), ...(S.edit.p[id] || {}) });
  const stateOf = id => (isNewP(id) ? S.edit.np[id].state : S.edit.p[id]?.state) || 'sale';
  // kalan stok (kayıtlı hâle göre; stok yeni değiştirildiyse girilen adet)
  const leftOf = id => { const e = pOf(id), s = (isNewP(id) ? S.ov.np : S.ov.p)[id] || {}; if (e.stock == null || e.stock === '') return null; return s.stock === e.stock && Number.isFinite(s.stockAt) ? Math.max(0, e.stock - ((S.sold || {})[id] || 0) + s.stockAt) : +e.stock };
  function setQuick(id, k, v) {
    if (isNewP(id)) { const n = S.edit.np[id]; if (k === 'state') v === 'sale' ? delete n.state : (n.state = v); else if (k === 'old') v === '' ? delete n.old : (n.old = v); else n[k] = v; return }
    const b = BASEP(id), o = (S.edit.p[id] ||= {});
    if (k === 'state') v === 'sale' ? delete o.state : (o.state = v);
    else if (k === 'price') v === b.price ? delete o.price : (o.price = v);
    else if (k === 'old') { const val = v === '' ? 0 : v; (val || 0) === (b.old || 0) ? delete o.old : (o.old = val) }
    if (!Object.keys(o).length) delete S.edit.p[id];
  }
  function vUrunler() {
    const changed = id => JSON.stringify((isNewP(id) ? S.edit.np : S.edit.p)[id] || null) !== JSON.stringify((isNewP(id) ? S.ov.np : S.ov.p)[id] || null);
    const q = S.pq.toLocaleLowerCase('tr'), ids = allIds().sort((a, b) => (b >= 1000) - (a >= 1000) || (a >= 1000 ? b - a : a - b));
    const list = ids.filter(id => { const p = pOf(id); return (!q || (p.name + ' ' + id).toLocaleLowerCase('tr').includes(q)) && (S.pf === 'all' || (S.pf === 'new' ? id >= 1000 : S.pf === 'chg' ? !!S.ov.p[id] || changed(id) : stateOf(id) === S.pf)) });
    const cnt = k => ids.filter(id => (k === 'new' ? id >= 1000 : k === 'chg' ? !!S.ov.p[id] : stateOf(id) === k)).length;
    const nd = ids.filter(changed).length;
    frame('Ürünler', `
      <div class="ptop"><a class="btn wide" href="#urun/yeni">${ic('plus')}Yeni Ürün Ekle</a>
      <div class="search">${ic('search')}<input class="inp" id="pq" type="search" placeholder="Ürün ara" value="${esc(S.pq)}"></div></div>
      <div class="chips">${[['all', 'Tümü', ids.length], ['new', 'Eklediklerim', cnt('new')], ['sale', 'Satışta', cnt('sale')], ['out', 'Tükendi', cnt('out')], ['hidden', 'Gizli', cnt('hidden')], ['chg', 'Değiştirilen', cnt('chg')]].map(([k, t, n]) => `<button class="chip${S.pf === k ? ' on' : ''}" data-pf="${k}">${t}<i>${n}</i></button>`).join('')}</div>
      <div class="plist">${list.map(id => { const p = pOf(id), st = stateOf(id); return `<div class="prow${changed(id) ? ' dirty' : ''}${st === 'hidden' ? ' hid' : ''}" data-id="${id}">
        <span class="th" style="--bg-p:${p.bg}">${art(p)}</span><a class="nm" href="#urun/${id}">${esc(p.name)}<small>#${id}${id >= 1000 ? ' · eklendi' : ''}${leftOf(id) != null ? ` · <b class="${leftOf(id) ? '' : 'bad-t'}">stok ${leftOf(id)}</b>` : ''} · ${esc((p.tags || []).map(t => SHORTN[t] || t).slice(0, 3).join(', '))}</small></a><a class="ed" href="#urun/${id}">Düzenle</a>
        <div class="pctl"><label>Fiyat (TL)<input class="inp" data-k="price" inputmode="decimal" value="${num(p.price)}"></label>
          <label>Eski fiyat<input class="inp" data-k="old" inputmode="decimal" placeholder="yok" value="${num(p.old)}"></label>
          <label>Durum<select class="inp" data-k="state">${[['sale', 'Satışta'], ['out', 'Tükendi'], ['hidden', 'Gizli']].map(([v, t]) => `<option value="${v}"${st === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div></div>` }).join('') || '<p class="empty">Ürün bulunamadı.</p>'}</div>
      <p class="muted small">Eski fiyat yazılırsa üzeri çizili gösterilir. "Gizli" ürünler sitede görünmez; "Tükendi" ürünler görünür ama satın alınamaz. Ad, açıklama, kategori, fotoğraf ve kişiselleştirme için <b>Düzenle</b>'ye dokunun.</p>
      ${nd ? `<div class="savebar"><span><b>${nd}</b> üründe değişiklik</span><button class="btn gray sm" id="undo">Vazgeç</button><button class="btn sm" id="psave">Kaydet</button></div>` : ''}`, { tab: 'urunler' });
    $('#pq').oninput = e => { S.pq = e.target.value; const p = e.target.selectionStart; vUrunler(); const i = $('#pq'); i.focus(); i.setSelectionRange(p, p) };
    app.querySelectorAll('[data-pf]').forEach(b => (b.onclick = () => { S.pf = b.dataset.pf; vUrunler() }));
    app.querySelectorAll('.prow [data-k]').forEach(el => el.addEventListener('change', () => {
      const id = +el.closest('.prow').dataset.id, k = el.dataset.k;
      const v = k === 'state' ? el.value : dec(el.value);
      if (k === 'price' && !(v > 0)) { toast('Fiyat 0\'dan büyük olmalı'); el.value = num(pOf(id).price); return }
      if (k === 'old' && v !== '' && !(v >= 0)) { toast('Eski fiyat geçersiz'); el.value = num(pOf(id).old); return }
      setQuick(id, k, typeof v === 'number' ? Math.round(v * 100) / 100 : v);
      const y = scrollY; vUrunler(); scrollTo(0, y);
    }));
    const u = $('#undo'); if (u) u.onclick = () => { S.edit = clone(S.ov); applyCatalog(S.ov); vUrunler() };
    const s = $('#psave'); if (s) s.onclick = async () => { s.disabled = true; try { await saveCatalog(); vUrunler() } catch (e) { toast(e.message); s.disabled = false } };
  }

  // ---------- ürün formu (ekle / düzenle) ----------
  const TYPES = [['journal', 'Anı defteri'], ['set', 'Defter seti'], ['stickers', 'Sticker'], ['washi', 'Washi bant'], ['pattern', 'Desenli kâğıt'], ['polaroid', 'Polaroid'], ['prints', 'Fotoğraf baskı'], ['strip', 'Fotoğraf şeridi'], ['frame', 'Poster / çerçeve'], ['letter', 'Mektup'], ['club', 'Zarf / Mail Club'], ['postcard', 'Kartpostal'], ['seal', 'Mum mühür'], ['box', 'Kutu'], ['keychain', 'Anahtarlık'], ['mug', 'Kupa']];
  const KINDS = [['hazir', 'Hazır ürün', 'Kişiselleştirme yok, doğrudan sepete eklenir.'], ['isim', 'İsim / yazı', 'Müşteri isim veya kısa bir yazı girer.'], ['foto', 'Fotoğraf baskı', 'Müşteri fotoğraf yükler, kırpar ve onaylar.'], ['fotoisim', 'Fotoğraf + isim', 'Hem fotoğraf hem isim istenir.'], ['mektup', 'Mektup', 'Müşteri mektup metnini ve alıcı adını yazar.']];
  const SIZES = [['', 'Ölçü seçin…'], ['6x9|photo|2:3', 'Mini 6x9'], ['10x15|photo|2:3', '10x15'], ['13x18|photo|5:7', '13x18'], ['15x21|photo|5:7', '15x21'], ['20x30|photo|2:3', '20x30'], ['30x40|photo|3:4', 'Poster 30x40'], ['50x70|photo|5:7', 'Poster 50x70'], ['8.8x10.7|polaroid|1:1', 'Polaroid 8,8x10,7'], ['5x15|strip|4:3', 'Şerit 5x15'], ['5x5|sticker|1:1', 'Sticker 5x5'], ['12x9|photo|4:3', 'Defter kapağı 12x9']];
  const RATIOS = ['1:1', '2:3', '3:4', '4:5', '5:7', '3:2', '4:3', '16:9'];
  const pickStr = g => `${g.items.map(x => x.name + (x.qty > 1 ? ' ×' + x.qty : '')).join(', ')}${g.rest ? (g.items.length ? ' + ' : '') + g.rest + ' adet karışık' : ''}`;
  function toForm(p) {
    const kind = p.letter ? 'mektup' : p.photos && p.custom ? 'fotoisim' : p.photos ? 'foto' : p.custom ? 'isim' : 'hazir';
    return { name: p.name || '', desc: p.desc || '', price: num(p.price), old: num(p.old), stock: p.stock ?? '', tags: [...(p.tags || [])], imgs: [...(p.imgs || [])], type: p.type || 'journal', c: p.c || '#e2523a', c2: p.c2 || '#f2b84b', bg: p.bg || '#f6efe9',
      camp: p.camp || '', free: !!p.free, isNew: !!p.isNew, kind, field: p.field || '', label: p.label || '', photos: p.photos || 10, minPhotos: p.minPhotos || '', ratio: p.ratio || '2:3', fixed: !!p.fixed, slot: p.slot || '', unit: p.unit || '', minPx: p.minPx || '',
      print: p.print ? { ...p.print } : { w: '', h: '', kind: 'photo', label: '', copies: '' }, opts: clone(p.opts || []), picks: clone(p.picks || []) };
  }
  function fromForm(f) {
    const ph = f.kind === 'foto' || f.kind === 'fotoisim', cu = ['isim', 'fotoisim', 'mektup'].includes(f.kind);
    const pr = f.print, hasPr = ph && +dec(pr.w) > 0 && +dec(pr.h) > 0;
    const print = hasPr ? { w: +dec(pr.w), h: +dec(pr.h), kind: pr.kind, label: String(pr.label || '').trim() || `${num(dec(pr.w))}x${num(dec(pr.h))}` } : false;
    if (print && +pr.copies > 1) print.copies = +pr.copies;
    return { name: f.name.trim(), desc: f.desc.trim(), price: dec(f.price), old: f.old === '' ? 0 : dec(f.old), stock: String(f.stock).trim() === '' ? null : +String(f.stock).trim(), tags: f.tags, imgs: f.imgs, type: f.type, c: f.c, c2: f.c2, bg: f.bg, camp: f.camp, free: f.free, isNew: f.isNew,
      custom: cu, letter: f.kind === 'mektup', field: cu ? f.field.trim() || (f.kind === 'mektup' ? 'Mektubun alıcısının adı' : 'Yazılacak isim') : '', label: f.label.trim(),
      photo: ph, photos: ph ? +f.photos : 0, minPhotos: ph ? +f.minPhotos || 0 : 0, ratio: ph ? f.ratio : '', fixed: ph ? f.fixed : false, slot: ph ? f.slot.trim() : '', unit: ph ? f.unit : '', minPx: ph ? +f.minPx || 0 : 0, print,
      opts: f.opts.map(o => ({ t: o.t.trim(), ...(o.color ? { color: true } : {}), v: o.v.filter(v => v[0].trim()).map(v => [v[0].trim(), (v[1] || '').trim()]) })).filter(o => o.t && o.v.length),
      picks: f.picks.map(g => ({ t: String(g.t || '').trim(), tag: g.tag, n: +g.n })).filter(g => g.t || g.tag) };
  }
  // dosyadaki ürünle karşılaştır, yalnızca değişen alanları sakla (fotoğraf alanları birlikte)
  const PH_KEYS = ['photo', 'photos', 'minPhotos', 'ratio', 'fixed', 'slot', 'unit', 'minPx', 'print'];
  function diffBase(b, v) {
    const norm = x => (x === undefined || x === null || x === false || x === '' || x === 0 || (Array.isArray(x) && !x.length) ? null : Array.isArray(x) ? x.map(y => (Array.isArray(y) ? y.map(z => z ?? '') : y)) : x);
    const nOpts = o => (o || []).map(g => ({ ...g, v: g.v.map(x => [x[0], x[1] || '']) }));
    const same = k => JSON.stringify(norm(k === 'opts' ? nOpts(b[k]) : b[k])) === JSON.stringify(norm(k === 'opts' ? nOpts(v[k]) : v[k]));
    const out = {};
    for (const k of Object.keys(v)) if (!PH_KEYS.includes(k) && !same(k)) out[k] = v[k];
    if (PH_KEYS.some(k => !same(k))) PH_KEYS.forEach(k => (out[k] = v[k]));
    if ('old' in out && !out.old) out.old = 0;
    if (v.stock === 0) out.stock = 0; // 0 = tükendi (yok sayılmasın)
    return out;
  }
  function vUrun(ref) {
    let id = ref === 'yeni' || ref.startsWith('kopya-') ? null : +ref;
    if (id !== null && !allIds().includes(id)) return frame('Ürün', '<p class="empty">Ürün bulunamadı.</p>', { tab: 'urunler', back: 'urunler' });
    if (!S.form || S.form.ref !== ref) {
      const cp = ref.startsWith('kopya-') ? pOf(+ref.slice(6)) : null;
      const src = id !== null ? pOf(id) : cp ? { ...cp, name: cp.name + ' (kopya)' } : { tags: [], type: 'journal' };
      S.form = { ref, f: toForm(src), state: id !== null ? stateOf(id) : 'sale', newCat: '' };
    }
    const F = S.form, f = F.f, ph = f.kind === 'foto' || f.kind === 'fotoisim', cu = ['isim', 'fotoisim', 'mektup'].includes(f.kind);
    const fld = (k, t, attrs = '', help = '') => `<label class="fld"><span>${t}</span><input data-f="${k}" value="${esc(f[k])}" ${attrs}>${help ? `<small>${help}</small>` : ''}</label>`;
    const sizeVal = f.print.w ? `${f.print.w}x${f.print.h}|${f.print.kind}|${f.ratio}` : '';
    const prevP = () => ({ ...fromForm(f), name: f.name, imgs: f.imgs, label: f.label || undefined });
    frame(id !== null ? 'Ürünü Düzenle' : 'Yeni Ürün', `
      <div class="cols"><div class="c1"><section class="card"><h2>Önizleme ${id !== null ? `<a href="index.html#urun-${id}" target="_blank" rel="noopener">Sitede gör</a>` : ''}</h2>
        <div class="prev"><span class="th" id="pv" style="--bg-p:${f.bg}">${art(prevP())}</span><div><b>${esc(f.name || 'Ürün adı')}</b><div>${f.price ? tl(dec(f.price)) : ''} ${f.old ? `<s class="muted small">${tl(dec(f.old))}</s>` : ''}</div><div class="small muted">${esc(KINDS.find(k => k[0] === f.kind)[1])}${id !== null ? ' · #' + id : ''}</div></div></div></section>
      <section class="card"><h2>Temel bilgiler</h2>
        ${fld('name', 'Ürün adı', 'maxlength="120"')}
        <label class="fld"><span>Açıklama</span><textarea data-f="desc" maxlength="3000" rows="4">${esc(f.desc)}</textarea></label>
        <div class="grid2">${fld('price', 'Fiyat (TL)', 'inputmode="decimal"')}${fld('old', 'Eski fiyat (TL)', 'inputmode="decimal" placeholder="yok"', 'Üstü çizili gösterilir')}</div>
        ${fld('stock', 'Stok adedi', 'inputmode="numeric" placeholder="takip yok"', id !== null && leftOf(id) != null ? `Şu an kalan: <b>${leftOf(id)}</b>. Ödenen her sipariş stoktan düşer; 0 olunca ürün "Tükendi" görünür. Boş bırakırsanız stok takibi yapılmaz.` : 'Ödenen her sipariş stoktan düşer; 0 olunca ürün "Tükendi" görünür. Boş bırakırsanız stok takibi yapılmaz.')}
        <span class="small" style="font-weight:500">Durum</span><div class="seg" style="--n:3;margin-top:5px">${[['sale', 'Satışta'], ['out', 'Tükendi'], ['hidden', 'Gizli']].map(([k, t]) => `<button data-state="${k}" class="${F.state === k ? 'on' : ''}">${t}</button>`).join('')}</div></section>
      <section class="card"><h2>Kategoriler</h2>
        <div class="chips wrap">${CATS().map(k => `<button class="chip${f.tags.includes(k) ? ' on' : ''}" data-tag="${k}">${esc(SHORTN[k])}</button>`).join('')}</div>
        <div class="row2" style="margin-top:10px;grid-template-columns:1fr auto"><input class="inp" id="newCat" placeholder="Yeni kategori adı" value="${esc(F.newCat)}" maxlength="40"><button class="btn gray" id="addCat">Ekle</button></div>
        <p class="muted small" style="margin:6px 0 0">Ürün, seçtiğiniz her kategorinin sayfasında görünür. Yeni kategori menüye de eklenir.</p></section>
      <section class="card"><h2>Ürün fotoğrafları</h2>
        <div class="imgs">${f.imgs.map((u, i) => `<figure><img src="${esc(u)}" alt="">${i ? `<button class="first" data-first="${i}" aria-label="Kapak yap">★</button>` : '<em>Kapak</em>'}<button class="x" data-rmimg="${i}" aria-label="Kaldır">×</button></figure>`).join('')}
          ${f.imgs.length < 8 ? '<label>+ Fotoğraf ekle<input type="file" id="imgIn" accept="image/*" multiple hidden></label>' : ''}</div>
        <p class="prog" id="imgProg"></p>
        <p class="muted small" style="margin:4px 0 10px">Kare fotoğraflar en iyi görünür; en fazla 8 tane. Fotoğraf yoksa aşağıdaki çizim kullanılır.</p>
        <label class="fld"><span>Çizim türü</span><select data-f="type">${TYPES.map(([k, t]) => `<option value="${k}"${f.type === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <div class="colors"><label>Ana renk<input type="color" data-f="c" value="${esc(f.c)}"></label><label>İkinci renk<input type="color" data-f="c2" value="${esc(f.c2)}"></label><label>Zemin<input type="color" data-f="bg" value="${esc(f.bg)}"></label></div></section>
      <section class="card"><h2>Kampanya ve etiketler</h2>
        <label class="fld"><span>Kampanya</span><select data-f="camp"><option value="">Yok</option>${Object.entries(CAMPAIGNS).map(([k, c]) => `<option value="${k}"${f.camp === k ? ' selected' : ''}>${c.label}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" data-f="free" ${f.free ? 'checked' : ''}> Kargo bedava</label>
        <label class="chk"><input type="checkbox" data-f="isNew" ${f.isNew ? 'checked' : ''}> "Yeni" etiketi göster</label></section>
      </div><div class="c2"><section class="card"><h2>Kişiselleştirme</h2>
        <div class="seg" style="--n:5">${KINDS.map(([k, t]) => `<button data-kind="${k}" class="${f.kind === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <p class="muted small" style="margin:6px 0 0">${KINDS.find(k => k[0] === f.kind)[2]}</p>
        ${cu ? `${fld('field', f.kind === 'mektup' ? 'Alıcı adı alanının başlığı' : 'İsim alanının başlığı', 'maxlength="60" placeholder="ör. Kapağa yazılacak isim"')}${fld('label', 'Örnek isim (çizimde görünür)', 'maxlength="30" placeholder="ör. Anılarımız"')}` : ''}
        ${ph ? `<div class="grid2">${fld('photos', 'En fazla fotoğraf', 'inputmode="numeric"', 'Müşteri daha azını da yükleyebilir')}${fld('minPhotos', 'En az fotoğraf', 'inputmode="numeric" placeholder="1"')}</div>
          <label class="fld"><span>Baskı ölçüsü</span><select id="size">${SIZES.map(([v, t]) => `<option value="${v}"${v === sizeVal ? ' selected' : ''}>${t}</option>`).join('')}${sizeVal && !SIZES.some(s => s[0] === sizeVal) ? `<option selected value="${sizeVal}">Özel: ${esc(num(f.print.w))}x${esc(num(f.print.h))}</option>` : ''}</select><small>Hazır ölçü seçince oran ve düzen kendiliğinden dolar; aşağıdan değiştirebilirsiniz. Baskı sekmesi fotoğrafları bu ölçüde hazırlar.</small></label>
          <div class="grid3"><label class="fld"><span>En (cm)</span><input data-pr="w" inputmode="decimal" value="${esc(num(f.print.w))}"></label><label class="fld"><span>Boy (cm)</span><input data-pr="h" inputmode="decimal" value="${esc(num(f.print.h))}"></label>
            <label class="fld"><span>Düzen</span><select data-pr="kind">${[['photo', 'Fotoğraf'], ['polaroid', 'Polaroid'], ['strip', 'Şerit'], ['sticker', 'Sticker']].map(([k, t]) => `<option value="${k}"${f.print.kind === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
          <div class="grid3"><label class="fld"><span>Oran</span><select data-f="ratio">${RATIOS.map(r => `<option${f.ratio === r ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
            <label class="fld"><span>Baskı adedi</span><input data-pr="copies" inputmode="numeric" placeholder="1" value="${esc(f.print.copies > 1 ? f.print.copies : '')}"></label>
            <label class="fld"><span>Kısa ad</span><input data-pr="label" placeholder="10x15" value="${esc(f.print.label || '')}"></label></div>
          <label class="chk"><input type="checkbox" data-f="fixed" ${f.fixed ? 'checked' : ''}> Oran sabit (yatay/dikey fotoğrafa göre dönmesin)</label>
          <div class="grid2">${fld('slot', 'Kutunun adı', 'placeholder="ör. Baskı"')}${fld('minPx', 'En az piksel', 'inputmode="numeric" placeholder="ör. 1000"', 'Fotoğrafın kısa kenarı daha küçükse müşteri uyarılır')}</div>` : ''}</section>
      <section class="card"><h2>Seçenekler <button id="addOpt">+ Seçenek grubu</button></h2>
        ${f.opts.length ? '' : '<p class="muted small" style="margin:0">Ör. Kapak Rengi veya Kâğıt Tipi (Mat / Parlak). Müşteri özelleştirmede seçer.</p>'}
        ${f.opts.map((o, gi) => `<div class="optg"><div class="row2" style="grid-template-columns:1fr auto"><input class="inp" data-ot="${gi}" placeholder="Grup adı (ör. Kâğıt Tipi)" value="${esc(o.t)}"><button class="rm" data-rmopt="${gi}" aria-label="Grubu sil">×</button></div>
          <label class="chk"><input type="checkbox" data-oc="${gi}" ${o.color ? 'checked' : ''}> Renk seçeneği</label>
          ${o.v.map((v, vi) => `<div class="optv${o.color ? ' color' : ''}"><input class="inp" data-ov="${gi}:${vi}:0" placeholder="${o.color ? 'Renk adı' : 'Değer (ör. Mat)'}" value="${esc(v[0])}">${o.color ? `<input type="color" data-ov="${gi}:${vi}:1" value="${esc(/^#[0-9a-f]{6}$/i.test(v[1]) ? v[1] : '#cccccc')}">` : `<input class="inp" data-ov="${gi}:${vi}:1" placeholder="Açıklama (isteğe bağlı)" value="${esc(v[1] || '')}">`}<button class="rm" data-rmv="${gi}:${vi}" aria-label="Sil">×</button></div>`).join('')}
          <button class="lnk" data-addv="${gi}" style="margin-top:8px">+ Değer ekle</button></div>`).join('')}</section>
      <section class="card"><h2>Set İçeriği Seçimi <button id="addPick">+ Seçim ekle</button></h2>
        ${f.picks.length ? '' : '<p class="muted small" style="margin:0">Setlerde müşteri, bir kategorideki ürünlerden belirli sayıda seçer (ör. 2 Sticker Sayfası, kategori: Sticker). Seçmediği adetleri siz karışık tamamlarsınız.</p>'}
        ${f.picks.map((g, i) => `<div class="optg"><div class="row2" style="grid-template-columns:1fr auto"><input class="inp" data-pkt="${i}" placeholder="Başlık (ör. Sticker Sayfaları)" value="${esc(g.t || '')}"><button class="rm" data-rmpk="${i}" aria-label="Sil">×</button></div>
          <div class="row2" style="grid-template-columns:1fr 90px;margin-top:8px"><select class="inp" data-pkg="${i}"><option value="">Kategori seçin</option>${CATS().filter(k => k !== 'fav').map(k => `<option value="${k}"${g.tag === k ? ' selected' : ''}>${esc(SHORTN[k] || TAGN[k] || k)}</option>`).join('')}</select><input class="inp" data-pkn="${i}" inputmode="numeric" placeholder="Adet" value="${esc(g.n || '')}"></div></div>`).join('')}</section>
      ${id !== null ? `<div class="acts"><a class="btn gray" href="#urun/kopya-${id}">Kopyasını Oluştur</a>${id >= 1000 ? '<button class="btn gray" id="delP">Ürünü Sil</button>' : ''}</div>` : ''}
      <p class="err" id="ferr"></p></div></div>
      <div class="formbar"><a class="btn gray" href="#urunler">Vazgeç</a><button class="btn" id="fsave">${id !== null ? 'Kaydet' : 'Ürünü Ekle'}</button></div>`, { tab: 'urunler', back: 'urunler', cls: 'v-form' });

    const rerender = () => { const y = scrollY; vUrun(ref); scrollTo(0, y) };
    const live = () => { const pv = $('#pv'); pv.style.setProperty('--bg-p', f.bg); pv.innerHTML = art(prevP()) };
    app.querySelectorAll('[data-f]').forEach(el => {
      const k = el.dataset.f, ev = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(ev, () => { f[k] = el.type === 'checkbox' ? el.checked : el.value; if (['type', 'c', 'c2', 'bg', 'label'].includes(k)) live() });
    });
    app.querySelectorAll('[data-pr]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => (f.print[el.dataset.pr] = el.value)));
    const size = $('#size');
    if (size) size.onchange = () => {
      if (!size.value) return;
      const [wh, kind, ratio] = size.value.split('|'), [w, h] = wh.split('x');
      Object.assign(f.print, { w: +w, h: +h, kind, label: size.selectedOptions[0].textContent }); f.ratio = ratio; f.fixed = kind !== 'photo';
      if (kind === 'strip') { f.photos = 4; f.minPhotos = 4; f.print.copies = f.print.copies || 10 }
      rerender();
    };
    app.querySelectorAll('[data-state]').forEach(b => (b.onclick = () => { F.state = b.dataset.state; rerender() }));
    app.querySelectorAll('[data-kind]').forEach(b => (b.onclick = () => { f.kind = b.dataset.kind; rerender() }));
    app.querySelectorAll('[data-tag]').forEach(b => (b.onclick = () => { const t = b.dataset.tag; f.tags = f.tags.includes(t) ? f.tags.filter(x => x !== t) : [...f.tags, t]; b.classList.toggle('on') }));
    $('#newCat').oninput = e => (F.newCat = e.target.value);
    $('#addCat').onclick = () => {
      const n = F.newCat.trim(); if (n.length < 2) return toast('Kategori adı yazın');
      if (Object.values(SHORTN).some(v => v.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr'))) return toast('Bu kategori zaten var');
      let k = slug(n).replace(/-/g, '').slice(0, 18); if (k.length < 2) k = 'kat' + (Date.now() % 1e5);
      while (k in TAGN) k = k.slice(0, 18) + Math.floor(Math.random() * 90 + 10);
      S.edit.cats[k] = n; TAGN[k] = n; SHORTN[k] = n; f.tags.push(k); F.newCat = ''; toast('Kategori eklendi; ürünle birlikte kaydedilir'); rerender();
    };
    const imgIn = $('#imgIn');
    if (imgIn) imgIn.onchange = async () => {
      const files = [...imgIn.files].slice(0, 8 - f.imgs.length), pg = $('#imgProg');
      for (let i = 0; i < files.length; i++) {
        pg.textContent = `Fotoğraf ${i + 1}/${files.length} yükleniyor…`;
        try { const b = await shrink(files[i], 1600); const r = await api('gorsel', { method: 'PUT', body: b }); f.imgs.push(r.url) } catch (e) { toast(e.message) }
      }
      rerender();
    };
    app.querySelectorAll('[data-rmimg]').forEach(b => (b.onclick = () => { f.imgs.splice(+b.dataset.rmimg, 1); rerender() }));
    app.querySelectorAll('[data-first]').forEach(b => (b.onclick = () => { const [x] = f.imgs.splice(+b.dataset.first, 1); f.imgs.unshift(x); rerender() }));
    $('#addOpt').onclick = () => { f.opts.push({ t: '', v: [['', '']] }); rerender() };
    $('#addPick').onclick = () => { f.picks.push({ t: '', tag: '', n: '' }); rerender() };
    app.querySelectorAll('[data-rmpk]').forEach(b => (b.onclick = () => { f.picks.splice(+b.dataset.rmpk, 1); rerender() }));
    app.querySelectorAll('[data-pkt]').forEach(el => (el.oninput = () => (f.picks[+el.dataset.pkt].t = el.value)));
    app.querySelectorAll('[data-pkg]').forEach(el => (el.onchange = () => (f.picks[+el.dataset.pkg].tag = el.value)));
    app.querySelectorAll('[data-pkn]').forEach(el => (el.oninput = () => (f.picks[+el.dataset.pkn].n = el.value)));
    app.querySelectorAll('[data-rmopt]').forEach(b => (b.onclick = () => { f.opts.splice(+b.dataset.rmopt, 1); rerender() }));
    app.querySelectorAll('[data-ot]').forEach(el => (el.oninput = () => (f.opts[+el.dataset.ot].t = el.value)));
    app.querySelectorAll('[data-oc]').forEach(el => (el.onchange = () => { const o = f.opts[+el.dataset.oc]; o.color = el.checked; o.v.forEach(v => (v[1] = el.checked ? (/^#/.test(v[1]) ? v[1] : '#cccccc') : '')); rerender() }));
    app.querySelectorAll('[data-ov]').forEach(el => el.addEventListener('input', () => { const [g, v, j] = el.dataset.ov.split(':').map(Number); f.opts[g].v[v][j] = el.value }));
    app.querySelectorAll('[data-rmv]').forEach(b => (b.onclick = () => { const [g, v] = b.dataset.rmv.split(':').map(Number); f.opts[g].v.splice(v, 1); rerender() }));
    app.querySelectorAll('[data-addv]').forEach(b => (b.onclick = () => { const o = f.opts[+b.dataset.addv]; o.v.push(['', o.color ? '#cccccc' : '']); rerender() }));
    const delP = $('#delP');
    if (delP) delP.onclick = async () => {
      if (!confirm('Ürün silinsin mi? Sepetinde bu ürün olan müşteriler onu satın alamaz.')) return;
      delete S.edit.np[id]; try { await saveCatalog('Ürün silindi'); S.form = null; location.hash = 'urunler' } catch (e) { toast(e.message) }
    };
    $('#fsave').onclick = async () => {
      const v = fromForm(f), err = $('#ferr');
      const problem = v.name.length < 2 ? 'Ürün adını yazın.' : !(v.price > 0) ? 'Fiyatı yazın.' : !v.tags.length ? 'En az bir kategori seçin.' : v.stock != null && !(Number.isInteger(v.stock) && v.stock >= 0 && v.stock <= 100000) ? 'Stok adedi 0 veya daha büyük bir tam sayı olmalı.'
        : ph && !(v.photos >= 1 && v.photos <= 200) ? 'En fazla fotoğraf sayısı 1 ile 200 arasında olmalı.' : ph && v.minPhotos > v.photos ? 'En az fotoğraf, en fazladan büyük olamaz.'
        : f.opts.some(o => !o.t.trim() && o.v.some(x => x[0].trim())) ? 'Seçenek grubuna ad verin.'
        : v.picks.some(g => !g.t || !g.tag || !(Number.isInteger(g.n) && g.n >= 1 && g.n <= 50)) ? 'Set içeriği seçiminde her satıra başlık, kategori ve 1-50 arası adet yazın.' : '';
      if (problem) { err.textContent = problem; err.scrollIntoView({ block: 'center' }); return }
      if (ph && !v.print && !confirm('Baskı ölçüsü seçilmedi. Baskı sekmesi bu ürünün fotoğraflarını olduğu gibi indirir. Yine de kaydedilsin mi?')) return;
      if (!v.minPhotos) delete v.minPhotos;
      if (id === null) {
        const nid = Math.max(999, ...Object.keys(S.edit.np).map(Number)) + 1;
        S.edit.np[nid] = { ...v, ...(F.state !== 'sale' ? { state: F.state } : {}) };
      } else if (isNewP(id)) { S.edit.np[id] = { ...v }; if (F.state !== 'sale') S.edit.np[id].state = F.state }
      else { const d = diffBase(BASEP(id), v); if (F.state !== 'sale') d.state = F.state; Object.keys(d).length ? (S.edit.p[id] = d) : delete S.edit.p[id] }
      const b = $('#fsave'); b.disabled = true;
      try { await saveCatalog(id === null ? 'Ürün eklendi · sitede en geç 1 dakikada görünür' : undefined); S.form = null; location.hash = 'urunler' } catch (e) { err.textContent = e.message; b.disabled = false }
    };
  }
  async function shrink(file, max) {
    const im = await loadImg(file), s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('Fotoğraf okunamadı'))), 'image/jpeg', .88));
  }

  // ---------- ayarlar ----------
  function vAyarlar() {
    const st = S.status || {}, sh = S.edit.shop, d = _SHOP0;
    const row = (t, ok, okT, noT) => `<div class="st-row"><span>${t}</span><span class="${ok ? 'ok' : 'no'}">${ok ? '✓ ' + okT : '✗ ' + noT}</span></div>`;
    const cats = Object.entries(S.edit.cats);
    const T = (k, label, ph = '', type = 'text', extra = '') => `<label class="fld"><span>${label}</span><input name="${k}" type="${type}" value="${esc(sh[k] ?? '')}" placeholder="${esc(ph)}" ${extra}></label>`;
    const tagOpts = [['', 'Bağlantı yok'], ...CATS().filter(k => k !== 'fav').map(k => [k, SHORTN[k] || TAGN[k] || k])];
    frame('Ayarlar', `
      <form class="card" id="inf"><h2>Mağaza bilgileri</h2>
        <p class="muted small" style="margin-top:0">Boş bırakılanlar sitede gösterilmez. Telefon, WhatsApp ve e-posta; menüde, sipariş sayfasında ve İletişim sayfasında görünür.</p>
        ${T('phone', 'Telefon', '0850 123 45 67', 'tel', 'maxlength="20"')}
        ${T('whatsapp', 'WhatsApp numarası', '0532 123 45 67', 'tel', 'maxlength="20"')}
        ${T('email', 'E-posta', 'destek@alanadiniz.com', 'email', 'maxlength="120"')}
        ${T('company', 'Şirket unvanı (sözleşmelerde kullanılır)', 'Ad Soyad / Şirket Ltd. Şti.', 'text', 'maxlength="160"')}
        <label class="fld"><span>Adres</span><textarea name="address" rows="2" maxlength="300">${esc(sh.address || '')}</textarea></label>
        <h3 class="sub-h">Sosyal medya (tam bağlantı)</h3>
        ${T('instagram', 'Instagram', 'https://instagram.com/kullaniciadi', 'url')}
        ${T('tiktok', 'TikTok', 'https://tiktok.com/@kullaniciadi', 'url')}
        ${T('youtube', 'YouTube', 'https://youtube.com/@kanal', 'url')}
        ${T('facebook', 'Facebook', 'https://facebook.com/sayfa', 'url')}
        ${T('x', 'X (Twitter)', 'https://x.com/kullaniciadi', 'url')}
        <h3 class="sub-h">Site metinleri</h3>
        <label class="fld"><span>Duyuru şeridi (en üstteki yeşil bant, boşsa gizlenir)</span><input name="announce" maxlength="160" value="${esc(sh.announce ?? SHOP.announce)}" placeholder="Kalın kısım · devamı"></label>
        <label class="fld"><span>Duyuruya dokununca açılacak kategori</span><select name="announceTag">${tagOpts.map(([k, n]) => `<option value="${k}"${(sh.announceTag ?? SHOP.announceTag) === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="fld"><span>Ürün sayfasındaki kargo notu ("Siparişiniz …")</span><input name="shipNote" maxlength="120" value="${esc(sh.shipNote ?? SHOP.shipNote)}"></label>
        <button class="btn wide">Kaydet</button></form>
      <section class="card"><h2>Sayfalar <a href="#sayfalar">Düzenle</a></h2><p class="small" style="margin:0">${Object.keys(S.pages).length} / ${Object.keys(PAGE_TITLES).length} sayfa yazıldı${PAGES_REQUIRED.some(k => !S.pages[k]) ? ' · <b class="bad-t">yasal sayfalar eksik</b>' : ''}. Hakkımızda, SSS, kargo, iade, KVKK ve sözleşmeler.</p></section>
      <form class="card" id="sf"><h2>Kargo ve ödeme</h2>
        <label class="fld"><span>Kargo ücreti (TL)</span><input name="shippingFee" inputmode="decimal" value="${String(sh.shippingFee ?? d.shippingFee).replace('.', ',')}"></label>
        <label class="fld"><span>Ücretsiz kargo sınırı (TL)</span><input name="freeShipping" inputmode="decimal" value="${String(sh.freeShipping ?? d.freeShipping).replace('.', ',')}"></label>
        <label class="fld"><span>Ödeme bekleme süresi (dakika)</span><input name="payTimeoutMin" inputmode="numeric" value="${sh.payTimeoutMin ?? st.timeout ?? d.payTimeoutMin}"></label>
        <p class="muted small" style="margin-top:0">Müşteri bu süre içinde Shopier'de ödeme yapmazsa sipariş "Ödenmedi" sayılır.</p>
        <button class="btn wide">Kaydet</button></form>
      <section class="card"><h2>Ana sayfa bannerları <a href="#bannerlar">Düzenle</a></h2><p class="small" style="margin:0">${curSlides().filter(x => !x.hidden).length} banner gösteriliyor${curSlides().some(x => x.hidden) ? ` · ${curSlides().filter(x => x.hidden).length} gizli` : ''}. Sırası, yazıları, renkleri, çizimleri ya da kendi banner görselleriniz buradan değiştirilir.</p></section>
      <section class="card"><h2>Eklediğiniz kategoriler</h2>
        ${cats.length ? cats.map(([k, n]) => `<div class="st-row"><span>${esc(n)} <span class="muted small">· ${allIds().filter(id => (pOf(id).tags || []).includes(k)).length} ürün</span></span><button class="lnk" data-rmcat="${k}">Sil</button></div>`).join('') : '<p class="muted small" style="margin:0">Henüz yok. Ürün eklerken ya da düzenlerken "Yeni kategori" ile ekleyebilirsiniz.</p>'}</section>
      <section class="card"><h2>Shopier bağlantısı</h2>
        ${row('Shopier anahtarı (PAT)', st.pat, 'Tanımlı', 'Tanımlı değil')}
        ${row('Ödeme bildirimi', st.webhook, 'Kurulu', 'Kurulmadı')}
        ${row('Fotoğraf deposu', st.photos, 'Bağlı', 'Bağlı değil')}
        ${row('Müşteriye e-posta (Resend)', st.mail, 'Açık', 'Kapalı')}
        <div class="acts"><button class="btn gray sm" id="test">Bağlantıyı Test Et</button><button class="btn gray sm" id="wh">Bildirimi Kur</button></div>
        <p class="muted small" style="margin:10px 0 0">Shopier anahtarı Cloudflare Pages ayarlarında gizli değişken (SHOPIER_PAT) olarak girilir, panelde yer almaz. Girildikten sonra bir kez "Bildirimi Kur"a dokunun.</p></section>
      <section class="card"><h2>Oturum</h2><button class="btn ghost wide" id="out">Çıkış Yap</button></section>`, { tab: 'ayarlar' });
    $('#sf').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target), shop = {};
      for (const [k, v] of f) { const n = dec(v); if (n === '' || Number.isNaN(n)) return toast('Tüm alanlara sayı yazın'); shop[k] = n }
      for (const k in shop) if (shop[k] === d[k] && k !== 'payTimeoutMin') delete shop[k];
      const prev = S.edit.shop; S.edit.shop = { ...Object.fromEntries(Object.entries(prev).filter(([k]) => !(k in d))), ...shop };
      try { await saveCatalog('Kaydedildi'); S.status.timeout = shop.payTimeoutMin } catch (er) { S.edit.shop = prev; toast(er.message) }
    };
    $('#inf').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target), prev = S.edit.shop, shop = Object.fromEntries(Object.entries(prev).filter(([k]) => k in d));
      for (const [k, v] of f) { const x = String(v).trim(); if (x) shop[k] = x }
      shop.announce = String(f.get('announce') || '').trim(); shop.announceTag = f.get('announceTag') || ''; // boş duyuru = şerit gizli
      S.edit.shop = shop;
      try { await saveCatalog('Kaydedildi · sitede en geç 1 dakikada görünür') } catch (er) { S.edit.shop = prev; toast(er.message) }
    };
    app.querySelectorAll('[data-rmcat]').forEach(b => (b.onclick = async () => {
      const k = b.dataset.rmcat, only = allIds().filter(id => { const t = pOf(id).tags || []; return t.length === 1 && t[0] === k });
      if (only.length) return toast(`${only.length} ürünün tek kategorisi bu; önce o ürünlere başka kategori seçin.`);
      if (!confirm(`"${S.edit.cats[k]}" kategorisi silinsin mi?`)) return;
      delete S.edit.cats[k];
      allIds().forEach(id => { const p = pOf(id); if ((p.tags || []).includes(k)) { const t = p.tags.filter(x => x !== k); isNewP(id) ? (S.edit.np[id].tags = t) : ((S.edit.p[id] ||= {}).tags = t) } });
      try { await saveCatalog('Kategori silindi'); vAyarlar() } catch (e) { toast(e.message) }
    }));
    $('#test').onclick = async () => { try { await api('shopier-test', { method: 'POST' }); toast('Shopier bağlantısı çalışıyor ✓') } catch (e) { toast(e.message) } };
    $('#wh').onclick = async () => {
      if (!confirm('Shopier ödeme bildirimi bu siteye kurulsun mu?')) return;
      try { await api('webhook-kur', { method: 'POST' }); S.status.webhook = true; toast('Bildirim kuruldu'); vAyarlar() } catch (e) { toast(e.message) }
    };
    $('#out').onclick = () => { if (confirm('Çıkış yapılsın mı?')) logout() };
  }

  // ---------- içerik ve yasal sayfalar ----------
  const FILL = { 'ŞİRKET UNVANI': 'company', ADRES: 'address', TELEFON: 'phone', 'E-POSTA': 'email' };
  const draft = k => PAGE_TEMPLATES[k].replace(/\[([^\]\n]+)\]/g, (m, n) => { const v = (S.ov.shop || {})[FILL[n]]; return v ? v : m });
  const holes = t => [...new Set(t.match(/\[[^\]\n]{2,60}\]/g) || [])];
  function vSayfalar() {
    frame('Sayfalar', `
      <p class="muted small" style="margin:0 0 12px">Bu sayfalar sitenin alt bölümünde ve ödeme adımında görünür. <b>Mesafeli Satış Sözleşmesi, Ön Bilgilendirme Formu, İade ve KVKK</b> metinleri satış yapmak için yasal olarak gereklidir. Şablonlar genel taslaktır; yayına almadan önce bir hukukçuya kontrol ettirmeniz önerilir.</p>
      <div class="plist">${Object.entries(PAGE_TITLES).map(([k, t]) => `<a class="prow" href="#sayfa/${k}"><span class="pi-doc">${ic('doc', '')}</span><span class="nm"><b>${esc(S.pages[k]?.title || t)}</b><small>${S.pages[k] ? 'Yayında · ' + dt(S.pages[k].at) : (h => h.length ? `<span class="${PAGES_REQUIRED.includes(k) ? 'bad-t' : ''}">Taslak hazır · bekleyen bilgi: ${esc(h.map(x => x.slice(1, -1).toLocaleLowerCase('tr')).join(', '))}</span>` : 'Taslak hazır · açıp yayınlayın')(holes(draft(k)))}</small></span><span class="pill ${S.pages[k] ? 's-teslim' : 's-yarim'}">${S.pages[k] ? 'Yayında' : 'Taslak'}</span></a>`).join('')}</div>`, { tab: 'ayarlar', back: 'ayarlar' });
  }
  function vSayfa(k) {
    const cur = S.pages[k], body = cur ? cur.body : draft(k);
    frame(PAGE_TITLES[k], `
      <form class="card" id="pgf">
        <label class="fld"><span>Başlık</span><input name="title" maxlength="80" value="${esc(cur?.title || PAGE_TITLES[k])}" required></label>
        <label class="fld"><span>Metin</span><textarea name="body" rows="22" class="pg-txt">${esc(body)}</textarea></label>
        <p class="muted small" style="margin-top:0">Biçim: <code>## Başlık</code>, <code>- madde</code>, <code>**kalın**</code>; boş satır yeni paragraf. Köşeli parantezli alanları (<code>[ADRES]</code> gibi) kendi bilgilerinizle değiştirin; hepsi doldurulmadan kaydedilmez.</p>
        <p class="err" id="pgh"></p>
        <div class="acts"><button class="btn">Kaydet ve Yayınla</button><button type="button" class="btn gray" id="pgv">Ön İzleme</button>${cur ? '<button type="button" class="btn ghost" id="pgd">Yayından Kaldır</button>' : ''}${cur ? '<button type="button" class="lnk" id="pgr">Şablona dön</button>' : ''}</div>
      </form>
      <section class="card doc-prev" id="pgp" hidden></section>`, { tab: 'ayarlar', back: 'sayfalar', cls: 'v-form' });
    const f = $('#pgf'), chk = () => { const h = holes(f.body.value); $('#pgh').textContent = h.length ? `Doldurulacak alanlar: ${h.join(' ')}` : ''; return h };
    chk(); f.body.oninput = chk;
    $('#pgv').onclick = () => { const p = $('#pgp'); p.hidden = false; p.innerHTML = `<h2>${esc(f.title.value)}</h2><div class="doc-txt">${mdLite(f.body.value)}</div>`; p.scrollIntoView({ behavior: 'smooth' }) };
    const put = async (b, msg) => { try { S.pages = await api('sayfalar', { method: 'PUT', body: { slug: k, ...b } }); toast(msg); location.hash = 'sayfalar' } catch (e) { toast(e.message) } };
    f.onsubmit = e => { e.preventDefault(); if (chk().length) return toast('Köşeli parantezli alanları doldurun'); put({ title: f.title.value, body: f.body.value }, 'Yayınlandı · sitede en geç 1 dakikada görünür') };
    $('#pgd') && ($('#pgd').onclick = () => confirm('Sayfa yayından kaldırılsın mı?') && put({ body: '' }, 'Yayından kaldırıldı'));
    $('#pgr') && ($('#pgr').onclick = () => { if (confirm('Metin şablonla değiştirilsin mi? (Kaydetmeden önce yayındaki metin değişmez)')) { f.body.value = draft(k); chk() } });
  }

  // ---------- ana sayfa bannerları (slider) ----------
  const curSlides = () => S.edit.slides || _SLIDES0;
  const ownSlides = () => (S.edit.slides ||= clone(_SLIDES0)); // ilk değişiklikte dosyadaki bannerların kopyası alınır
  const slidesDirty = () => JSON.stringify(S.edit.slides || null) !== JSON.stringify(S.ov.slides || null);
  const LINKS = () => [['all', 'Tüm Ürünler'], ['best', 'En Beğenilenler'], ['new', 'En Yeniler'], ['firsat', 'Fırsat Ürünleri'], ['kampanya', 'Kampanyalı Ürünler'], ['custom', 'Kişiye Özel Ürünler'], ...CATS().map(k => [k, TAGN[k] || SHORTN[k]])];
  const linkName = t => (LINKS().find(x => x[0] === t) || [t, t])[1];
  const prevBox = (s, cls = '') => { const x = { ...s }; if (x.img) { if (cls !== 'desk' && x.imgM) x.img = x.imgM; delete x.imgM } return `<div class="bprev ${cls}"><div class="hero-in"><div class="hero-track">${slideHtml(x)}</div></div></div>` }; // önizlemede görsel ekrana göre değil kutuya göre seçilir
  function fitDesk() { // masaüstü önizlemesini gerçek genişlikte (1166px) çizip kutuya sığdır
    app.querySelectorAll('.bdesk').forEach(w => { const s = w.clientWidth / 1166, p = w.firstElementChild; p.style.transform = `scale(${s})`; w.style.height = Math.ceil(p.offsetHeight * s) + 'px' });
  }
  addEventListener('resize', fitDesk);
  function vBannerlar() {
    const list = curSlides(), d = slidesDirty();
    frame('Ana Sayfa Bannerları', `
      <div class="info">Ana sayfanın en üstünde kayan bannerlar. Sırasını değiştirebilir, gizleyebilir, yazısını, rengini ve çizimlerini düzenleyebilir ya da kendi banner görselinizi yükleyebilirsiniz. Önizlemeler telefondaki görünümdür.</div>
      <a class="btn wide" href="#banner/yeni" style="margin-bottom:12px">${ic('plus')}Yeni Banner Ekle</a>
      <div class="blist">${list.map((s, i) => `<section class="card brow${s.hidden ? ' hid' : ''}">${prevBox(s)}
        <div class="bmeta"><div><b>${i + 1}. ${esc(s.t)}</b><small>${s.img ? 'Kendi görseli' : 'Yazı + çizim'} · Açılan sayfa: ${esc(linkName(s.tag))}${s.hidden ? ' · <span class="no">Gizli</span>' : ''}</small></div>
          <div class="bact"><button class="rm" data-bmv="${i}:-1" aria-label="Yukarı taşı"${i ? '' : ' disabled'}>↑</button><button class="rm" data-bmv="${i}:1" aria-label="Aşağı taşı"${i < list.length - 1 ? '' : ' disabled'}>↓</button>
          <button class="btn gray sm" data-bhide="${i}">${s.hidden ? 'Göster' : 'Gizle'}</button><a class="btn sm" href="#banner/${i}">Düzenle</a></div></div></section>`).join('') || '<p class="empty">Banner yok. Ana sayfada slider gösterilmez.</p>'}</div>
      ${S.edit.slides ? '<p class="small"><button class="lnk" id="bReset">Başlangıçtaki bannerlara dön</button></p>' : ''}
      ${d ? '<div class="savebar"><span>Bannerlarda kaydedilmemiş değişiklik var</span><button class="btn gray sm" id="bUndo">Vazgeç</button><button class="btn sm" id="bSave">Kaydet</button></div>' : ''}`, { tab: 'ayarlar', back: 'ayarlar', cls: 'v-banner' });
    const re = () => { const y = scrollY; vBannerlar(); scrollTo(0, y) };
    app.querySelectorAll('[data-bmv]').forEach(b => (b.onclick = () => { const [i, d] = b.dataset.bmv.split(':').map(Number), l = ownSlides(); [l[i], l[i + d]] = [l[i + d], l[i]]; re() }));
    app.querySelectorAll('[data-bhide]').forEach(b => (b.onclick = () => { const s = ownSlides()[+b.dataset.bhide]; s.hidden ? delete s.hidden : (s.hidden = true); re() }));
    const r = $('#bReset'); if (r) r.onclick = () => { if (confirm('Paneldeki banner değişiklikleri silinip başlangıçtaki bannerlar kullanılsın mı?')) { delete S.edit.slides; re() } };
    const u = $('#bUndo'); if (u) u.onclick = () => { S.edit.slides = S.ov.slides ? clone(S.ov.slides) : undefined; if (!S.edit.slides) delete S.edit.slides; re() };
    const sv = $('#bSave'); if (sv) sv.onclick = async () => { sv.disabled = true; try { await saveCatalog('Bannerlar kaydedildi · sitede en geç 1 dakikada görünür'); re() } catch (e) { toast(e.message); sv.disabled = false } };
  }
  const SWATCH = [['#1f5a3f', '#ffffff'], ['#0b2a3c', '#ffffff'], ['#e2453c', '#ffffff'], ['#7a1f2b', '#ffffff'], ['#fde8df', '#0b2a3c'], ['#f6efe4', '#0b2a3c'], ['#e7f3ee', '#1f5a3f'], ['#efe6fb', '#3b2470'], ['#fff4d6', '#0b2a3c'], ['#f2f2f2', '#0b2a3c']];
  function vBanner(ref) {
    const list = curSlides(), isNew = ref === 'yeni', idx = +ref;
    if (!isNew && !list[idx]) return frame('Banner', '<p class="empty">Banner bulunamadı.</p>', { tab: 'ayarlar', back: 'bannerlar' });
    if (!S.bform || S.bform.ref !== ref) {
      const s = isNew ? { kicker: '', t: '', p: '', btn: 'Hemen İncele', tag: 'all', bg: '#f6efe4', fg: '#0b2a3c', art: [{ type: 'journal', c: '#e2453c', c2: '#f2c14e', label: '' }] } : clone(list[idx]);
      s.art = [0, 1, 2].map(k => ({ type: '', c: '#e2453c', c2: '#f2c14e', label: '', ...((s.art || [])[k] || {}) }));
      const h6 = c => (/^#[0-9a-f]{3}$/i.test(c || '') ? '#' + [...c.slice(1)].map(x => x + x).join('') : c);
      s.bg = h6(s.bg); s.fg = h6(s.fg); s.art.forEach(a => { a.c = h6(a.c); a.c2 = h6(a.c2) });
      S.bform = { ref, s, mode: s.img ? 'img' : 'art' };
    }
    const F = S.bform, s = F.s, isImg = F.mode === 'img';
    const out = () => { const o = clone(s); o.art = o.art.filter(a => a.type).map(a => { const x = { type: a.type, c: a.c, c2: a.c2 }; if ((a.label || '').trim()) x.label = a.label.trim(); return x }); ['kicker', 'p', 'btn'].forEach(k => { o[k] = (o[k] || '').trim(); if (!o[k]) delete o[k] }); o.t = (o.t || '').trim(); if (!isImg) { delete o.img; delete o.imgM } if (!o.imgM) delete o.imgM; if (!o.hidden) delete o.hidden; return o };
    const fld = (k, t, attrs = '', help = '') => `<label class="fld"><span>${t}</span><input data-b="${k}" value="${esc(s[k] || '')}" ${attrs}>${help ? `<small>${help}</small>` : ''}</label>`;
    const up = (k, t, help) => `<div class="fld"><span>${t}</span><div class="bimg">${s[k] ? `<img src="${esc(s[k])}" alt=""><button class="rm" data-bimgx="${k}" aria-label="Kaldır">×</button>` : `<label>+ Görsel yükle<input type="file" accept="image/*" data-bup="${k}" hidden></label>`}</div><small>${help}</small></div>`;
    frame(isNew ? 'Yeni Banner' : 'Banneri Düzenle', `<div class="cols"><div class="c1">
      <section class="card"><h2>Önizleme</h2><span class="small muted">Telefonda</span><div id="pvM">${prevBox(out(), 'phone')}</div>
        <span class="small muted" style="display:block;margin-top:12px">Masaüstünde</span><div class="bdesk" id="pvD">${prevBox(out(), 'desk')}</div></section></div><div class="c2">
      <section class="card"><h2>Banner türü</h2>
        <div class="seg" style="--n:2">${[['art', 'Yazı + çizim'], ['img', 'Kendi görselim']].map(([k, t]) => `<button data-bmode="${k}" class="${F.mode === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <p class="muted small" style="margin:6px 0 0">${isImg ? 'Kendi tasarladığınız banner görseli gösterilir; üzerine yazı eklenmez.' : 'Yazılar ve sitenin çizimleri renkli bir zemin üzerinde gösterilir.'}</p></section>
      <section class="card"><h2>${isImg ? 'Görseller' : 'Yazılar'}</h2>
        ${isImg ? `${up('img', 'Masaüstü görseli', 'Önerilen 2360x680 (ya da 1180x340) piksel. Yazılar görselin içinde olmalı.')}${up('imgM', 'Telefon görseli (isteğe bağlı)', 'Önerilen 1000x400 piksel (5:3). Yoksa masaüstü görseli kırpılarak gösterilir.')}
          ${fld('t', 'Başlık (görselde görünmez)', 'maxlength="80"', 'Ekran okuyucular ve arama motorları için kısa bir açıklama.')}`
        : `${fld('kicker', 'Üst yazı', 'maxlength="40" placeholder="ör. Yılbaşı koleksiyonu"')}${fld('t', 'Başlık', 'maxlength="80" placeholder="ör. Yeni yılın ilk sayfası"')}
          <label class="fld"><span>Açıklama</span><textarea data-b="p" maxlength="200" rows="3" placeholder="Bir iki cümle">${esc(s.p || '')}</textarea><small>Telefonda en fazla 3 satır görünür.</small></label>${fld('btn', 'Düğme yazısı', 'maxlength="40"')}`}
        <label class="fld"><span>Dokununca açılacak sayfa</span><select data-b="tag">${LINKS().map(([k, t]) => `<option value="${k}"${s.tag === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" data-b="hidden" ${s.hidden ? 'checked' : ''}> Gizle (sitede gösterme)</label></section>
      ${isImg ? '' : `<section class="card"><h2>Renkler</h2>
        <div class="sw">${SWATCH.map(([b, f]) => `<button data-sw="${b}|${f}" style="background:${b};color:${f}" class="${s.bg === b && s.fg === f ? 'on' : ''}" aria-label="Renk">Aa</button>`).join('')}</div>
        <div class="colors" style="margin-top:10px"><label>Zemin<input type="color" data-b="bg" value="${esc(s.bg)}"></label><label>Yazı<input type="color" data-b="fg" value="${esc(s.fg)}"></label></div></section>
      <section class="card"><h2>Çizimler</h2><p class="muted small" style="margin:0 0 8px">En fazla 3 çizim; ilki büyük ve ortada durur.</p>
        ${s.art.map((a, k) => `<div class="optg"><div class="grid2"><label class="fld" style="margin:0"><span>${k + 1}. çizim</span><select data-ba="${k}:type"><option value="">Yok</option>${TYPES.map(([v, t]) => `<option value="${v}"${a.type === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="fld" style="margin:0"><span>Üstündeki yazı</span><input data-ba="${k}:label" maxlength="16" placeholder="ör. 2027" value="${esc(a.label || '')}"></label></div>
          <div class="colors" style="margin-top:8px"><label>Ana renk<input type="color" data-ba="${k}:c" value="${esc(a.c)}"></label><label>İkinci renk<input type="color" data-ba="${k}:c2" value="${esc(a.c2)}"></label></div></div>`).join('')}</section>`}
      ${isNew ? '' : '<div class="acts"><button class="btn gray" id="bDel">Banneri Sil</button></div>'}
      <p class="err" id="berr"></p></div></div>
      <div class="formbar"><a class="btn gray" href="#bannerlar">Vazgeç</a><button class="btn" id="bApply">${isNew ? 'Banneri Ekle' : 'Kaydet'}</button></div>`, { tab: 'ayarlar', back: 'bannerlar', cls: 'v-form v-bform' });
    const live = () => { $('#pvM').innerHTML = prevBox(out(), 'phone'); $('#pvD').innerHTML = prevBox(out(), 'desk'); fitDesk() };
    const re = () => { const y = scrollY; vBanner(ref); scrollTo(0, y) };
    fitDesk();
    app.querySelectorAll('[data-b]').forEach(el => el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', () => {
      const k = el.dataset.b; s[k] = el.type === 'checkbox' ? el.checked : el.value;
      if (k === 'bg' || k === 'fg') app.querySelectorAll('[data-sw]').forEach(b => b.classList.toggle('on', b.dataset.sw === `${s.bg}|${s.fg}`));
      live();
    }));
    app.querySelectorAll('[data-ba]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { const [k, f] = el.dataset.ba.split(':'); s.art[+k][f] = el.value; live() }));
    app.querySelectorAll('[data-sw]').forEach(b => (b.onclick = () => { [s.bg, s.fg] = b.dataset.sw.split('|'); re() }));
    app.querySelectorAll('[data-bmode]').forEach(b => (b.onclick = () => { F.mode = b.dataset.bmode; re() }));
    app.querySelectorAll('[data-bimgx]').forEach(b => (b.onclick = () => { delete s[b.dataset.bimgx]; re() }));
    app.querySelectorAll('[data-bup]').forEach(inp => (inp.onchange = async () => {
      const k = inp.dataset.bup, f = inp.files[0]; if (!f) return;
      toast('Görsel yükleniyor…');
      try { const r = await api('gorsel', { method: 'PUT', body: await shrink(f, k === 'img' ? 2400 : 1200) }); s[k] = r.url; re() } catch (e) { toast(e.message) }
    }));
    const del = $('#bDel');
    if (del) del.onclick = async () => {
      if (!confirm('Bu banner silinsin mi?')) return;
      ownSlides().splice(idx, 1);
      try { await saveCatalog('Banner silindi'); S.bform = null; location.hash = 'bannerlar' } catch (e) { toast(e.message) }
    };
    $('#bApply').onclick = async () => {
      const o = out(), err = $('#berr');
      const problem = o.t.length < 2 ? (isImg ? 'Görsel için kısa bir başlık yazın.' : 'Başlığı yazın.') : isImg && !o.img ? 'Masaüstü görselini yükleyin.' : '';
      if (problem) { err.textContent = problem; err.scrollIntoView({ block: 'center' }); return }
      const l = ownSlides();
      if (isNew) { if (l.length >= 8) { err.textContent = 'En fazla 8 banner eklenebilir.'; return } l.push(o) } else l[idx] = o;
      const b = $('#bApply'); b.disabled = true;
      try { await saveCatalog(isNew ? 'Banner eklendi · sitede en geç 1 dakikada görünür' : 'Banner kaydedildi · sitede en geç 1 dakikada görünür'); S.bform = null; location.hash = 'bannerlar' }
      catch (e) { if (isNew) l.pop(); err.textContent = e.message; b.disabled = false }
    };
  }

  // ---------- yönlendirme ----------
  async function route() {
    if (!S.key) {
      login();
      try { const r = await fetch('api/yonetim/durum'); if (!(r.headers.get('content-type') || '').includes('json')) login('', true) } catch { login('', true) }
      return;
    }
    if (!S.orders) { app.innerHTML = '<div class="spin"></div>'; try { await loadAll() } catch (e) { return e instanceof NoServer ? login(e.message, true) : e.message === 'Yetkisiz' ? 0 : login(e.message) } }
    const h = location.hash.slice(1) || 'ozet';
    let m;
    if (!/^banner\//.test(h)) S.bform = null;
    if (!/^urun\//.test(h) && S.form) { S.form = null; S.edit.cats = clone(S.ov.cats); applyCatalog({ ...S.ov }) } // kaydedilmeden eklenen kategoriyi geri al
    if ((m = h.match(/^siparis\/(AD-[A-Z0-9]+)$/))) vSiparis(m[1]);
    else if ((m = h.match(/^urun\/(yeni|kopya-\d+|\d+)$/))) vUrun(m[1]);
    else if (h === 'siparisler') vSiparisler();
    else if (h === 'baski') vBaski();
    else if (h === 'urunler') vUrunler();
    else if (h === 'ayarlar') vAyarlar();
    else if (h === 'bannerlar') vBannerlar();
    else if (h === 'sayfalar') vSayfalar();
    else if ((m = h.match(/^sayfa\/([a-z]+)$/)) && PAGE_TITLES[m[1]]) vSayfa(m[1]);
    else if ((m = h.match(/^banner\/(yeni|\d+)$/))) vBanner(m[1]);
    else vOzet();
    if (!/^siparis\//.test(h)) scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { S.cameIn = true; route() });
  addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = '' } });

  route();
}
