// Mağaza verileri: ürünleri, menüyü ve kampanyaları buradan düzenleyin.
// Ürün alanları:
//   id, name (ad), type (çizim türü), price (satış fiyatı), old (eski fiyat, yoksa boş),
//   tags (hangi menü/kategoride görüneceği),
//   isNew (Yeni etiketi), free (kargo bedava), camp (kampanya: '5al4' veya '2y30'),
//   custom (isim yazdırılabilir), photo (fotoğraf yüklenebilir), label (çizimdeki örnek isim),
//   field (özelleştirmede isim alanının başlığı), c, c2, bg (çizim renkleri), desc (açıklama)
// Özelleştirme alanları:
//   opts: seçenekler, ör. { t: 'Kâğıt Tipi', v: [['Mat', 'açıklama'], ['Parlak', 'açıklama']] }
//         renk seçeneği için color: true ve v: [['Renk adı', '#renkkodu']] (ilk renk ürünün c rengiyle aynı olmalı)
//   photos: en fazla yüklenebilecek fotoğraf sayısı (müşteri daha azını yükleyebilir), minPhotos: en az kaç fotoğraf gerektiği (yoksa 1), ratio: baskı oranı ('2:3' gibi), fixed: true ise oran fotoğrafa göre dönmez,
//   slot: fotoğraf kutusunun adı, unit: sayaçta yazan birim ('adet' ya da 'fotoğraf'),
//   minPx: fotoğrafın kısa kenarı bundan küçükse "düşük çözünürlük" uyarısı gösterilir,
//   letter: true ise mektup metni yazılır
//   print: baskı ölçüsü (cm) ve düzeni: { w, h, kind: 'photo' | 'polaroid' | 'strip' | 'sticker', copies, label }
//          Yönetim panelindeki "Baskı" sekmesi fotoğrafları bu ölçüde, 300 DPI baskıya hazır dosya olarak verir.
//   imgs: ürün fotoğrafları (ör. ['img/defter1.jpg']); yoksa çizim gösterilir. Panelden eklenen ürünlerde otomatik dolar.

window.SHOP = {
  name: 'Anı Defterim',
  freeShipping: 1250,
  shippingFee: 89.9,
  // İletişim, sosyal medya ve duyuru metni yönetim panelinden (Ayarlar) girilir; boş olanlar sitede gösterilmez.
  phone: '', whatsapp: '', email: '', address: '', company: '',
  instagram: '', tiktok: '', youtube: '', facebook: '', x: '',
  announce: 'Yılbaşı koleksiyonu burada · Yeni yıl anı defterleri, stickerlar ve polaroid baskılarla yılın anılarını biriktirin', announceTag: 'yilbasi',
  shipNote: '1–3 iş günü içinde hazırlanıp kargoya verilir.',
  // Ödeme sunucusunun adresi (Cloudflare Pages'te site ile aynı yerde çalışır). Ödeme yapılmazsa sipariş kaç dakika sonra "ödenmedi" sayılır:
  api: '/api',
  payTimeoutMin: 30,
  // Panelden yazılan içerik/yasal sayfalar ({ anahtar: başlık }); /api/katalog.js doldurur
  pages: {}
};

window.CAMPAIGNS = {
  '5al4': { label: '5 al 4 öde', calc: (q, price) => Math.floor(q / 5) * price },
  '2y30': { label: '2. ürün %30 indirimli', calc: (q, price) => Math.floor(q / 2) * price * 0.3 }
};

// Sepet tutarı: tarayıcı ve ödeme sunucusu aynı hesabı kullanır (sunucu tutarı kendisi hesaplar, müşteriden gelen tutara güvenmez).
// Aynı ürünün farklı satırları kampanyada birlikte sayılır.
window.cartTotals = function (lines) {
  const r2 = n => Math.round(n * 100) / 100;
  const qOf = {};
  let sub = 0, saving = 0;
  lines.forEach(l => (qOf[l.id] = (qOf[l.id] || 0) + l.qty));
  const out = lines.map(l => {
    const p = PRODUCTS.find(x => x.id === +l.id), gross = p.price * l.qty, all = qOf[l.id];
    const off = p.camp ? CAMPAIGNS[p.camp].calc(all, p.price) * l.qty / all : 0;
    sub += gross; saving += off;
    return { ...l, p, gross, off };
  });
  const net = r2(sub - saving), free = net >= SHOP.freeShipping || out.some(l => l.p.free);
  const ship = lines.length && !free ? SHOP.shippingFee : 0;
  return { lines: out, sub: r2(sub), saving: r2(saving), net, ship, free, total: r2(net + ship) };
};

// Yönetim panelinden yapılan değişiklikler (yeni ürünler, ürün düzenlemeleri, fiyat, tükendi/gizli, yeni kategoriler, kargo ücreti).
// Site açılırken /api/katalog.js bu fonksiyonu çağırır; ödeme sunucusu da aynı değişiklikleri uygular.
// ov = { p: { [id]: { ...değişen alanlar, state: 'sale' | 'out' | 'hidden' } },   // bu dosyadaki ürünler
//        np: { [id]: { ...tam ürün, state } },                                   // panelden eklenen ürünler
//        cats: { [anahtar]: 'Kategori adı' }, shop: { shippingFee, freeShipping, payTimeoutMin },
//        slides: [ ...ana sayfa bannerları (SLIDES biçiminde), hidden: true olanlar gösterilmez ] }
window.applyCatalog = function (ov) {
  ov = ov || {};
  const clone = x => JSON.parse(JSON.stringify(x));
  if (!window._BASE) {
    window._BASE = clone(PRODUCTS);
    window._SHOP0 = { shippingFee: SHOP.shippingFee, freeShipping: SHOP.freeShipping, payTimeoutMin: SHOP.payTimeoutMin };
    window._SHOPT0 = {}; for (const k in SHOP) if (typeof SHOP[k] === 'string' && !['name', 'api'].includes(k)) _SHOPT0[k] = SHOP[k];
    window._CAT0 = { TAGN: { ...TAGN }, SHORTN: { ...SHORTN }, MAIN: [...MAIN_CATS], MENU: [...MENU] };
    window._SLIDES0 = clone(window.SLIDES || []);
  }
  const out = [];
  const put = (src, o) => {
    const p = { ...src, ...o };
    if (o.old === 0 || !(p.old > p.price)) delete p.old;
    p.out = o.state === 'out';
    delete p.state;
    if (o.state !== 'hidden' && p.name && p.price > 0) out.push(p);
  };
  _BASE.forEach(b => put(clone(b), clone((ov.p || {})[b.id] || {})));
  Object.values(ov.np || {}).forEach(n => put(clone(n), { state: n.state }));
  PRODUCTS.length = 0; PRODUCTS.push(...out);
  // kategoriler: önce başlangıç hâline dön, sonra paneldekileri ekle (menüde "Tüm Ürünler"in önünde görünür)
  [['TAGN', TAGN], ['SHORTN', SHORTN]].forEach(([k, obj]) => { for (const t in obj) if (!(t in _CAT0[k])) delete obj[t] });
  MAIN_CATS.length = 0; MAIN_CATS.push(..._CAT0.MAIN);
  MENU.length = 0; MENU.push(..._CAT0.MENU);
  const at = MENU.findIndex(m => m.tag === 'all');
  Object.entries(ov.cats || {}).forEach(([k, n], i) => {
    TAGN[k] = n; SHORTN[k] = n; MAIN_CATS.push(k);
    MENU.splice(at < 0 ? MENU.length : at + i, 0, { t: n, tag: k });
  });
  // ana sayfa bannerları: panelde kaydedildiyse onlar (gizliler hariç), yoksa bu dosyadaki SLIDES
  if (window.SLIDES) { SLIDES.length = 0; SLIDES.push(...clone(Array.isArray(ov.slides) ? ov.slides : _SLIDES0).filter(s => !s.hidden)) }
  const sh = ov.shop || {};
  for (const k in _SHOP0) SHOP[k] = sh[k] >= 0 && sh[k] !== null && sh[k] !== '' ? +sh[k] : _SHOP0[k];
  for (const k in _SHOPT0) SHOP[k] = typeof sh[k] === 'string' && (sh[k] || k === 'announce' || k === 'announceTag') ? sh[k] : _SHOPT0[k];
  if (ov.pages) SHOP.pages = ov.pages;
  // ödenen siparişlerden sayılan satış adetleri ("Çok Satanlar" sıralaması)
  PRODUCTS.forEach(p => {
    p.sold = (ov.sold || {})[p.id] || 0;
    // stok takibi: kalan = stok - (stok girildikten sonra satılan); 0 ise tükendi
    if (p.stock != null) { p.left = Math.max(0, p.stock - (p.sold - (p.stockAt || 0))); if (!p.left) p.out = true } else delete p.left;
  });
};

window.PRODUCTS = [
  { id: 1, name: 'Kişiye Özel Kapaklı Anı Defteri', type: 'journal', price: 449.9, old: 549.9, tags: ['defter', 'sevgili', 'arkadas', 'dogumgunu'], custom: true, field: 'Kapağa yazılacak isim', label: 'Anılarımız', c: '#c2185b', c2: '#f8bbd0', bg: '#fdeef3', opts: [{ t: 'Kapak Rengi', color: true, v: [['Fuşya', '#c2185b'], ['Lacivert', '#1f3a5f'], ['Yeşil', '#1f6b45'], ['Kırmızı', '#e24c3b'], ['Hardal', '#d9a404'], ['Siyah', '#26262b']] }], desc: '120 sayfa, krem rengi kalın kâğıtlı, sert kapaklı anı defteri. Kapağına istediğiniz ismi yazıyoruz; fotoğraf yapıştırmaya uygun sayfalar.' },
  { id: 2, name: 'Seyahat Anı Defteri – Harita Kapak', type: 'journal', price: 499.9, old: 599.9, tags: ['defter', 'seyahat'], custom: true, field: 'Kapağa yazılacak isim', label: 'Yolculuk', c: '#1f5a7a', c2: '#f2b84b', bg: '#e6f0f6', opts: [{ t: 'Kapak Rengi', color: true, v: [['Petrol', '#1f5a7a'], ['Kahve', '#6d4c41'], ['Yeşil', '#1f6b45'], ['Siyah', '#26262b']] }], desc: 'Gittiğiniz şehirleri, biletleri ve fotoğrafları biriktireceğiniz seyahat defteri. Harita desenli kapak, cepli arka sayfa.' },
  { id: 3, name: 'Bebek Anı Defteri – İlk Yılım', type: 'journal', price: 549.9, old: 649.9, tags: ['defter', 'bebek', 'aile'], custom: true, photo: true, field: 'Bebeğin adı', label: 'Defne', c: '#90caf9', c2: '#f48fb1', bg: '#eaf4fd', opts: [{ t: 'Kapak Rengi', color: true, v: [['Mavi', '#90caf9'], ['Pembe', '#f48fb1'], ['Krem', '#d9c7a1'], ['Mint', '#80cbc4']] }], print: { w: 12, h: 9, kind: 'photo', label: 'Defter kapağı 12x9' }, photos: 1, ratio: '4:3', fixed: true, slot: 'Kapak Fotoğrafı', desc: 'Doğumdan ilk yaş gününe kadar her ayı dolduracağınız yönlendirmeli sayfalar. Kapağa bebeğin adı ve fotoğrafı basılır.' },
  { id: 4, name: 'Sevgili Anı Defteri – Bizim Hikayemiz', type: 'journal', price: 474.9, old: 549.9, tags: ['defter', 'sevgili', 'yildonumu'], camp: '2y30', custom: true, field: 'Kapağa yazılacak isimler', label: 'Sen ve Ben', c: '#e24c3b', c2: '#ffd7cf', bg: '#fbe9e6', opts: [{ t: 'Kapak Rengi', color: true, v: [['Kırmızı', '#e24c3b'], ['Bordo', '#7a1f2b'], ['Fuşya', '#c2185b'], ['Lacivert', '#1f3a5f']] }], desc: 'İlk buluşmadan bugüne anılarınızı yazacağınız, soru sayfalı çift defteri. Kapağa isimlerinizi yazıyoruz.' },
  { id: 5, name: 'Yılbaşı Anı Defteri – Yeni Yıl Planlayıcı', type: 'journal', price: 399.9, old: 479.9, tags: ['defter', 'yilbasi'], isNew: true, custom: true, field: 'Kapağa yazılacak isim', label: '2027', c: '#1f6b45', c2: '#f2b84b', bg: '#e8f2ec', opts: [{ t: 'Kapak Rengi', color: true, v: [['Yeşil', '#1f6b45'], ['Kırmızı', '#c62828'], ['Lacivert', '#1f3a5f']] }], desc: 'Geçen yılın anılarını ve yeni yılın hedeflerini yazacağınız, aylık sayfalı defter. Kapağa adınız ve yıl basılır.' },
  { id: 6, name: 'Arkadaşlık Anı Defteri', type: 'journal', price: 424.9, tags: ['defter', 'arkadas', 'dogumgunu'], custom: true, field: 'Kapağa yazılacak isim', label: 'Kankam', c: '#7e57c2', c2: '#ffc93c', bg: '#f1ecfa', opts: [{ t: 'Kapak Rengi', color: true, v: [['Mor', '#7e57c2'], ['Turkuaz', '#26a69a'], ['Turuncu', '#ff8a65'], ['Fuşya', '#c2185b']] }], desc: 'Birlikte doldurmak için eğlenceli sorular, liste sayfaları ve fotoğraf alanları olan arkadaşlık defteri.' },
  { id: 7, name: 'Başlangıç Anı Defteri Seti', type: 'set', price: 899.9, old: 1099.9, tags: ['set', 'defter', 'sticker', 'bant', 'yilbasi'], free: true, custom: true, field: 'Deftere yazılacak isim', label: 'Elif', c: '#e24c3b', c2: '#f2b84b', bg: '#fdf1e4', opts: [{ t: 'Defter Rengi', color: true, v: [['Kırmızı', '#e24c3b'], ['Yeşil', '#1f6b45'], ['Lacivert', '#1f3a5f'], ['Fuşya', '#c2185b']] }], desc: 'İsimli anı defteri, 3 sticker paketi, 4\'lü washi bant ve 20 polaroid baskı kuponu tek kutuda.' },
  { id: 8, name: 'Seyahat Anı Defteri Seti', type: 'set', price: 1149.9, old: 1349.9, tags: ['set', 'defter', 'seyahat'], free: true, custom: true, field: 'Deftere yazılacak isim', label: 'Rota', c: '#1f5a7a', c2: '#f2b84b', bg: '#e6f0f6', opts: [{ t: 'Defter Rengi', color: true, v: [['Petrol', '#1f5a7a'], ['Kahve', '#6d4c41'], ['Yeşil', '#1f6b45']] }], desc: 'Harita kapaklı defter, şehir stickerları, bilet cebi, kraft bant ve mini fotoğraf baskı kuponu.' },
  { id: 9, name: 'Bebek Anı Defteri Seti', type: 'set', price: 1249.9, old: 1449.9, tags: ['set', 'defter', 'bebek', 'aile'], free: true, isNew: true, custom: true, photo: true, field: 'Bebeğin adı', label: 'Defne', c: '#90caf9', c2: '#f48fb1', bg: '#eaf4fd', opts: [{ t: 'Defter Rengi', color: true, v: [['Mavi', '#90caf9'], ['Pembe', '#f48fb1'], ['Mint', '#80cbc4']] }], print: { w: 12, h: 9, kind: 'photo', label: 'Defter kapağı 12x9' }, photos: 1, ratio: '4:3', fixed: true, slot: 'Kapak Fotoğrafı', desc: 'Fotoğraflı kapaklı bebek defteri, ay kartları, pastel stickerlar ve 40 adet mini fotoğraf baskı.' },
  { id: 10, name: 'Sevgili Anı Defteri Seti', type: 'set', price: 999.9, old: 1199.9, tags: ['set', 'defter', 'sevgili', 'yildonumu'], custom: true, field: 'Deftere yazılacak isimler', label: 'Biz', c: '#c2185b', c2: '#f8bbd0', bg: '#fdeef3', opts: [{ t: 'Defter Rengi', color: true, v: [['Fuşya', '#c2185b'], ['Kırmızı', '#e24c3b'], ['Bordo', '#7a1f2b']] }], desc: 'İsimli çift defteri, kalp stickerlar, mum mühür ve 20 polaroid baskı tek kutuda.' },
  { id: 11, name: 'Polaroid Fotoğraf Baskı (20 Adet)', type: 'polaroid', price: 249.9, old: 299.9, tags: ['foto', 'polaroid', 'sevgili', 'arkadas', 'yilbasi'], camp: '5al4', photo: true, c: '#ff8a65', c2: '#26a69a', bg: '#fff1ea', opts: [{ t: 'Kâğıt Tipi', v: [['Mat', 'Parlamayan, zarif yüzey'], ['Parlak', 'Canlı ve parlak renkler']] }], print: { w: 8.8, h: 10.7, kind: 'polaroid', label: 'Polaroid 8,8x10,7' }, photos: 20, ratio: '1:1', slot: 'Polaroid', unit: 'adet', desc: 'Telefonunuzdaki fotoğrafları 8,8x10,7 cm polaroid çerçeveli, mat kâğıda basıyoruz. Alt boşluğa not yazabilirsiniz.' },
  { id: 12, name: 'Mini Fotoğraf Baskı 6x9 (40 Adet)', type: 'prints', price: 279.9, old: 329.9, tags: ['foto', 'mini', 'defter'], camp: '5al4', photo: true, c: '#26a69a', c2: '#ff8a65', bg: '#e6f6f4', opts: [{ t: 'Kâğıt Tipi', v: [['Mat', 'Parlamayan, zarif yüzey'], ['Parlak', 'Canlı ve parlak renkler']] }], print: { w: 6, h: 9, kind: 'photo', label: 'Mini 6x9' }, photos: 40, ratio: '2:3', slot: 'Baskı', unit: 'adet', minPx: 600, desc: 'Anı defterine yapıştırmak için ideal 6x9 cm mini baskılar. Parlak veya mat kâğıt.' },
  { id: 13, name: '10x15 Fotoğraf Baskı (50 Adet)', type: 'prints', price: 399.9, old: 499.9, tags: ['foto', 'aile'], photo: true, c: '#5b8def', c2: '#ffc93c', bg: '#e8eefc', opts: [{ t: 'Kâğıt Tipi', v: [['Mat', 'Parlamayan, zarif yüzey'], ['Parlak', 'Canlı ve parlak renkler']] }], print: { w: 10, h: 15, kind: 'photo', label: '10x15' }, photos: 50, ratio: '2:3', slot: 'Baskı', unit: 'adet', minPx: 1000, desc: 'Klasik 10x15 cm fotoğraf baskı, kalın fotoğraf kâğıdı. Albüm ve çerçeveler için.' },
  { id: 14, name: '15x21 Fotoğraf Baskı (20 Adet)', type: 'prints', price: 349.9, tags: ['foto', 'aile'], photo: true, c: '#1f6b45', c2: '#f2b84b', bg: '#eef4ea', opts: [{ t: 'Kâğıt Tipi', v: [['Mat', 'Parlamayan, zarif yüzey'], ['Parlak', 'Canlı ve parlak renkler']] }], print: { w: 15, h: 21, kind: 'photo', label: '15x21' }, photos: 20, ratio: '5:7', slot: 'Baskı', unit: 'adet', minPx: 1400, desc: 'Daha büyük boyutta net baskı isteyenler için 15x21 cm fotoğraf baskı.' },
  { id: 15, name: 'Fotoğraf Şeridi Baskı (10 Adet)', type: 'strip', price: 199.9, old: 249.9, tags: ['foto', 'mini', 'sevgili', 'arkadas'], isNew: true, photo: true, c: '#1d1d24', c2: '#f2b84b', bg: '#f3efe9', print: { w: 5, h: 15, kind: 'strip', copies: 10, label: 'Şerit 5x15' }, photos: 4, minPhotos: 4, ratio: '4:3', fixed: true, slot: 'Kare', desc: 'Seçtiğiniz 4 fotoğraf, fotoğraf kabini tarzında şeride dizilir ve aynı şeritten 10 adet basılır. Ajandaya ve deftere ayraç olarak da kullanılır.' },
  { id: 16, name: '30x40 Poster Baskı', type: 'frame', price: 349.9, old: 429.9, tags: ['foto', 'poster'], photo: true, c: '#a1887f', c2: '#4db6ac', bg: '#f4efe9', opts: [{ t: 'Kâğıt Tipi', v: [['Mat', 'Parlamayan poster kâğıdı'], ['Saten', 'Hafif parlak, canlı renkler']] }], print: { w: 30, h: 40, kind: 'photo', label: 'Poster 30x40' }, photos: 1, ratio: '3:4', slot: 'Poster Fotoğrafı', minPx: 1800, desc: 'Fotoğrafınızı 30x40 cm mat poster kâğıdına basıyoruz. Duvarınız için büyük boy anı.' },
  { id: 17, name: '50x70 Büyük Boy Poster Baskı', type: 'frame', price: 549.9, old: 649.9, tags: ['foto', 'poster', 'aile'], photo: true, free: true, c: '#3e2723', c2: '#ff8a65', bg: '#efe7e1', opts: [{ t: 'Kâğıt Tipi', v: [['Mat', 'Parlamayan poster kâğıdı'], ['Saten', 'Hafif parlak, canlı renkler']] }], print: { w: 50, h: 70, kind: 'photo', label: 'Poster 50x70' }, photos: 1, ratio: '5:7', slot: 'Poster Fotoğrafı', minPx: 2400, desc: '50x70 cm büyük boy, yüksek çözünürlüklü poster baskı. Rulo halinde, korumalı kutuda gönderilir.' },
  { id: 18, name: 'Pastel Çiçek Sticker Paketi (120 Adet)', type: 'stickers', price: 129.9, old: 159.9, tags: ['sticker', 'defter'], camp: '5al4', c: '#f48fb1', c2: '#ffd54f', bg: '#fdeef3', desc: 'Anı defteri ve ajandalar için kesimli, mat pastel çiçek stickerları. 6 yaprak, 120 adet.' },
  { id: 19, name: 'Seyahat Temalı Sticker Seti', type: 'stickers', price: 149.9, tags: ['sticker', 'seyahat'], camp: '5al4', c: '#1f5a7a', c2: '#f2b84b', bg: '#e6f0f6', desc: 'Uçak, bavul, pul ve şehir stickerları. Seyahat defterinizi süslemek için 90 parça.' },
  { id: 20, name: 'Yılbaşı Sticker Paketi', type: 'stickers', price: 119.9, old: 149.9, tags: ['sticker', 'yilbasi'], isNew: true, camp: '5al4', c: '#c62828', c2: '#2e7d4f', bg: '#fdecec', desc: 'Çam ağacı, kar tanesi ve hediye kutusu stickerları. Yılbaşı sayfalarınız ve kartlarınız için.' },
  { id: 21, name: 'Kişiye Özel İsim Stickerı (48 Adet)', type: 'stickers', price: 179.9, tags: ['sticker', 'bebek', 'aile'], custom: true, field: 'Stickera yazılacak isim', label: 'Ada', c: '#7e57c2', c2: '#ffc93c', bg: '#f1ecfa', opts: [{ t: 'Sticker Rengi', color: true, v: [['Mor', '#7e57c2'], ['Turkuaz', '#26a69a'], ['Pembe', '#ec407a'], ['Lacivert', '#1f3a5f']] }], desc: 'İsim yazılı, suya dayanıklı yuvarlak stickerlar. Defter, kalem kutusu ve eşyalar için.' },
  { id: 22, name: 'Fotoğraflı Sticker Baskı (24 Adet)', type: 'stickers', price: 229.9, old: 269.9, tags: ['sticker', 'foto', 'sevgili'], photo: true, c: '#ec407a', c2: '#5b8def', bg: '#fde4ec', print: { w: 5, h: 5, kind: 'sticker', label: 'Sticker 5x5' }, photos: 24, ratio: '1:1', slot: 'Sticker', unit: 'adet', desc: 'Kendi fotoğraflarınızdan kesimli sticker baskı. Anı defterine doğrudan yapıştırılır.' },
  { id: 23, name: 'Washi Bant Seti – Pastel (6\'lı)', type: 'washi', price: 159.9, old: 189.9, tags: ['bant', 'aksesuar', 'defter'], camp: '5al4', c: '#f48fb1', c2: '#80cbc4', bg: '#fdf1f4', desc: 'Elle yırtılabilen, iz bırakmayan 6 desenli washi bant. Fotoğraf ve not yapıştırmak için.' },
  { id: 24, name: 'Vintage Kraft Washi Bant Seti', type: 'washi', price: 169.9, tags: ['bant', 'aksesuar', 'seyahat'], camp: '5al4', c: '#a1887f', c2: '#3e2723', bg: '#f4efe9', desc: 'Harita, pul ve el yazısı desenli 5\'li kraft washi bant seti.' },
  { id: 25, name: 'Desenli Baskı Kâğıt Seti – Çiçekli (24 Yaprak)', type: 'pattern', price: 189.9, old: 229.9, tags: ['desen', 'defter'], c: '#e24c3b', c2: '#f8bbd0', bg: '#fdf0ec', desc: 'A5 boyutunda, 12 farklı çiçek desenli baskı kâğıdı. Arka plan, zarf ve kolaj için.' },
  { id: 26, name: 'Desenli Baskı Kâğıt Seti – Vintage Harita', type: 'pattern', price: 189.9, tags: ['desen', 'seyahat'], isNew: true, c: '#1f5a7a', c2: '#d9c7a1', bg: '#eef2ee', desc: 'Eski harita, bilet ve gazete desenli 24 yaprak baskı kâğıdı.' },
  { id: 27, name: 'Kişiye Özel Mektup Gönderimi', type: 'letter', price: 149.9, tags: ['mektup', 'sevgili', 'arkadas', 'dogumgunu'], custom: true, field: 'Mektubun alıcısının adı', label: 'Sevgili Ayşe', c: '#c2185b', c2: '#f3e3c8', bg: '#f6efe4', letter: true, opts: [{ t: 'Mektup Kâğıdı', v: [['Krem', 'Klasik krem, hafif dokulu'], ['Çiçekli', 'Kenarları çiçek desenli'], ['Kraft', 'Doğal kahverengi kâğıt']] }], desc: 'Mektubunuzu siz yazın, biz kokulu kâğıda basıp zarflayalım ve istediğiniz adrese gönderelim.' },
  { id: 28, name: 'El Yazısı Mektup + Mum Mühür', type: 'letter', price: 249.9, old: 299.9, tags: ['mektup', 'sevgili', 'yildonumu'], camp: '2y30', custom: true, field: 'Mektubun alıcısının adı', label: 'Canım', c: '#7a1f2b', c2: '#f3e3c8', bg: '#f6efe4', letter: true, opts: [{ t: 'Mühür Rengi', color: true, v: [['Bordo', '#7a1f2b'], ['Lacivert', '#1f3a5f'], ['Yeşil', '#1f6b45'], ['Altın', '#b8892b']] }, { t: 'Mektup Kâğıdı', v: [['Krem', 'Klasik krem, hafif dokulu'], ['Kraft', 'Doğal kahverengi kâğıt']] }], desc: 'Mektubunuz el yazısıyla yazılır, mum mühürle kapatılır ve pullu zarfla gönderilir.' },
  { id: 29, name: 'Mail Club Aylık Üyelik', type: 'club', price: 299.9, tags: ['mailclub', 'mektup', 'yilbasi'], isNew: true, custom: true, field: 'Üyenin adı', label: 'Zeynep', c: '#e24c3b', c2: '#f2b84b', bg: '#fdf1e4', opts: [{ t: 'Zarf Rengi', color: true, v: [['Kırmızı', '#e24c3b'], ['Yeşil', '#1f6b45'], ['Lacivert', '#1f3a5f']] }, { t: 'Başlangıç', v: [['Bu ay', 'İlk zarf 3 iş günü içinde kargoda'], ['Gelecek ay', 'İlk zarf ayın ilk haftası kargoda']] }], desc: 'Her ay kapınıza gelen mektup zarfı: bir mektup, sticker paketi, desenli kâğıt ve küçük sürprizler.' },
  { id: 30, name: 'Mail Club 3 Aylık Üyelik', type: 'club', price: 799.9, old: 899.7, tags: ['mailclub', 'mektup'], free: true, custom: true, field: 'Üyenin adı', label: 'Zeynep', c: '#1f6b45', c2: '#f2b84b', bg: '#e8f2ec', opts: [{ t: 'Zarf Rengi', color: true, v: [['Yeşil', '#1f6b45'], ['Kırmızı', '#e24c3b'], ['Lacivert', '#1f3a5f']] }, { t: 'Başlangıç', v: [['Bu ay', 'İlk zarf 3 iş günü içinde kargoda'], ['Gelecek ay', 'İlk zarf ayın ilk haftası kargoda']] }], desc: '3 ay boyunca her ay bir Mail Club zarfı. Peşin alana kargo bedava ve aylık fiyatına göre indirimli.' },
  { id: 31, name: 'Vintage Kartpostal Seti (12 Adet)', type: 'postcard', price: 139.9, old: 169.9, tags: ['kartpostal', 'mektup', 'seyahat', 'yilbasi'], camp: '5al4', c: '#26a69a', c2: '#f2b84b', bg: '#e6f6f4', desc: 'Arkası yazılabilir 12 farklı tasarım kartpostal. Mektup arkadaşlarınıza göndermek için.' },
  { id: 32, name: 'Mum Mühür Seti', type: 'seal', price: 329.9, old: 379.9, tags: ['aksesuar', 'mektup'], c: '#7a1f2b', c2: '#d9b85c', bg: '#f5ebe0', desc: 'Pirinç mühür başlığı, ahşap sap ve 3 renk mum çubuğu. Zarflarınızı ve defterlerinizi mühürleyin.' }
];

// Menü. Bir öğe ya bağlantıdır: ['Başlık', 'etiket'] ya da alt menüsü olan bir gruptur: { t: 'Başlık', items: [...] }.
// Etiketler ürünlerdeki tags alanıyla eşleşir. hot: true olan öğe menüde renkli görünür.
window.MENU = [
  { t: 'Yılbaşı Koleksiyonu', tag: 'yilbasi', hot: true },
  { t: 'Anı Defterleri', items: [
    ['Tüm Anı Defterleri', 'defter'],
    { t: 'Konuya Göre', items: [['Sevgili Anı Defteri', 'sevgili'], ['Seyahat Anı Defteri', 'seyahat'], ['Bebek Anı Defteri', 'bebek'], ['Arkadaşlık Defteri', 'arkadas']] },
    ['Anı Defteri Setleri', 'set'], ['Kişiye Özel Defterler', 'custom']
  ] },
  { t: 'Fotoğraf Baskı', items: [
    { t: 'Boyuta Göre', items: [['Polaroid Baskı', 'polaroid'], ['Mini Baskı 6x9', 'mini'], ['10x15 ve 15x21 Baskı', 'foto'], ['Büyük Boy & Poster', 'poster']] },
    ['Tüm Fotoğraf Baskıları', 'foto'], ['Fotoğraflı Sticker', 'sticker']
  ] },
  { t: 'Sticker & Bant', items: [
    ['Stickerlar', 'sticker'], ['Washi Bantlar', 'bant'], ['Desenli Baskılar', 'desen'],
    { t: 'Defter Aksesuarları', items: [['Mum Mühür', 'aksesuar'], ['Washi Bant Setleri', 'bant']] }
  ] },
  { t: 'Mektup & Mail Club', items: [
    ['Mektup Gönder', 'mektup'], ['Mail Club Üyeliği', 'mailclub'], ['Kartpostallar', 'kartpostal']
  ] },
  { t: 'Tüm Ürünler', tag: 'all' },
  { t: 'Fırsat Ürünleri', tag: 'firsat' },
  { t: 'Kampanyalar', tag: 'kampanya' }
];

// Etiketlerin sayfa başlıkları ve kategori adları
window.TAGN = {
  defter: 'Anı Defterleri', set: 'Anı Defteri Setleri', sticker: 'Stickerlar', bant: 'Washi Bantlar', desen: 'Desenli Baskılar',
  foto: 'Fotoğraf Baskı', polaroid: 'Polaroid Baskı', mini: 'Mini Fotoğraf Baskı', poster: 'Büyük Boy & Poster Baskı',
  mektup: 'Mektup Gönder', mailclub: 'Mail Club', kartpostal: 'Kartpostallar', aksesuar: 'Defter Aksesuarları',
  sevgili: 'Sevgili Anı Defterleri', arkadas: 'Arkadaşlık Defterleri', aile: 'Aile Anıları', bebek: 'Bebek Anı Defterleri',
  seyahat: 'Seyahat Koleksiyonu', yilbasi: 'Yılbaşı Koleksiyonu', dogumgunu: 'Doğum Günü Anıları', yildonumu: 'Yıldönümü Anıları',
  all: 'Tüm Ürünler', firsat: 'Fırsat Ürünleri', kampanya: 'Kampanyalı Ürünler',
  best: 'En Beğenilenler', new: 'En Yeniler', custom: 'Kişiye Özel Ürünler', fav: 'Favorilerim'
};
// Liste sayfasındaki filtreler. Değer: etiket adı, '@custom' (kişiye özel), '@photo' (fotoğraflı) ya da '$alt-üst' (fiyat aralığı)
window.FILTERS = [
  { t: 'Ürün Tipi', opts: [['defter', 'Anı Defteri'], ['set', 'Defter Seti'], ['foto', 'Fotoğraf Baskı'], ['sticker', 'Sticker'], ['bant', 'Washi Bant'], ['desen', 'Desenli Baskı'], ['mektup', 'Mektup'], ['mailclub', 'Mail Club']] },
  { t: 'Konu', opts: [['sevgili', 'Sevgili'], ['arkadas', 'Arkadaş'], ['aile', 'Aile'], ['bebek', 'Bebek'], ['seyahat', 'Seyahat'], ['yilbasi', 'Yılbaşı']] },
  { t: 'Özellik', opts: [['@custom', 'İsim Yazılabilir'], ['@photo', 'Fotoğraflı']] },
  { t: 'Fiyat', opts: [['$0-150', '0 - 150 TL'], ['$150-300', '150 - 300 TL'], ['$300-600', '300 - 600 TL'], ['$600-999999', '600 TL ve üzeri']] }
];
// Arama kutusuna dokununca çıkan "Popüler Aramalar" listesi
// İçerik ve yasal sayfalar: metinleri yönetim panelinden (Sayfalar) yazılır, sitede #sayfa-anahtar adresinde açılır
window.PAGE_TITLES = { hakkimizda: 'Hakkımızda', iletisim: 'İletişim', sss: 'Sıkça Sorulan Sorular', kargo: 'Kargo ve Teslimat', iade: 'İade ve Değişim', gizlilik: 'Gizlilik ve KVKK Aydınlatma Metni', mesafeli: 'Mesafeli Satış Sözleşmesi', onbilgi: 'Ön Bilgilendirme Formu' };
window.POPULAR_SEARCHES = ['Anı Defteri', 'Polaroid', 'Sticker', 'Mektup', 'Mail Club'];
// Arama kutusu boşken gösterilen kategoriler
window.POPULAR_CATS = ['defter', 'foto', 'sticker', 'mektup', 'mailclub'];
// Alt bilgideki "Popüler Kategoriler" listesi
window.FOOT_CATS = ['defter', 'set', 'polaroid', 'foto', 'poster', 'sticker', 'bant', 'desen', 'mektup', 'mailclub'];
// Kısa kategori adları (liste sayfasındaki kategori kartları için)
window.SHORTN = { defter: 'Anı Defteri', set: 'Defter Seti', sticker: 'Sticker', bant: 'Washi Bant', desen: 'Desenli Baskı', foto: 'Fotoğraf Baskı', polaroid: 'Polaroid', mini: 'Mini Baskı', poster: 'Poster', mektup: 'Mektup', mailclub: 'Mail Club', kartpostal: 'Kartpostal', aksesuar: 'Aksesuar', sevgili: 'Sevgili', arkadas: 'Arkadaş', aile: 'Aile', bebek: 'Bebek', seyahat: 'Seyahat', yilbasi: 'Yılbaşı', dogumgunu: 'Doğum Günü', yildonumu: 'Yıldönümü' };
// Ürünün ana kategorisi (sayfa yolu ve "ilgili ürünler" için): bu sıradaki ilk eşleşen etiket
window.MAIN_CATS = ['set', 'defter', 'mailclub', 'mektup', 'kartpostal', 'polaroid', 'poster', 'sticker', 'bant', 'desen', 'foto', 'aksesuar'];

// Ana sayfadaki kategori kutucukları (title: tıklayınca açılan sayfanın başlığı)
window.OCCASIONS = [
  { t: 'Anı Defterleri', tag: 'defter', p: { type: 'journal', c: '#e24c3b', c2: '#f2b84b' } },
  { t: 'Defter Setleri', tag: 'set', p: { type: 'set', c: '#1f6b45', c2: '#f2b84b' } },
  { t: 'Fotoğraf Baskı', tag: 'foto', p: { type: 'prints', c: '#1f6b45', c2: '#e24c3b' } },
  { t: 'Polaroid', tag: 'polaroid', title: 'Polaroid Baskı', p: { type: 'polaroid', c: '#e24c3b', c2: '#1f6b45' } },
  { t: 'Stickerlar', tag: 'sticker', p: { type: 'stickers', c: '#e24c3b', c2: '#f2b84b' } },
  { t: 'Desenli Baskılar', tag: 'desen', p: { type: 'pattern', c: '#1f6b45', c2: '#efe3d6' } },
  { t: 'Mektup Gönder', tag: 'mektup', p: { type: 'letter', c: '#e24c3b', c2: '#efe3d6' } },
  { t: 'Mail Club', tag: 'mailclub', p: { type: 'club', c: '#1f6b45', c2: '#f2b84b' } }
];

// Ana sayfanın en üstündeki banner slider. Sırasıyla döner (5 saniyede bir), parmakla kaydırılabilir.
//   kicker: küçük üst yazı, t: başlık, p: açıklama, btn: düğme yazısı, tag: tıklanınca açılacak kategori
//   bg / fg: zemin ve yazı rengi, art: sağdaki çizimler (en fazla 3; ürün çizim türleri, renkler ve üstündeki yazı)
//   Kendi banner görselinizi kullanmak için: img: 'img/banner1.jpg' (masaüstü, ör. 1180x340), imgM: 'img/banner1-m.jpg' (telefon, ör. 1000x400).
//   img verilirse yazılar ve çizimler yerine yalnızca görsel gösterilir (başlık t yine ekran okuyucular için yazılmalı).
window.SLIDES = [
  { kicker: 'Yılbaşı koleksiyonu', t: 'Yeni yılın ilk sayfası', p: '2027 anı defterleri, yılbaşı stickerları ve hediyelik setler burada.', btn: 'Koleksiyonu Gör', tag: 'yilbasi', bg: '#1f5a3f', fg: '#ffffff',
    art: [{ type: 'journal', c: '#2f7d55', c2: '#f2c14e', label: '2027' }, { type: 'stickers', c: '#e2453c', c2: '#f2c14e' }, { type: 'set', c: '#e2453c', c2: '#f2c14e' }] },
  { kicker: 'Polaroid baskı', t: 'Telefonundaki anılar elinde olsun', p: 'Fotoğraflarını yükle, kırp, onayla. Polaroid baskıların 1–3 iş gününde kargoda.', btn: 'Hemen Bastır', tag: 'polaroid', title: 'Polaroid Baskı', bg: '#fde8df', fg: '#0b2a3c',
    art: [{ type: 'polaroid', c: '#e24c3b', c2: '#1f6b45' }, { type: 'prints', c: '#1f6b45', c2: '#e24c3b' }, { type: 'strip', c: '#0b2a3c', c2: '#f2b84b' }] },
  { kicker: 'Kişiye özel', t: 'Kapağında senin adın yazsın', p: 'İsimli kapak, kalın krem sayfalar ve fotoğraf köşeleriyle anı defterleri.', btn: 'Anı Defterlerini Keşfet', tag: 'defter', bg: '#f6efe4', fg: '#0b2a3c',
    art: [{ type: 'journal', c: '#d6245f', c2: '#ffc0d3', label: 'Defne' }, { type: 'washi', c: '#f08fa8', c2: '#7cc6b8' }, { type: 'pattern', c: '#1f6b45', c2: '#efe3d6' }] },
  { kicker: 'Mail Club', t: 'Her ay kapına bir zarf', p: 'Mektup, sticker ve desenli kâğıtlarla dolu sürpriz zarf her ay posta kutunda.', btn: 'Mail Club\'a Katıl', tag: 'mailclub', bg: '#0b2a3c', fg: '#ffffff',
    art: [{ type: 'club', c: '#e2453c', c2: '#f2b84b', label: 'Zeynep' }, { type: 'postcard', c: '#7cc6b8', c2: '#f2b84b' }, { type: 'seal', c: '#b3261e', c2: '#f2c14e' }] }
];

// Ana sayfa bölümleri (sırasıyla). kind: grid (ızgara), row (kaydırmalı), banner (tanıtım kartı), reels (Keşfet videoları), tiles (kategori kartları, OCCASIONS)
// banner key: defter, mailclub, mektup ya da yilbasi (çizimi ve rengi belirler)
window.SECTIONS = [
  { kind: 'grid', t: 'En Beğenilenler', tag: 'best', limit: 12 },
  { kind: 'tiles' },
  { kind: 'row', t: 'Yılbaşı Koleksiyonu', tag: 'yilbasi' },
  { kind: 'banner', key: 'defter', t: 'Anılarını Biriktir', p: 'Kapağında adın yazan bir defter, içinde en güzel fotoğrafların 📒 Kişiye özel anı defterleri burada.', btn: 'Anı Defterlerini Keşfet', tag: 'defter' },
  { kind: 'grid', t: 'En Yeniler', tag: 'new', limit: 8 },
  { kind: 'row', t: 'Kişiye Özel Ürünler', tag: 'custom', buttons: true },
  { kind: 'reels', t: 'Anı Defterim Keşfet' },
  { kind: 'grid', t: 'Fotoğraf Baskıları', tag: 'foto', limit: 8 },
  { kind: 'banner', key: 'mailclub', t: 'Mail Club\'a Katıl', p: 'Her ay posta kutunda bir sürpriz: mektup, sticker ve desenli kâğıtlarla dolu zarfın kapına gelsin 💌', btn: 'Hemen Üye Ol ✉️', tag: 'mailclub' },
  { kind: 'row', t: 'Anı Defteri Setleri', tag: 'set' },
  { kind: 'row', t: 'Sticker & Washi Bant', tag: 'sticker' },
  { kind: 'banner', key: 'mektup', t: 'Bir Mektupla Kalbine Dokun!', p: 'Sen yaz, biz kokulu kâğıda basıp mühürleyelim ve sevdiğinin adresine gönderelim.', btn: 'Mektup Gönder', tag: 'mektup' }
];

// Keşfet videoları (Reels). Her biri bir ürüne bağlanır.
// Videonuzu eklemek için dosyayı videos/ klasörüne koyup video: 'videos/dosya.mp4' yazın.
// Video yoksa ürün görseli gösterilir.
window.REELS = [
  { id: 1, text: 'Kişiye özel anı defterimizin sayfalarını çeviriyoruz: kalın krem kâğıt, fotoğraf köşeleri ve isimli kapak.', video: '' },
  { id: 7, text: 'Başlangıç setini kutusundan çıkarıyoruz: defter, stickerlar, washi bantlar ve polaroid kuponu.', video: '' },
  { id: 11, text: 'Telefonundaki fotoğraflar polaroid oldu! 20 baskının paketten çıkışını izleyin.', video: '' },
  { id: 29, text: 'Bu ayın Mail Club zarfında neler var? Mektup, sticker ve sürpriz hediyeyi açıyoruz.', video: '' },
  { id: 28, text: 'El yazısı mektubunuz nasıl hazırlanıyor? Yazımdan mum mühüre kadar her adım.', video: '' },
  { id: 2, text: 'Seyahat defterini birlikte süslüyoruz: bilet, harita kâğıdı ve şehir stickerları.', video: '' }
];
