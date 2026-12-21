{
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const { PRODUCTS: P, MENU, OCCASIONS, SECTIONS, CAMPAIGNS, SHOP, TAGN, MAIN_CATS, REELS } = window;
  const tl = n => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
  const low = s => String(s).toLocaleLowerCase('tr');
  const byId = id => P.find(p => p.id === +id);
  const disc = p => (p.old ? Math.round((1 - p.price / p.old) * 100) : 0);
  const catOf = p => MAIN_CATS.find(c => p.tags.includes(c)) || p.tags[0];
  const needsCustom = p => p.custom || p.photo;

  // ---------- Tarayıcıda saklama ----------
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
  };
  let cart = store.get('arm-cart', []).filter(l => byId(l.id));
  const favs = new Set(store.get('arm-favs', []).filter(byId));
  const save = () => { store.set('arm-cart', cart); store.set('arm-favs', [...favs]) };

  // ---------- Simgeler ----------
  const heart = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-8.9-8.8C1.7 7.6 4 4.5 7.3 4.5c1.9 0 3.2 1 4.7 2.8 1.5-1.8 2.8-2.8 4.7-2.8 3.3 0 5.6 3.1 4.2 6.7C19 15.6 12 20 12 20z"/></svg>';
  const arr = '<svg class="arr" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
  const cartIco = '<svg viewBox="0 0 24 24"><path d="M2 4h3l2.4 11h11.2L21 7H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></svg>';
  const stars = r => `<span class="stars" aria-label="${r} puan">${'★'.repeat(Math.round(r))}</span>`;
  const sparkle = `<svg class="bgd" viewBox="0 0 260 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[[30, 40, 'g'], [220, 50, 'r'], [40, 210, 'r'], [228, 200, 'g'], [130, 22, 'd'], [18, 130, 'd'], [244, 128, 'd'], [120, 240, 'd']].map(([x, y, k]) => k === 'd' ? `<circle cx="${x}" cy="${y}" r="1.6" fill="#c9b8a8"/>` : `<path d="M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="${k === 'g' ? '#e2b04a' : '#e9736a'}"/>`).join('')}</svg>`;

  function toast(msg, action) {
    const t = $('#toast');
    t.innerHTML = esc(msg) + (action ? ` <a href="#sepet" style="text-decoration:underline;margin-left:8px;font-weight:600">${action}</a>` : '');
    t.classList.add('show');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.classList.remove('show'), 3200);
  }

  // ---------- Ürün kartı ----------
  function card(p, withBtn) {
    const d = disc(p), f = favs.has(p.id);
    return `<article class="card">
      <button class="fav${f ? ' on' : ''}" data-fav="${p.id}" aria-label="Favorilere ekle" aria-pressed="${f}">${heart}</button>
      <a class="pic" style="--bg-p:${p.bg}" href="#urun-${p.id}" aria-label="${esc(p.name)}">${art(p)}
        <span class="badges">${p.isNew ? '<span>YENİ</span>' : ''}${p.free ? '<span class="b-ship">Kargo Bedava</span>' : ''}</span>
      </a>
      <div class="body">
        <div class="rate">${stars(p.rating)} (${p.reviews})</div>
        <h3><a href="#urun-${p.id}">${esc(p.name)}</a></h3>
        ${p.camp ? `<span class="cpill">${CAMPAIGNS[p.camp].label}</span>` : ''}
        <div class="price">${d ? `<span class="disc">%${d}<small>indirim</small></span>` : ''}<div>${p.old ? `<s>${tl(p.old)}</s>` : ''}<strong>${tl(p.price)}</strong></div></div>
        ${withBtn ? (needsCustom(p) ? `<button class="add" data-custom="${p.id}">Kişiselleştir</button>` : `<button class="add" data-add="${p.id}">${cartIco}Sepete Ekle</button>`) : ''}
      </div>
    </article>`;
  }

  function filterTag(tag) {
    if (tag === 'best') return [...P].sort((a, b) => b.reviews - a.reviews);
    if (tag === 'new') return P.filter(p => p.isNew);
    if (tag === 'all') return [...P];
    if (tag === 'custom') return P.filter(p => p.custom).sort((a, b) => b.rating - a.rating);
    if (tag === 'firsat') return P.filter(p => disc(p) >= 15).sort((a, b) => disc(b) - disc(a));
    if (tag === 'kampanya') return P.filter(p => p.camp || p.free);
    if (tag === 'fav') return P.filter(p => favs.has(p.id));
    return P.filter(p => p.tags.includes(tag));
  }

  // ---------- Bilgisayar menüsü: solda başlıklar, sağda üzerine gelinen başlığın alt seçenekleri ----------
  const link = ([t, tag]) => `<button data-tag="${tag}" data-title="${esc(t)}">${esc(t)}</button>`;
  $('#menu').innerHTML = MENU.map((m, i) => m.items
    ? `<li><button aria-haspopup="true" data-top="${i}">${m.t}</button>
        <div class="mega"><ul class="mcol">${m.items.map((it, j) => `<li>${Array.isArray(it) ? link(it) : `<button data-grp="${i}-${j}">${esc(it.t)}${arr}</button>`}</li>`).join('')}</ul><div class="msub"></div></div></li>`
    : `<li><button data-tag="${m.tag}" data-title="${m.t}">${m.t}</button></li>`
  ).join('');
  const showSub = (btn, html) => {
    const mega = btn.closest('.mega');
    mega.querySelectorAll('.mcol button').forEach(b => b.classList.toggle('on', b === btn && !!html));
    mega.querySelector('.msub').innerHTML = html;
  };
  $('#menu').addEventListener('mouseover', e => {
    const b = e.target.closest('.mcol button');
    if (!b) return;
    if (b.dataset.grp) { const [i, j] = b.dataset.grp.split('-'); showSub(b, MENU[i].items[j].items.map(link).join('')) }
    else showSub(b, '');
  });
  $('#menu').addEventListener('focusin', e => { const b = e.target.closest('[data-grp]'); if (b) b.dispatchEvent(new Event('mouseover', { bubbles: true })) });
  $('#menu').addEventListener('mouseleave', () => $$('.msub').forEach(m => (m.innerHTML = '')));

  // ---------- Telefon menüsü: soldan açılan panel ----------
  const sub = items => `<ul>${items.map(x => `<li>${link(x)}</li>`).join('')}</ul>`;
  $('#macc').innerHTML = MENU.map(m => m.items
    ? `<li><button data-acc aria-expanded="false">${m.t}${arr}</button><ul class="msubl">${m.items.map(it => Array.isArray(it) ? `<li>${link(it)}</li>` : `<li><button data-acc aria-expanded="false">${esc(it.t)}${arr}</button>${sub(it.items)}</li>`).join('')}</ul></li>`
    : `<li class="${m.tag === 'yilbasi' ? 'hot' : ''}"><button data-tag="${m.tag}" data-title="${m.t}">${m.t}</button></li>`
  ).join('');
  $('#mhelp').innerHTML = `<h5>YARDIM</h5>
    <a href="#"><span class="ci"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></span><span><b>Bizi Arayın</b>${SHOP.phone}</span></a>
    <a href="#"><span class="ci"><svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-1.5-1-2-2l1-1-1-2z"/></svg></span><span><b>WhatsApp'tan yazın</b>${SHOP.whatsapp}</span></a>
    <a href="#"><span class="ci"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span><span><b>E-posta Gönderin</b>${SHOP.email}</span></a>`;
  const mnav = $('#mnav'), shade = $('#shade');
  function openNav() { mnav.classList.add('open'); mnav.setAttribute('aria-hidden', 'false'); shade.hidden = false; $('#menuBtn').setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; $('#mnavClose').focus() }
  function closeNav() { mnav.classList.remove('open'); mnav.setAttribute('aria-hidden', 'true'); shade.hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); document.body.style.overflow = '' }
  $('#menuBtn').onclick = openNav;
  $('#mnavClose').onclick = closeNav;
  shade.onclick = closeNav;

  // ---------- Arama önerileri ----------
  const q = $('#q'), sugg = $('#sugg');
  const hl = (t, w) => { const i = w ? low(t).indexOf(w) : -1; return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + w.length)) + '</mark>' + esc(t.slice(i + w.length)) };
  function search(text) {
    const words = low(text.trim()).split(/\s+/).filter(Boolean);
    return P.filter(p => { const hay = low(p.name + ' ' + p.tags.map(t => TAGN[t] || t).join(' ') + ' ' + p.desc); return words.every(w => hay.includes(w)) });
  }
  function renderSugg() {
    const v = q.value.trim(), w = low(v), typed = v.length >= 2;
    const hits = typed ? search(v) : [...P].sort((a, b) => b.reviews - a.reviews);
    const cats = typed
      ? [...new Set([...Object.keys(TAGN).filter(k => low(TAGN[k]).includes(w) && filterTag(k).length && !['best', 'new', 'custom', 'fav'].includes(k)), ...hits.map(catOf)])].slice(0, 6)
      : ['yilbasi', 'sevgili', 'kupa', 'foto', 'dogumgunu'];
    const pills = typed ? '' : '<div class="sg-pills"><button class="pill" data-tag="firsat" data-title="Fırsat Ürünleri">Fırsat Ürünleri</button><button class="pill" data-tag="kampanya" data-title="Kampanyalı Ürünler">Kampanyalı Ürünler</button></div>';
    const pop = typed ? '' : `<div class="sg-pop"><h5>Popüler Aramalar</h5>${POPULAR_SEARCHES.map(t => `<button type="button" data-sq="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
    sugg.innerHTML = `<div class="sg-cats"><h5>${typed ? 'Kategoriler' : 'Popüler Kategoriler'}</h5>${pills}${cats.length ? cats.map(c => `<button data-tag="${c}" data-title="${TAGN[c]}">${hl(TAGN[c], w)}</button>`).join('') : '<p class="sg-none">Kategori bulunamadı</p>'}${pop}</div>
      <div class="sg-prods"><h5>${typed ? 'Popüler Ürünler' : 'Size Özel Seçtiklerimiz'}</h5>${hits.length ? `<div class="sg-grid">${hits.slice(0, 10).map(p => `<a class="sg-item" href="#urun-${p.id}"><span class="th" style="--bg-p:${p.bg}">${art(p)}</span><div><small>${TAGN[catOf(p)]}</small><b>${esc(p.name)}</b><span>${tl(p.price)}${p.old ? `<s>${tl(p.old)}</s>` : ''}</span></div></a>`).join('')}</div>` : `<p class="sg-none">"${esc(v)}" için ürün bulunamadı.</p>`}</div>`;
    sugg.hidden = false;
  }
  q.addEventListener('focus', () => { renderSugg(); openMS() });
  // Telefonda arama, orijinaldeki gibi tam ekran açılır
  const small = matchMedia('(max-width: 900px)');
  function openMS() { if (small.matches) document.body.classList.add('msearch', 'noscroll') }
  function closeMS() {
    if (!document.body.classList.contains('msearch')) return;
    document.body.classList.remove('msearch');
    if (!$('#lside').classList.contains('open')) document.body.classList.remove('noscroll');
    sugg.hidden = true; q.blur();
  }
  $('#sCancel').onclick = closeMS;
  sugg.addEventListener('click', e => { const b = e.target.closest('[data-sq]'); if (b) { q.value = b.dataset.sq; renderSugg(); q.focus() } });
  q.addEventListener('input', renderSugg);
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#search')) sugg.hidden = true });
  let lastResult = null;
  $('#search').addEventListener('submit', e => {
    e.preventDefault();
    const v = q.value.trim();
    if (!v) return;
    q.blur(); closeMS();
    lastResult = { title: `“${v}” için arama sonuçları`, items: search(v) };
    go('arama');
  });

  // ---------- Ana sayfa ----------
  $('#tiles').innerHTML = OCCASIONS.map(o => `<button class="tile" data-tag="${o.tag}" data-title="${o.t} Hediyeleri"><span class="ill">${sparkle}${art(o.p, '')}</span><span>${o.t}</span></button>`).join('');
  const shown = {};
  const secHead = (t, tag, arrows) => `<div class="sec-head"><h2>${t}</h2>${tag ? `<button class="all" data-tag="${tag}" data-title="${t}">Tümü</button>` : ''}${arrows ? '<div class="arrows"><button data-scroll="-1" aria-label="Geri">‹</button><button data-scroll="1" aria-label="İleri">›</button></div>' : ''}</div>`;
  function renderHome() {
    $('#sections').innerHTML = SECTIONS.map((s, i) => {
      if (s.kind === 'banner') {
        return `<div class="wrap hr-wrap"><hr class="hr"></div><section class="banner" data-k="${s.key}"><div class="wrap banner-in">
          <div class="banner-txt"><h2>${s.t}</h2><p>${s.p}</p><button class="btn" data-tag="${s.tag}" data-title="${s.t}">${s.btn}</button></div>
          <div class="card-img">${bannerArt(s.key)}</div></div></section><div class="wrap hr-wrap"><hr class="hr"></div>`;
      }
      if (s.kind === 'reels') {
        return `<section class="wrap sec">${secHead(s.t, '', true)}<div class="row reels-row">${REELS.map((r, k) => { const p = byId(r.id); return `<button class="reel" data-reel="${k}" aria-label="Videoyu oynat: ${esc(r.text)}">${reelPoster(p)}<span class="play"></span><span class="cap">${esc(r.text)}</span></button>` }).join('')}</div></section>`;
      }
      const all = filterTag(s.tag);
      if (s.kind === 'row') return `<section class="wrap sec">${secHead(s.t, s.tag, true)}<div class="row">${all.map(p => card(p, s.buttons)).join('')}</div></section>`;
      const n = shown[i] || s.limit;
      return `<section class="wrap sec">${secHead(s.t, s.tag)}<div class="grid">${all.slice(0, n).map(p => card(p)).join('')}</div>${all.length > n ? `<button class="more" data-more="${i}">Daha Fazla Göster</button>` : ''}</section>`;
    }).join('');
  }

  // ---------- Liste sayfası ----------
  let listItems = [], listSort = 'rec', curTag = '';
  const checked = new Set();
  const matchOpt = (p, v) => v === '@custom' ? p.custom : v[0] === '$' ? (([a, b]) => p.price >= a && p.price < b)(v.slice(1).split('-').map(Number)) : p.tags.includes(v);
  function renderList(title, items, note = '', tag = '') {
    listItems = items; curTag = tag; listSort = 'rec'; checked.clear();
    $('#crumb').textContent = title;
    $('#listTitle').textContent = title;
    $('#listNote').textContent = note;
    $('#listNote').hidden = !note;
    // Bu listedeki ürünlerde en sık geçen diğer kategoriler: alt kategoriler ve kategori kartları
    const cnt = {};
    items.forEach(p => p.tags.forEach(t => { if (t !== tag && SHORTN[t]) cnt[t] = (cnt[t] || 0) + 1 }));
    const rel = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
    const used = new Set();
    $('#catSlider').innerHTML = rel.slice(0, 10).map(t => { const p = P.find(x => x.tags.includes(t) && !used.has(x.id)) || items.find(x => x.tags.includes(t)); used.add(p.id);
      return `<button class="ccard" data-tag="${t}" data-title="${esc(TAGN[t])}"><span class="ill" style="--bg-p:${p.bg}">${art(p, '')}</span><span class="ct">${SHORTN[t]}</span></button>` }).join('');
    $('#catSlider').hidden = !rel.length;
    $('#subList').innerHTML = rel.slice(0, 8).map(t => `<li><button data-tag="${t}" data-title="${esc(TAGN[t])}">${TAGN[t]}</button></li>`).join('');
    $('#subcats').hidden = !rel.length;
    $('[data-lf=cats]').hidden = !rel.length;
    $('#filters').innerHTML = FILTERS.map(g => { const o = g.opts.filter(([v]) => items.some(p => matchOpt(p, v)));
      return o.length ? `<div class="fgroup"><h5>${g.t}</h5>${o.map(([v, l]) => `<label class="cbox"><input type="checkbox" value="${v}"><span></span>${l}</label>`).join('')}</div>` : '' }).join('');
    drawList();
  }
  function drawList() {
    // Aynı gruptaki seçimlerden biri, farklı gruplardan hepsi tutmalı
    const groups = FILTERS.map(g => g.opts.map(o => o[0]).filter(v => checked.has(v))).filter(g => g.length);
    const it = listItems.filter(p => groups.every(g => g.some(v => matchOpt(p, v))));
    const s = listSort;
    if (s === 'asc') it.sort((a, b) => a.price - b.price);
    if (s === 'desc') it.sort((a, b) => b.price - a.price);
    if (s === 'rev') it.sort((a, b) => b.reviews - a.reviews);
    if (s === 'new') it.sort((a, b) => (b.isNew - a.isNew) || b.id - a.id);
    $$('#lorder button').forEach(b => b.setAttribute('aria-selected', b.dataset.sort === s));
    $('#listCount').textContent = `(${it.length} Ürün)`;
    $('.fbtn[data-lf=filter]').classList.toggle('on', checked.size > 0);
    $('#listGrid').innerHTML = it.length ? it.map(p => card(p)).join('') : '<p class="empty">Seçtiğiniz filtrelere uygun ürün bulunamadı.</p>';
  }
  $('#lorder').addEventListener('click', e => { const b = e.target.closest('[data-sort]'); if (b) { listSort = b.dataset.sort; drawList() } });
  $('#filters').addEventListener('change', e => { const v = e.target.value; e.target.checked ? checked.add(v) : checked.delete(v); if (!lsideOpen()) drawList() });
  const lside = $('#lside');
  const lsideOpen = () => lside.classList.contains('open');
  function openSide(mode) {
    lside.dataset.mode = mode; $('#lsTitle').textContent = mode === 'cats' ? 'Alt Kategoriler' : 'Filtrele';
    lside.classList.add('open'); document.body.classList.add('noscroll');
  }
  function closeSide() { lside.classList.remove('open'); document.body.classList.remove('noscroll') }
  $$('[data-lf]').forEach(b => b.onclick = () => openSide(b.dataset.lf));
  $('#lsClose').onclick = closeSide;
  $('#lsReset').onclick = () => { checked.clear(); $$('#filters input').forEach(i => (i.checked = false)); drawList() };
  $('#lsApply').onclick = () => { drawList(); if (lsideOpen()) { closeSide(); $('#lorder').scrollIntoView({ block: 'start' }) } };
  $('#back').onclick = () => go('');

  // ---------- Ürün sayfası ----------
  let galIdx = 0, pdpProduct = null;
  function variants(p) {
    const tints = [p.bg, '#f3efe9', '#ffffff', '#eef1f4', p.bg];
    const labels = [undefined, undefined, '', undefined, p.label ? p.label.split(' ')[0] : ''];
    return tints.map((bg, i) => ({ bg, label: labels[i], c: i === 3 && p.c2 ? p.c2 : p.c, c2: i === 3 ? p.c : p.c2 }));
  }
  function distribution(n, r) {
    const s5 = Math.min(.95, Math.max(.3, (r - 3.9) / 1.1)), rest = 1 - s5;
    const c = [s5, rest * .6, rest * .28, rest * .08].map(x => Math.round(x * n));
    return [...c, Math.max(0, n - c.reduce((a, b) => a + b, 0))];
  }
  function renderPdp(p) {
    const d = disc(p), cat = catOf(p), f = favs.has(p.id), vs = variants(p);
    const rel = [p, ...P.filter(x => x !== p && x.type === p.type)].slice(0, 4);
    const also = P.filter(x => !x.tags.includes(cat) && x.tags.some(t => p.tags.includes(t))).slice(0, 8);
    const similar = [...P.filter(x => x !== p && x.tags.includes(cat)), ...P.filter(x => x !== p && !x.tags.includes(cat) && x.type === p.type)].slice(0, 8);
    const dist = distribution(p.reviews, p.rating), max = Math.max(...dist);
    $('#pdp').innerHTML = `
      <nav class="crumbs" aria-label="Sayfa yolu"><button data-home>Armağanım</button>›<button data-tag="${cat}" data-title="${TAGN[cat]}">${TAGN[cat]}</button>›<span>${esc(p.name)}</span></nav>
      <div class="pdp-top">
        <div class="gal">
          <div class="gal-main" id="galMain" style="--bg-p:${p.bg}">${art(p)}
            <button class="fav${f ? ' on' : ''}" data-fav="${p.id}" aria-label="Favorilere ekle" aria-pressed="${f}">${heart}</button>
            <button class="nav-b prev" data-gal="-1" aria-label="Önceki görsel"><svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button>
            <button class="nav-b next" data-gal="1" aria-label="Sonraki görsel"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button>
          </div>
          <div class="thumbs">${vs.map((v, i) => `<button class="${i ? '' : 'on'}" data-thumb="${i}" style="--bg-p:${v.bg}" aria-label="${i + 1}. görsel">${art({ ...p, c: v.c, c2: v.c2 }, v.label)}</button>`).join('')}</div>
          <div class="chips">${p.tags.map(t => `<button data-tag="${t}" data-title="${TAGN[t]}">${TAGN[t].replace(/ Hediyeleri?$| Hediye$/, '')}</button>`).join('')}</div>
        </div>
        <div>
          <div class="pbox">
            <div class="rate">${stars(p.rating)} (${p.reviews})</div>
            <h1>${esc(p.name)}</h1>
            ${rel.length > 1 ? `<button class="rel-head" id="relHead" aria-expanded="true">İlgili Ürünler <svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg></button>
            <div id="relBody">
              <div class="rel-cat"><svg viewBox="0 0 48 48"><rect x="6" y="10" width="28" height="24" rx="3"/><rect x="13" y="16" width="28" height="24" rx="3" fill="#fff"/><path d="m33 36 3 3 6-6"/></svg><button data-tag="${cat}" data-title="${TAGN[cat]}">${TAGN[cat]} Ürünleri</button><button data-tag="${cat}" data-title="${TAGN[cat]}">Tümünü Gör</button></div>
              ${rel.map(x => `<a class="rel-row${x === p ? ' cur' : ''}" href="#urun-${x.id}"><span class="th" style="--bg-p:${x.bg}">${art(x)}</span><span class="nm"><span class="rate">${stars(x.rating)} (${x.reviews})</span><b>${esc(x.name)}</b></span><span class="pr">${x.old ? `<s>${tl(x.old)}</s>` : ''}<strong>${tl(x.price)}</strong></span></a>`).join('')}
            </div>` : ''}
            <div class="shipbox"><svg viewBox="0 0 34 24"><path d="M12 4h12v12H12zM24 8h5l3 4v4h-8"/><circle cx="16" cy="18" r="2"/><circle cx="28" cy="18" r="2"/><path d="M2 8h7M4 12h5M6 16h4"/></svg><span><b>Şimdi</b> sipariş verirseniz <em>en geç yarın</em> kargoya verilecektir.</span></div>
            <div class="buyrow">
              <div class="price">${d ? `<span class="disc">%${d}<small>indirim</small></span>` : ''}<div>${p.old ? `<s>${tl(p.old)}</s>` : ''}<strong>${tl(p.price)}</strong></div></div>
              ${needsCustom(p) ? `<button class="btn" data-custom="${p.id}">${cartIco}Özelleştir<span class="hide-m">&nbsp;&amp; Sepete Ekle</span></button>` : `<button class="btn" data-add="${p.id}">${cartIco}Sepete Ekle</button>`}
            </div>
          </div>
          <div class="pbox pinfo-txt">
            <p style="margin-top:0"><b>Ürün Kodu:</b> AR-${String(p.id).padStart(5, '0')}</p>
            <b>Satın Almadan Önce Bilmeniz Gerekenler:</b>
            <ul><li>${esc(p.desc)}</li>
              ${p.custom ? '<li>Yazdığınız isim veya mesaj, siparişten önce ürün görselinde önizlenir.</li>' : ''}
              ${p.photo ? '<li>Fotoğrafınızı JPG veya PNG olarak yükleyebilirsiniz; net ve aydınlık fotoğraflar en iyi sonucu verir.</li>' : ''}
              <li>Siparişiniz 1–3 iş günü içinde hazırlanıp kargoya verilir.</li>
              <li>Özenle <b>hediye paketi</b> yapılarak gönderilir.</li></ul>
          </div>
        </div>
      </div>
      ${also.length ? `<section class="sec">${secHead('Yanına Bunlar da Yakışır', '', true)}<div class="row">${also.map(x => card(x, true)).join('')}</div></section>` : ''}
      ${similar.length ? `<section class="sec">${secHead('Benzer Ürünler', '', true)}<div class="row">${similar.map(x => card(x, true)).join('')}</div></section>` : ''}
      <div class="tabs">
        <div class="tab-btns" role="tablist"><button role="tab" aria-selected="true" data-tab="0">Yorumlar(${p.reviews})</button><button role="tab" aria-selected="false" data-tab="1">Ürün Açıklaması</button></div>
        <div class="tab-p" id="tab0"><div class="rv">
          <div class="rv-sum"><b>${p.reviews}</b> Değerlendirmede:<div class="big">★★★★★</div><b>${String(p.rating).replace('.', ',')}</b> Puan</div>
          <div class="rv-bars">${dist.map((c, i) => `<div><span>${5 - i}★</span><i style="--w:${max ? (c / max) * 100 : 0}%"></i><span>${c}</span></div>`).join('')}</div>
          <p class="rv-txt">Müşteri yorumları, siparişler teslim edildikçe burada görünecek.</p>
        </div></div>
        <div class="tab-p pinfo-txt" id="tab1" hidden><p style="margin-top:0">${esc(p.desc)}</p><ul><li>Kişiye özel olarak üretilir.</li><li>Ücretsiz hediye paketiyle gönderilir.</li><li>${tl(SHOP.freeShipping)} üzeri siparişlerde kargo ücretsizdir.</li></ul></div>
      </div>`;
    galIdx = 0;
    pdpProduct = p;
    $('#relHead')?.addEventListener('click', e => { const o = e.currentTarget.getAttribute('aria-expanded') === 'true'; e.currentTarget.setAttribute('aria-expanded', !o); $('#relBody').hidden = o });
  }
  function setGal(i) {
    const p = pdpProduct, vs = variants(p);
    galIdx = (i + vs.length) % vs.length;
    const v = vs[galIdx], g = $('#galMain');
    g.style.setProperty('--bg-p', v.bg);
    g.querySelector('svg').outerHTML = art({ ...p, c: v.c, c2: v.c2 }, v.label);
    $$('.thumbs button').forEach((b, k) => b.classList.toggle('on', k === galIdx));
  }

  // ---------- Özelleştirme penceresi ----------
  const pd = $('#pd');
  let photoUrl = '';
  function openCustom(p) {
    pd.innerHTML = `<button class="pd-close" id="pdClose" aria-label="Kapat">✕</button>
      <div class="pd-in">
        <div class="pd-pic" style="--bg-p:${p.bg}"><div id="pdArt">${art(p)}</div><img class="pd-photo" id="pdPhoto" alt="Yüklenen fotoğraf" hidden></div>
        <div class="pd-info">
          <h2>Ürünü Özelleştir</h2>
          <p class="desc">${esc(p.name)} · <b style="color:var(--ink)">${tl(p.price)}</b></p>
          ${p.custom ? `<div class="field"><label for="pdName">Ürüne yazılacak isim veya mesaj</label><input type="text" id="pdName" maxlength="20" placeholder="Örn. ${esc(p.label || 'Ayşe')}"><small>En fazla 20 karakter. Yazdıkça önizlemede görürsünüz.</small></div>` : ''}
          ${p.photo ? `<div class="field"><label>Fotoğrafınız</label><label class="upload" for="pdFile"><span id="pdFileName">Fotoğraf seç (JPG veya PNG)</span><input type="file" id="pdFile" accept="image/*"></label></div>` : ''}
          <div class="buy"><span class="qty"><button id="pdMinus" aria-label="Azalt">−</button><span id="pdQty">1</span><button id="pdPlus" aria-label="Artır">+</button></span>
          <button class="btn" id="pdAdd">Sepete Ekle</button></div>
          <small class="muted">${p.free ? 'Bu üründe kargo bedava.' : `${tl(SHOP.freeShipping)} üzeri siparişlerde kargo bedava.`} Ücretsiz hediye paketiyle gönderilir.</small>
        </div>
      </div>`;
    let qty = 1, fileName = '';
    if (photoUrl) { URL.revokeObjectURL(photoUrl); photoUrl = '' }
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
      if (p.photo && !p.custom && !fileName) { toast('Lütfen önce bir fotoğraf seçin'); return }
      if (p.custom && !p.photo && !nameIn.value.trim()) { toast('Lütfen ürüne yazılacak ismi girin'); nameIn.focus(); return }
      addToCart(p.id, qty, nameIn?.value.trim() || '', fileName, true);
      pd.close();
      go('sepet');
    };
    pd.showModal();
  }
  pd.addEventListener('click', e => { if (e.target === pd) pd.close() });

  // ---------- Keşfet video penceresi ----------
  const rvDlg = $('#rvDlg');
  let rvIdx = 0, rvTimer = 0, rvStart = 0, rvMuted = true;
  const ico = { x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6"/></svg>', on: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 0 1 0 8M19.5 5.5a9 9 0 0 1 0 13"/></svg>', l: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>', r: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>' };
  function openReel(k) {
    rvIdx = (k + REELS.length) % REELS.length;
    const r = REELS[rvIdx], p = byId(r.id);
    cancelAnimationFrame(rvTimer);
    rvDlg.innerHTML = `<div class="rv-stage" id="rvStage">
      <button class="rv-nav rv-prev" data-rv="-1" aria-label="Önceki video">${ico.l}</button>
      <div class="rv-box">
        ${r.video ? `<video src="${esc(r.video)}" playsinline autoplay ${rvMuted ? 'muted' : ''}></video>` : reelPoster(p)}
        <button class="rv-x" id="rvX" aria-label="Kapat">${ico.x}</button>
        <button class="rv-snd" id="rvSnd" aria-label="${rvMuted ? 'Sesi aç' : 'Sesi kapat'}">${rvMuted ? ico.off : ico.on}</button>
        <p class="rv-cap">${esc(r.text)}</p>
        <a class="rv-prod" href="#urun-${p.id}" style="--bg-p:${p.bg}" aria-label="${esc(p.name)}">${art(p)}</a>
        ${r.video ? '' : '<span class="rv-note">Örnek görünüm: buraya kendi videonuz gelecek</span>'}
        <div class="rv-bar"><i id="rvBar"></i></div>
      </div>
      <button class="rv-nav rv-next" data-rv="1" aria-label="Sonraki video">${ico.r}</button>
    </div>`;
    if (!rvDlg.open) rvDlg.showModal();
    const v = rvDlg.querySelector('video'), bar = $('#rvBar');
    $('#rvX').onclick = closeReel;
    $('#rvSnd').onclick = () => { rvMuted = !rvMuted; if (v) v.muted = rvMuted; else toast('Bu örnekte henüz video yok'); $('#rvSnd').innerHTML = rvMuted ? ico.off : ico.on };
    rvDlg.querySelector('.rv-prod').onclick = closeReel;
    if (v) {
      v.addEventListener('timeupdate', () => { bar.style.width = (v.currentTime / v.duration) * 100 + '%' });
      v.addEventListener('ended', () => openReel(rvIdx + 1));
      v.play().catch(() => {});
    } else {
      rvStart = performance.now();
      const tick = t => { const f = Math.min(1, (t - rvStart) / 8000); bar.style.width = f * 100 + '%'; if (f < 1) rvTimer = requestAnimationFrame(tick); else openReel(rvIdx + 1) };
      rvTimer = requestAnimationFrame(tick);
    }
  }
  function closeReel() { cancelAnimationFrame(rvTimer); rvDlg.querySelector('video')?.pause(); if (rvDlg.open) rvDlg.close(); rvDlg.innerHTML = '' }
  rvDlg.addEventListener('close', () => { cancelAnimationFrame(rvTimer); rvDlg.innerHTML = '' });
  rvDlg.addEventListener('click', e => { if (e.target.id === 'rvStage') closeReel() });
  rvDlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') openReel(rvIdx - 1); if (e.key === 'ArrowRight') openReel(rvIdx + 1) });

  // ---------- Sepet ----------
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
  function renderCounts() {
    $('#cartCount').textContent = cart.reduce((a, l) => a + l.qty, 0) || '';
    $('#favCount').textContent = favs.size || '';
  }
  function renderCart() {
    renderCounts();
    if (!cart.length) {
      $('#cartPage').innerHTML = `<div class="cart-empty"><h1>Sepetinizde ürün bulunmamaktadır.</h1><p>Bir şeyler satın almak için ürün kategorilerimize göz atabilirsiniz.</p><button class="btn" data-home>Alışverişe Devam Et</button></div>`;
      return;
    }
    const t = totals(), n = cart.reduce((a, l) => a + l.qty, 0);
    $('#cartPage').innerHTML = `<div class="cart-grid">
      <div><h1>Sepetim (${n} Ürün)</h1>
        <div class="shipline">${t.free ? 'Tebrikler, kargonuz bedava!' : `Ücretsiz kargo için <b>${tl(SHOP.freeShipping - t.net)}</b> daha ekleyin.`}<div class="bar"><i style="width:${t.free ? 100 : Math.min(100, (t.net / SHOP.freeShipping) * 100)}%"></i></div></div>
        ${t.lines.map((l, i) => `<div class="line">
          <a class="thumb" href="#urun-${l.p.id}" style="--bg-p:${l.p.bg}">${art(l.p, l.name || undefined)}</a>
          <div><h4>${esc(l.p.name)}</h4>
            ${l.name ? `<div class="lnote">Yazı: ${esc(l.name)}</div>` : ''}
            ${l.file ? `<div class="lnote">Fotoğraf: ${esc(l.file)}</div>` : ''}
            ${l.off ? `<div class="save">${CAMPAIGNS[l.p.camp].label}: −${tl(l.off)}</div>` : l.p.camp ? `<div class="save">${CAMPAIGNS[l.p.camp].label} kampanyalı</div>` : ''}
          </div>
          <div class="right"><span class="qty"><button data-q="${i}" data-d="-1" aria-label="Azalt">−</button><span>${l.qty}</span><button data-q="${i}" data-d="1" aria-label="Artır">+</button></span>
            <span class="lp">${tl(l.gross - l.off)}</span><button class="rm" data-rm="${i}">Sil</button></div>
        </div>`).join('')}
      </div>
      <aside class="sum"><h3>Sipariş Özeti</h3>
        <div><span>Ara toplam</span><span>${tl(t.sub)}</span></div>
        ${t.saving ? `<div><span>Kampanya indirimi</span><span>−${tl(t.saving)}</span></div>` : ''}
        <div><span>Kargo</span><span>${t.ship ? tl(t.ship) : 'Bedava'}</span></div>
        <div><span>Hediye paketi</span><span>Bedava</span></div>
        <div class="tot"><span>Toplam</span><span>${tl(t.total)}</span></div>
        <button class="btn" id="checkout">Siparişi Tamamla</button>
        <span class="info" id="checkInfo" hidden>Bu bir site taslağıdır: ödeme altyapısı (ör. iyzico veya PayTR) bağlandığında bu düğme ödeme sayfasına gider.</span>
        <button class="keep" data-home>Alışverişe Devam Et</button>
      </aside></div>`;
  }
  function addToCart(id, qty = 1, name = '', file = '', quiet) {
    const ex = cart.find(l => l.id === id && (l.name || '') === name && (l.file || '') === file);
    if (ex) ex.qty += qty; else cart.push({ id, qty, name, file });
    save(); renderCounts();
    if (!quiet) toast(`${byId(id).name} sepete eklendi.`, 'Sepete git');
  }

  // ---------- Sayfa geçişleri (adres çubuğundaki #) ----------
  const titles = {};
  function go(h) { if (location.hash.slice(1) === h) route(); else location.hash = h }
  function show(view) {
    ['home', 'list', 'pdp', 'cartPage'].forEach(v => ($('#' + v).hidden = v !== view));
    document.body.classList.toggle('checkout', view === 'cartPage');
    document.body.classList.toggle('pdp-view', view === 'pdp');
    closeNav(); closeSide(); closeMS(); sugg.hidden = true;
    if (pd.open) pd.close();
    if (rvDlg.open) closeReel();
    scrollTo({ top: 0 });
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    let m;
    if (h === 'sepet') { renderCart(); show('cartPage') }
    else if ((m = h.match(/^urun-(\d+)$/)) && byId(m[1])) { renderPdp(byId(m[1])); show('pdp') }
    else if ((m = h.match(/^k-([a-z]+)$/)) && TAGN[m[1]]) { renderList(titles[m[1]] || TAGN[m[1]], filterTag(m[1]), '', m[1]); show('list') }
    else if (h === 'arama' && lastResult) { renderList(lastResult.title, lastResult.items, lastResult.note); show('list') }
    else { renderHome(); show('home') }
  }
  addEventListener('hashchange', route);

  // ---------- Tıklamalar ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-reel],[data-rv],[data-home],[data-more],[data-fav],[data-custom],[data-add],[data-tag],[data-scroll],[data-q],[data-rm],[data-acc],[data-gal],[data-thumb],[data-tab],#checkout,.logo,.help-link,.sg-item');
    if (!el) return;
    const ds = el.dataset;
    if (el.classList.contains('sg-item')) { sugg.hidden = true; q.blur(); return }
    if (ds.reel) { openReel(+ds.reel); return }
    if (ds.rv) { openReel(rvIdx + +ds.rv); return }
    if ('home' in ds || el.classList.contains('logo')) { e.preventDefault(); go('') }
    else if (el.classList.contains('help-link')) { e.preventDefault(); $('#yardim').scrollIntoView({ behavior: 'smooth' }) }
    else if (ds.more) { const i = +ds.more; shown[i] = (shown[i] || SECTIONS[i].limit) + 8; const y = scrollY; renderHome(); scrollTo({ top: y }) }
    else if (ds.fav) {
      const id = +ds.fav, on = !favs.has(id);
      on ? favs.add(id) : favs.delete(id);
      save(); renderCounts();
      $$(`[data-fav="${id}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) });
      toast(on ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
    }
    else if (ds.custom) openCustom(byId(ds.custom));
    else if (ds.add) addToCart(+ds.add);
    else if (ds.tag) { e.preventDefault(); titles[ds.tag] = ds.title; go('k-' + ds.tag) }
    else if (ds.scroll) { const r = el.closest('.sec').querySelector('.row'); r.scrollBy({ left: +ds.scroll * r.clientWidth * 0.8, behavior: 'smooth' }) }
    else if (ds.q) { const l = cart[+ds.q]; l.qty += +ds.d; if (l.qty < 1) cart.splice(+ds.q, 1); save(); renderCart() }
    else if (ds.rm) { cart.splice(+ds.rm, 1); save(); renderCart() }
    else if ('acc' in ds) { const li = el.parentElement, o = li.classList.toggle('open'); el.setAttribute('aria-expanded', o) }
    else if (ds.gal) setGal(galIdx + +ds.gal);
    else if (ds.thumb) setGal(+ds.thumb);
    else if (ds.tab) { $$('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === el)); $('#tab0').hidden = ds.tab !== '0'; $('#tab1').hidden = ds.tab !== '1' }
    else if (el.id === 'checkout') $('#checkInfo').hidden = false;
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeNav(); closeMS(); sugg.hidden = true } });
  $('#favBtn').onclick = () => { titles.fav = 'Favorilerim'; go('k-fav') };
  $('#cartBtn').onclick = () => go('sepet');
  $('#userBtn').onclick = () => toast('Üye girişi, site bir sunucuya bağlandığında eklenecek');
  $$('.facc').forEach(b => b.addEventListener('click', () => { if (!matchMedia('(max-width: 900px)').matches) return; const o = b.closest('.fcol').classList.toggle('open'); b.setAttribute('aria-expanded', o) }));
  $('#footCats').innerHTML = [['Yıldönümü Hediyeleri', 'yildonumu'], ['Sevgiliye Hediye', 'sevgili'], ['Doğum Günü Hediyeleri', 'dogumgunu'], ['Kadına Hediye', 'kadin'], ['Erkeğe Hediye', 'erkek'], ['Arkadaşa Hediye', 'arkadas'], ['Hediye Kutusu', 'kutu'], ['Yılbaşı Hediyeleri', 'yilbasi']].map(([t, g]) => `<a href="#k-${g}" data-tag="${g}" data-title="${t}">${t}</a>`).join('');

  renderCounts();
  route();
}
