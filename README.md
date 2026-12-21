# Armağanım – Hediye sitesi taslağı

Kişiye özel hediyeler için hazırlanmış, kurulum gerektirmeyen bir e-ticaret vitrini.
`index.html` dosyasını tarayıcıda açmanız yeterli.

## Neler çalışıyor
- Açılır büyük menü (Kime Hediye, Ne Hediyesi, Kategoriler); telefonda hamburger menü
- Kampanya slaytları, özel gün kutucukları, kaydırmalı ürün rafları
- Ürün kartları: indirim, "Yeni", "Kargo bedava" etiketleri, yorum sayısı, eski/yeni fiyat
- Ürün detayı: isim yazınca önizlemede görünür, fotoğraf yükleme, adet seçimi
- Sepet: adet değiştirme, "5 al 4 öde" ve "2. ürün %30" kampanyalarının otomatik hesabı,
  ücretsiz kargo çubuğu (1.250 TL üzeri)
- Favoriler, arama, sıralama; sepet ve favoriler tarayıcıda saklanır

## Nasıl değiştiririm
| Ne | Nerede |
|---|---|
| Site adı, telefon, e-posta, kargo sınırı | `js/data.js` → `SHOP` |
| Ürünler, fiyatlar, etiketler | `js/data.js` → `PRODUCTS` |
| Menü başlıkları | `js/data.js` → `MENU` |
| Renkler | `css/style.css` en üstteki `--brand`, `--deep`, `--sun` |
| Logo yazısı | `index.html` içindeki `Armağan<span>ım</span>` |

Ürün görselleri şimdilik çizimdir; gerçek fotoğraflarınız geldiğinde kartlara eklenebilir.

## Henüz olmayanlar
Gerçek ödeme (iyzico, PayTR vb.), sipariş kaydı, üyelik ve yönetim paneli bir sunucu
gerektirir. "Siparişi tamamla" düğmesi şimdilik bu durumu belirten bir not gösterir.
