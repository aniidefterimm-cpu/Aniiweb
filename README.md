# Armağanım – Anı defteri ve fotoğraf baskı sitesi taslağı

Anı defterleri, defter setleri, sticker, washi bant, desenli baskı, her boyutta fotoğraf baskı,
mektup gönderme ve Mail Club üyeliği satan, kurulum gerektirmeyen bir e-ticaret vitrini.
`index.html` dosyasını tarayıcıda açmanız yeterli.

## Neler çalışıyor
- Bilgisayarda açılır menü: solda başlıklar, üzerine gelinen başlığın alt seçenekleri sağda
- Telefonda soldan kayan menü paneli: açılır-kapanır alt başlıklar ve Yardım (telefon, WhatsApp, e-posta)
- Yazarken kategori ve ürün öneren arama
- Ürün sayfası: galeri, ilgili ürünler, kargo bilgisi, "Özelleştir & Sepete Ekle",
  "Yanına Bunlar da Yakışır", "Benzer Ürünler", Yorumlar ve Ürün Açıklaması sekmeleri
- Özelleştirme: isim yazınca önizlemede görünür, fotoğraf yükleme, adet seçimi
  (isim alanının başlığı ürüne göre değişir: "Kapağa yazılacak isim", "Bebeğin adı" gibi)
- İsim veya fotoğraf gerektirmeyen ürünler (sticker, washi bant, desenli kâğıt, kartpostal) doğrudan sepete eklenir
- Sepet sayfası: adet değiştirme, "5 al 4 öde" ve "2. ürün %30" kampanyalarının otomatik hesabı,
  ücretsiz kargo çubuğu (1.250 TL üzeri)
- Hareketli tanıtım kartları (Anı Defteri, Mail Club, Mektup Gönder; Yılbaşı da kullanılabilir)
- Keşfet: dikey video kartları ve tıklayınca açılan video oynatıcı (`js/data.js` → `REELS`)
- Favoriler, kategori sayfaları, sıralama; sepet ve favoriler tarayıcıda saklanır
- Sayfaların kendi adresi vardır (ör. `#urun-5`, `#sepet`, `#k-defter`); tarayıcının geri tuşu çalışır

## Nasıl değiştiririm
| Ne | Nerede |
|---|---|
| Site adı, telefon, e-posta, kargo sınırı | `js/data.js` → `SHOP` |
| Ürünler, fiyatlar, etiketler | `js/data.js` → `PRODUCTS` |
| Ürün çizim türleri (journal, set, stickers, washi, pattern, polaroid, prints, strip, frame, letter, club, postcard, seal) | `js/art.js` |
| Ana sayfadaki 8 kategori kutucuğu | `js/data.js` → `OCCASIONS` |
| Kategori adları | `js/data.js` → `TAGN` (sayfa başlığı) ve `SHORTN` (kısa ad) |
| Menü ve alt menüler | `js/data.js` → `MENU` |
| Ana sayfa bölümlerinin sırası, kart yazıları | `js/data.js` → `SECTIONS` |
| Kategori sayfasındaki filtreler (Ürün Tipi, Konu, Özellik, Fiyat) | `js/data.js` → `FILTERS` |
| Arama kutusundaki "Popüler Aramalar" ve "Popüler Kategoriler" | `js/data.js` → `POPULAR_SEARCHES`, `POPULAR_CATS` |
| Alt bilgideki "Popüler Kategoriler" | `js/data.js` → `FOOT_CATS` |
| Keşfet videoları | `videos/` klasörüne .mp4 koyun, `js/data.js` → `REELS` içinde `video: 'videos/dosya.mp4'` yazın |
| Renkler | `css/style.css` en üstteki `--brand`, `--deep`, `--sun` |
| Logo yazısı | `index.html` içindeki `Armağan<span>ım</span>` |

Ürün görselleri şimdilik çizimdir; gerçek fotoğraflarınız geldiğinde kartlara eklenebilir.

## Henüz olmayanlar
Gerçek ödeme (iyzico, PayTR vb.), sipariş kaydı, üyelik ve yönetim paneli bir sunucu
gerektirir. "Siparişi tamamla" düğmesi şimdilik bu durumu belirten bir not gösterir.
