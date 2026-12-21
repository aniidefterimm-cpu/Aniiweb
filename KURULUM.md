# Ödeme kurulumu (Shopier + Cloudflare Pages)

Site statik dosyalardan (HTML/CSS/JS) oluşur. Ödeme için küçük bir sunucu kodu gerekir: `functions/api/[[path]].js`.
Bu kod Cloudflare Pages Functions üzerinde çalışır. Shopier anahtarınız (PAT) yalnızca bu sunucu kodunda durur, tarayıcıya hiç gitmez.

## Akış

1. Müşteri sepette **Ödemeye Geç**'e basar, iletişim ve teslimat bilgilerini doldurur.
2. Sunucu sepeti **kendi fiyat listesiyle** (`js/data.js`) yeniden hesaplar. Tarayıcıdan gelen fiyatlara güvenilmez.
3. Siparişe `AD-XXXXXXXX` biçiminde bir numara verilir. Müşterinin fotoğrafları, kırpılmış ve baskıya hazır hâlleriyle (JPEG) R2 deposuna yüklenir.
4. Sunucu Shopier API'siyle **sepet tutarında tek seferlik bir ürün** oluşturur ("Anı Defterim Siparişi AD-…", stok 1). Müşteri bu ürünün Shopier ödeme sayfasına yönlendirilir.
5. Sonuç iki yolla öğrenilir:
   - Ödeme yapılınca Shopier `order.created` bildirimini gönderir. Sipariş **Ödendi** olur.
   - Bildirim gelmese bile sipariş sayfası Shopier'den bu ürünün siparişlerini sorgular.
6. Müşteri siteye döndüğünde `#siparis-AD-…` sayfasında sonucu görür. Ödeme başarılıysa sepet boşalır.
7. Başarısız durumlar ve gerekçeleri:
   - **Shopier ürünü oluşturamazsa** (anahtar hatalı, tutar sınırı, hesap sorunu vb.), müşteri Shopier'in verdiği hata sebebini hemen görür.
   - **Ödeme süre içinde tamamlanmazsa** (varsayılan 30 dakika, `SHOP.payTimeoutMin`), sipariş **Ödenmedi** olur, gerekçe gösterilir ve Shopier'deki geçici ürün silinir.

> **Önemli sınırlama:** Shopier'in yeni REST API'si (PAT) başarısız ödemeler için bildirim göndermiyor ve ret sebebini vermiyor. Örnek ret sebepleri: yetersiz bakiye, 3D Secure hatası, bankanın reddi.
> Belgelerinde yalnızca başarılı siparişler için `order.created` bildirimi var. Bu yüzden "başarısız + sebep" bilgisi kartın reddedildiği anda değil, süre dolunca ve genel bir açıklamayla gelir.
> Kart ret sebebinin anında gelmesi gerekiyorsa, Shopier'in eski "ödeme modülü / API entegrasyonu" yöntemi araştırılmalı (geri dönüş adresine sonuç ve hata mesajı gönderen yöntem). Bunun bu hesapta kullanılabilir olduğunu doğrulayamadım. Shopier destekten öğrenebilirsiniz.

## 1. Shopier kişisel erişim anahtarı (PAT)

- Shopier satıcı panelinde geliştirici/API bölümünden bir **Kişisel Erişim Anahtarı** oluşturun. Shopier bunun için iki adımlı doğrulama isteyebilir.
- Yetkiler: ürün oluşturma/silme, siparişleri okuma ve bildirim (webhook) yönetimi.
- Anahtarı kimseyle paylaşmayın ve dosyalara yazmayın. Yalnızca aşağıdaki gizli değişkene girin.

## 2. Cloudflare Pages

1. GitHub deposunu Cloudflare Pages'e bağlayın. Derleme komutu yok, çıktı klasörü `/` (kök).
2. **Workers & Pages > KV**: `anidefterim-siparisler` adlı bir ad alanı oluşturun.
3. **R2**: `anidefterim-fotograflar` adlı bir kova oluşturun.
4. Pages projesi **Settings > Bindings**:
   - KV ad alanı: değişken adı `ORDERS` → oluşturduğunuz KV
   - R2 kovası: değişken adı `PHOTOS` → oluşturduğunuz kova
5. **Settings > Variables and Secrets** (tür: *Secret*):
   - `SHOPIER_PAT`: Shopier anahtarınız
   - `ADMIN_KEY`: yönetim sayfası için uzun, tahmin edilemez bir parola
   - İsteğe bağlı `PAY_TIMEOUT_MIN`: ödeme bekleme süresi (dakika)
6. Yeniden dağıtın (deploy).

`wrangler.toml` dosyası aynı ayarları içerir. Panel yerine Wrangler kullanırsanız KV kimliğini dosyaya yazın.

## 3. Shopier bildirimini bağlama (bir kez)

`https://alanadiniz.com/yonetim` adresini açın ve `ADMIN_KEY` ile giriş yapın. Sitenin alt bilgisinde de bir **Satıcı Girişi** bağlantısı var.
**Ayarlar** sekmesinde önce **Bağlantıyı Test Et**, sonra **Bildirimi Kur** düğmesine **bir kez** basın.
Sunucu Shopier'e `order.created` bildirimini kaydeder ve imza anahtarını saklar. Sahte bildirimler imza kontrolünde reddedilir.

## 4. Yönetim paneli (`/yonetim`)

Panel telefona göre tasarlandı; alttaki 5 sekmeyle gezilir: **Özet, Siparişler, Baskı, Ürünler, Ayarlar**.

### Sipariş durumları
**Basılmadı → Basıldı → Kargoda → Teslim** (ve **İptal**). Ödenmemiş siparişler ayrı bir sekmededir.
- Bir siparişin tüm fotoğrafları "basıldı" işaretlenince sipariş kendiliğinden **Basıldı** olur. Müşteri sipariş sayfasında "hazırlandı" yazısını görür.
- "Kargoda" seçilince kargo firması ve takip numarası istenir; müşteri bunları sipariş sayfasında görür.

### Özet
Basılacak baskı sayısı, kargoya verilecek siparişler, bugünkü ve bu ayki ciro, basılmamış siparişler, en çok satanlar. Kurulumda eksik bir şey varsa (anahtar, bildirim, fotoğraf deposu) uyarı gösterir.

### Baskı (boyuta göre liste)
- Ödenmiş siparişlerdeki fotoğraflar **baskı ölçüsüne ve kâğıt tipine göre** gruplanır (ör. "10x15 · Mat", "Polaroid 8,8x10,7 · Parlak", "Sticker 5x5").
- **Dosyaları İndir** seçili siparişlerin fotoğraflarını baskıya hazır hâliyle tek ZIP olarak indirir:
  - Her dosya tam baskı ölçüsünde ve 300 DPI'dır (çok büyük posterlerde dosya boyutu için biraz daha düşük). JPEG'in içine DPI bilgisi yazılır; laboratuvar ya da yazıcı doğru ölçüde basar.
  - Fotoğraf yataysa kâğıt da yatay hazırlanır.
  - **Polaroid:** beyaz çerçeveli, kare fotoğraflı. **Şerit:** 4 kare alt alta, altta marka adı. **Sticker:** A4 sayfalara dizilir, kesim çizgileriyle.
  - Dosya adı `SİPARİŞNO_ürün-fotoğraf_x2.jpg` biçimindedir; `_x2` o dosyadan kaç adet basılacağını gösterir.
  - ZIP'teki `baski-listesi.txt` dosyası sipariş listesini ve düşük çözünürlüklü fotoğraf uyarılarını içerir.
- **Basıldı İşaretle** seçili kalemleri basıldı yapar. "Basıldı (son 30 gün)" sekmesinden geri alınabilir.
- Dosyalar tarayıcıda hazırlanır. Çok fotoğraflı gruplarda bilgisayardan indirmeniz önerilir.

### Sipariş ayrıntısı
- Her ürünün baskı ölçüsü ve Basıldı / Basılmadı etiketi. Kalem kalem işaretleme düğmesi.
- O siparişin baskı dosyalarını ölçü klasörlerine ayrılmış hâlde indirme.
- Seçenekler, isim ve mektup metni (kopyalama düğmesiyle).
- Müşteriyi arama, WhatsApp'tan yazma, adresi kopyalama.
- Kendinize not, **paket fişi yazdırma** ve sipariş geçmişi.
- Ödenmemiş siparişler silinebilir (fotoğraflarıyla birlikte). Ödenmiş siparişler silinemez; gerekirse "İptal" yapılır.

### Ürünler
- Listede fiyat, eski (üstü çizili) fiyat ve **Satışta / Tükendi / Gizli** durumu hızlıca değiştirilir. Tükenen ürün görünür ama satın alınamaz; gizli ürün görünmez.
- **Yeni Ürün Ekle** ve **Düzenle** formu:
  - Ad, açıklama, fiyat ve durum.
  - **Kategoriler:** birden fazla seçilebilir. **Yeni kategori** eklenebilir; menüye de eklenir. Eklenen kategoriler Ayarlar'dan silinir.
  - **Ürün fotoğrafları:** en fazla 8 tane; ilki kapaktır. Fotoğraf yoksa seçilen çizim ve renkler kullanılır.
  - Kampanya, kargo bedava ve "Yeni" etiketi.
  - **Kişiselleştirme:** hazır ürün, isim/yazı, fotoğraf baskı, fotoğraf + isim, mektup.
  - **Fotoğraf ayarları:** en fazla ve en az fotoğraf, **baskı ölçüsü** (hazır listeden ya da elle en/boy), düzen (fotoğraf / polaroid / şerit / sticker), oran, baskı adedi, en az piksel. Baskı sekmesi dosyaları bu ölçüye göre hazırlar.
  - **Seçenekler:** ör. Kâğıt Tipi (Mat / Parlak) ya da Kapak Rengi (renkli seçenek).
  - Kopyasını oluşturma. Panelden eklenen ürünler silinebilir.
- Değişiklikler kaydedildikten en geç 1 dakika sonra sitede görünür. Ödeme sunucusu da aynı fiyatları kullanır.
- `js/data.js` içindeki ürünler değiştirildiğinde yalnızca farklar saklanır.
- Ürün fotoğrafları R2 deposunda (`urun/` klasörü) tutulur.

### Ayarlar
Kargo ücreti, ücretsiz kargo sınırı, ödeme bekleme süresi, eklenen kategoriler, Shopier bağlantı durumu ve testi, çıkış.

### Ana sayfa bannerları (Ayarlar → Ana sayfa bannerları)
- Ana sayfanın en üstündeki kayan bannerlar. Sıralama (↑ ↓), gizleme, düzenleme, silme ve yeni banner ekleme; en fazla 8 banner.
- **Yazı + çizim:** üst yazı, başlık, açıklama, düğme yazısı, zemin ve yazı rengi (hazır renk çiftleri ya da serbest), en fazla 3 çizim (tür, renkler, üstündeki yazı).
- **Kendi görselim:** masaüstü görseli (önerilen 2360x680) ve isteğe bağlı telefon görseli (önerilen 1000x600). Görseller R2 deposuna yüklenir.
- Her bannerde dokununca açılacak sayfa seçilir (kategori, Fırsat Ürünleri, En Yeniler vb.).
- Düzenlerken telefondaki ve masaüstündeki görünüm canlı önizlenir. Kaydedince sitede en geç 1 dakikada görünür.
- "Başlangıçtaki bannerlara dön" paneldeki değişiklikleri silip `js/data.js` → `SLIDES` içindekileri kullanır.

Ödenen tutar sipariş tutarından farklıysa sipariş kırmızı bir uyarıyla işaretlenir.

Ödeme sunucusu olmayan bir yerde (ör. önizleme) panel açılırsa **Örnek Verilerle İncele** düğmesi çıkar. Bu modda yapılan değişiklikler kaydedilmez.

## 5. Yasal metinler

Ödeme sayfasındaki onay kutusunda *Ön Bilgilendirme Formu* ve *Mesafeli Satış Sözleşmesi* bağlantıları vardır.
Metinleri sitenize ekleyip adreslerini `js/data.js` içinde `SHOP.docs` alanına yazın:

```js
docs: { on: '/on-bilgilendirme.html', ms: '/mesafeli-satis.html' }
```

Adres girilmediği sürece bağlantıya basıldığında "henüz eklenmedi" uyarısı çıkar. Canlıya geçmeden önce bu metinleri mutlaka ekleyin.

## Yerelde deneme

Sunucusuz (`python3 -m http.server`) açıldığında ödeme adımı **önizleme** olarak çalışır. "Başarılı / Başarısız ödeme" seçilerek sonuç sayfaları görülebilir.

Gerçek akışı yerelde denemek için:

```
npx wrangler pages dev . --kv ORDERS --r2 PHOTOS \
  --binding SHOPIER_PAT=... --binding ADMIN_KEY=...
```

İsteğe bağlı `--binding SHOPIER_API=http://localhost:PORT/v1` ile sahte bir Shopier sunucusuna yönlendirilebilir.

## Bilinmesi gerekenler

- Shopier ödeme sayfası adres ve iletişim bilgilerini tekrar isteyebilir. Bu, Shopier'in kendi formudur. Siparişte esas alınacak bilgi bizim formumuzdur; Shopier'deki bilgi de yönetim sayfasında görünür.
- Ürünler Shopier'de "fiziksel ürün, kargo satıcıdan" olarak açılır. Kargo ücreti sepet tutarına dahildir.
- Shopier API'sinin test (sandbox) ortamı belgelenmemiş. İlk canlı denemeyi küçük tutarlı bir siparişle yapın.
