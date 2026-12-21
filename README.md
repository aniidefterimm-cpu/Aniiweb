# Armağanım – Hediye sitesi taslağı

Kişiye özel hediyeler için hazırlanmış, kurulum gerektirmeyen bir e-ticaret vitrini.
`index.html` dosyasını tarayıcıda açmanız yeterli.

## Neler çalışıyor
- Bilgisayarda açılır menü: solda başlıklar, üzerine gelinen başlığın alt seçenekleri sağda
- Telefonda soldan kayan menü paneli: açılır-kapanır alt başlıklar ve Yardım (telefon, WhatsApp, e-posta)
- Yazarken kategori ve ürün öneren arama
- Hediye bulucu (Kime Hediye → Ne Hediyesi)
- Ürün sayfası: galeri, ilgili ürünler, kargo bilgisi, "Özelleştir & Sepete Ekle",
  "Yanına Bunlar da Yakışır", "Benzer Ürünler", Yorumlar ve Ürün Açıklaması sekmeleri
- Özelleştirme: isim yazınca önizlemede görünür, fotoğraf yükleme, adet seçimi
- Sepet sayfası: adet değiştirme, "5 al 4 öde" ve "2. ürün %30" kampanyalarının otomatik hesabı,
  ücretsiz kargo çubuğu (1.250 TL üzeri)
- Favoriler, kategori sayfaları, sıralama; sepet ve favoriler tarayıcıda saklanır
- Sayfaların kendi adresi vardır (ör. `#urun-5`, `#sepet`, `#k-sevgili`); tarayıcının geri tuşu çalışır

## Nasıl değiştiririm
| Ne | Nerede |
|---|---|
| Site adı, telefon, e-posta, kargo sınırı | `js/data.js` → `SHOP` |
| Ürünler, fiyatlar, etiketler | `js/data.js` → `PRODUCTS` |
| Menü ve alt menüler | `js/data.js` → `MENU` |
| Ana sayfa bölümlerinin sırası | `js/data.js` → `SECTIONS` |
| Renkler | `css/style.css` en üstteki `--brand`, `--deep`, `--sun` |
| Logo yazısı | `index.html` içindeki `Armağan<span>ım</span>` |

Ürün görselleri şimdilik çizimdir; gerçek fotoğraflarınız geldiğinde kartlara eklenebilir.

## Henüz olmayanlar
Gerçek ödeme (iyzico, PayTR vb.), sipariş kaydı, üyelik ve yönetim paneli bir sunucu
gerektirir. "Siparişi tamamla" düğmesi şimdilik bu durumu belirten bir not gösterir.
