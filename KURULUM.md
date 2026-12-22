# Canlıya geçiş rehberi (Cloudflare Pages + Shopier)

Site statik dosyalardan (HTML/CSS/JS) ve küçük bir sunucu kodundan (`functions/`) oluşur. Sunucu kodu Cloudflare Pages Functions üzerinde çalışır;
siparişler Cloudflare KV'de, müşteri fotoğrafları Cloudflare R2'de tutulur. **Shopier anahtarınız (PAT) ve yönetim parolanız yalnızca Cloudflare'de gizli
değişken olarak durur; ne kodda ne tarayıcıda görünür.** Cloudflare'in ücretsiz planı küçük bir mağaza için genellikle yeterlidir (R2 için ödeme yöntemi eklemeniz istenebilir).

## Kontrol listesi

### A. Shopier
1. Shopier satıcı hesabınızda **iki adımlı doğrulamayı** açın (Hesap > Hesap Güvenliği). Açık değilse anahtar oluşturulamaz.
2. Geliştirici bölümünden bir **Kişisel Erişim Anahtarı (PAT)** oluşturun. Anahtar yalnızca bir kez gösterilir; güvenli bir yere not alın.
   Yetkiler: ürün oluşturma/silme, siparişleri okuma, bildirim (webhook) yönetimi.

### B. Cloudflare
1. https://dash.cloudflare.com adresinden ücretsiz hesap açın.
2. **Workers & Pages > Create > Pages > Connect to Git**: GitHub'daki bu depoyu seçin.
   - Yayın dalı: sitenin son hâlinin olduğu dal (genelde `main`)
   - Framework: *None* · Build command: **boş** · Build output directory: **/** (kök)
3. **Storage & Databases > KV > Create**: adı `anidefterim-siparisler`.
4. **R2 > Create bucket**: adı `anidefterim-fotograflar`.
5. Pages projesi > **Settings > Bindings > Add**:
   - *KV namespace*: değişken adı **`ORDERS`** → `anidefterim-siparisler`
   - *R2 bucket*: değişken adı **`PHOTOS`** → `anidefterim-fotograflar`
6. **Settings > Variables and Secrets > Add** (tür: **Secret**):
   - **`SHOPIER_PAT`** (ya da `SHOPIER_TOKEN`): Shopier anahtarınız (yalnızca burada tutulur; panelde ve sitede yer almaz)
   - **`RESEND_API_KEY`** (ya da `Resend`, isteğe bağlı): ödeme alınınca "Siparişiniz alındı", panelde kargo takip numarası girilince "Siparişiniz yola çıktı" e-postası müşteriye otomatik gider. Gönderen adres `siparis@aniidefterim.com` (değiştirmek için `MAIL_FROM`); alan adının Resend'de doğrulanmış olması gerekir. Yanıt adresi paneldeki Mağaza bilgileri > E-posta.
   - **`ADMIN_KEY`**: yönetim paneli parolası (en az 16 karakter, tahmin edilemez; ör. bir parola yöneticisinin ürettiği)
7. **Deployments > Retry deployment** (ayarlar ancak yeni dağıtımla devreye girer).
8. Alan adınız varsa **Custom domains > Set up a custom domain** ile bağlayın (ör. `anidefterim.com`). Yoksa `….pages.dev` adresi de çalışır.

### C. Yönetim paneli (`https://alanadiniz/yonetim`)
1. `ADMIN_KEY` ile giriş yapın (alt bilgide "Satıcı Girişi" bağlantısı da var). Aynı internet bağlantısından 15 dakikada 10 hatalı denemeden sonra giriş geçici olarak kilitlenir.
2. **Ayarlar > Shopier bağlantısı**: önce **Bağlantıyı Test Et**, sonra **Bildirimi Kur**. Alan adını sonradan değiştirirseniz **Bildirimi Kur**'a yeniden basın (eski kayıt otomatik silinir).
3. **Ayarlar > Mağaza bilgileri**: telefon, WhatsApp, e-posta, unvan, adres, sosyal medya bağlantıları, duyuru şeridi.
4. **Ayarlar > Sayfalar**: en azından Mesafeli Satış Sözleşmesi, Ön Bilgilendirme Formu, İade ve Değişim, Gizlilik/KVKK metinlerini doldurup yayınlayın.
5. **Ürünler**: fiyatları, stok durumlarını ve ürün fotoğraflarını kontrol edin.
6. **Özet** sekmesinde kırmızı uyarı kalmadığından emin olun.

### D. İlk gerçek deneme
1. Telefondan siteye girin, fotoğraflı küçük tutarlı bir ürünü sepete ekleyip kendi kartınızla ödeyin.
2. Siteye döndüğünüzde sipariş sayfasında **Siparişiniz alındı** yazmalı; panelde sipariş **Ödendi** olarak görünmeli; **Baskı** sekmesinden dosyalar inmeli.
3. Shopier panelinde oluşan siparişi kontrol edin; deneme ise iade edin.
4. Bir de ödemeyi yarıda bırakın: süre dolunca (varsayılan 30 dk) sipariş **Ödenmedi** olmalı ve Shopier'deki geçici ürün silinmeli.

> Shopier API'sinin test (sandbox) ortamı yok. Bu entegrasyon Shopier'in resmî API belgelerine göre yazıldı ve belgelere uygun sahte bir Shopier sunucusuyla
> uçtan uca test edildi, ancak **gerçek Shopier hesabıyla henüz denenmedi**. Bu yüzden D adımı önemlidir. Bir sorun çıkarsa panelde siparişin "Geçmiş" bölümü ve
> Cloudflare > Pages > Functions günlükleri sebebi gösterir.

## Ödeme nasıl çalışır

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

> **Shopier sınırlaması:** Shopier API'si başarısız ödemeler için bildirim göndermiyor ve ret sebebini vermiyor (yetersiz bakiye, 3D Secure hatası, banka reddi gibi).
> Yalnızca başarılı siparişler için `order.created` bildirimi var. Bu yüzden "başarısız" bilgisi kartın reddedildiği anda değil, süre dolunca ve genel bir açıklamayla gelir.

Shopier bildirimi imzalıdır (HMAC-SHA256, bildirim kurulurken alınan anahtarla). İmzası tutmayan bildirimler reddedilir; aynı bildirim iki kez gelirse bir kez işlenir.

## Yönetim paneli (`/yonetim`)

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
- **Mağaza bilgileri:** telefon, WhatsApp, e-posta, şirket unvanı, adres. Bunlar menüde, sipariş sayfasında ve İletişim sayfasında görünür. Boş bırakılanlar gösterilmez.
- **Sosyal medya:** Instagram, TikTok, YouTube, Facebook, X bağlantıları. Yalnızca girilenlerin simgesi alt bilgide çıkar.
- **Duyuru şeridi:** en üstteki yeşil bant. "Kalın kısım · devamı" biçiminde yazılır, boş bırakılırsa gizlenir; dokununca açılacak kategori seçilir.
- **Ürün sayfası kargo notu:** "Siparişiniz …" cümlesi.
- Kargo ücreti, ücretsiz kargo sınırı, ödeme bekleme süresi, eklenen kategoriler, Shopier bağlantı durumu ve testi, çıkış.

### Sayfalar (Ayarlar → Sayfalar)
Hakkımızda, İletişim, SSS, Kargo ve Teslimat, İade ve Değişim, Gizlilik/KVKK, Mesafeli Satış Sözleşmesi, Ön Bilgilendirme Formu.
- Her sayfa hazır bir **şablonla** açılır. Mağaza bilgileri girildiyse unvan, adres, telefon ve e-posta otomatik yerleşir.
- `[KARGO FİRMASI]` gibi köşeli parantezli alanlar doldurulmadan sayfa kaydedilmez (sunucu da kontrol eder).
- Biçim: `## Başlık`, `- madde`, `**kalın**`, boş satır = yeni paragraf. **Ön İzleme** ile kontrol edilir.
- Yayınlanan sayfalar alt bilgideki "Yardım & İletişim" altında ve `#sayfa-…` adresinde görünür. Ödeme adımındaki sözleşme bağlantıları metni pencerede açar.
- Mesafeli Satış, Ön Bilgilendirme, İade ve KVKK yazılmadıkça Özet sekmesi uyarı gösterir.
- Şablonlar genel taslaktır; kişiye özel ürünlerde cayma hakkı istisnası (Mesafeli Sözleşmeler Yönetmeliği m.15/ç) gibi maddeler içerir. **Yayına almadan önce bir hukukçuya ya da mali müşavire kontrol ettirin.**

### Ana sayfa bannerları (Ayarlar → Ana sayfa bannerları)
- Ana sayfanın en üstündeki kayan bannerlar. Sıralama (↑ ↓), gizleme, düzenleme, silme ve yeni banner ekleme; en fazla 8 banner.
- **Yazı + çizim:** üst yazı, başlık, açıklama, düğme yazısı, zemin ve yazı rengi (hazır renk çiftleri ya da serbest), en fazla 3 çizim (tür, renkler, üstündeki yazı).
- **Kendi görselim:** masaüstü görseli (önerilen 2360x680) ve isteğe bağlı telefon görseli (önerilen 1000x400). Görseller R2 deposuna yüklenir.
- Her bannerde dokununca açılacak sayfa seçilir (kategori, Fırsat Ürünleri, En Yeniler vb.).
- Düzenlerken telefondaki ve masaüstündeki görünüm canlı önizlenir. Kaydedince sitede en geç 1 dakikada görünür.
- "Başlangıçtaki bannerlara dön" paneldeki değişiklikleri silip `js/data.js` → `SLIDES` içindekileri kullanır.

Ödenen tutar sipariş tutarından farklıysa sipariş kırmızı bir uyarıyla işaretlenir.


## Veriler ve gizlilik
- **Ödenmemiş siparişler** (ödenmedi, hata, yarıda kalan) 7 gün sonra fotoğraflarıyla birlikte otomatik silinir.
- **Ödenen siparişlerin fotoğrafları** sipariş kargoya verildikten / teslim edildikten 90 gün sonra silinir; sipariş kaydı kalır.
  (Temizlik, panelde Siparişler listesi her açıldığında yapılır.)
- Müşteri kart bilgisi bu siteye hiç gelmez; ödeme Shopier'in sayfasında yapılır.
- "Çok Satanlar" sıralaması yalnızca ödenen siparişlerden sayılan gerçek satış adetlerine göre yapılır. Sahte yorum, puan ya da satış sayısı gösterilmez.
- Ürün yorumları bölümü, yorum sistemi eklenene kadar "henüz değerlendirme yok" yazar.

## Yerelde deneme (geliştiriciler için)

```
npx wrangler pages dev . --kv ORDERS --r2 PHOTOS \
  --binding SHOPIER_PAT=... --binding ADMIN_KEY=...
```

İsteğe bağlı `--binding SHOPIER_API=http://localhost:PORT/v1` ile sahte bir Shopier sunucusuna yönlendirilebilir. Sunucusuz açılan sitede (ör. `python3 -m http.server`)
ödeme ve panel çalışmaz; ödeme adımı "Ödeme sistemine şu an ulaşılamıyor" hatası verir.

## Bilinmesi gerekenler
- Shopier ödeme sayfası adres ve iletişim bilgilerini tekrar isteyebilir. Bu, Shopier'in kendi formudur. Siparişte esas alınacak bilgi bizim formumuzdur; Shopier'deki bilgi de panelde görünür.
- Her ödeme için Shopier'de "Anı Defterim Siparişi AD-…" adlı, stok 1, kargo satıcıdan, tek seferlik bir ürün açılır; ödenmezse silinir. Bu ürünlerin Shopier mağaza vitrininizde görünüp görünmediğini ilk denemede kontrol edin.
- Ödenen tutar sipariş tutarından farklıysa sipariş panelde kırmızı uyarıyla işaretlenir.
- Site dosyaları (`js/`, `css/`) tarayıcıda 5 dakika, panel ayarları 1 dakika önbellekte kalır; değişiklikler en geç bu sürelerde görünür.
- Paylaşım önizlemesi (Instagram/WhatsApp'ta link atınca çıkan görsel) `img/og.png`; site simgesi `favicon.svg`.
