# Ödeme kurulumu (Shopier + Cloudflare Pages)

Site statik dosyalardan (HTML/CSS/JS) oluşur. Ödeme için küçük bir sunucu kodu gerekir: `functions/api/[[path]].js`.
Bu kod Cloudflare Pages Functions üzerinde çalışır. Shopier anahtarınız (PAT) yalnızca bu sunucu kodunda durur, tarayıcıya hiç gitmez.

## Akış

1. Müşteri sepette **Ödemeye Geç**'e basar, iletişim ve teslimat bilgilerini doldurur.
2. Sunucu sepeti **kendi fiyat listesiyle** (`js/data.js`) yeniden hesaplar. Tarayıcıdan gelen fiyatlara güvenilmez.
3. Siparişe `AR-XXXXXXXX` biçiminde bir numara verilir. Müşterinin fotoğrafları, kırpılmış ve baskıya hazır hâlleriyle (JPEG) R2 deposuna yüklenir.
4. Sunucu Shopier API'siyle **sepet tutarında tek seferlik bir ürün** oluşturur ("Armağanım Siparişi AR-…", stok 1). Müşteri bu ürünün Shopier ödeme sayfasına yönlendirilir.
5. Sonuç iki yolla öğrenilir:
   - Ödeme yapılınca Shopier `order.created` bildirimini gönderir. Sipariş **Ödendi** olur.
   - Bildirim gelmese bile sipariş sayfası Shopier'den bu ürünün siparişlerini sorgular.
6. Müşteri siteye döndüğünde `#siparis-AR-…` sayfasında sonucu görür. Ödeme başarılıysa sepet boşalır.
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
2. **Workers & Pages > KV**: `armaganim-siparisler` adlı bir ad alanı oluşturun.
3. **R2**: `armaganim-fotograflar` adlı bir kova oluşturun.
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

Panel telefona göre tasarlandı; alttaki sekmelerle gezilir.

- **Özet:** Kargolanacak sipariş sayısı, bugünkü ve bu ayki ciro, ödeme bekleyenler, en çok satanlar. Kurulumda eksik bir şey varsa (anahtar, bildirim, fotoğraf deposu) uyarı gösterir.
- **Siparişler:** Yeni / Hazırlanıyor / Kargoda / Teslim / İptal / Ödenmemiş sekmeleri. İsim, telefon, sipariş ya da takip numarasıyla arama.
- **Sipariş ayrıntısı:**
  - Durumu değiştirme. "Kargoda" seçilince kargo firması ve takip numarası istenir; müşteri bunları sipariş sayfasında görür.
  - Seçenekler, isim ve mektup metni (kopyalama düğmesiyle).
  - Baskıya hazır fotoğraflar. **Fotoğrafları indir** düğmesi hepsini ürün ürün klasörlenmiş tek bir ZIP dosyası olarak indirir.
  - Müşteriyi arama, WhatsApp'tan yazma ve adresi kopyalama düğmeleri.
  - Kendinize not, **paket fişi yazdırma** ve sipariş geçmişi.
  - Ödenmemiş siparişler silinebilir (fotoğraflarıyla birlikte). Ödenmiş siparişler silinemez, gerekirse "İptal" yapılır.
- **Ürünler:**
  - Fiyat ve eski (üstü çizili) fiyat değiştirme.
  - **Satışta / Tükendi / Gizli** durumu. Tükenen ürün sitede görünür ama satın alınamaz; gizli ürün görünmez.
  - Değişiklikler kaydedildikten en geç 1 dakika sonra sitede görünür. Ödeme sunucusu da aynı fiyatları kullanır.
  - Yeni ürün eklemek, ad, açıklama ya da seçenek değiştirmek için hâlâ `js/data.js` düzenlenir.
- **Ayarlar:** Kargo ücreti, ücretsiz kargo sınırı ve ödeme bekleme süresi. Shopier bağlantı durumu ve testi. Çıkış.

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
