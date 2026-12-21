{
  const $ = s => document.querySelector(s);
  const { PRODUCTS: P, MENU, OCCASIONS, SECTIONS, CAMPAIGNS, SHOP } = window;
  const tl = n => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
  const low = s => String(s).toLocaleLowerCase('tr');
  const byId = id => P.find(p => p.id === +id);
  const disc = p => (p.old ? Math.round((1 - p.price / p.old) * 100) : 0);

  // Tarayıcıda saklama (sepet ve favoriler sayfa yenilense de kalır)
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
  };
  let cart = store.get('arm-cart', []).filter(l => byId(l.id));
  const favs = new Set(store.get('arm-favs', []).filter(byId));
  let listState = null;

  const heart = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-8.9-8.8C1.7 7.6 4 4.5 7.3 4.5c1.9 0 3.2 1 4.7 2.8 1.5-1.8 2.8-2.8 4.7-2.8 3.3 0 5.6 3.1 4.2 6.7C19 15.6 12 20 12 20z"/></svg>';

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---------- Ürün kartı ----------
  function card(p) {
    const d = disc(p), f = favs.has(p.id);
    return `<article class="card">
      <button class="fav${f ? ' on' : ''}" data-fav="${p.id}" aria-label="Favorilere ekle" aria-pressed="${f}">${heart}</button>
      <div class="pic" style="--bg-p:${p.bg}" data-open="${p.id}">${art(p)}
        <div class="tags">${d ? `<span class="t-disc">%${d} indirim</span>` : ''}${p.isNew ? '<span class="t-new">Yeni</span>' : ''}${p.free ? '<span class="t-ship">Kargo bedava</span>' : ''}</div>
      </div>
      <div class="body">
        ${p.camp ? `<span class="camp">${CAMPAIGNS[p.camp].label}</span>` : ''}
        <h3><a href="#" data-open="${p.id}">${esc(p.name)}</a></h3>
        <div class="rate"><span class="star">★</span> ${String(p.rating).replace('.', ',')} <span>(${p.reviews} yorum)</span></div>
        <div class="price">${p.old ? `<s>${tl(p.old)}</s>` : ''}<strong>${tl(p.price)}</strong></div>
        <button class="add" data-add="${p.id}">${p.custom || p.photo ? 'Kişiselleştir' : 'Sepete ekle'}</button>
      </div>
    </article>`;
  }

  function filterTag(tag) {
    if (tag === 'best') return [...P].sort((a, b) => b.reviews - a.reviews).slice(0, 10);
    if (tag === 'new') return P.filter(p => p.isNew);
    if (tag === 'all') return [...P];
    if (tag === 'firsat') return P.filter(p => disc(p) >= 15 || p.camp);
    if (tag === 'fav') return P.filter(p => favs.has(p.id));
    return P.filter(p => p.tags.includes(tag));
  }

  // ---------- Menü ----------
  $('#menu').innerHTML = MENU.map((m, i) => m.cols
    ? `<li><button aria-expanded="false" data-mi="${i}">${m.t}<span class="chev">▼</span></button>
        <div class="mega">${m.cols.map(c => `<div><h4>${c.h}</h4>${c.items.map(([t, tag]) => `<button data-tag="${tag}" data-title="${t} hediyeler">${t}</button>`).join('')}</div>`).join('')}
        <p class="help">Yardım mı lazım? Bizi arayın: ${SHOP.phone} · WhatsApp: ${SHOP.whatsapp}</p></div></li>`
    : `<li class="${m.tag === 'yilbasi' || m.tag === 'firsat' ? 'hot' : ''}"><button data-tag="${m.tag}" data-title="${m.t}">${m.t}</button></li>`
  ).join('');

  // ---------- Kampanya slaytları ----------
  const slides = [
    { h: 'Yılbaşına isim yazılı hediyeler', p: 'Kar küresinden kupaya, sevdiklerinizin adını taşıyan hediyeler 1–3 iş gününde kargoda.', btn: 'Yılbaşı hediyelerini gör', tag: 'yilbasi', sb: '#8e1240', sc: '#fff', light: true,
      items: [[byId(1), 150, 20, 230], [byId(18), 20, 120, 170], [byId(8), 330, 140, 150]] },
    { h: 'Sevgiliye fotoğraflı sürprizler', p: 'Ortak fotoğrafınızla hazırlanan puzzle, yastık ve gazete hediyeleriyle unutulmaz bir an yaratın.', btn: 'Sevgiliye hediyeler', tag: 'sevgili', sb: '#ffd6e3', sc: '#3b0c27',
      items: [[byId(15), 140, 30, 220], [byId(10), 20, 110, 170], [byId(11), 320, 120, 170]] },
    { h: 'Fırsat ürünlerinde %25\'e varan indirim', p: '5 al 4 öde ve ikinci ürüne %30 indirim kampanyaları sepette otomatik uygulanır.', btn: 'Fırsatları keşfet', tag: 'firsat', sb: '#ffc93c', sc: '#3b0c27',
      items: [[byId(4), 160, 30, 220], [byId(2), 20, 120, 170], [byId(6), 320, 130, 170]] }
  ];
  $('#slides').innerHTML = slides.map((s, i) => `<div class="slide" style="--sb:${s.sb};--sc:${s.sc}" aria-roledescription="slayt" aria-label="${i + 1} / ${slides.length}">
      <div class="wrap slide-in">
        <div><h2>${s.h}</h2><p>${s.p}</p><button class="cta${s.light ? ' light' : ''}" data-tag="${s.tag}" data-title="${s.btn}">${s.btn} ›</button></div>
        <svg class="art" viewBox="0 0 500 320" aria-hidden="true">
          <circle cx="250" cy="170" r="150" fill="#ffffff22"/>
          ${s.light ? [[40, 40], [460, 60], [420, 280], [90, 290], [250, 20], [480, 200]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff8"/>`).join('') : ''}
          ${s.items.map(([p, x, y, w]) => `<circle cx="${x + w / 2}" cy="${y + w / 2}" r="${w * 0.42}" fill="${p.bg}"/>${art(p, undefined, `x="${x}" y="${y}" width="${w}" height="${w}"`)}`).join('')}
        </svg>
      </div></div>`).join('');
  $('#dots').innerHTML = slides.map((_, i) => `<button aria-label="${i + 1}. slayt" data-dot="${i}"></button>`).join('');
  const sl = $('#slides');
  const cur = () => Math.round(sl.scrollLeft / sl.clientWidth);
  const go = i => sl.scrollTo({ left: ((i + slides.length) % slides.length) * sl.clientWidth, behavior: 'smooth' });
  const markDot = () => document.querySelectorAll('#dots button').forEach((b, i) => b.setAttribute('aria-current', i === cur()));
  sl.addEventListener('scroll', () => requestAnimationFrame(markDot), { passive: true });
  $('#heroPrev').onclick = () => go(cur() - 1);
  $('#heroNext').onclick = () => go(cur() + 1);
  markDot();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let paused = false;
    sl.parentElement.addEventListener('pointerenter', () => (paused = true));
    sl.parentElement.addEventListener('pointerleave', () => (paused = false));
    setInterval(() => !paused && !document.hidden && $('#list').hidden && go(cur() + 1), 6500);
  }

  // ---------- Özel gün kutucukları ----------
  $('#occ').innerHTML = OCCASIONS.map(o => `<button data-tag="${o.tag}" data-title="${o.t} hediyeleri"><span class="ic" style="--b:${o.bg}">${art(o.p, '')}</span>${o.t}</button>`).join('');

  // ---------- Ana sayfa rafları ----------
  function renderHome() {
    $('#sections').innerHTML = SECTIONS.map(s => s.promo
      ? `<div class="wrap promos">
          <div class="promo" style="--pb:#3b0c27;--pc:#fff"><div><h3>Sevgiliye hediye</h3><p>Fotoğraflı ve isimli sürprizlerle kalbini kazanın.</p><button class="cta" data-tag="sevgili" data-title="Sevgiliye hediye">Hemen incele</button></div>${art(byId(11), '')}</div>
          <div class="promo" style="--pb:#fff1e6;--pc:#3b0c27"><div><h3>Doğum günü hediyeleri</h3><p>Yaşına, zevkine ve bütçenize uygun fikirler.</p><button class="cta" data-tag="dogumgunu" data-title="Doğum günü hediyeleri">Keşfet</button></div>${art(byId(18))}</div>
        </div>`
      : `<section class="wrap shelf">
          <div class="shelf-head"><h2>${s.t}</h2><button class="all" data-tag="${s.tag}" data-title="${s.t}">Tümünü gör ›</button>
          <div class="arrows"><button data-scroll="-1" aria-label="Geri">‹</button><button data-scroll="1" aria-label="İleri">›</button></div></div>
          <div class="row">${filterTag(s.tag).map(card).join('')}</div>
        </section>`
    ).join('');
  }

  // ---------- Liste (kategori, arama, favoriler) ----------
  function showList(title, items) {
    listState = { title, items };
    $('#home').hidden = true;
    $('#list').hidden = false;
    $('#listTitle').textContent = title;
    renderList();
    closeNav();
    scrollTo({ top: 0 });
  }
  function renderList() {
    const it = [...listState.items], s = $('#sort').value;
    if (s === 'asc') it.sort((a, b) => a.price - b.price);
    if (s === 'desc') it.sort((a, b) => b.price - a.price);
    if (s === 'rev') it.sort((a, b) => b.reviews - a.reviews);
    if (s === 'disc') it.sort((a, b) => disc(b) - disc(a));
    $('#listCount').textContent = `${it.length} ürün`;
    $('#listGrid').innerHTML = it.length ? it.map(card).join('') : '<p class="empty">Burada henüz ürün yok. Menüden başka bir kategoriye göz atabilirsiniz.</p>';
  }
  function showHome() {
    $('#list').hidden = true;
    $('#home').hidden = false;
    listState = null;
    renderHome();
    scrollTo({ top: 0 });
  }
  $('#sort').addEventListener('change', () => listState && renderList());
  $('#back').onclick = showHome;
  document.querySelectorAll('.logo').forEach(l => l.addEventListener('click', e => { e.preventDefault(); showHome() }));
  $('#search').addEventListener('submit', e => {
    e.preventDefault();
    const q = low($('#q').value.trim());
    if (!q) return;
    const words = q.split(/\s+/);
    const hits = P.filter(p => { const hay = low(p.name + ' ' + p.tags.join(' ') + ' ' + p.desc); return words.every(w => hay.includes(w)) });
    showList(`“${$('#q').value.trim()}” için sonuçlar`, hits);
  });
  $('#favBtn').onclick = () => showList('Favorilerim', filterTag('fav'));

  // ---------- Mobil menü ----------
  const nav = $('#nav');
  function closeNav() { nav.classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); document.querySelectorAll('.menu li.x').forEach(li => li.classList.remove('x')); document.activeElement?.blur?.() }
  $('#menuBtn').onclick = () => { const o = nav.classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o) };

  // ---------- Sepet ----------
  const save = () => { store.set('arm-cart', cart); store.set('arm-favs', [...favs]) };
  function totals() {
    let sub = 0, saving = 0;
    const lines = cart.map(l => {
      const p = byId(l.id), gross = p.price * l.qty, off = p.camp ? CAMPAIGNS[p.camp].calc(l.qty, p.price) : 0;
      sub += gross; saving += off;
      return { ...l, p, gross, off };
    });
    const net = sub - saving;
    const free = net >= SHOP.freeShipping || lines.some(l => l.p.free);
    const ship = cart.length && !free ? SHOP.shippingFee : 0;
    return { lines, sub, saving, net, ship, free, total: net + ship };
  }
  function renderCart() {
    const t = totals();
    const n = cart.reduce((a, l) => a + l.qty, 0);
    $('#cartCount').textContent = n || '';
    $('#favCount').textContent = favs.size || '';
    if (!cart.length) {
      $('#ship').innerHTML = `${tl(SHOP.freeShipping)} üzeri siparişlerde kargo bedava.`;
      $('#lines').innerHTML = '<div class="cart-empty"><p>Sepetiniz şu an boş.</p><button class="cta" data-tag="best" data-title="En beğenilenler" data-close>Çok satanlara göz at</button></div>';
      $('#sum').innerHTML = '';
      return;
    }
    const left = SHOP.freeShipping - t.net;
    $('#ship').innerHTML = t.free ? 'Tebrikler, kargonuz bedava!' : `Ücretsiz kargo için <b>${tl(left)}</b> daha ekleyin.`;
    $('#ship').innerHTML += `<div class="bar"><i style="width:${t.free ? 100 : Math.min(100, (t.net / SHOP.freeShipping) * 100)}%"></i></div>`;
    $('#lines').innerHTML = t.lines.map((l, i) => `<div class="line">
        <div class="thumb" style="--bg-p:${l.p.bg}">${art(l.p, l.name || undefined)}</div>
        <div><h4>${esc(l.p.name)}</h4>
          ${l.name ? `<div class="note">Yazı: ${esc(l.name)}</div>` : ''}
          ${l.file ? `<div class="note">Fotoğraf: ${esc(l.file)}</div>` : ''}
          <div class="ctl"><span class="qty"><button data-q="${i}" data-d="-1" aria-label="Azalt">−</button><span>${l.qty}</span><button data-q="${i}" data-d="1" aria-label="Artır">+</button></span>
          <span class="lp">${tl(l.gross - l.off)}</span></div>
          ${l.off ? `<div class="save">${CAMPAIGNS[l.p.camp].label}: −${tl(l.off)}</div>` : l.p.camp ? `<div class="save">${CAMPAIGNS[l.p.camp].label} kampanyalı</div>` : ''}
          <button class="rm" data-rm="${i}">Kaldır</button>
        </div></div>`).join('');
    $('#sum').innerHTML = `<div><span>Ara toplam</span><span>${tl(t.sub)}</span></div>
      ${t.saving ? `<div><span>Kampanya indirimi</span><span>−${tl(t.saving)}</span></div>` : ''}
      <div><span>Kargo</span><span>${t.ship ? tl(t.ship) : 'Bedava'}</span></div>
      <div><span>Hediye paketi</span><span>Bedava</span></div>
      <div class="tot"><span>Toplam</span><span>${tl(t.total)}</span></div>
      <button class="cta" id="checkout">Siparişi tamamla</button>
      <span class="info" id="checkInfo" hidden>Bu bir site taslağıdır: ödeme altyapısı (ör. iyzico veya PayTR) bağlandığında bu düğme ödeme sayfasına gider.</span>`;
  }
  function addToCart(id, qty = 1, name = '', file = '') {
    const ex = cart.find(l => l.id === id && (l.name || '') === name && (l.file || '') === file);
    if (ex) ex.qty += qty; else cart.push({ id, qty, name, file });
    save(); renderCart();
    toast(`${byId(id).name} sepete eklendi`);
  }
  const drawer = $('#drawer'), shade = $('#shade');
  function openCart() { renderCart(); drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); shade.hidden = false; $('#closeCart').focus() }
  function closeCart() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); shade.hidden = true }
  $('#cartBtn').onclick = openCart;
  $('#closeCart').onclick = closeCart;
  shade.onclick = closeCart;
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeCart(); closeNav() } });

  // ---------- Ürün detayı (isim yazma, fotoğraf yükleme) ----------
  const pd = $('#pd');
  let photoUrl = '';
  function openProduct(p) {
    const d = disc(p);
    pd.innerHTML = `<button class="pd-close" id="pdClose" aria-label="Kapat">✕</button>
      <div class="pd-in">
        <div class="pd-pic" style="--bg-p:${p.bg}"><div id="pdArt">${art(p)}</div><img class="pd-photo" id="pdPhoto" alt="Yüklenen fotoğraf" hidden></div>
        <div class="pd-info">
          ${p.camp ? `<span class="camp">${CAMPAIGNS[p.camp].label}</span>` : ''}
          <h2>${esc(p.name)}</h2>
          <div class="rate"><span class="star">★★★★★</span> ${String(p.rating).replace('.', ',')} · ${p.reviews} yorum</div>
          <div class="price">${p.old ? `<s>${tl(p.old)}</s>` : ''}<strong>${tl(p.price)}</strong>${d ? `<span class="camp">%${d} indirim</span>` : ''}</div>
          <p class="desc">${esc(p.desc)}</p>
          ${p.custom ? `<div class="field"><label for="pdName">Ürüne yazılacak isim veya mesaj</label><input type="text" id="pdName" maxlength="20" placeholder="Örn. ${esc(p.label || 'Ayşe')}"><small>En fazla 20 karakter. Yazdıkça önizlemede görürsünüz.</small></div>` : ''}
          ${p.photo ? `<div class="field"><label>Fotoğrafınız</label><label class="upload" for="pdFile"><span id="pdFileName">Fotoğraf seç (JPG veya PNG)</span><input type="file" id="pdFile" accept="image/*"></label></div>` : ''}
          <div class="buy"><span class="qty"><button id="pdMinus" aria-label="Azalt">−</button><span id="pdQty">1</span><button id="pdPlus" aria-label="Artır">+</button></span>
          <button class="cta" id="pdAdd">Sepete ekle</button></div>
          <small class="muted">${p.free ? 'Bu üründe kargo bedava.' : `${tl(SHOP.freeShipping)} üzeri siparişlerde kargo bedava.`} Ücretsiz hediye paketiyle gönderilir.</small>
        </div>
      </div>`;
    let qty = 1, fileName = '';
    if (photoUrl) URL.revokeObjectURL(photoUrl), (photoUrl = '');
    const nameIn = pd.querySelector('#pdName');
    nameIn?.addEventListener('input', () => { pd.querySelector('#pdArt').innerHTML = art(p, nameIn.value || undefined) });
    pd.querySelector('#pdFile')?.addEventListener('change', e => {
      const f = e.target.files[0];
      if (!f) return;
      fileName = f.name;
      pd.querySelector('#pdFileName').textContent = f.name;
      photoUrl = URL.createObjectURL(f);
      const img = pd.querySelector('#pdPhoto');
      img.src = photoUrl; img.hidden = false;
    });
    pd.querySelector('#pdMinus').onclick = () => { qty = Math.max(1, qty - 1); pd.querySelector('#pdQty').textContent = qty };
    pd.querySelector('#pdPlus').onclick = () => { qty = Math.min(99, qty + 1); pd.querySelector('#pdQty').textContent = qty };
    pd.querySelector('#pdClose').onclick = () => pd.close();
    pd.querySelector('#pdAdd').onclick = () => {
      if (p.photo && !fileName && !p.custom) { toast('Lütfen önce bir fotoğraf seçin'); return }
      addToCart(p.id, qty, nameIn?.value.trim() || '', fileName);
      pd.close();
    };
    pd.showModal();
  }
  pd.addEventListener('click', e => { if (e.target === pd) pd.close() });

  // ---------- Tüm tıklamalar ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-fav],[data-open],[data-add],[data-tag],[data-scroll],[data-dot],[data-q],[data-rm],[data-mi],#checkout');
    if (!el) return;
    const ds = el.dataset;
    if (ds.fav) {
      const id = +ds.fav, on = !favs.has(id);
      on ? favs.add(id) : favs.delete(id);
      save(); renderCart();
      document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) });
      toast(on ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
      if (listState?.title === 'Favorilerim') showList('Favorilerim', filterTag('fav'));
    } else if (ds.open) { e.preventDefault(); openProduct(byId(ds.open)) }
    else if (ds.add) { const p = byId(ds.add); p.custom || p.photo ? openProduct(p) : addToCart(p.id) }
    else if (ds.tag) { e.preventDefault(); if ('close' in ds) closeCart(); showList(ds.title, filterTag(ds.tag)) }
    else if (ds.scroll) { const r = el.closest('.shelf').querySelector('.row'); r.scrollBy({ left: +ds.scroll * r.clientWidth * 0.8, behavior: 'smooth' }) }
    else if (ds.dot) go(+ds.dot);
    else if (ds.q) { const l = cart[+ds.q]; l.qty += +ds.d; if (l.qty < 1) cart.splice(+ds.q, 1); save(); renderCart() }
    else if (ds.rm) { cart.splice(+ds.rm, 1); save(); renderCart() }
    else if (ds.mi) { if (matchMedia('(max-width: 900px)').matches) { const li = el.parentElement, o = li.classList.toggle('x'); el.setAttribute('aria-expanded', o) } }
    else if (el.id === 'checkout') $('#checkInfo').hidden = false;
  });

  $('#news').addEventListener('submit', e => { e.preventDefault(); toast('Teşekkürler! (Taslak: e-posta henüz bir yere kaydedilmiyor)'); e.target.reset() });
  $('#contact').innerHTML = `Telefon: ${SHOP.phone}<br>WhatsApp: ${SHOP.whatsapp}<br>E-posta: ${SHOP.email}<br>Hafta içi 09:00–18:00`;

  renderHome();
  renderCart();
}
