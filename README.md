Hürcan ALKAN 

## Ege Envanter V6

Node.js 22.13 veya üzeriyle `npm run build` ve `npm start` komutlarını çalıştırın. Render üzerinde kalıcı veriler için `EGE_DATA_DIR` değişkenini kalıcı diskin bağlandığı dizine ayarlayın.

### Google ile giriş

Google Cloud'da **Web application** türünde OAuth istemcisi oluşturun. Yetkili yönlendirme URI'si olarak canlı adresinizin sonuna `/api/google/callback` ekleyin. Render ortam değişkenlerine `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` ve Google Cloud'da kaydettiğiniz tam adresle `GOOGLE_REDIRECT_URI` değerlerini ekleyin. Üç değer ayarlandığında giriş ekranında **Google ile devam et** düğmesi görünür. İlk kayıtta şirket kurucu çıkış takip yöntemini seçer veya davet koduyla mevcut bir şirkete katılır.

### Stok çıkışları

Manuel yöntemde her işlem şubesi, kaydeden kullanıcı, teslim alan ve kalemleriyle saklanır. Sayımla takip yönteminde sistem, kurucunun onayladığı sayımdaki beklenen ve fiziksel stok arasındaki eksilmeyi sayım tarihinde tahmini çıkış olarak kaydeder. Eski sayımlar geriye dönük tahmini çıkış üretmez. Çıkış raporu tarih, şube, personel, malzeme ve kaynak filtreleri sunar.
