// Mağaza verileri: ürünleri, menüyü ve kampanyaları buradan düzenleyin.
// Ürün alanları:
//   id, name (ad), type (çizim türü), price (satış fiyatı), old (eski fiyat, yoksa boş),
//   reviews (yorum sayısı), rating (puan), tags (hangi menü/kategoride görüneceği),
//   isNew (Yeni etiketi), free (kargo bedava), camp (kampanya: '5al4' veya '2y30'),
//   custom (isim yazdırılabilir), photo (fotoğraf yüklenebilir), label (çizimdeki örnek isim),
//   c, c2, bg (çizim renkleri), desc (açıklama)

window.SHOP = {
  name: 'Armağanım',
  freeShipping: 1250,
  shippingFee: 89.9,
  phone: '0850 000 00 00',
  whatsapp: '0500 000 00 00',
  email: 'destek@alanadiniz.com'
};

window.CAMPAIGNS = {
  '5al4': { label: '5 al 4 öde', calc: (q, price) => Math.floor(q / 5) * price },
  '2y30': { label: '2. ürün %30 indirimli', calc: (q, price) => Math.floor(q / 2) * price * 0.3 }
};

window.PRODUCTS = [
  { id: 1, name: 'Fotoğraflı Kar Küresi', type: 'globe', price: 1099.9, old: 1299.9, reviews: 128, rating: 4.8, tags: ['yilbasi', 'dekor', 'foto', 'sevgili', 'anne'], isNew: true, custom: true, photo: true, label: 'Elif', c: '#c2185b', bg: '#e3f2fb', desc: 'İçine fotoğrafınızı yerleştirdiğimiz, kaidesine isim yazılan cam kar küresi. Salladıkça kar yağar.' },
  { id: 2, name: 'İsim Yazılı Sihirli Kupa', type: 'mug', price: 449.9, old: 474.9, reviews: 454, rating: 4.7, tags: ['kupa', 'arkadas', 'ogretmen', 'dogumgunu', 'yilbasi', 'kadin', 'erkek'], camp: '2y30', custom: true, photo: true, label: 'Ayşe', c: '#2b2b33', c2: '#ff5c8a', bg: '#fde7ee', desc: 'Sıcak içecek koyunca rengi değişip fotoğrafınızı ve yazınızı ortaya çıkaran kupa. 330 ml.' },
  { id: 3, name: 'Kutulu 1000 Parça Fotoğraf Puzzle', type: 'puzzle', price: 1199.9, old: 1449.9, reviews: 195, rating: 4.8, tags: ['puzzle', 'foto', 'sevgili', 'cocuk', 'yildonumu', 'aile'], custom: true, photo: true, c: '#ff7a59', c2: '#5b8def', bg: '#fff1e6', desc: 'Kendi fotoğrafınızdan 1000 parça puzzle. Üzerinde fotoğrafınız olan şık bir kutuda gönderilir.' },
  { id: 4, name: 'Isı Göstergeli İsimli Termos', type: 'thermos', price: 1199.9, old: 1599.9, reviews: 312, rating: 4.9, tags: ['baba', 'kurumsal', 'yeniis', 'erkek', 'kadin'], custom: true, label: 'Mehmet', c: '#1f3a5f', c2: '#9fb3c8', bg: '#e8eef6', desc: 'Kapağına dokununca içeceğin sıcaklığını gösteren paslanmaz çelik termos. Üzerine lazerle isim kazınır.' },
  { id: 5, name: 'Fotoğraf Baskılı Desenli Çorap', type: 'socks', price: 399.9, old: 499.9, reviews: 87, rating: 4.6, tags: ['giyim', 'arkadas', 'yilbasi', 'sevgili', 'erkek'], photo: true, custom: true, c: '#e53950', c2: '#ffb703', bg: '#fff4d6', desc: 'Sevdiğinizin yüzüyle dolu, eğlenceli desen seçenekli pamuklu çorap.' },
  { id: 6, name: 'Gold İsim Yazılı Roller Kalem', type: 'pen', price: 549.9, old: 599.9, reviews: 241, rating: 4.7, tags: ['kurumsal', 'ogretmen', 'baba', 'yeniis', 'aksesuar', 'erkek'], camp: '5al4', custom: true, label: 'Can', c: '#1d1d24', bg: '#f1ede4', desc: 'Siyah gövde üzerine altın rengi isim baskılı, kutulu roller kalem.' },
  { id: 7, name: 'Ahşap Kutulu Kadeh Seti', type: 'glass', price: 1349.9, old: 1449.9, reviews: 76, rating: 4.8, tags: ['baba', 'dogumgunu', 'yildonumu', 'yeniev', 'erkek'], free: true, custom: true, c: '#8d6e63', c2: '#d98e04', bg: '#f5ebe0', desc: 'İsim kazınmış iki kadeh, ahşap hediye kutusunda.' },
  { id: 8, name: 'Fotoğraflı Çam Ağacı Magnet', type: 'magnet', price: 249.9, reviews: 64, rating: 4.6, tags: ['yilbasi', 'foto', 'aile'], camp: '5al4', photo: true, c: '#c2185b', c2: '#ffc93c', bg: '#e6f4ea', desc: 'Buzdolabınızı süsleyecek, fotoğraflı çam ağacı şeklinde magnet.' },
  { id: 9, name: 'Yılbaşı Temalı 2\'li Cam Bardak', type: 'glass', price: 599.9, reviews: 23, rating: 4.7, tags: ['yilbasi', 'yeniev', 'anne', 'kadin'], isNew: true, custom: true, c: '#c62828', c2: '#ef9a9a', bg: '#fdecec', desc: 'Kokina desenli, isim yazdırılabilen iki cam bardak.' },
  { id: 10, name: 'Kişiye Özel Aşk Gazetesi', type: 'newspaper', price: 324.9, old: 399.9, reviews: 158, rating: 4.9, tags: ['sevgili', 'yildonumu'], custom: true, photo: true, c: '#c2185b', c2: '#f8bbd0', bg: '#fdeef3', desc: 'Hikayenizi, fotoğraflarınızla gerçek gazete formatında anlatan özel baskı.' },
  { id: 11, name: 'Fotoğraflı Ay Lambası', type: 'lamp', price: 749.9, old: 899.9, reviews: 203, rating: 4.8, tags: ['sevgili', 'cocuk', 'dekor', 'yeniev', 'kadin'], custom: true, label: 'Sen ve Ben', c: '#5c6bc0', bg: '#ecebfa', desc: '16 renkte yanan, ahşap kaidesine isim yazılan dokunmatik ay lambası.' },
  { id: 12, name: 'İsimli Çikolata Kutusu (12\'li)', type: 'chocolate', price: 479.9, old: 549.9, reviews: 132, rating: 4.7, tags: ['cikolata', 'ogretmen', 'dogumgunu', 'kurumsal', 'kadin'], custom: true, label: 'Zeynep', c: '#ad1457', c2: '#ffc93c', bg: '#f8e9e1', desc: 'Her birinin ambalajına isim ya da mesaj yazılan 12 adet madlen çikolata.' },
  { id: 13, name: '10x15 Fotoğraf Baskı (50 Adet)', type: 'prints', price: 499.9, old: 649.9, reviews: 389, rating: 4.8, tags: ['foto', 'aile'], photo: true, c: '#26a69a', c2: '#ff8a65', bg: '#e6f6f4', desc: 'Telefonunuzdaki fotoğrafları parlak fotoğraf kağıdına basıyoruz.' },
  { id: 14, name: 'Fotoğraf Baskılı Tişört', type: 'shirt', price: 599.9, old: 699.9, reviews: 97, rating: 4.6, tags: ['giyim', 'sevgili', 'arkadas', 'dogumgunu', 'erkek', 'kadin'], custom: true, photo: true, label: 'Ekip', c: '#3949ab', c2: '#ffb74d', bg: '#e8eaf6', desc: '%100 pamuk tişörte fotoğraf ve yazı baskısı. S–XXL bedenler.' },
  { id: 15, name: 'Fotoğraflı Kalp Yastık', type: 'pillow', price: 649.9, old: 749.9, reviews: 118, rating: 4.7, tags: ['foto', 'sevgili', 'anne', 'yeniev', 'kadin'], custom: true, photo: true, label: 'Anneciğim', c: '#ec407a', c2: '#ad1457', bg: '#fde4ec', desc: 'Kadife dokulu, iki yüzüne fotoğraf basılabilen 40x40 cm yastık.' },
  { id: 16, name: 'Harf Baskılı Deri Anahtarlık', type: 'keychain', price: 249.9, old: 299.9, reviews: 211, rating: 4.6, tags: ['aksesuar', 'arkadas', 'erkek', 'kadin'], camp: '5al4', custom: true, label: 'A', c: '#6d4c41', c2: '#f3dc8a', bg: '#f3ece6', desc: 'Gerçek deri, baş harf ya da kısa isim kabartmalı anahtarlık.' },
  { id: 17, name: 'Fotoğraflı Ahşap Çerçeve 20x30', type: 'frame', price: 449.9, old: 549.9, reviews: 176, rating: 4.7, tags: ['foto', 'dekor', 'anne', 'baba', 'yildonumu', 'aile'], photo: true, c: '#a1887f', c2: '#4db6ac', bg: '#f4efe9', desc: 'Fotoğrafınızla birlikte, duvara asmaya hazır gönderilen ahşap çerçeve.' },
  { id: 18, name: 'Sürpriz Hediye Kutusu', type: 'box', price: 849.9, old: 999.9, reviews: 142, rating: 4.8, tags: ['kutu', 'sevgili', 'dogumgunu', 'yilbasi', 'kadin'], free: true, custom: true, c: '#d6245f', c2: '#ffc93c', bg: '#fde7ee', desc: 'İçinde kişiye özel kupa, çikolata ve not kartı olan, kurdeleli hediye kutusu.' },
  { id: 19, name: 'Kapsül Şişede Mini Puzzle', type: 'puzzle', price: 549.9, old: 649.9, reviews: 58, rating: 4.7, tags: ['sevgili', 'puzzle', 'foto'], isNew: true, photo: true, c: '#ec407a', c2: '#7e57c2', bg: '#f3e8fb', desc: 'Cam kapsül şişe içinde, fotoğrafınızdan yapılmış 54 parça mini puzzle.' },
  { id: 20, name: 'Yılbaşı Esprili Çorap – Yeşil', type: 'socks', price: 349.9, old: 449.9, reviews: 41, rating: 4.5, tags: ['yilbasi', 'giyim', 'arkadas'], isNew: true, photo: true, c: '#2e7d4f', c2: '#e53950', bg: '#e6f4ea', desc: 'Yılbaşı desenli, fotoğraf baskılı esprili çorap.' },
  { id: 21, name: 'Öğretmene Teşekkür Kupası', type: 'mug', price: 399.9, reviews: 34, rating: 4.8, tags: ['ogretmen', 'kupa'], isNew: true, custom: true, label: 'Öğretmenim', c: '#f9a825', c2: '#c2185b', bg: '#fff6dc', desc: 'Öğrencilerin isimleri ve teşekkür notu yazılan seramik kupa.' },
  { id: 22, name: 'Babaya İsimli Deri Cüzdan', type: 'keychain', price: 899.9, old: 1049.9, reviews: 89, rating: 4.7, tags: ['baba', 'aksesuar', 'erkek'], free: true, custom: true, label: 'M', c: '#3e2723', c2: '#d9b85c', bg: '#efe7e1', desc: 'Gerçek deri cüzdan, iç kısmına isim ve tarih kazınır.' },
  { id: 23, name: 'Kurumsal Kalem Seti (10 Adet)', type: 'pen', price: 1499.9, old: 1799.9, reviews: 27, rating: 4.6, tags: ['kurumsal', 'yeniis'], free: true, custom: true, label: 'Firma', c: '#263238', bg: '#eceff1', desc: 'Firma logonuz veya adınız baskılı 10 adet metal kalem.' },
  { id: 24, name: 'Bebek Anı Çerçevesi', type: 'frame', price: 499.9, old: 599.9, reviews: 66, rating: 4.9, tags: ['cocuk', 'foto', 'anne', 'aile'], isNew: true, photo: true, c: '#90caf9', c2: '#f48fb1', bg: '#eaf4fd', desc: 'Doğum bilgileri ve ilk fotoğrafı için özel tasarım çerçeve.' },
  { id: 25, name: 'Fotoğraf Baskılı Renkli Sihirli Kupa', type: 'mug', price: 424.9, old: 474.9, reviews: 371, rating: 4.8, tags: ['kupa', 'foto', 'arkadas', 'sevgili'], camp: '2y30', photo: true, custom: true, label: 'Biz', c: '#e24c3b', c2: '#fff', bg: '#fbe9e6', desc: 'İçine sıcak içecek koyunca renklenen, fotoğraf baskılı sihirli kupa.' },
  { id: 26, name: 'Film Şeridi Tasarımlı Fotoğraflı Kupa', type: 'mug', price: 299.9, old: 349.9, reviews: 113, rating: 4.7, tags: ['kupa', 'foto', 'sevgili'], photo: true, c: '#1d1d24', c2: '#f2b84b', bg: '#f3efe9', desc: 'Üç fotoğrafınızı film şeridi tasarımıyla taşıyan porselen kupa.' },
  { id: 27, name: 'Fotoğraf Baskılı Porselen Kupa', type: 'mug', price: 299.9, old: 349.9, reviews: 200, rating: 4.7, tags: ['kupa', 'foto', 'anne', 'baba'], photo: true, c: '#f4f1ec', c2: '#e24c3b', bg: '#eaf2ee', desc: 'Beyaz porselen kupaya yüksek çözünürlüklü fotoğraf baskısı.' },
  { id: 28, name: 'İsim ve Anlamı Yazılı Kupa', type: 'mug', price: 299.9, old: 349.9, reviews: 89, rating: 4.8, tags: ['kupa', 'arkadas', 'dogumgunu', 'kadin', 'erkek'], custom: true, label: 'Deniz', c: '#1f6b45', c2: '#f2b84b', bg: '#e8f2ec', desc: 'Kişinin ismi ve isminin anlamı yazılan kupa.' },
  { id: 29, name: 'Kişiye Özel 500 Parça Puzzle', type: 'puzzle', price: 949.9, old: 1049.9, reviews: 142, rating: 4.7, tags: ['puzzle', 'foto', 'aile', 'cocuk'], photo: true, c: '#1f6b45', c2: '#f2b84b', bg: '#eef4ea', desc: 'Kendi fotoğrafınızdan 500 parça puzzle, kutusuyla birlikte.' },
  { id: 30, name: 'Çerçeveli Fotoğraf Puzzle 120 Parça', type: 'puzzle', price: 699.9, old: 799.9, reviews: 61, rating: 4.6, tags: ['puzzle', 'foto', 'sevgili', 'dekor'], photo: true, isNew: true, c: '#e24c3b', c2: '#0b2a3c', bg: '#fbe9e6', desc: 'Tamamlandığında ahşap çerçevesiyle duvara asılabilen puzzle.' }
];

// Menü. Bir öğe ya bağlantıdır: ['Başlık', 'etiket'] ya da alt menüsü olan bir gruptur: { t: 'Başlık', items: [...] }.
// Etiketler ürünlerdeki tags alanıyla eşleşir.
window.MENU = [
  { t: 'Yılbaşı Hediyeleri', tag: 'yilbasi' },
  { t: 'Sevgiliye Özel', items: [
    ['Sevgiliye Hediye', 'sevgili'], ['Kız Arkadaşa Hediye', 'kadin'], ['Erkek Sevgiliye Hediye', 'erkek'], ['Yıldönümü Hediyesi', 'yildonumu'],
    { t: 'Popüler Sevgili Ürünleri', items: [['Fotoğraflı Hediyeler', 'foto'], ['Kişiye Özel Puzzle', 'puzzle'], ['Sürpriz Hediye Kutuları', 'kutu']] }
  ] },
  { t: 'Kime Hediye', items: [
    { t: 'Kadın', items: [['Kadına Hediye', 'kadin'], ['Anneye Hediye', 'anne'], ['Eşe Hediye', 'kadin'], ['Kız Arkadaşa Hediye', 'sevgili']] },
    { t: 'Erkek', items: [['Erkeğe Hediye', 'erkek'], ['Babaya Hediye', 'baba'], ['Kocaya Hediye', 'erkek'], ['Dedeye Hediye', 'baba']] },
    ['Arkadaşa Hediye', 'arkadas'], ['Bebek Hediyeleri', 'cocuk'], ['Çocuk Hediyeleri', 'cocuk'], ['Aileye Hediye', 'aile'],
    { t: 'Mesleki Hediyeler', items: [['Öğretmene Hediye', 'ogretmen'], ['İş Arkadaşına Hediye', 'kurumsal']] }
  ] },
  { t: 'Ne Hediyesi', items: [
    { t: 'Doğum Günü', items: [['Doğum Günü Hediyeleri', 'dogumgunu'], ['Sevgiliye Doğum Günü Hediyesi', 'sevgili'], ['Anneye Doğum Günü Hediyesi', 'anne']] },
    ['Yıldönümü Hediyeleri', 'yildonumu'],
    { t: 'Özel Günler', items: [['Yılbaşı Hediyeleri', 'yilbasi'], ['Sevgililer Günü', 'sevgili'], ['Anneler Günü', 'anne'], ['Babalar Günü', 'baba'], ['Öğretmenler Günü', 'ogretmen']] },
    ['Kurumsal Hediyeler', 'kurumsal'], ['Yeni Ev Hediyeleri', 'yeniev'], ['Yeni İş Hediyeleri', 'yeniis']
  ] },
  { t: 'Popüler Hediyeler', items: [
    { t: 'Fotoğraflı Ürünler', items: [['Fotoğraflı Hediyeler', 'foto'], ['Kişiye Özel Puzzle', 'puzzle'], ['Fotoğraf Baskı ve Çerçeve', 'foto']] },
    ['Bardak & Kupa & Termos', 'kupa'],
    { t: 'Kişiye Özel Hediyeler', items: [['Hediyelik Aksesuarlar', 'aksesuar'], ['Dekorasyon', 'dekor'], ['Tişört & Giyim', 'giyim']] },
    ['Kişiye Özel Çikolatalar', 'cikolata'], ['Hediye Kutusu', 'kutu']
  ] },
  { t: 'Tüm Ürünler', tag: 'all' },
  { t: 'Fırsat Ürünleri', tag: 'firsat' },
  { t: 'Kampanyalar', tag: 'kampanya' }
];

// Etiketlerin sayfa başlıkları ve kategori adları
window.TAGN = {
  sevgili: 'Sevgiliye Hediye', anne: 'Anneye Hediye', baba: 'Babaya Hediye', kadin: 'Kadına Hediye', erkek: 'Erkeğe Hediye',
  arkadas: 'Arkadaşa Hediye', cocuk: 'Çocuk ve Bebek Hediyeleri', ogretmen: 'Öğretmene Hediye', aile: 'Aileye Hediye',
  dogumgunu: 'Doğum Günü Hediyeleri', yildonumu: 'Yıldönümü Hediyeleri', yilbasi: 'Yılbaşı Hediyeleri', yeniev: 'Yeni Ev Hediyeleri',
  yeniis: 'Yeni İş Hediyeleri', kurumsal: 'Kurumsal Hediyeler', kupa: 'Kişiye Özel Kupa Bardak', puzzle: 'Kişiye Özel Puzzle',
  foto: 'Fotoğraflı Hediyeler', giyim: 'Tişört ve Giyim', aksesuar: 'Hediyelik Aksesuarlar', cikolata: 'Kişiye Özel Çikolatalar',
  dekor: 'Dekorasyon Ürünleri', kutu: 'Hediye Kutusu', all: 'Tüm Ürünler', firsat: 'Fırsat Ürünleri', kampanya: 'Kampanyalı Ürünler',
  best: 'En Beğenilenler', new: 'En Yeniler', custom: 'Senin İçin Seçtiklerimiz', fav: 'Favorilerim'
};
// Liste sayfasındaki filtreler. Değer: etiket adı, '@custom' (kişiye özel) ya da '$alt-üst' (fiyat aralığı)
window.FILTERS = [
  { t: 'Cinsiyet', opts: [['kadin', 'Kadın'], ['erkek', 'Erkek']] },
  { t: 'Kime', opts: [['sevgili', 'Sevgili'], ['arkadas', 'Arkadaş'], ['anne', 'Anne'], ['baba', 'Baba'], ['aile', 'Aile'], ['cocuk', 'Çocuk'], ['ogretmen', 'Öğretmen']] },
  { t: 'Hediye Tipi', opts: [['kutu', 'Hediye Kutusu'], ['dekor', 'Dekoratif'], ['@custom', 'Kişiye Özel'], ['foto', 'Fotoğraflı'], ['kupa', 'Kupa & Bardak'], ['puzzle', 'Puzzle'], ['giyim', 'Giyim'], ['aksesuar', 'Aksesuar']] },
  { t: 'Fiyat', opts: [['$0-250', '0 - 250 TL'], ['$250-500', '250 - 500 TL'], ['$500-1000', '500 - 1.000 TL'], ['$1000-999999', '1.000 TL ve üzeri']] }
];
// Arama kutusuna dokununca çıkan "Popüler Aramalar" listesi
window.POPULAR_SEARCHES = ['Kupa', 'Fotoğraf', 'Puzzle', 'Termos', 'Kişiye Özel'];
// Kısa kategori adları (liste sayfasındaki kategori kartları için)
window.SHORTN = { kadin: 'Kadın', erkek: 'Erkek', sevgili: 'Sevgili', arkadas: 'Arkadaş', anne: 'Anne', baba: 'Baba', aile: 'Aile', cocuk: 'Çocuk', ogretmen: 'Öğretmen', dogumgunu: 'Doğum Günü', yildonumu: 'Yıldönümü', yilbasi: 'Yılbaşı', yeniev: 'Yeni Ev', yeniis: 'Yeni İş', kurumsal: 'Kurumsal', kupa: 'Kupa Bardak', puzzle: 'Puzzle', foto: 'Fotoğraflı', giyim: 'Giyim', aksesuar: 'Aksesuar', cikolata: 'Çikolata', dekor: 'Dekorasyon', kutu: 'Hediye Kutusu' };
// Ürünün ana kategorisi (sayfa yolu ve "ilgili ürünler" için): bu sıradaki ilk eşleşen etiket
window.MAIN_CATS = ['kupa', 'puzzle', 'giyim', 'cikolata', 'kutu', 'aksesuar', 'dekor', 'foto'];

// Ana sayfadaki kategori kutucukları
window.OCCASIONS = [
  { t: 'Yılbaşı', tag: 'yilbasi', p: { type: 'magnet', c: '#e24c3b', c2: '#f2b84b' } },
  { t: 'Yılbaşı Sürprizleri', tag: 'kutu', p: { type: 'box', c: '#e24c3b', c2: '#1f6b45' } },
  { t: 'Sevgili', tag: 'sevgili', p: { type: 'frame', c: '#efe3d6', c2: '#e24c3b' } },
  { t: 'Arkadaş', tag: 'arkadas', p: { type: 'mug', c: '#1f6b45', c2: '#fff' } },
  { t: 'Doğum Günü', tag: 'dogumgunu', p: { type: 'chocolate', c: '#e24c3b', c2: '#f2b84b' } },
  { t: 'Hediye Kutusu', tag: 'kutu', p: { type: 'box', c: '#1f6b45', c2: '#e24c3b' } },
  { t: 'Kurumsal', tag: 'kurumsal', p: { type: 'pen', c: '#1f6b45' } },
  { t: 'Fotoğraf Baskı', tag: 'foto', p: { type: 'prints', c: '#1f6b45', c2: '#e24c3b' } }
];

// Ana sayfa bölümleri (sırasıyla). kind: grid (ızgara), row (kaydırmalı), banner (tanıtım kartı), reels (Keşfet videoları)
window.SECTIONS = [
  { kind: 'grid', t: 'En Beğenilenler', tag: 'best', limit: 12 },
  { kind: 'row', t: 'Yılbaşı Hediyeleri', tag: 'yilbasi' },
  { kind: 'banner', key: 'yilbasi', t: 'Yılbaşı Hediyeleri', p: 'Ağacın altına isme özel bir sürpriz bırak 🎁 Herkese uygun kişiye özel yılbaşı hediyeleri burada.', btn: 'Yılbaşı Hediyeleri', tag: 'yilbasi' },
  { kind: 'grid', t: 'En Yeniler', tag: 'new', limit: 8 },
  { kind: 'row', t: 'Senin İçin Seçtiklerimiz', tag: 'custom', buttons: true },
  { kind: 'reels', t: 'Armağanım Keşfet' },
  { kind: 'grid', t: 'Fotoğraf Baskıları', tag: 'foto', limit: 8 },
  { kind: 'banner', key: 'sevgili', t: 'Sevgiliye Hediye', p: 'Sevgilini mutlu edecek hediyeyi seçemiyorsan senin için unutulmaz önerilerimiz var 🧡', btn: 'Hemen Şimdi İncele 🎁', tag: 'sevgili' },
  { kind: 'row', t: 'Kupa ve Bardaklar', tag: 'kupa' },
  { kind: 'row', t: 'Kişiye Özel Puzzle', tag: 'puzzle' },
  { kind: 'banner', key: 'dogumgunu', t: 'Doğum Günü Sürpriziyle Özel Hissettir!', p: 'Ona özel doğum günü hediyelerini sevgiyle paketliyoruz.', btn: 'Doğum Günü Hediyelerini Keşfet', tag: 'dogumgunu' }
];

// Keşfet videoları (Reels). Her biri bir ürüne bağlanır.
// Videonuzu eklemek için dosyayı videos/ klasörüne koyup video: 'videos/dosya.mp4' yazın.
// Video yoksa ürün görseli gösterilir.
window.REELS = [
  { id: 1, text: 'Sevdiklerinize unutulmaz bir hediye: fotoğraflı kar küresinin salladıkça uçuşan karlarını videomuzda izleyin.', video: '' },
  { id: 18, text: 'Sürpriz hediye kutusunun içinden neler çıkıyor? Kupa, çikolata ve not kartıyla hazırladığımız kutuyu açıyoruz.', video: '' },
  { id: 9, text: 'Yılbaşı sofrasına isimli cam bardaklar: kokina desenli ikili setimizi yakından inceleyin.', video: '' },
  { id: 4, text: 'Kapağına dokununca sıcaklığı gösteren isimli termosumuzun nasıl çalıştığını videoda görün.', video: '' },
  { id: 11, text: 'Ay lambası 16 farklı renkte yanıyor! İsim yazılı ahşap kaidesiyle birlikte izleyin.', video: '' },
  { id: 3, text: 'Kendi fotoğrafınızdan 1000 parça puzzle: kutudan çıkıp tamamlanana kadar.', video: '' }
];
