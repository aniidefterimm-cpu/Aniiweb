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
  announce: 'Yılbaşı koleksiyonu burada · 2027 ajandaları, takvimler ve anı defteri setleriyle yeni yıla hazırlanın', announceTag: 'yilbasi',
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

window.PRODUCTS = []; // ürünler yönetim panelinden eklenir (cfg:catalog)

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
    ['Tüm Fotoğraf Baskıları', 'foto']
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
  { kicker: 'Yılbaşı koleksiyonu', t: 'Yeni yılın ilk sayfası', p: '2027 ajandaları, masa ve duvar takvimleri burada.', btn: 'Koleksiyonu Gör', tag: 'yilbasi', bg: '#1f5a3f', fg: '#ffffff',
    art: [{ type: 'journal', c: '#2f7d55', c2: '#f2c14e', label: '2027' }, { type: 'stickers', c: '#e2453c', c2: '#f2c14e' }, { type: 'set', c: '#e2453c', c2: '#f2c14e' }] },
  { kicker: 'Polaroid baskı', t: 'Telefonundaki anılar elinde olsun', p: 'Fotoğraflarını yükle, kırp, onayla. Polaroid baskıların 1–3 iş gününde kargoda.', btn: 'Hemen Bastır', tag: 'polaroid', title: 'Polaroid Baskı', bg: '#fde8df', fg: '#0b2a3c',
    art: [{ type: 'polaroid', c: '#e24c3b', c2: '#1f6b45' }, { type: 'prints', c: '#1f6b45', c2: '#e24c3b' }, { type: 'strip', c: '#0b2a3c', c2: '#f2b84b' }] },
  { kicker: 'Anı defteri setleri', t: 'Anılarını bir deftere topla', p: 'Siyah defter, fotoğraf baskıların, desenli kâğıtlar ve stickerlar tek sette.', btn: 'Anı Defterlerini Keşfet', tag: 'defter', bg: '#f6efe4', fg: '#0b2a3c',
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
  { kind: 'banner', key: 'defter', t: 'Anılarını Biriktir', p: 'Siyah sayfalarda en güzel fotoğrafların, beyaz kalemle notların 📒 Anı defterleri ve setler burada.', btn: 'Anı Defterlerini Keşfet', tag: 'defter' },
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
window.REELS = []; // ör. { id: 1117, text: 'Açıklama', video: 'videos/dosya.mp4' }
