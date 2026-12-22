{
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const { PRODUCTS: P, MENU, OCCASIONS, SECTIONS, CAMPAIGNS, SHOP, TAGN, MAIN_CATS, REELS, PAGE_TITLES } = window;
  // Keşfet bölümünde yalnızca videosu eklenmiş olanlar gösterilir (videosu olmayan yoksa bölüm gizlenir)
  for (let i = REELS.length; i--;) if (!REELS[i].video) REELS.splice(i, 1);
  // En Beğenilenler: aynı kategoriden ürünler art arda gelmesin; kategoriler sırayla dönülür (satış sırası korunur).
  // Önce panelden eklenen gerçek ürünler, sonra örnekler, en sonda tükenenler.
  const mixed = list => {
    const rr = arr => { const g = new Map(); arr.forEach(p => { const k = p.tags[0]; g.has(k) || g.set(k, []); g.get(k).push(p) });
      const qs = [...g.values()], out = []; for (let i = 0; out.length < arr.length; i++) qs.forEach(q => q[i] && out.push(q[i])); return out };
    const ok = list.filter(p => !p.out);
    return [...rr(ok.filter(p => p.id >= 1000)), ...rr(ok.filter(p => p.id < 1000)), ...list.filter(p => p.out)];
  };
  const bySold = (a, b) => (a.out - b.out) || (b.sold || 0) - (a.sold || 0) || (b.id >= 1000) - (a.id >= 1000); // ödenen siparişlerden sayılan satış adedi; eşitse panelden eklenen ürünler önce, sonra js/data.js sırası
  const telHref = t => 'tel:' + String(t).replace(/[^\d+]/g, '');
  const waHref = t => { let d = String(t).replace(/\D/g, ''); if (d[0] === '0') d = '9' + d; else if (d.length === 10) d = '90' + d; return 'https://wa.me/' + d };
  const tl = n => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
  const low = s => String(s).toLocaleLowerCase('tr');
  const byId = id => P.find(p => p.id === +id);
  const disc = p => (p.old ? Math.round((1 - p.price / p.old) * 100) : 0);
  const catOf = p => MAIN_CATS.find(c => p.tags.includes(c)) || p.tags[0];
  const needsCustom = p => !!(p.custom || p.photo || p.letter || p.opts?.length || p.picks?.length);
  // set içeriği seçimi → [[başlık, açıklama]]; sepet satırı ({başlık: {id: adet}}) ya da sunucudaki sipariş satırı
  const pickTxt = l => {
    if (!l.picks) return [];
    const one = (items, rest) => `${items.map(x => x.name + (x.qty > 1 ? ' ×' + x.qty : '')).join(', ')}${rest ? (items.length ? ' + ' : '') + rest + ' adet karışık' : ''}`;
    if (Array.isArray(l.picks)) return l.picks.map(g => [g.t, one(g.items, g.rest)]);
    return (byId(l.id)?.picks || []).map(g => {
      const items = Object.entries(l.picks[g.t] || {}).filter(([, q]) => q > 0).map(([id, qty]) => ({ name: byId(+id)?.name || 'Ürün', qty }));
      return [g.t, one(items, g.n - items.reduce((a, x) => a + x.qty, 0))];
    });
  };

  // ---------- Tarayıcıda saklama ----------
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
  };
  let cart = store.get('arm-cart', []).filter(l => byId(l.id)).map(l => ({ ...l, key: l.key || Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }));
  const favs = new Set(store.get('arm-favs', []).filter(byId));
  const save = () => { store.set('arm-cart', cart); store.set('arm-favs', [...favs]) };

  // ---------- Simgeler ----------
  const heart = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-8.9-8.8C1.7 7.6 4 4.5 7.3 4.5c1.9 0 3.2 1 4.7 2.8 1.5-1.8 2.8-2.8 4.7-2.8 3.3 0 5.6 3.1 4.2 6.7C19 15.6 12 20 12 20z"/></svg>';
  const arr = '<svg class="arr" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
  const cartIco = '<svg viewBox="0 0 24 24"><path d="M2 4h3l2.4 11h11.2L21 7H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></svg>';
  const stars = r => `<span class="stars" aria-label="${r} puan">${'★'.repeat(Math.round(r))}</span>`;
  const sparkle = `<svg class="bgd" viewBox="0 0 260 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[[30, 40, 'g'], [220, 50, 'r'], [40, 210, 'r'], [228, 200, 'g'], [130, 22, 'd'], [18, 130, 'd'], [244, 128, 'd'], [120, 240, 'd']].map(([x, y, k]) => k === 'd' ? `<circle cx="${x}" cy="${y}" r="1.6" fill="#c9b8a8"/>` : `<path d="M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="${k === 'g' ? '#e2b04a' : '#e9736a'}"/>`).join('')}</svg>`;

  function toast(msg, action, href = '#sepet') {
    const t = $('#toast');
    t.innerHTML = esc(msg) + (action ? ` <a href="${href}" style="text-decoration:underline;margin-left:8px;font-weight:600">${action}</a>` : '');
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
        <span class="badges">${p.out ? '<span class="b-out">TÜKENDİ</span>' : ''}${p.isNew ? '<span>YENİ</span>' : ''}${p.free ? '<span class="b-ship">Kargo Bedava</span>' : ''}</span>
      </a>
      <div class="body">
        <div class="rate">${p.reviews ? `${stars(p.rating)} (${p.reviews})` : '&nbsp;'}</div>
        <h3><a href="#urun-${p.id}">${esc(p.name)}</a></h3>
        ${p.camp ? `<span class="cpill">${CAMPAIGNS[p.camp].label}</span>` : ''}
        <div class="price">${d ? `<span class="disc">%${d}<small>indirim</small></span>` : ''}<div>${p.old ? `<s>${tl(p.old)}</s>` : ''}<strong>${tl(p.price)}</strong></div></div>
        ${withBtn ? (p.out ? '<button class="add sold" disabled>Tükendi</button>' : needsCustom(p) ? `<button class="add" data-custom="${p.id}">Kişiselleştir</button>` : `<button class="add" data-add="${p.id}">${cartIco}Sepete Ekle</button>`) : ''}
      </div>
    </article>`;
  }

  function filterTag(tag) {
    if (tag === 'best') return mixed([...P].sort(bySold));
    if (tag === 'new') return P.filter(p => p.isNew);
    if (tag === 'all') return [...P];
    if (tag === 'custom') return P.filter(p => p.custom).sort(bySold);
    if (tag === 'firsat') return P.filter(p => disc(p) >= 15).sort((a, b) => disc(b) - disc(a));
    if (tag === 'kampanya') return P.filter(p => p.camp || p.free);
    if (tag === 'fav') return P.filter(p => favs.has(p.id));
    return P.filter(p => p.tags.includes(tag));
  }

  // ürünü olmayan kategoriler menüde, ana sayfada ve altbilgide gösterilmez
  const has = tag => !tag || filterTag(tag).length > 0;
  const prune = items => items.map(it => Array.isArray(it) ? (has(it[1]) ? it : null) : it.items ? ((x => x.length ? { ...it, items: x } : null)(prune(it.items))) : (has(it.tag) ? it : null)).filter(Boolean);
  MENU.splice(0, MENU.length, ...prune(MENU));
  for (let i = OCCASIONS.length; i--;) if (!has(OCCASIONS[i].tag)) OCCASIONS.splice(i, 1);
  for (let i = SECTIONS.length; i--;) if (SECTIONS[i].tag && !has(SECTIONS[i].tag)) SECTIONS.splice(i, 1);
  if (window.SLIDES) for (let i = SLIDES.length; i--;) if (SLIDES[i].tag && !has(SLIDES[i].tag)) SLIDES.splice(i, 1);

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
    : `<li class="${m.hot ? 'hot' : ''}"><button data-tag="${m.tag}" data-title="${m.t}">${m.t}</button></li>`
  ).join('');
  const IC = {
    tel: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-1.5-1-2-2l1-1-1-2z"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>'
  };
  const contacts = () => [
    SHOP.phone && [telHref(SHOP.phone), IC.tel, 'Bizi Arayın', SHOP.phone],
    SHOP.whatsapp && [waHref(SHOP.whatsapp), IC.wa, "WhatsApp'tan yazın", SHOP.whatsapp],
    SHOP.email && ['mailto:' + SHOP.email, IC.mail, 'E-posta Gönderin', SHOP.email]
  ].filter(Boolean);
  const contactHtml = () => contacts().map(([h, i, t, v]) => `<a href="${esc(h)}"${h.startsWith('https') ? ' target="_blank" rel="noopener"' : ''}><span class="ci">${i}</span><span><b>${t}</b>${esc(v)}</span></a>`).join('');
  $('#mhelp').innerHTML = contacts().length ? `<h5>YARDIM</h5>${contactHtml()}` : '';
  // Duyuru şeridi (panel > Ayarlar)
  { const a = $('#announce'), [b, ...r] = SHOP.announce.split(' · ');
    if (!SHOP.announce) a.hidden = true;
    else { a.innerHTML = `<b>${esc(b)}</b>${r.length ? ' · ' + esc(r.join(' · ')) : ''}`; if (TAGN[SHOP.announceTag]) { a.dataset.tag = SHOP.announceTag; a.dataset.title = TAGN[SHOP.announceTag] } } }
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
    const hits = typed ? search(v) : [...P].sort(bySold);
    const cats = typed
      ? [...new Set([...Object.keys(TAGN).filter(k => low(TAGN[k]).includes(w) && filterTag(k).length && !['best', 'new', 'custom', 'fav'].includes(k)), ...hits.map(catOf)])].slice(0, 6)
      : POPULAR_CATS.filter(k => TAGN[k] && has(k));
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
  const tilesHtml = OCCASIONS.map(o => `<button class="tile" data-tag="${o.tag}" data-title="${o.title || TAGN[o.tag] || o.t}"><span class="ill">${sparkle}${art(o.p, '')}</span><span>${o.t}</span></button>`).join('');
  // Banner slider (SLIDES, js/data.js)
  (function hero() {
    const S = window.SLIDES || [], el = $('#hero');
    if (!S.length) { el.hidden = true; return }
    el.innerHTML = `<div class="wrap hero-in"><div class="hero-track" id="heroTrack">${S.map((s, i) => slideHtml(s, i, S.length)).join('')}</div>
      ${S.length > 1 ? `<button class="h-nav prev" data-hs="-1" aria-label="Önceki"><svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button><button class="h-nav next" data-hs="1" aria-label="Sonraki"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button>
      <div class="h-dots">${S.map((s, i) => `<button data-hd="${i}" aria-label="${i + 1}. banner"${i ? '' : ' class="on" aria-current="true"'}></button>`).join('')}</div>` : ''}</div>`;
    if (S.length < 2) return;
    const tr = $('#heroTrack'), dots = [...el.querySelectorAll('[data-hd]')];
    let cur = 0, idle = 0;
    const to = i => { cur = (i + S.length) % S.length; tr.scrollTo({ left: cur * tr.clientWidth, behavior: 'smooth' }) };
    tr.addEventListener('scroll', () => {
      const i = Math.round(tr.scrollLeft / tr.clientWidth);
      if (i === cur && dots[i].classList.contains('on')) return;
      cur = i; dots.forEach((d, k) => { d.classList.toggle('on', k === i); k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current') });
    }, { passive: true });
    el.addEventListener('click', e => { const b = e.target.closest('[data-hs],[data-hd]'); if (!b) return; idle = Date.now(); to(b.dataset.hd ? +b.dataset.hd : cur + +b.dataset.hs) });
    ['pointerdown', 'touchstart', 'wheel'].forEach(t => tr.addEventListener(t, () => (idle = Date.now()), { passive: true }));
    addEventListener('resize', () => tr.scrollTo({ left: cur * tr.clientWidth }));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setInterval(() => { if (document.hidden || $('#home').hidden || Date.now() - idle < 8000 || el.matches(':hover')) return; to(cur + 1) }, 5000);
  })();
  const shown = {};
  const secHead = (t, tag, arrows) => `<div class="sec-head"><h2>${t}</h2>${tag ? `<button class="all" data-tag="${tag}" data-title="${t}">Tümü</button>` : ''}${arrows ? '<div class="arrows"><button data-scroll="-1" aria-label="Geri">‹</button><button data-scroll="1" aria-label="İleri">›</button></div>' : ''}</div>`;
  function renderHome() {
    $('#sections').innerHTML = SECTIONS.map((s, i) => {
      if (s.kind === 'banner') {
        return `<div class="wrap hr-wrap"><hr class="hr"></div><section class="banner" data-k="${s.key}"><div class="wrap banner-in">
          <div class="banner-txt"><h2>${s.t}</h2><p>${s.p}</p><button class="btn" data-tag="${s.tag}" data-title="${s.t}">${s.btn}</button></div>
          <div class="card-img">${bannerArt(s.key)}</div></div></section><div class="wrap hr-wrap"><hr class="hr"></div>`;
      }
      if (s.kind === 'tiles') return `<section class="wrap tiles" aria-label="Kategoriler">${tilesHtml}</section>`;
      if (s.kind === 'reels') {
        if (!REELS.length) return '';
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
  const matchOpt = (p, v) => v === '@custom' ? p.custom : v === '@photo' ? p.photo : v[0] === '$' ? (([a, b]) => p.price >= a && p.price < b)(v.slice(1).split('-').map(Number)) : p.tags.includes(v);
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
    if (s === 'rec') it.sort(bySold);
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
    if (p.imgs && p.imgs.length) return p.imgs.map(src => ({ bg: '#fff', img: src }));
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
    const dist = distribution(p.reviews || 0, p.rating || 5), max = Math.max(...dist);
    $('#pdp').innerHTML = `
      <nav class="crumbs" aria-label="Sayfa yolu"><button data-home>Anı Defterim</button>›<button data-tag="${cat}" data-title="${TAGN[cat]}">${TAGN[cat]}</button>›<span>${esc(p.name)}</span></nav>
      <div class="pdp-top">
        <div class="gal">
          <div class="gal-main" id="galMain" style="--bg-p:${p.bg}">${art(p)}
            <button class="fav${f ? ' on' : ''}" data-fav="${p.id}" aria-label="Favorilere ekle" aria-pressed="${f}">${heart}</button>
            ${vs.length > 1 ? `<button class="nav-b prev" data-gal="-1" aria-label="Önceki görsel"><svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button>
            <button class="nav-b next" data-gal="1" aria-label="Sonraki görsel"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button>` : ''}
          </div>
          <div class="thumbs">${vs.map((v, i) => `<button class="${i ? '' : 'on'}" data-thumb="${i}" style="--bg-p:${v.bg}" aria-label="${i + 1}. görsel">${v.img ? art({ ...p, imgs: [v.img] }) : art({ ...p, c: v.c, c2: v.c2 }, v.label)}</button>`).join('')}</div>
          <div class="chips">${p.tags.map(t => `<button data-tag="${t}" data-title="${TAGN[t]}">${SHORTN[t] || TAGN[t]}</button>`).join('')}</div>
        </div>
        <div>
          <div class="pbox">
            ${p.reviews ? `<div class="rate">${stars(p.rating)} (${p.reviews})</div>` : ''}
            <h1>${esc(p.name)}</h1>
            ${rel.length > 1 ? `<button class="rel-head" id="relHead" aria-expanded="true">İlgili Ürünler <svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg></button>
            <div id="relBody">
              <div class="rel-cat"><svg viewBox="0 0 48 48"><rect x="6" y="10" width="28" height="24" rx="3"/><rect x="13" y="16" width="28" height="24" rx="3" fill="#fff"/><path d="m33 36 3 3 6-6"/></svg><button data-tag="${cat}" data-title="${TAGN[cat]}">${TAGN[cat]} Ürünleri</button><button data-tag="${cat}" data-title="${TAGN[cat]}">Tümünü Gör</button></div>
              ${rel.map(x => `<a class="rel-row${x === p ? ' cur' : ''}" href="#urun-${x.id}"><span class="th" style="--bg-p:${x.bg}">${art(x)}</span><span class="nm"><span class="rate">${x.reviews ? `${stars(x.rating)} (${x.reviews})` : ''}</span><b>${esc(x.name)}</b></span><span class="pr">${x.old ? `<s>${tl(x.old)}</s>` : ''}<strong>${tl(x.price)}</strong></span></a>`).join('')}
            </div>` : ''}
            <div class="shipbox"><svg viewBox="0 0 34 24"><path d="M12 4h12v12H12zM24 8h5l3 4v4h-8"/><circle cx="16" cy="18" r="2"/><circle cx="28" cy="18" r="2"/><path d="M2 8h7M4 12h5M6 16h4"/></svg><span><b>Siparişiniz</b> ${esc(SHOP.shipNote)}</span></div>
            ${p.left && p.left <= 5 ? `<p class="lowstock">Stokta son ${p.left} adet</p>` : ''}
            <div class="buyrow">
              <div class="price">${d ? `<span class="disc">%${d}<small>indirim</small></span>` : ''}<div>${p.old ? `<s>${tl(p.old)}</s>` : ''}<strong>${tl(p.price)}</strong></div></div>
              ${p.out ? '<button class="btn sold" disabled>Tükendi</button>' : needsCustom(p) ? `<button class="btn" data-custom="${p.id}">${cartIco}<span>Özelleştir<span class="hide-m"> &amp; Sepete Ekle</span></span></button>` : `<button class="btn" data-add="${p.id}">${cartIco}Sepete Ekle</button>`}
            </div>
          </div>
          <div class="pbox pinfo-txt">
            <p style="margin-top:0"><b>Ürün Kodu:</b> AD-${String(p.id).padStart(5, '0')}</p>
            ${p.desc ? `<div class="pdesc">${mdLite(p.desc)}</div>` : ''}
            <b>Satın Almadan Önce Bilmeniz Gerekenler:</b>
            <ul>
              ${p.custom ? '<li>Yazdığınız isim veya mesaj, siparişten önce ürün görselinde önizlenir.</li>' : ''}
              ${p.photo ? '<li>Fotoğrafınızı JPG veya PNG olarak yükleyebilirsiniz; net ve aydınlık fotoğraflar en iyi sonucu verir.</li>' : ''}
              <li>Bükülmeyen, korumalı <b>özel paketinde</b> gönderilir.</li></ul>
          </div>
        </div>
      </div>
      ${also.length ? `<section class="sec">${secHead('Yanına Bunlar da Yakışır', '', true)}<div class="row">${also.map(x => card(x, true)).join('')}</div></section>` : ''}
      ${similar.length ? `<section class="sec">${secHead('Benzer Ürünler', '', true)}<div class="row">${similar.map(x => card(x, true)).join('')}</div></section>` : ''}
      <div class="tabs">
        <div class="tab-btns" role="tablist"><button role="tab" aria-selected="true" data-tab="0">Yorumlar${p.reviews ? `(${p.reviews})` : ''}</button><button role="tab" aria-selected="false" data-tab="1">Ürün Açıklaması</button></div>
        <div class="tab-p" id="tab0"><div class="rv">
          ${!p.reviews ? '<p class="rv-txt">Bu ürün için henüz değerlendirme yok. Müşteri yorumları, siparişler teslim edildikçe burada görünecek.</p>' : `<div class="rv-sum"><b>${p.reviews}</b> Değerlendirmede:<div class="big">★★★★★</div><b>${String(p.rating).replace('.', ',')}</b> Puan</div>
          <div class="rv-bars">${dist.map((c, i) => `<div><span>${5 - i}★</span><i style="--w:${max ? (c / max) * 100 : 0}%"></i><span>${c}</span></div>`).join('')}</div>
          <p class="rv-txt">Müşteri yorumları, siparişler teslim edildikçe burada görünecek.</p>`}
        </div></div>
        <div class="tab-p pinfo-txt" id="tab1" hidden>${mdLite(p.desc)}<ul>${needsCustom(p) ? '<li>Siparişinize özel olarak hazırlanır.</li>' : ''}<li>Ücretsiz özel paketinde gönderilir.</li><li>${tl(SHOP.freeShipping)} üzeri siparişlerde kargo ücretsizdir.</li></ul></div>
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
    g.querySelector('svg[role=img], img.pimg').outerHTML = v.img ? art({ ...p, imgs: [v.img] }) : art({ ...p, c: v.c, c2: v.c2 }, v.label);
    $$('.thumbs button').forEach((b, k) => b.classList.toggle('on', k === galIdx));
  }

  // ---------- Özelleştirme sayfası (tam ekran) ----------
  // Adımlar: Ürün Seçimi (seçenek varsa) → Yazı Düzenleme (isim/mektup varsa) → Fotoğraflar (fotoğraf varsa) → Ön izleme → Baskı onayı → Sepet
  const cz = $('#cz'), czOk = $('#czOk');
  const ICO = {
    up: '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>',
    pen: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
    bin: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10 11v6M14 11v6"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    crop: '<svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="1"/></svg>',
    rl: '<svg viewBox="0 0 24 24"><path d="M4 4v5h5"/><path d="M5 9a8 8 0 1 1 1.5 7"/><rect x="9" y="9" width="7" height="7" rx="1" transform="rotate(45 12.5 12.5)"/></svg>',
    rr: '<svg viewBox="0 0 24 24"><path d="M20 4v5h-5"/><path d="M19 9a8 8 0 1 0-1.5 7"/><rect x="8" y="9" width="7" height="7" rx="1" transform="rotate(45 11.5 12.5)"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M12 3 2 20h20zM12 10v4M12 17v.5"/></svg>'
  };
  const optName = v => Array.isArray(v) ? v[0] : v;
  const colorOf = p => { const o = (p.opts || []).find(o => o.color); const v = o && cs && cs.p === p ? o.v.find(x => x[0] === cs.sel[o.t]) : null; return v ? v[1] : p.c };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src });

  // Fotoğraflar tarayıcıda (IndexedDB) saklanır; sayfa yenilense de sepetteki ürünün fotoğrafları kaybolmaz.
  const PH = new Map();
  let dbP;
  const db = () => dbP ||= new Promise(res => { try { const r = indexedDB.open('arm-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => res(null) } catch { res(null) } });
  async function idb(mode, fn) {
    const d = await db(); if (!d) return;
    return new Promise(res => { try { const tx = d.transaction('p', mode), r = fn(tx.objectStore('p')); tx.oncomplete = () => res(r && r.result); tx.onerror = tx.onabort = () => res() } catch { res() } });
  }
  async function addFile(f) {
    const url = URL.createObjectURL(f);
    try {
      const im = await loadImg(url);
      const ow = im.naturalWidth, oh = im.naturalHeight, k = Math.min(1, 2400 / Math.max(ow, oh));
      const c = document.createElement('canvas'); c.width = Math.round(ow * k); c.height = Math.round(oh * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
      const id = uid(), img = await loadImg(URL.createObjectURL(blob));
      PH.set(id, { img, ow, oh });
      idb('readwrite', s => s.put({ blob, ow, oh, name: f.name }, id));
      return id;
    } catch { return null } finally { URL.revokeObjectURL(url) }
  }
  async function getPhoto(id) {
    if (PH.has(id)) return PH.get(id);
    const r = await idb('readonly', s => s.get(id));
    if (!r) return null;
    const v = { img: await loadImg(URL.createObjectURL(r.blob)), ow: r.ow, oh: r.oh };
    PH.set(id, v); return v;
  }
  function gcPhotos() { // sepette ve açık taslakta kullanılmayan fotoğrafları sil
    const used = new Set([...cart.flatMap(l => (l.photos || []).map(x => x && x.id)), ...(cs ? cs.photos.map(x => x && x.id) : [])]);
    idb('readonly', s => s.getAllKeys()).then(keys => (keys || []).filter(k => !used.has(k)).forEach(k => { idb('readwrite', s => s.delete(k)); PH.delete(k) }));
  }

  // Kırpma: x, y kaydırma (görselin boyuna oranla), z yakınlaştırma, rot döndürme, fit=1 ise fotoğrafın tamamı beyaz kenarlı sığar
  const newPh = id => ({ id, rot: 0, fit: 0, z: 1, x: 0, y: 0 });
  function ratioOf(p, ph) {
    const [a, b] = (p.ratio || '1:1').split(':').map(Number);
    let r = a / b;
    const P0 = ph && PH.get(ph.id);
    if (P0 && !p.fixed && a !== b) {
      const w = P0.img.naturalWidth, h = P0.img.naturalHeight, land = ph.rot % 180 ? h > w : w > h;
      if (land !== r > 1) r = 1 / r;
    }
    return r;
  }
  function geom(ph, W, H) {
    const im = PH.get(ph.id).img, turned = ph.rot % 180 !== 0;
    const iw = turned ? im.naturalHeight : im.naturalWidth, ih = turned ? im.naturalWidth : im.naturalHeight;
    const s = ph.fit ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih) * ph.z;
    return { im, s, sw: iw * s, sh: ih * s };
  }
  function clampPh(ph, W, H) {
    if (ph.fit) { ph.x = ph.y = 0; return }
    const { sw, sh } = geom(ph, W, H);
    const mx = Math.max(0, (sw - W) / (2 * sw)), my = Math.max(0, (sh - H) / (2 * sh));
    ph.x = Math.max(-mx, Math.min(mx, ph.x)); ph.y = Math.max(-my, Math.min(my, ph.y));
  }
  function drawPh(cv, ph, W, H, dpr = Math.min(2, devicePixelRatio || 1)) {
    const ctx = cv.getContext('2d');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    if (!ph || !PH.get(ph.id)) return;
    const { im, s, sw, sh } = geom(ph, W, H);
    ctx.save(); ctx.translate(W / 2 + (ph.fit ? 0 : ph.x * sw), H / 2 + (ph.fit ? 0 : ph.y * sh)); ctx.rotate(ph.rot * Math.PI / 180);
    ctx.drawImage(im, -im.naturalWidth * s / 2, -im.naturalHeight * s / 2, im.naturalWidth * s, im.naturalHeight * s);
    ctx.restore();
  }
  // data-ph="sıra" taşıyan tüm tuvalleri kendi boyutlarında çiz
  function paint(root, photos = cs.photos) {
    root.querySelectorAll('canvas[data-ph]').forEach(cv => {
      const ph = photos[+cv.dataset.ph], r = cv.getBoundingClientRect();
      if (ph) getPhoto(ph.id).then(() => drawPh(cv, ph, r.width || 100, r.height || 100));
    });
  }

  let cs = null; // açık özelleştirme taslağı
  const STEP_T = { opts: 'Ürün Seçimi', text: 'Yazı Düzenleme', picks: 'Set İçeriği', photos: 'Fotoğraflar' };
  function startCustom(p, line) {
    cs = { p, key: line ? line.key : '', sel: {}, name: line?.name || '', text: line?.text || '', step: 0,
      photos: Array.from({ length: p.photos || 0 }, (_, i) => line?.photos?.[i] ? { ...line.photos[i] } : null) };
    (p.opts || []).forEach(o => (cs.sel[o.t] = line?.sel?.[o.t] ?? optName(o.v[0])));
    cs.picks = Object.fromEntries((p.picks || []).map(g => [g.t, { ...(line?.picks?.[g.t] || {}) }])); cs.pq = {};
    cs.steps = [p.opts?.length && 'opts', (p.custom || p.letter) && 'text', ...(p.picks || []).map((g, gi) => pickPool(g, p).length && 'pick' + gi), p.photos && 'photos'].filter(Boolean); // her seçim grubu ayrı adım
  }
  const stepT = s => /^pick\d/.test(s) ? cs.p.picks[+s.slice(4)].t : STEP_T[s];
  const pickN = t => Object.values(cs.picks[t] || {}).reduce((a, q) => a + q, 0);
  // seçilebilenler: panelden eklenen (örnek olmayan), satışta, kişiselleştirme gerektirmeyen ürünler; ürünü olmayan grup gösterilmez
  const pickPool = (g, p) => PRODUCTS.filter(x => x.id >= 1000 && x.tags.includes(g.tag) && !x.out && x.id !== p.id && !needsCustom(x));
  const pickTile = (gi, x) => { const n = cs.picks[cs.p.picks[gi].t][x.id] || 0;
    return `<div class="pk-it${n ? ' on' : ''}"><button class="pk-im" data-pkadd="${gi}:${x.id}" style="--bg-p:${x.bg}" aria-label="${esc(x.name)} ekle">${art(x)}${n ? `<b class="pk-n">${n}</b>` : `<i class="pk-plus">${ICO.plus}</i>`}</button>
      <span class="pk-nm">${esc(x.name)}</span>${n ? `<button class="pk-minus" data-pkdel="${gi}:${x.id}" aria-label="Bir azalt">−</button>` : ''}</div>` };
  const pickGrid = gi => { const g = cs.p.picks[gi], q = low(cs.pq[gi] || '').trim(), list = pickPool(g, cs.p).filter(x => !q || low(x.name).includes(q));
    return list.map(x => pickTile(gi, x)).join('') || '<p class="cz-hint">Bu aramaya uygun ürün yok.</p>' };
  const filled = () => cs.photos.filter(Boolean).length;
  // photos en fazla yüklenebilecek sayıdır; en az minPhotos (yoksa 1) fotoğraf yeterli
  const minPh = () => Math.min(cs.photos.length, cs.p.minPhotos || 1);
  function problem(step) { // adım eksikse açıklaması
    const p = cs.p;
    if (step === 'text' && p.custom && !cs.name.trim()) return `Lütfen "${p.field || 'isim'}" alanını doldurun`;
    if (step === 'text' && p.letter && cs.text.trim().length < 10) return 'Lütfen mektubunuzu yazın';
    if (step === 'photos' && filled() < minPh()) return minPh() === 1 ? 'Lütfen en az bir fotoğraf yükleyin' : `Lütfen ${minPh()} fotoğrafın hepsini yükleyin`;
    return '';
  }
  function openCz(kind, ref, sub) {
    let p, line;
    if (kind === 'duzenle') { line = cart.find(l => l.key === ref); if (!line) return false; p = byId(line.id) }
    else { p = byId(ref); if (!p || !needsCustom(p) || p.out) return false }
    if (!cs || cs.p !== p || cs.key !== (line ? line.key : '')) startCustom(p, line);
    cs.base = `${kind}-${ref}`;
    cs.prev = sub === 'onizleme';
    if (!cs.prev) cs.step = Math.max(0, Math.min(cs.steps.length - 1, +sub || 0));
    else { const bad = cs.steps.findIndex(problem); if (bad >= 0) { cs.prev = false; cs.step = bad } }
    cz.innerHTML = '<div class="cz-load">Yükleniyor…</div>';
    Promise.all(cs.photos.filter(Boolean).map(x => getPhoto(x.id))).then(() => { if (cs.photos.some(x => x && !PH.get(x.id))) cs.photos = cs.photos.map(x => x && PH.get(x.id) ? x : null); renderCz() });
    return true;
  }
  const czGo = sub => go(cs.base + (sub ? '/' + sub : ''));

  // Ürünün görünümü: isim ve renk işlenmiş çizim, fotoğraflı ürünlerde fotoğraflar
  function mock() {
    const p = cs.p, c = colorOf(p), pp = { ...p, c }, name = cs.name.trim();
    const ph = i => `<canvas data-ph="${i}"></canvas>`, n = filled();
    const paper = cs.sel['Mektup Kâğıdı'] || 'Krem';
    if (p.letter) return `<div class="mk mk-letter" data-paper="${esc(paper)}"><div class="sheet"><p class="to">${esc(name || p.label)},</p><p class="msg">${esc(cs.text) || '<span class="ph">Mektubunuz burada görünecek…</span>'}</p></div><div class="env">${art({ ...pp, type: 'letter' }, '')}</div></div>`;
    if (!p.photos) return `<div class="mk mk-art" style="--bg-p:${p.bg}">${art(pp, name || p.label)}</div>`;
    const idx = cs.photos.map((x, i) => x ? i : -1).filter(i => i >= 0);
    const r = i => ratioOf(p, cs.photos[i]);
    if (p.type === 'journal' || p.type === 'set') return `<div class="mk mk-art mk-cover" style="--bg-p:${p.bg}">${art(pp, name || p.label)}${p.type === 'journal' ? `<span class="win">${ph(0)}</span>` : `<span class="pol">${ph(0)}</span>`}</div>`;
    if (p.type === 'strip') return `<div class="mk mk-strip"><div class="strip">${cs.photos.map((_, i) => `<span style="aspect-ratio:${r(i)}">${ph(i)}</span>`).join('')}</div></div>`;
    if (p.type === 'frame') return `<div class="mk mk-wall"><div class="poster" style="aspect-ratio:${r(0)}">${ph(0)}</div><span class="sz">${esc(p.name.match(/\d+x\d+/)?.[0] || '')}</span></div>`;
    const show = idx.slice(0, 3).reverse();
    const kind = p.type === 'polaroid' ? 'pola' : p.type === 'stickers' ? 'stk' : 'prt';
    return `<div class="mk mk-pile"><div class="pile">${show.map((i, k) => `<span class="${kind}" style="--k:${k - (show.length - 1) / 2};aspect-ratio:${kind === 'pola' ? '0.82' : r(i)}"><span style="aspect-ratio:${r(i)}">${ph(i)}</span></span>`).join('')}</div><p class="cnt">${n} ${p.unit === 'adet' ? 'baskı' : 'fotoğraf'}${p.opts?.length ? ' · ' + esc(Object.values(cs.sel).join(' · ')) : ''}</p></div>`;
  }

  function stepper() {
    if (cs.steps.length < 2 || cs.prev) return '';
    return `<ol class="cz-steps">${cs.steps.map((s, i) => `<li class="${i === cs.step ? 'on' : i < cs.step ? 'done' : ''}">${i < cs.step ? `<button data-czstep="${i}" aria-label="${esc(stepT(s))}">${i + 1}</button>` : `<b>${i + 1}</b>`}${i === cs.step ? `<span>${esc(stepT(s))}</span>` : ''}</li>`).join('')}</ol>`;
  }
  function renderCz() {
    const p = cs.p, st = cs.steps[cs.step], last = cs.step === cs.steps.length - 1;
    const head = `<header class="cz-head"><button class="cz-x" data-czx aria-label="Kapat">${ICO.x}</button><h1>${cs.prev ? 'Ön izleme' : esc(p.name)}</h1></header>`;
    let body = '', foot = '';
    if (cs.prev) {
      const back = cs.steps.includes('photos') ? 'Fotoğrafı Düzenle' : cs.steps.includes('text') ? 'Yazıyı Düzenle' : 'Seçimi Düzenle';
      body = `<div class="cz-prev">${mock()}<button class="cz-pill" data-czstep="${cs.steps.length - 1}">${back}</button>
        <dl class="cz-sum">${Object.entries(cs.sel).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}${p.custom ? `<div><dt>${esc(p.field || 'Yazı')}</dt><dd>${esc(cs.name)}</dd></div>` : ''}${pickTxt({ id: p.id, picks: cs.picks }).map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}${p.photos ? `<div><dt>Fotoğraf</dt><dd>${filled()}${cs.photos.length > 1 ? ' / ' + cs.photos.length : ''} ${p.unit || 'fotoğraf'}</dd></div>` : ''}<div><dt>Fiyat</dt><dd>${tl(p.price)}</dd></div></dl></div>`;
      foot = `<button class="btn gray" data-czstep="${cs.steps.length - 1}">Önizlemeden Çık</button><button class="btn" data-czok>Onayla ve Sepete Ekle</button>`;
    } else if (st === 'opts') {
      body = p.opts.map(o => `<section class="cz-card"><h2>${esc(o.t)}</h2><div class="cz-opts${o.color ? ' col' : ''}">${o.v.map(v => { const nm = optName(v), on = cs.sel[o.t] === nm;
        return `<label class="cz-opt${on ? ' on' : ''}">${o.color ? `<span class="im" style="--bg-p:${p.bg}">${art({ ...p, c: v[1] }, '')}</span>` : ''}<input type="radio" name="o-${esc(o.t)}" value="${esc(nm)}" data-czopt="${esc(o.t)}"${on ? ' checked' : ''}><span class="nm"><b>${esc(nm)}</b>${!o.color && v[1] ? `<small>${esc(v[1])}</small>` : ''}</span><i class="rd"></i></label>` }).join('')}</div></section>`).join('');
      foot = `<span></span><button class="btn" data-cznext>${last ? 'Önizlemeyi Gör' : 'Özelleştirmeye başla'}</button>`;
    } else if (st === 'text') {
      body = `${p.custom ? `<label class="cz-lbl" for="czName">${esc(p.field || 'Ürüne yazılacak isim')}</label>
        <div class="cz-in"><input id="czName" maxlength="20" autocomplete="off" placeholder="${esc(p.label || '')}" value="${esc(cs.name)}"><button type="button" class="clr" data-czclr aria-label="Temizle"${cs.name ? '' : ' hidden'}>${ICO.x}</button></div>
        <p class="cz-hint"><span id="czCnt">${cs.name.length}</span>/20 karakter</p>` : ''}
        ${p.letter ? `<label class="cz-lbl" for="czText">Mektubunuz</label><textarea id="czText" class="cz-ta" maxlength="1500" placeholder="Buraya yazdığınız mektup, seçtiğiniz kâğıda basılıp zarflanarak gönderilir.">${esc(cs.text)}</textarea><p class="cz-hint"><span id="czTCnt">${cs.text.length}</span>/1500 karakter</p>` : ''}
        <hr class="cz-hr"><h2 class="cz-lbl">Ürün Görseli</h2><div class="cz-live" id="czLive">${mock()}</div>`;
      foot = `<span></span><button class="btn" data-cznext>${last ? 'Önizlemeyi Gör' : 'Devam Et'}</button>`;
    } else if (/^pick\d/.test(st)) {
      const gi = +st.slice(4), g = p.picks[gi];
      body = [g].map(g => { const k = pickN(g.t), pool = pickPool(g, p);
        return `<section class="cz-card pk"><h2>${esc(g.t)} <small class="pk-c${k === g.n ? ' full' : ''}">${k} / ${g.n} seçildi</small></h2>
          <p class="cz-hint" style="margin:0 0 10px">Mağazamızdaki tasarımlardan ${g.n} adet seç; aynı tasarımı birden fazla da seçebilirsin. Seçmediğin adetleri karışık tasarımlarla biz tamamlarız.</p>
          ${pool.length > 12 ? `<input class="pk-q" type="search" data-pkq="${gi}" placeholder="Tasarım ara (ör. mavi, çiçek)" value="${esc(cs.pq[gi] || '')}">` : ''}
          <div class="pk-grid" data-pkg="${gi}">${pickGrid(gi)}</div></section>` }).join('');
      foot = `<span class="cz-cnt"><b>${pickN(g.t)}</b> / ${g.n} seçildi</span><button class="btn" data-cznext>${last ? 'Önizlemeyi Gör' : 'Devam Et'}</button>`;
    } else {
      const few = cs.photos.length <= 4, n = filled(), M = cs.photos.length;
      const tile = (x, i) => {
        const lab = M === 1 ? p.slot || 'Fotoğraf' : `${i + 1}. ${p.slot || 'Fotoğraf'}`;
        if (!x) return `<div class="cz-tile${few ? '' : ' add'}"><span class="lb">${few ? esc(lab) : ''}</span><label class="box" for="czFile" style="aspect-ratio:${ratioOf(p, null)}" aria-label="Fotoğraf yükle">${ICO.up}</label></div>`;
        const P0 = PH.get(x.id), low = P0 && p.minPx && Math.min(P0.ow, P0.oh) < p.minPx;
        return `<div class="cz-tile"><span class="lb">${esc(lab)}</span><div class="box full" style="aspect-ratio:${ratioOf(p, x)}"><canvas data-ph="${i}"></canvas>${low ? `<span class="low" title="Bu boyut için fotoğraf küçük, baskıda bulanık görünebilir">${ICO.warn}Düşük çözünürlük</span>` : ''}
          <span class="ctl"><button data-czcrop="${i}">${ICO.pen}Düzenle</button>${M > 1 ? `<button class="ic" data-czdup="${i}" aria-label="Çoğalt"${n >= M ? ' disabled' : ''}>${ICO.plus}</button>` : ''}<button class="ic" data-czdel="${i}" aria-label="Sil">${ICO.bin}</button></span></div></div>`;
      };
      const tiles = few ? cs.photos.map(tile) : [...cs.photos.map((x, i) => x ? tile(x, i) : '').filter(Boolean), n < M ? tile(null, -1) : ''];
      body = `<div class="cz-sec"><h2>${few ? 'Ürüne Eklenecek Görseller' : 'Görseller'}</h2></div>
        <div class="cz-up"><p>Fotoğrafları cihazından yüklemek için yükle butonuna tıkla.${M > 1 && minPh() < M ? `<small>En fazla ${M} fotoğraf yükleyebilirsin; hepsini kullanmak zorunda değilsin.</small>` : ''}</p><label class="btn sm" for="czFile">${ICO.up}Yükle</label><input type="file" id="czFile" accept="image/*" ${M > 1 ? 'multiple' : ''} hidden></div>
        <div class="cz-tiles">${tiles.join('')}</div>`;
      foot = `<span class="cz-cnt"><b>${n}</b> / ${M} ${p.unit || 'fotoğraf'}</span><button class="btn${n >= minPh() ? '' : ' dim'}" data-cznext>${last ? 'Önizlemeyi Gör' : 'Devam Et'}</button>`;
    }
    cz.innerHTML = `${head}${stepper()}<div class="cz-body${cs.prev ? ' dark' : ''}">${body}</div><footer class="cz-foot">${foot}</footer>`;
    paint(cz);
  }
  function liveUpdate() { const l = $('#czLive'); if (l) { l.innerHTML = mock(); paint(l) } }
  cz.addEventListener('input', e => {
    if (e.target.id === 'czName') { cs.name = e.target.value; $('#czCnt').textContent = cs.name.length; cz.querySelector('[data-czclr]').hidden = !cs.name; liveUpdate() }
    if (e.target.dataset.pkq !== undefined) { const gi = +e.target.dataset.pkq; cs.pq[gi] = e.target.value; cz.querySelector(`[data-pkg="${gi}"]`).innerHTML = pickGrid(gi); paint(cz) }
    if (e.target.id === 'czText') { cs.text = e.target.value; $('#czTCnt').textContent = cs.text.length; liveUpdate() }
  });
  cz.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.czopt) { cs.sel[t.dataset.czopt] = t.value; renderCz(); return }
    if (t.id === 'czFile' && t.files.length) {
      const files = [...t.files], free = cs.photos.map((x, i) => x ? -1 : i).filter(i => i >= 0);
      if (!free.length) { toast('Tüm fotoğraf kutuları dolu. Değiştirmek için önce bir fotoğrafı silin.'); return }
      const take = files.slice(0, free.length);
      cz.querySelector('.cz-up p').textContent = `${take.length} fotoğraf yükleniyor…`;
      for (let k = 0; k < take.length; k++) { const id = await addFile(take[k]); if (id) cs.photos[free[k]] = newPh(id) }
      renderCz();
      if (files.length > take.length) toast(`Bu ürüne en fazla ${cs.photos.length} fotoğraf eklenebilir; ilk ${take.length} fotoğraf eklendi.`);
      else if (take.length && filled() === cs.photos.length && cs.photos.length > 1) toast(`${cs.photos.length} fotoğraf hakkının hepsini kullandın.`);
    }
  });
  cz.addEventListener('click', e => {
    const el = e.target.closest('[data-czx],[data-czstep],[data-cznext],[data-czclr],[data-czcrop],[data-czdup],[data-czdel],[data-czok],[data-pkadd],[data-pkdel]');
    if (!el) return;
    const d = el.dataset;
    if ('czx' in d) { const p = cs.p; go(cs.key ? 'sepet' : 'urun-' + p.id) }
    else if ('czstep' in d) czGo(+d.czstep || '');
    else if ('czclr' in d) { cs.name = ''; const i = $('#czName'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus() }
    else if ('cznext' in d) {
      const st = cs.steps[cs.step], bad = problem(st);
      if (!bad && st === 'photos' && filled() < cs.photos.length && cs.photos.length > 1 && cs.asked !== filled()) { askMore(); return }
      if (bad) { toast(bad); if (st === 'text') ($('#czName') && !cs.name.trim() ? $('#czName') : $('#czText'))?.focus(); return }
      czGo(cs.step === cs.steps.length - 1 ? 'onizleme' : cs.step + 1);
    }
    else if ('czcrop' in d) openCrop(+d.czcrop);
    else if ('czdup' in d) { const i = cs.photos.indexOf(null); if (i >= 0) { cs.photos[i] = { ...cs.photos[+d.czdup] }; renderCz() } }
    else if ('czdel' in d) { cs.photos[+d.czdel] = null; if (cs.photos.length > 4) cs.photos = [...cs.photos.filter(Boolean), ...cs.photos.filter(x => !x)]; renderCz() }
    else if ('czok' in d) confirmPrint();
    else if ('pkadd' in d || 'pkdel' in d) {
      const [gi, id] = (d.pkadd || d.pkdel).split(':').map(Number), g = cs.p.picks[gi], m = cs.picks[g.t];
      if ('pkadd' in d) { if (pickN(g.t) >= g.n) { toast(`${g.n} seçim hakkının hepsini kullandın. Değiştirmek için önce bir tasarımı azalt.`); return } m[id] = (m[id] || 0) + 1 }
      else if (!(m[id] = (m[id] || 0) - 1)) delete m[id];
      const box = cz.querySelector('.cz-body'), y = box.scrollTop; renderCz(); cz.querySelector('.cz-body').scrollTop = y;
    }
  });

  // Fotoğraf hakkının hepsi kullanılmadıysa: daha fazla ekle ya da böyle devam et
  function askMore() {
    const n = filled(), M = cs.photos.length;
    czOk.innerHTML = `<button class="ok-x" data-okx aria-label="Kapat">${ICO.x}</button><span class="ok-i">!</span><h3>${M} fotoğraf hakkının ${n} tanesini kullandın</h3>
      <p>Kalan ${M - n} fotoğraf hakkın için fotoğraf ekleyebilir ya da yüklediğin ${n} fotoğrafla devam edebilirsin.</p>
      <div class="ok-b"><button class="btn ghost" data-okadd>Fotoğraf Ekle</button><button class="btn" data-okgo>Devam Et</button></div>`;
    czOk.showModal();
  }
  function confirmPrint() {
    const ph = !!cs.p.photos;
    czOk.innerHTML = `<button class="ok-x" data-okx aria-label="Kapat">${ICO.x}</button><span class="ok-i">!</span><h3>${ph ? 'Baskı onayı' : 'Sipariş onayı'}</h3>
      <p>${ph ? `${cs.photos.length > 1 && filled() < cs.photos.length ? `Yüklediğin <b>${filled()} fotoğraf</b> basılacaktır (en fazla ${cs.photos.length}). ` : ''}Onayladığın takdirde fotoğrafların ekranda gördüğün hali ile basılacaktır. Tekrar kontrol ederek düzenleme yapabilirsin.` : 'Onayladığın takdirde ürünün yazdığın ve seçtiğin hali ile hazırlanacaktır. Yazım hatası olmadığından emin ol.'}</p>
      <div class="ok-b"><button class="btn ghost" data-okedit>Düzenle</button><button class="btn" data-okyes>Onayla</button></div>`;
    czOk.showModal();
  }
  czOk.addEventListener('click', e => {
    const el = e.target.closest('[data-okx],[data-okadd],[data-okgo],[data-okedit],[data-okyes]');
    if (e.target === czOk || el?.dataset.okx !== undefined) { czOk.close(); return }
    if (!el) return;
    const d = el.dataset; czOk.close();
    if ('okadd' in d) $('#czFile')?.click();
    else if ('okgo' in d) { cs.asked = filled(); czGo(cs.step === cs.steps.length - 1 ? 'onizleme' : cs.step + 1) }
    else if ('okedit' in d) czGo(cs.steps.length - 1 || '');
    else if ('okyes' in d) finishCustom();
  });
  async function finishCustom() {
    const p = cs.p;
    let thumb = '';
    const first = cs.photos.find(Boolean);
    if (first) { await getPhoto(first.id); const c = document.createElement('canvas'), r = ratioOf(p, first); drawPh(c, first, r >= 1 ? 160 : 160 * r, r >= 1 ? 160 / r : 160); try { thumb = c.toDataURL('image/jpeg', .75) } catch {} }
    const line = { key: cs.key || uid(), id: p.id, qty: 1, name: cs.name.trim(), text: cs.text.trim(), sel: { ...cs.sel }, photos: cs.photos.map(x => x && { ...x }), thumb, ...(p.picks?.length ? { picks: JSON.parse(JSON.stringify(cs.picks)) } : {}) };
    const i = cart.findIndex(l => l.key === cs.key && cs.key);
    if (i < 0 && p.left != null && inCart(p.id) >= p.left) { toast(`Bu üründen stokta ${p.left} adet var.`); return }
    if (i >= 0) { line.qty = cart[i].qty; cart[i] = line } else cart.push(line);
    const edited = i >= 0;
    cs = null; save(); renderCounts(); gcPhotos();
    go('sepet');
    toast(edited ? 'Ürün güncellendi.' : `${p.name} sepete eklendi.`);
  }

  // Fotoğraf düzenleme: kaydırma (sürükle), yakınlaştırma (iki parmak, tekerlek veya çubuk), format ve döndürme
  function openCrop(i) {
    const p = cs.p, ph = { ...cs.photos[i] };
    const ov = document.createElement('div');
    ov.className = 'crop';
    ov.innerHTML = `<header class="cz-head"><h1>Fotoğraf Düzenleme</h1></header>
      <div class="crop-stage"><div class="crop-frame"><canvas></canvas><i class="grid"></i></div></div>
      <div class="crop-panel">
        <div><h5>Format</h5><div class="crop-b"><button data-fit="1" aria-label="Fotoğrafın tamamı" title="Fotoğrafın tamamı (beyaz kenarlı)">${ICO.full}</button><button data-fit="0" aria-label="Kırp ve doldur" title="Kırp ve doldur">${ICO.crop}</button></div></div>
        <div class="zoom"><h5>Yakınlaştır</h5><input type="range" min="1" max="4" step="0.01" aria-label="Yakınlaştır"></div>
        <div class="rt"><h5>Fotoğrafı çevir</h5><div class="crop-b"><button class="red" data-rot="-90" aria-label="Sola döndür">${ICO.rl}</button><button class="red" data-rot="90" aria-label="Sağa döndür">${ICO.rr}</button></div></div>
      </div>
      <footer class="cz-foot"><button class="btn gray" data-cr="0">Düzenlemeden Çık</button><button class="btn" data-cr="1">Değişiklikleri Kaydet</button></footer>`;
    cz.append(ov);
    const frame = ov.querySelector('.crop-frame'), cv = frame.querySelector('canvas'), stage = ov.querySelector('.crop-stage'), zr = ov.querySelector('input');
    let W = 0, H = 0;
    const layout = () => {
      const r = ratioOf(p, ph), sw = stage.clientWidth - 32, sh = stage.clientHeight - 32;
      W = Math.min(sw, sh * r); H = W / r; frame.style.width = W + 'px'; frame.style.height = H + 'px'; draw();
    };
    const draw = () => {
      clampPh(ph, W, H); drawPh(cv, ph, W, H);
      ov.querySelectorAll('[data-fit]').forEach(b => b.classList.toggle('on', +b.dataset.fit === ph.fit));
      zr.value = ph.z; zr.disabled = !!ph.fit; ov.querySelector('.zoom').classList.toggle('off', !!ph.fit);
    };
    const pts = new Map(); let pinch = 0;
    frame.addEventListener('pointerdown', e => { frame.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y) } });
    frame.addEventListener('pointermove', e => {
      const prev = pts.get(e.pointerId); if (!prev || ph.fit) return;
      const cur = { x: e.clientX, y: e.clientY }; pts.set(e.pointerId, cur);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) ph.z = Math.max(1, Math.min(4, ph.z * d / pinch)); pinch = d }
      else { const { sw, sh } = geom(ph, W, H); ph.x += (cur.x - prev.x) / sw; ph.y += (cur.y - prev.y) / sh }
      draw();
    });
    const up = e => { pts.delete(e.pointerId); pinch = 0 };
    frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up);
    frame.addEventListener('wheel', e => { if (ph.fit) return; e.preventDefault(); ph.z = Math.max(1, Math.min(4, ph.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); draw() }, { passive: false });
    zr.addEventListener('input', () => { ph.z = +zr.value; draw() });
    ov.addEventListener('click', e => {
      const b = e.target.closest('[data-fit],[data-rot],[data-cr]'); if (!b) return;
      if (b.dataset.fit) { ph.fit = +b.dataset.fit; draw() }
      else if (b.dataset.rot) { ph.rot = (ph.rot + +b.dataset.rot + 360) % 360; ph.x = ph.y = 0; layout() }
      else { if (b.dataset.cr === '1') { cs.photos[i] = ph; renderCz() } ov.remove(); removeEventListener('resize', layout) }
    });
    addEventListener('resize', layout);
    requestAnimationFrame(layout);
  }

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
        <div class="rv-bar"><i id="rvBar"></i></div>
      </div>
      <button class="rv-nav rv-next" data-rv="1" aria-label="Sonraki video">${ico.r}</button>
    </div>`;
    if (!rvDlg.open) rvDlg.showModal();
    const v = rvDlg.querySelector('video'), bar = $('#rvBar');
    $('#rvX').onclick = closeReel;
    $('#rvSnd').onclick = () => { rvMuted = !rvMuted; if (v) v.muted = rvMuted; else toast('Bu içerikte video yok'); $('#rvSnd').innerHTML = rvMuted ? ico.off : ico.on };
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
  const totals = () => cartTotals(cart);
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
          <a class="thumb" href="#urun-${l.p.id}" style="--bg-p:${l.p.bg}">${l.thumb ? `<img src="${l.thumb}" alt="">` : art({ ...l.p, c: lineColor(l) }, l.name || undefined)}</a>
          <div><h4>${esc(l.p.name)}</h4>
            ${Object.entries(l.sel || {}).map(([k, v]) => `<div class="lnote">${esc(k)}: ${esc(v)}</div>`).join('')}
            ${l.name ? `<div class="lnote">${esc(l.p.field || 'Yazı')}: ${esc(l.name)}</div>` : ''}
            ${pickTxt(l).map(([t, d]) => `<div class="lnote">${esc(t)}: ${esc(d)}</div>`).join('')}
            ${l.text ? `<div class="lnote">Mektup: “${esc(l.text.length > 60 ? l.text.slice(0, 60) + '…' : l.text)}”</div>` : ''}
            ${l.photos ? `<div class="lnote">${l.photos.filter(Boolean).length} fotoğraf yüklendi</div>` : ''}
            ${l.p.out ? '<div class="lnote lout">Bu ürün tükendi, lütfen sepetten çıkarın.</div>' : ''}
            ${l.off ? `<div class="save">${CAMPAIGNS[l.p.camp].label}: −${tl(l.off)}</div>` : l.p.camp ? `<div class="save">${CAMPAIGNS[l.p.camp].label} kampanyalı</div>` : ''}
          </div>
          <div class="right"><span class="qty"><button data-q="${i}" data-d="-1" aria-label="Azalt">−</button><span>${l.qty}</span><button data-q="${i}" data-d="1" aria-label="Artır">+</button></span>
            <span class="lp">${tl(l.gross - l.off)}</span>${needsCustom(l.p) ? '' : `<button class="rm" data-rm="${i}">Sil</button>`}</div>
          ${needsCustom(l.p) ? `<div class="lacts"><a class="lbtn" href="#duzenle-${l.key}">${ICO.pen}Düzenle</a><button class="lbtn" data-dup="${i}">${ICO.copy}Çoğalt</button><button class="lbtn rmv" data-rm="${i}">${ICO.bin}Sil</button></div>` : ''}
        </div>`).join('')}
      </div>
      <aside class="sum"><h3>Sipariş Özeti</h3>
        <div><span>Ara toplam</span><span>${tl(t.sub)}</span></div>
        ${t.saving ? `<div><span>Kampanya indirimi</span><span>−${tl(t.saving)}</span></div>` : ''}
        <div><span>Kargo</span><span>${t.ship ? tl(t.ship) : 'Bedava'}</span></div>
        <div><span>Özel paketleme</span><span>Bedava</span></div>
        <div class="tot"><span>Toplam</span><span>${tl(t.total)}</span></div>
        <button class="btn" data-go="odeme">Ödemeye Geç</button>
        <button class="keep" data-home>Alışverişe Devam Et</button>
      </aside></div>`;
  }
  const lineColor = l => { const o = (l.p.opts || []).find(o => o.color), v = o && o.v.find(x => x[0] === l.sel?.[o.t]); return v ? v[1] : l.p.c };
  const inCart = id => cart.reduce((a, l) => a + (l.id === id ? l.qty : 0), 0);
  function addToCart(id, qty = 1, quiet) {
    if (byId(id).out) { toast('Bu ürün şu an tükendi.'); return }
    const lf = byId(id).left; if (lf != null && inCart(id) + qty > lf) { toast(`Bu üründen stokta ${lf} adet var.`); return }
    const ex = cart.find(l => l.id === id && !needsCustom(byId(id)));
    if (ex) ex.qty += qty; else cart.push({ key: uid(), id, qty });
    save(); renderCounts();
    if (!quiet) toast(`${byId(id).name} sepete eklendi.`, 'Sepete git');
  }

  // ---------- Ödeme sayfası ----------
  // Canlı sitede: sipariş sunucuya kaydedilir, fotoğraflar yüklenir, Shopier'de sepet tutarında ürün oluşturulur ve müşteri oraya gider.
  const payDlg = $('#payDlg');
  const orders = store.get('arm-orders', {}); // sipariş no -> { token, keys } (müşterinin kendi siparişleri)
  const saveOrders = () => store.set('arm-orders', orders);
  const IL = 'Adana Adıyaman Afyonkarahisar Ağrı Aksaray Amasya Ankara Antalya Ardahan Artvin Aydın Balıkesir Bartın Batman Bayburt Bilecik Bingöl Bitlis Bolu Burdur Bursa Çanakkale Çankırı Çorum Denizli Diyarbakır Düzce Edirne Elazığ Erzincan Erzurum Eskişehir Gaziantep Giresun Gümüşhane Hakkari Hatay Iğdır Isparta İstanbul İzmir Kahramanmaraş Karabük Karaman Kars Kastamonu Kayseri Kilis Kırıkkale Kırklareli Kırşehir Kocaeli Konya Kütahya Malatya Manisa Mardin Mersin Muğla Muş Nevşehir Niğde Ordu Osmaniye Rize Sakarya Samsun Şanlıurfa Siirt Sinop Şırnak Sivas Tekirdağ Tokat Trabzon Tunceli Uşak Van Yalova Yozgat Zonguldak'.split(' ');
  const fld = (name, label, attrs = '', tag = 'input') => `<div class="pf"><label for="pf-${name}">${label}</label>${tag === 'textarea' ? `<textarea id="pf-${name}" name="${name}" ${attrs}></textarea>` : `<input id="pf-${name}" name="${name}" ${attrs}>`}<small class="err" hidden></small></div>`;
  const sumRows = t => `<div><span>Ara toplam</span><span>${tl(t.sub)}</span></div>
    ${t.saving ? `<div class="gr"><span>Kampanya indirimi</span><span>−${tl(t.saving)}</span></div>` : ''}
    <div><span>Kargo</span><span>${t.ship ? tl(t.ship) : 'Bedava'}</span></div>
    <div><span>Özel paketleme</span><span>Bedava</span></div>
    <div class="tot"><span>Toplam</span><span>${tl(t.total)}</span></div>`;
  const lineSub = l => { const pc = l.photoCount ?? (l.photos ? l.photos.filter(Boolean).length : 0); return [...Object.values(l.sel || {}), l.name, ...pickTxt(l).map(([t, d]) => `${t}: ${d}`), pc ? `${pc} fotoğraf` : ''].filter(Boolean).map(esc).join(' · ') };

  function renderPay() {
    if (!cart.length) { go('sepet'); return false }
    if (cart.some(l => byId(l.id).out)) { toast('Sepetinizde tükenen bir ürün var. Lütfen çıkarıp tekrar deneyin.'); go('sepet'); return false }
    const t = totals(), n = cart.reduce((a, l) => a + l.qty, 0), hasLetter = cart.some(l => byId(l.id).letter);
    const a = store.get('arm-addr', {});
    $('#payPage').innerHTML = `<form class="pay-grid" id="payForm" novalidate>
      <div class="pay-main">
        <h1>Ödeme</h1>
        <section class="pcard"><h2>İletişim Bilgileri</h2>
          ${fld('name', 'Ad Soyad', 'autocomplete="name" maxlength="80" required')}
          ${fld('phone', 'Cep Telefonu', 'type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx" maxlength="16" required')}
          ${fld('email', 'E-posta', 'type="email" inputmode="email" autocomplete="email" maxlength="120" required')}
        </section>
        <section class="pcard"><h2>Teslimat Adresi</h2>
          <div class="pf2">${fld('city', 'İl', 'list="iller" autocomplete="address-level1" maxlength="40" required')}${fld('district', 'İlçe', 'autocomplete="address-level2" maxlength="60" required')}</div>
          ${fld('address', 'Açık Adres', 'rows="3" autocomplete="street-address" maxlength="400" placeholder="Mahalle, sokak, bina ve daire no" required', 'textarea')}
          <datalist id="iller">${IL.map(x => `<option value="${x}">`).join('')}</datalist>
        </section>
        ${hasLetter ? `<section class="pcard"><h2>Mektubun Gideceği Adres</h2>
          <label class="pchk"><input type="checkbox" name="lsame" id="pf-lsame"><span>Mektup teslimat adresine gönderilsin</span></label>
          <div id="lAddr">${fld('lname', 'Alıcının Adı Soyadı', 'maxlength="80"')}${fld('laddress', 'Alıcının Adresi (il, ilçe dahil)', 'rows="3" maxlength="400"', 'textarea')}</div>
        </section>` : ''}
        <section class="pcard"><h2>Sipariş Notu <small>(isteğe bağlı)</small></h2>${fld('note', 'Not', 'rows="2" maxlength="500" placeholder="Bize iletmek istediğiniz bir not varsa yazın"', 'textarea')}</section>
      </div>
      <aside class="pay-side">
        <section class="pcard"><h2>Sipariş Özeti <small>(${n} Ürün)</small></h2>
          <ul class="plines">${t.lines.map(l => `<li><span class="th" style="--bg-p:${l.p.bg}">${l.thumb ? `<img src="${l.thumb}" alt="">` : art({ ...l.p, c: lineColor(l) }, l.name || undefined)}</span><span class="nm"><b>${l.qty > 1 ? l.qty + ' × ' : ''}${esc(l.p.name)}</b><small>${lineSub(l)}</small></span><span class="pr">${tl(l.gross - l.off)}</span></li>`).join('')}</ul>
          <div class="psum">${sumRows(t)}</div>
          <button type="button" class="pedit" data-go="sepet">Sepeti Düzenle</button>
        </section>
        <label class="pchk agree"><input type="checkbox" name="agree" id="pf-agree"><span><a href="#" data-doc="on">Ön Bilgilendirme Formu</a>'nu ve <a href="#" data-doc="ms">Mesafeli Satış Sözleşmesi</a>'ni okudum, onaylıyorum.</span></label>
        <small class="err" id="agreeErr" hidden>Devam etmek için onay kutusunu işaretleyin.</small>
        <p class="psafe"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/></svg><span>Ödemeniz <b>Shopier</b> güvenli ödeme sayfasında, kredi kartı veya banka kartıyla alınır. Kart bilgileriniz bize ulaşmaz.</span></p>
        <div class="paybar"><div class="pb-t"><small>Toplam</small><b>${tl(t.total)}</b></div><button class="btn" type="submit">Ödemeye Geç</button></div>
      </aside>
    </form>`;
    const f = $('#payForm');
    for (const [k, v] of Object.entries(a)) if (f.elements[k] && f.elements[k].type !== 'checkbox') f.elements[k].value = v;
    if (f.elements.lsame) { f.elements.lsame.checked = !!a.lsame; $('#lAddr').hidden = !!a.lsame }
    return true;
  }
  const PHONE = v => v.replace(/\D/g, '').replace(/^90(?=5)/, '');
  function checkPay(f) {
    const v = k => (f.elements[k]?.value || '').trim(), errs = {};
    if (v('name').length < 3 || !/\s/.test(v('name'))) errs.name = 'Adınızı ve soyadınızı yazın.';
    if (!/^0?5\d{9}$/.test(PHONE(v('phone')))) errs.phone = 'Geçerli bir cep telefonu yazın (05xx xxx xx xx).';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) errs.email = 'Geçerli bir e-posta adresi yazın.';
    if (!v('city')) errs.city = 'İl seçin.';
    if (!v('district')) errs.district = 'İlçe yazın.';
    if (v('address').length < 10) errs.address = 'Açık adresinizi yazın.';
    if (f.elements.lsame && !f.elements.lsame.checked) {
      if (v('lname').length < 3) errs.lname = 'Mektubun alıcısının adını yazın.';
      if (v('laddress').length < 10) errs.laddress = 'Mektubun gideceği adresi yazın.';
    }
    $$('#payForm .pf').forEach(p => { const i = p.querySelector('input,textarea'), e = p.querySelector('.err'); e.hidden = !errs[i.name]; e.textContent = errs[i.name] || ''; p.classList.toggle('bad', !!errs[i.name]) });
    const agree = f.elements.agree.checked;
    $('#agreeErr').hidden = agree;
    const first = Object.keys(errs)[0];
    if (first) { f.elements[first].focus(); f.elements[first].scrollIntoView({ block: 'center' }); return null }
    if (!agree) { $('#agreeErr').scrollIntoView({ block: 'center' }); return null }
    const data = Object.fromEntries(['name', 'phone', 'email', 'city', 'district', 'address', 'note', 'lname', 'laddress'].map(k => [k, v(k)]));
    data.phone = PHONE(data.phone).replace(/^5/, '05');
    data.lsame = !!f.elements.lsame?.checked;
    return data;
  }
  $('#payPage').addEventListener('change', e => { if (e.target.name === 'lsame') $('#lAddr').hidden = e.target.checked });
  $('#payPage').addEventListener('input', e => { const p = e.target.closest('.pf.bad'); if (p) { p.classList.remove('bad'); p.querySelector('.err').hidden = true } });
  $('#payPage').addEventListener('submit', e => { e.preventDefault(); const d = checkPay(e.target); if (d) { store.set('arm-addr', d); startPay(d) } });

  // Ödeme sürecinin adımları (pencerede)
  function payStep(title, text, pct) {
    payDlg.innerHTML = `<div class="pd-spin"></div><h3>${title}</h3><p>${text}</p>${pct != null ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}`;
    if (!payDlg.open) payDlg.showModal();
  }
  function payError(msg) {
    payDlg.innerHTML = `<span class="ok-i bad">!</span><h3>Ödeme başlatılamadı</h3><p>${esc(msg)}</p><div class="ok-b one"><button class="btn" data-pdclose>Tamam</button></div>`;
    if (!payDlg.open) payDlg.showModal();
  }
  payDlg.addEventListener('cancel', e => { if (payDlg.dataset.busy) e.preventDefault() });
  payDlg.addEventListener('click', e => {
    if (e.target.closest('[data-pdclose]')) payDlg.close();
  });
  async function finalBlob(p, ph) { // müşterinin gördüğü kırpılmış hali, baskı çözünürlüğünde
    const P0 = await getPhoto(ph.id);
    if (!P0) throw new Error('Bir fotoğraf bu cihazda bulunamadı. Ürünü sepette "Düzenle" ile açıp fotoğrafı yeniden yükleyin.');
    const r = ratioOf(p, ph), long = Math.max(r, 1 / r), src = Math.max(P0.img.naturalWidth, P0.img.naturalHeight);
    const need = p.print ? Math.max(p.print.w, p.print.h) / 2.54 * 300 : 2400;
    const L = Math.round(Math.min(src, need, Math.sqrt(14e6 * long), 6000));
    const c = document.createElement('canvas');
    drawPh(c, ph, r >= 1 ? L : L * r, r >= 1 ? L / r : L, 1);
    return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('Fotoğraf hazırlanamadı.'))), 'image/jpeg', .92));
  }
  async function api(path, opt = {}) {
    const r = await fetch(SHOP.api + path, { ...opt, headers: { 'content-type': 'application/json', ...(opt.headers || {}) } });
    const isJson = (r.headers.get('content-type') || '').includes('json');
    if (!isJson) throw new Error(`Ödeme sistemine şu an ulaşılamıyor (${r.status}). Birkaç dakika sonra tekrar deneyin${SHOP.whatsapp ? `; sorun sürerse WhatsApp'tan (${SHOP.whatsapp}) bize yazın` : ''}.`);
    const d = await r.json();
    if (!r.ok) { const e = new Error(d.error || 'Bir hata oluştu.'); e.data = d; throw e }
    return d;
  }
  async function startPay(form) {
    const lines = cart.map(l => ({ id: l.id, qty: l.qty, sel: l.sel, name: l.name, text: l.text, picks: l.picks, photoCount: l.photos ? l.photos.filter(Boolean).length : undefined }));
    const body = { lines, agree: true, note: form.note,
      customer: { name: form.name, phone: form.phone, email: form.email, city: form.city, district: form.district, address: form.address },
      letter: cart.some(l => byId(l.id).letter) ? (form.lsame ? { same: true } : { name: form.lname, address: form.laddress }) : undefined };
    payDlg.dataset.busy = '1';
    payStep('Siparişiniz oluşturuluyor', 'Lütfen bu sayfadan ayrılmayın.');
    let o;
    try { o = await api('/siparis', { method: 'POST', body: JSON.stringify(body) }) }
    catch (e) {
      delete payDlg.dataset.busy;
      return payError(e instanceof TypeError ? 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edip tekrar deneyin.' : e.message);
    }
    orders[o.id] = { token: o.token, keys: cart.map(l => l.key), at: Date.now() }; saveOrders();
    try {
      const shots = cart.map(l => (l.photos || []).filter(Boolean));
      for (let k = 0; k < o.uploads.length; k++) {
        const u = o.uploads[k], l = cart[u.line];
        payStep('Fotoğraflarınız yükleniyor', `${k + 1} / ${o.uploads.length} fotoğraf`, (k / o.uploads.length) * 100);
        const blob = await finalBlob(byId(l.id), shots[u.line][u.n]);
        const r = await fetch(`${SHOP.api}/foto/${o.id}/${u.line}/${u.n}`, { method: 'PUT', headers: { 'content-type': 'image/jpeg', 'x-upload-token': o.uploadToken }, body: blob });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Fotoğraf yüklenemedi, internet bağlantınızı kontrol edip tekrar deneyin.');
      }
      payStep('Ödeme sayfası hazırlanıyor', `${tl(o.total)} tutarındaki ödemeniz için Shopier'e yönlendiriliyorsunuz.`);
      const r = await api(`/odeme/${o.id}`, { method: 'POST', headers: { 'x-order-token': o.token } });
      history.pushState(null, '', '#siparis-' + o.id); // Shopier'den geri gelince sonuç sayfası açılsın
      location.href = r.url;
    } catch (e) {
      delete payDlg.dataset.busy;
      payError(e.message);
    }
  }
  // ---------- Sipariş sonucu ----------
  let ordTimer = 0;
  const ICON = {
    ok: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22"/><path d="m14 25 7 7 13-14"/></svg>',
    bad: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22"/><path d="M17 17l14 14M31 17 17 31"/></svg>',
    wait: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22"/><path d="M24 12v13l8 5"/></svg>'
  };
  function renderOrder(id) {
    clearTimeout(ordTimer);
    const mine = orders[id];
    if (!mine) { $('#ordPage').innerHTML = `<div class="ord"><span class="oi bad">${ICON.bad}</span><h1>Sipariş bulunamadı</h1><p>Bu sipariş bu cihazdan verilmemiş görünüyor. Sorunuz varsa sipariş numaranızla bize ulaşın.</p><button class="btn" data-home>Alışverişe Devam Et</button></div>`; return }
    $('#ordPage').innerHTML = `<div class="ord"><div class="pd-spin"></div><p>Sipariş durumu kontrol ediliyor…</p></div>`;
    const poll = async () => {
      if (location.hash !== '#siparis-' + id) return;
      try { const o = await api(`/siparis/${id}?t=${encodeURIComponent(mine.token)}`); drawOrder(o); if (o.status === 'bekliyor') ordTimer = setTimeout(poll, 5000) }
      catch (e) { $('#ordPage').innerHTML = `<div class="ord"><span class="oi bad">${ICON.bad}</span><h1>Durum alınamadı</h1><p>${esc(e.message)}</p><button class="btn" data-ordre="${id}">Tekrar Kontrol Et</button></div>` }
    };
    poll();
  }
  function shipInfo(sh) {
    const st = sh?.state || 'yeni';
    if (st === 'kargoda') return `<div class="oship"><b>Kargoya verildi</b><p>${esc(sh.carrier || 'Kargo')} · Takip no: <b>${esc(sh.code)}</b></p></div>`;
    if (st === 'teslim') return '<div class="oship"><b>Teslim edildi</b><p>Siparişiniz teslim edildi. Güzel anılarda kullanmanız dileğiyle!</p></div>';
    if (st === 'iptal') return `<div class="oreason"><b>Sipariş iptal edildi</b><p>Ayrıntı için bizimle iletişime geçin${SHOP.whatsapp ? ': ' + esc(SHOP.whatsapp) : '.'}</p></div>`;
    if (st === 'basildi' || st === 'hazirlaniyor') return '<p>Ödemeniz alındı. Siparişiniz <b>hazırlandı</b>, kısa süre içinde kargoya verilecek; takip numarası burada görünecek.</p>';
    return '<p>Ödemeniz başarıyla alındı. Siparişinizi özenle hazırlamaya başlıyoruz; kargoya verildiğinde takip numarası burada görünecek.</p>';
  }
  function drawOrder(o) {
    const st = o.status, ok = st === 'odendi', wait = st === 'bekliyor' || st === 'hazirlaniyor';
    if (ok) { // ödenen ürünleri sepetten çıkar
      const keys = new Set(orders[o.id]?.keys || []);
      if (keys.size && cart.some(l => keys.has(l.key))) { cart = cart.filter(l => !keys.has(l.key)); save(); renderCounts(); gcPhotos() }
      orders[o.id].paid = true; saveOrders();
    }
    const t = o.totals;
    $('#ordPage').innerHTML = `<div class="ord ${ok ? 'is-ok' : wait ? 'is-wait' : 'is-bad'}">
      <span class="oi">${ok ? ICON.ok : wait ? ICON.wait : ICON.bad}</span>
      <h1>${ok ? 'Siparişiniz alındı' : wait ? 'Ödemeniz bekleniyor' : 'Ödeme başarısız'}</h1>
      <p class="ono">Sipariş no: <b>${esc(o.id)}</b></p>
      ${ok ? shipInfo(o.ship)
        : wait ? `<p>Shopier ödeme sayfasında ödemeyi tamamladıysanız onay birkaç saniye içinde burada görünür. Bu sayfa kendini yeniler.</p>${o.url ? `<a class="btn" href="${esc(o.url)}">Ödeme Sayfasına Git</a>` : ''}`
        : `<div class="oreason"><b>Sebep</b><p>${esc(o.reason || 'Ödeme tamamlanmadı.')}</p></div>`}
      <section class="pcard osum"><h2>Sipariş Özeti</h2>
        <ul class="plines">${o.lines.map(l => { const p = byId(l.id); return `<li><span class="th" style="--bg-p:${p ? p.bg : '#eee'}">${p ? art(p, l.name || undefined) : ''}</span><span class="nm"><b>${l.qty > 1 ? l.qty + ' × ' : ''}${esc(l.title)}</b><small>${lineSub(l)}</small></span><span class="pr">${tl(l.total)}</span></li>` }).join('')}</ul>
        <div class="psum">${sumRows(t)}</div>
      </section>
      <div class="obtns">${ok ? '<button class="btn" data-home>Alışverişe Devam Et</button>'
        : wait ? '<button class="btn ghost" data-go="sepet">Sepete Dön</button>'
        : `<button class="btn" data-ordretry="${esc(o.id)}">Tekrar Dene</button><button class="btn ghost" data-go="sepet">Sepete Dön</button>`}</div>
      ${contacts().length ? `<p class="ohelp">Sorunuz mu var? Sipariş numaranızla bize ulaşın: ${contacts().map(([h, , t, v]) => `<a href="${esc(h)}"><b>${esc(v)}</b></a>`).join(' · ')}</p>` : ''}
    </div>`;
  }
  $('#ordPage').addEventListener('click', async e => {
    const re = e.target.closest('[data-ordre]'); if (re) renderOrder(re.dataset.ordre);
    const b = e.target.closest('[data-ordretry]'); if (!b) return;
    const id = b.dataset.ordretry;
    payDlg.dataset.busy = '1';
    payStep('Ödeme sayfası hazırlanıyor', 'Shopier\'e yönlendiriliyorsunuz.');
    try { const r = await api(`/odeme/${id}`, { method: 'POST', headers: { 'x-order-token': orders[id].token } }); location.href = r.url }
    catch (err) { delete payDlg.dataset.busy; payError(err.message) }
  });
  // Shopier'den başka bir sayfaya dönülürse: bekleyen siparişin sonucunu haber ver
  function checkPending() {
    const ids = Object.keys(orders).filter(id => !orders[id].paid && !orders[id].told && Date.now() - orders[id].at < 864e5);
    ids.slice(-1).forEach(id => api(`/siparis/${id}?t=${encodeURIComponent(orders[id].token)}`).then(o => {
      if (location.hash === '#siparis-' + id) return;
      if (o.status === 'odendi') { drawOrder(o); toast(`Siparişiniz (${id}) alındı.`, 'Siparişi gör', '#siparis-' + id) }
      else if (o.status === 'odenmedi') { orders[id].told = true; saveOrders(); toast(`${id} numaralı siparişin ödemesi tamamlanmadı.`, 'Ayrıntılar', '#siparis-' + id) }
    }).catch(() => {}));
  }
  // Sözleşme bağlantıları: metinler yönetim panelinde (Sayfalar) yazılır, ödeme sırasında pencerede açılır
  const DOC = { on: 'onbilgi', ms: 'mesafeli' };
  const pageCache = {};
  const getPage = slug => (pageCache[slug] ||= fetch(`${SHOP.api}/sayfa/${slug}`).then(r => (r.ok ? r.json() : null)).catch(() => null).then(p => (p || (delete pageCache[slug], null))));
  $('#payPage').addEventListener('click', async e => {
    const d = e.target.closest('[data-doc]'); if (!d) return;
    e.preventDefault();
    payDlg.innerHTML = `<div class="pd-spin"></div><p>Yükleniyor…</p>`; payDlg.showModal();
    const pg = await getPage(DOC[d.dataset.doc]);
    payDlg.innerHTML = pg ? `<div class="doc-dlg"><h3>${esc(pg.title)}</h3><div class="doc-txt">${mdLite(pg.body)}</div></div><div class="ok-b one"><button class="btn" data-pdclose>Kapat</button></div>`
      : `<span class="ok-i">i</span><h3>${esc(d.textContent)}</h3><p>Metin şu an yüklenemedi. Lütfen biraz sonra tekrar deneyin${contacts().length ? ' ya da bize ulaşın' : ''}.</p><div class="ok-b one"><button class="btn" data-pdclose>Tamam</button></div>`;
  });

  // ---------- İçerik sayfaları (#sayfa-anahtar) ve Siparişlerim ----------
  async function renderDoc(slug) {
    const el = $('#docPage'), title = PAGE_TITLES[slug];
    el.innerHTML = `<div class="doc"><nav class="crumbs"><button data-home>Anı Defterim</button>›<span>${esc(title)}</span></nav><h1>${esc(title)}</h1><div class="doc-txt"><div class="pd-spin"></div></div></div>`;
    document.title = `${title} | ${SHOP.name}`;
    const pg = SHOP.pages[slug] ? await getPage(slug) : null;
    if (location.hash !== '#sayfa-' + slug) return;
    const box = el.querySelector('.doc-txt'), c = contactHtml();
    if (pg) el.querySelector('h1').textContent = pg.title;
    box.innerHTML = (pg ? mdLite(pg.body) : slug === 'iletisim' ? '' : '<p>Bu sayfa hazırlanıyor. Sorularınız için bize ulaşabilirsiniz.</p>')
      + (slug === 'iletisim' || !pg ? `${c ? `<div class="doc-contact mhelp">${c}</div>` : ''}${SHOP.address && slug === 'iletisim' ? `<p><b>Adres:</b> ${esc(SHOP.address)}</p>` : ''}` : '');
  }
  function renderMyOrders() {
    const ids = Object.keys(orders).sort((a, b) => orders[b].at - orders[a].at);
    document.title = `Siparişlerim | ${SHOP.name}`;
    $('#docPage').innerHTML = `<div class="doc"><nav class="crumbs"><button data-home>Anı Defterim</button>›<span>Siparişlerim</span></nav><h1>Siparişlerim</h1>
      ${ids.length ? `<p>Bu cihazdan verdiğiniz siparişler:</p><ul class="myord">${ids.map(id => `<li><a href="#siparis-${esc(id)}"><b>${esc(id)}</b><span>${new Date(orders[id].at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</span><span>${orders[id].paid ? 'Ödendi' : 'Durumu gör'} ›</span></a></li>`).join('')}</ul>`
        : '<p>Bu cihazdan verilmiş bir sipariş yok. Başka bir cihazdan sipariş verdiyseniz sipariş numaranızla bize ulaşabilirsiniz.</p>'}
      ${contactHtml() ? `<div class="doc-contact mhelp">${contactHtml()}</div>` : ''}</div>`;
  }

  // ---------- Sayfa geçişleri (adres çubuğundaki #) ----------
  const titles = {}, baseTitle = document.title;
  function go(h) { if (location.hash.slice(1) === h) route(); else location.hash = h }
  function show(view) {
    if (view !== 'docPage') document.title = baseTitle;
    ['home', 'list', 'pdp', 'cartPage', 'cz', 'payPage', 'ordPage', 'docPage'].forEach(v => ($('#' + v).hidden = v !== view));
    document.body.classList.toggle('cz-view', view === 'cz');
    if (czOk.open) czOk.close();
    document.body.classList.toggle('checkout', ['cartPage', 'payPage', 'ordPage'].includes(view));
    document.body.classList.toggle('pay-view', view === 'payPage');
    if (payDlg.open && !payDlg.dataset.busy) payDlg.close();
    document.body.classList.toggle('pdp-view', view === 'pdp');
    closeNav(); closeSide(); closeMS(); sugg.hidden = true;
    if (rvDlg.open) closeReel();
    scrollTo({ top: 0 });
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    let m;
    if (h === 'sepet') { renderCart(); show('cartPage') }
    else if (h === 'odeme') { if (renderPay()) show('payPage') }
    else if ((m = h.match(/^siparis-(AD-[A-Z0-9]{8})~([A-Z0-9]{24})$/))) { // e-postadaki bağlantı: başka cihazda da açılır
      orders[m[1]] = { ...(orders[m[1]] || { at: Date.now() }), token: m[2] }; saveOrders();
      history.replaceState(null, '', '#siparis-' + m[1]); renderOrder(m[1]); show('ordPage') }
    else if ((m = h.match(/^siparis-([A-Za-z0-9-]+)$/))) { renderOrder(m[1]); show('ordPage') }
    else if ((m = h.match(/^urun-(\d+)$/)) && byId(m[1])) { renderPdp(byId(m[1])); show('pdp') }
    else if ((m = h.match(/^(ozellestir|duzenle)-(\w+)(?:\/(\w+))?$/)) && openCz(m[1], m[2], m[3])) show('cz')
    else if ((m = h.match(/^k-([a-z]+)$/)) && TAGN[m[1]]) { renderList(titles[m[1]] || TAGN[m[1]], filterTag(m[1]), '', m[1]); show('list') }
    else if ((m = h.match(/^sayfa-([a-z]+)$/)) && PAGE_TITLES[m[1]]) { show('docPage'); renderDoc(m[1]) }
    else if (h === 'siparislerim') { renderMyOrders(); show('docPage') }
    else if (h === 'arama' && lastResult) { renderList(lastResult.title, lastResult.items, lastResult.note); show('list') }
    else { renderHome(); show('home') }
  }
  addEventListener('hashchange', route);

  // ---------- Tıklamalar ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-reel],[data-rv],[data-home],[data-more],[data-fav],[data-custom],[data-add],[data-tag],[data-scroll],[data-q],[data-rm],[data-dup],[data-go],[data-acc],[data-gal],[data-thumb],[data-tab],.logo,.help-link,.sg-item');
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
    else if (ds.custom) go('ozellestir-' + ds.custom);
    else if (ds.add) addToCart(+ds.add);
    else if (ds.tag) { e.preventDefault(); titles[ds.tag] = ds.title; go('k-' + ds.tag) }
    else if (ds.scroll) { const r = el.closest('.sec').querySelector('.row'); r.scrollBy({ left: +ds.scroll * r.clientWidth * 0.8, behavior: 'smooth' }) }
    else if (ds.q) { const l = cart[+ds.q], lf = byId(l.id).left; if (+ds.d > 0 && lf != null && inCart(l.id) >= lf) { toast(`Bu üründen stokta ${lf} adet var.`); return } l.qty += +ds.d; if (l.qty < 1) cart.splice(+ds.q, 1); save(); renderCart(); if (l.qty < 1) gcPhotos() }
    else if (ds.rm) { cart.splice(+ds.rm, 1); save(); renderCart(); gcPhotos() }
    else if (ds.dup) { const l = cart[+ds.dup]; cart.splice(+ds.dup + 1, 0, { ...l, key: uid(), photos: l.photos && l.photos.map(x => x && { ...x }) }); save(); renderCart(); toast('Ürün çoğaltıldı. Düzenle ile farklı bir isim veya fotoğraf seçebilirsin.') }
    else if ('acc' in ds) { const li = el.parentElement, o = li.classList.toggle('open'); el.setAttribute('aria-expanded', o) }
    else if (ds.gal) setGal(galIdx + +ds.gal);
    else if (ds.thumb) setGal(+ds.thumb);
    else if (ds.tab) { $$('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === el)); $('#tab0').hidden = ds.tab !== '0'; $('#tab1').hidden = ds.tab !== '1' }
    else if (ds.go) go(ds.go);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeNav(); closeMS(); sugg.hidden = true } });
  $('#favBtn').onclick = () => { titles.fav = 'Favorilerim'; go('k-fav') };
  $('#cartBtn').onclick = () => go('sepet');
  $('#userBtn').onclick = () => go('siparislerim');
  $$('.facc').forEach(b => b.addEventListener('click', () => { if (!matchMedia('(max-width: 900px)').matches) return; const o = b.closest('.fcol').classList.toggle('open'); b.setAttribute('aria-expanded', o) }));
  // Alt bilgi: sayfalar, iletişim ve sosyal medya (panel > Ayarlar / Sayfalar)
  $('#footHelp').innerHTML = Object.keys(PAGE_TITLES).filter(k => k === 'iletisim' || SHOP.pages[k]).map(k => `<a href="#sayfa-${k}">${esc(SHOP.pages[k] || PAGE_TITLES[k])}</a>`).join('') + '<a href="#siparislerim">Siparişlerim</a>';
  $$('#social a').forEach(a => { const u = SHOP[a.dataset.s]; a.hidden = !u; if (u) a.href = u });
  $('#social').hidden = !$$('#social a').some(a => !a.hidden);
  $('#perkShip').textContent = SHOP.freeShipping > 0 ? `${SHOP.freeShipping.toLocaleString('tr-TR')} TL Üzeri Ücretsiz Kargo` : 'Ücretsiz Kargo';
  $('#yr').textContent = new Date().getFullYear();
  $('#footCats').innerHTML = FOOT_CATS.filter(g => TAGN[g] && has(g)).map(g => `<a href="#k-${g}" data-tag="${g}" data-title="${TAGN[g]}">${TAGN[g]}</a>`).join('');

  // Shopier'den geri tuşuyla dönülünce tarayıcı sayfayı önbellekten açabilir: açık kalan "yönlendiriliyor" penceresini kapat
  addEventListener('pageshow', e => { if (e.persisted) { delete payDlg.dataset.busy; if (payDlg.open) payDlg.close(); route() } });
  renderCounts();
  route();
  checkPending();
}
