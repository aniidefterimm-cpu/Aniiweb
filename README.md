# Anı Defterim – Anı defteri ve fotoğraf baskı sitesi taslağı

Anı defterleri, defter setleri, sticker, washi bant, desenli baskı, her boyutta fotoğraf baskı,
mektup gönderme ve Mail Club üyeliği satan, kurulum gerektirmeyen bir e-ticaret vitrini.
`index.html` dosyasını tarayıcıda açmanız yeterli.

## Neler çalışıyor
- Bilgisayarda açılır menü: solda başlıklar, üzerine gelinen başlığın alt seçenekleri sağda
- Telefonda soldan kayan menü paneli: açılır-kapanır alt başlıklar ve Yardım (telefon, WhatsApp, e-posta)
- Yazarken kategori ve ürün öneren arama
- Ürün sayfası: galeri, ilgili ürünler, kargo bilgisi, "Özelleştir & Sepete Ekle",
  "Yanına Bunlar da Yakışır", "Benzer Ürünler", Yorumlar ve Ürün Açıklaması sekmeleri
- Özelleştirme sayfası (tam ekran, adım adım): Ürün Seçimi (kapak rengi, kâğıt tipi…) → Yazı Düzenleme
  (isim, mektup metni; yazdıkça ürün görselinde görünür) → Fotoğraflar → Ön izleme → Baskı onayı → Sepet
- Fotoğraf yükleme: birden çok fotoğraf aynı anda seçilir, paket sayısı kadar kutu dolar (ör. 20 polaroid);
  her fotoğrafta Düzenle (kaydır, yakınlaştır, döndür, "tamamı" ya da "kırp"), Çoğalt ve Sil;
  paketteki sayı üst sınırdır (ör. 50'lik pakete 12 fotoğraf yüklenebilir); küçük fotoğraflarda "düşük çözünürlük" uyarısı
- Sepette özelleştirilmiş ürünler için Düzenle (özelleştirme sayfasına geri döner), Çoğalt ve Sil
- İsim veya fotoğraf gerektirmeyen ürünler (sticker, washi bant, desenli kâğıt, kartpostal) doğrudan sepete eklenir
- Sepet sayfası: adet değiştirme, "5 al 4 öde" ve "2. ürün %30" kampanyalarının otomatik hesabı,
  ücretsiz kargo çubuğu (1.250 TL üzeri)
- Hareketli tanıtım kartları (Anı Defteri, Mail Club, Mektup Gönder; Yılbaşı da kullanılabilir)
- Keşfet: dikey video kartları ve tıklayınca açılan video oynatıcı (`js/data.js` → `REELS`)
- Favoriler, kategori sayfaları, sıralama; sepet ve favoriler tarayıcıda saklanır
- Sayfaların kendi adresi vardır (ör. `#urun-5`, `#sepet`, `#k-defter`); tarayıcının geri tuşu çalışır
- Ödeme sayfası (`#odeme`): iletişim ve teslimat bilgileri, isteğe bağlı mektup adresi, sipariş notu, sözleşme onayı;
  sepet tutarında anlık bir Shopier ürünü oluşturulur ve müşteri onun ödeme sayfasına gider
- Sipariş sonucu (`#siparis-AD-…`): ödendi / bekleniyor / başarısız (sebebiyle); fotoğraflar baskıya hazır hâliyle sunucuya yüklenir
- Yönetim paneli (`/yonetim`, alt bilgide "Satıcı Girişi"):
  - siparişler: Basılmadı / Basıldı / Kargoda / Teslim / İptal, takip no, paket fişi
  - **Baskı**: fotoğraflar boyuta ve kâğıda göre listelenir; baskıya hazır dosyalar (ölçüsünde, 300 DPI; polaroid, şerit, A4 sticker) ZIP olarak indirilir
  - ürünler: ekleme ve düzenleme (kategori, yeni kategori, ürün fotoğrafları, kişiselleştirme, baskı ölçüsü, seçenekler); tükendi / gizli
  - ayarlar: kargo, kategoriler, Shopier bağlantısı
  - Kurulum için **KURULUM.md**

## Nasıl değiştiririm
| Ne | Nerede |
|---|---|
| Site adı, telefon, e-posta, kargo sınırı, ödeme bekleme süresi, sözleşme adresleri | `js/data.js` → `SHOP` |
| Ürünler, fiyatlar, kategoriler, ürün fotoğrafları (kolay yol) | Yönetim paneli → Ürünler |
| Ürünler, fiyatlar, etiketler (dosyadan) | `js/data.js` → `PRODUCTS` |
| Ürün seçenekleri, fotoğraf sayısı ve baskı oranı | `js/data.js` → ürünlerdeki `opts`, `photos`, `ratio`, `slot`, `minPx`, `letter`, baskı ölçüsü `print` (dosyanın başında açıklaması var) |
| Ürün çizim türleri (journal, set, stickers, washi, pattern, polaroid, prints, strip, frame, letter, club, postcard, seal) | `js/art.js` |
| Ana sayfanın en üstündeki banner slider (yazılar, renkler, çizimler ya da kendi banner görselleriniz) | Yönetim paneli → Ayarlar → Ana sayfa bannerları (başlangıç hâli: `js/data.js` → `SLIDES`) |
| Ana sayfadaki kategori kutucukları (telefonda 6, masaüstünde 8; yeri `SECTIONS` içindeki `tiles`) | `js/data.js` → `OCCASIONS` |
| Kategori adları | `js/data.js` → `TAGN` (sayfa başlığı) ve `SHORTN` (kısa ad) |
| Menü ve alt menüler | `js/data.js` → `MENU` |
| Ana sayfa bölümlerinin sırası, kart yazıları | `js/data.js` → `SECTIONS` |
| Kategori sayfasındaki filtreler (Ürün Tipi, Konu, Özellik, Fiyat) | `js/data.js` → `FILTERS` |
| Arama kutusundaki "Popüler Aramalar" ve "Popüler Kategoriler" | `js/data.js` → `POPULAR_SEARCHES`, `POPULAR_CATS` |
| Alt bilgideki "Popüler Kategoriler" | `js/data.js` → `FOOT_CATS` |
| Keşfet videoları | `videos/` klasörüne .mp4 koyun, `js/data.js` → `REELS` içinde `video: 'videos/dosya.mp4'` yazın |
| Renkler | `css/style.css` en üstteki `--brand`, `--deep`, `--sun` |
| Logo yazısı | `index.html` içindeki `anı defter<em>im</em>` |

Ürün görselleri şimdilik çizimdir; gerçek fotoğraflarınız geldiğinde kartlara eklenebilir.

## Henüz olmayanlar
Üyelik yok; siparişler misafir olarak verilir. Ödeme ve sipariş kaydı için sunucu kurulumu gerekir (KURULUM.md).
Sunucu olmadan açıldığında ödeme adımı bir önizleme gösterir. Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi
metinleri eklenmelidir (`SHOP.docs`).
