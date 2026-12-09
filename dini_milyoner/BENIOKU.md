# 💰 DİNİ MİLYONER (TikTok Canlı)

Dikey (1080×1920) ekranlı, 4 şıklı dini bilgi yarışması. Süre sınırı yok.
Sorular **yapay zekâ sesiyle** okunur. Arkada kodla üretilmiş **telifsiz müzik** çalar.
İzleyiciler yorumlara **A / B / C / D** (ya da 1–4) yazarak oy verir; oylar ekranda yüzde olarak görünür. Hediyeler ve \"salavat\" yorumları üstteki **salavat zincirini** büyütür. **Cevabı sen seçersin.**

## Sorular: 12 aşama × 50 = 600 soru
- Yarışma **12 aşamalıdır**: 1.000 ₺'den 1.000.000 ₺'ye. **2. ve 7. sorular barajdır.**
- Her aşamanın **kendine ait 50 sorusu** vardır. 1. aşama en kolay, 12. aşama en zordur.
- **Sorular tekrar etmez:** Sorulan her soru `kullanilan.json` dosyasına yazılır. Sunucuyu kapatıp açsan da, art arda kaç yarışma yapsan da, bir aşamanın 50 sorusunun hepsi sorulmadan aynı soru gelmez. Her yarışma her aşamadan 1 soru kullandığı için yaklaşık **50 yarışma boyunca hiçbir soru tekrarlanmaz** ("Soru Değiştir" jokeri o aşamadan bir soru daha harcar). 50 soru bitince o aşama kendiliğinden baştan başlar.
- Sıfırdan başlatmak istersen sunucu kapalıyken `kullanilan.json` dosyasını sil.
- Sorular `public/sorular/` klasöründedir (`asama01-04.js`, `asama05-08.js`, `asama09-12.js`). Her satır şöyledir: `["Soru?", "DOĞRU CEVAP", "yanlış", "yanlış", "yanlış"]`. **İlk cevap her zaman doğrudur**, oyun şıkları kendisi karıştırır.

## 🤲 Salavat zinciri (ekranın üstünde)
Eski başlığın yerinde **SALAVAT ZİNCİRİ** sayacı vardır. Hediyeler artık şıklara oy eklemez, salavat zincirini büyütür.
- İzleyici yorumlara **salavat** yazınca (ya da "Allahümme salli", "sallallahu aleyhi ve sellem", "sav", ﷺ, 🤲) **+1** eklenir. Aynı kişinin art arda yazdıkları 3 saniyede bir sayılır.
- **Hediyeler:** 1 jeton = **10 salavat**. 🌹 Gül +10, 🎵 TikTok +10, 🍦 Dondurma +10, 💗 Parmak Kalp +50. Listede olmayan hediyeler TikTok'taki jeton değerine göre sayılır (ör. 99 jetonluk hediye +990).
- Hedef **1000** salavattır. Hedef dolunca konfeti çıkar ve toplu dua okunur, ardından sonraki hedef başlar (2000, 3000…).
- Sayı `salavat.json` dosyasında tutulur, **gün değişince sıfırlanır**. Panelden **↺ Salavatı Sıfırla** ile elle de sıfırlanabilir.
- Ayarlar (`config.json`): `salavatHedefi` (1000), `salavatHediye` (1 jetonun kaç salavat sayılacağı, 10), `salavatYorumBekleme` (saniye, 3).
- Yarışmaya oy vermek için izleyiciler yine yorumlara **A / B / C / D** yazar.

## 🎁 Otomatik hediye bildirimi — DEĞERLİ DESTEKÇİMİZ
Yayında biri **herhangi bir hediye** gönderdiğinde oyun ekranında altın renkli, parıltılı bir teşekkür kartı açılır:
- Gönderenin **profil fotoğrafı**, **adı** ve **@kullanıcı adı**; gönderilen **hediyenin simgesi, adı ve adedi** (×3 gibi).
- Kart **5 saniye** ekranda kalır. Birden çok kişi hediye gönderirse kartlar **sırayla** gösterilir.
- Aynı kişi aynı hediyeyi seri gönderirse (gül kombosu gibi) tek kartta toplanır, adet canlı artar.
- Yapay zekâ sesi kişinin adını okuyarak teşekkür eder (5 farklı cümleden rastgele biri, ör. *"Sayın Ahmet, güzel hediyeniz için çok teşekkür ederiz."*). Addaki emoji, alt çizgi gibi işaretler okunmaz.
- Teşekkür sesi **soru ve cevap okumalarıyla çakışmaz**: soru okunuyorsa okuma bitince söylenir; teşekkür sırasında soru okunacaksa en çok birkaç saniye bekler. Yarışma akışı değişmez.
- Kart, soru ve şıkları kapatmaz; alt bölümün (yorumlar / ödül merdiveni) üzerinde açılır.

**Tekrar sayım engeli:** TikTok aynı olayı iki kez gönderirse (yeniden bağlanma vb.) olay numarasından tanınır ve bir kez sayılır. Seri hediyelerde TikTok adedi birikerek yollar (1, 2, 3…); yalnızca artış sayılır, böylece 10'lu bir gül serisi tam 10 sayılır.

### 🌹 Günün gül hedefi
- Sol üstte **Günün Gül Hedefi** (varsayılan 5) görünür. Gelen her gül adediyle birlikte kendiliğinden eklenir.
- Hedefe ulaşınca konfeti, bant ve sesli teşekkür ("Bugünkü gül hedefimize ulaştık…") yapılır; sayı hedefi geçse de saymaya devam eder (ör. 7/5).
- Sayı `gul_hedef.json` dosyasında tutulur, sunucu kapanıp açılsa da korunur, **gün değişince sıfırlanır**. Panelden **↺ Sıfırla** ile elle de sıfırlanabilir.
- Hedefi `config.json` → `gulHedefi` ile değiştirebilirsin.

## 🤖 Otomatik mod
Panelde **YARIŞMA** bölümünün üstündeki **🤖 Otomatik Mod** düğmesiyle (ya da oyun ekranında **O** tuşuyla) açılıp kapanır.
- Soru okuması bitince ekranda **⏳ SÜRE 10** geri sayımı başlar; 10 sn sonra **doğru cevap seçilir ve kilitlenir**.
- Okuma biter bitmez etkileşim istenir: **baraj sorularında (2. ve 7.) ve 1 milyonluk soruda Hediye İste**, diğer sorularda sırayla bir **Takip** bir **Beğeni**.
- Doğru cevap konuşması bitince sonraki soruya kendiliğinden geçilir.
- 1 milyon kazanılınca ekranda **"Yeni yarışma başlıyor 10…"** geri sayımı çıkar ve yeni yarışma kendiliğinden açılır (yarışma başka bir şekilde biterse de aynısı olur).
- Duyuru ya da teşekkür sesi okunuyorsa kilitleme ve geçiş onun bitmesini bekler; sesler üst üste binmez.
- Otomatik moddayken de panelden her şeyi elle yapabilirsin. Mod açık bırakılırsa oyun ekranı yeniden açıldığında açık kalır ve 10 sn sonra yarışma kendiliğinden başlar.

## Kontrol paneli
`BASLAT.bat` oyunla birlikte **kontrol panelini** de açar: `http://localhost:3002/panel.html`.
Telefondan da açılır: siyah pencerede yazan `http://192.168.x.x:3002/panel.html` adresini kullan.

- **➕ Takip İste**, **❤️ Beğeni İste** ve **🎁 Hediye İste** düğmeleri oyun ekranında 3 saniyelik animasyonlu bir popup açar ve sesli anons yapar.
  - Hediye İste her basışta **15 farklı anonstan rastgele birini** okur; aynı anons art arda gelmez. Örnek: *"Bugünkü hedefimiz sadece 5 gül. Dileyen yarışmacılarımız destek olabilir."* Popup'ta günün gül hedefi de görünür.
  - Soru okunurken basarsan okuma durur. Anons bitince kaldığı yerden devam eder.
- Şık seçme, Kilitle, Vazgeç, Sonraki, Tekrar, Çekil, Başla ve jokerler de panelde var. Oy yüzdeleri panelde canlı görünür.
- **Hediye Bildirimi** bölümü: **🎉 Hediye Bildirimini Test Et** rastgele bir sahte destekçiyle kartı ve sesli teşekkürü dener (şıklara oy eklemez). **🌹 Seri Gül Testi** aynı kişiden art arda 5 gül gönderir. Gül hedefi sayacı ve son destekçiler burada görünür. Deneme hediyeleri gül hedefini de artırır; yayından önce **↺ Sıfırla**'ya basabilirsin.
- **Müzik Sesi** bölümü: kaydırıcıyla arka plan müziğini kısıp açabilirsin (%0–%100, varsayılan %50). 🔊 düğmesi tek dokunuşla susturur / geri açar. Seslendirme ve efektler etkilenmez; ayar oyun ekranında hatırlanır.
- **Deneme** bölümü: yayın kapalıyken sahte yorum ve hediye göndererek test edebilirsin.

## Kurulum ve açma
1. **Node.js** (LTS) kur: https://nodejs.org
2. **BASLAT.bat**'a çift tıkla. Oyun ve panel ayrı Edge pencerelerinde açılır.
3. Siyah pencereyi kapatma. TikTok'ta yayın açıksa `config.json` → `kullaniciAdi` hesabına kendiliğinden bağlanır.
4. **BAŞLA**'ya bas (ekrandan ya da panelden).

### 📺 TikTok LIVE Studio'da yüksek kalite
Normal **BASLAT.bat** oyunu yaklaşık 560×1000 boyutunda bir pencerede açar. Bu pencere yakalandığında görüntü 1080×1920'nin yarısı kadar olur ve TikTok onu büyüttüğü için bulanıklaşır. Üç yol var:

#### Yol 1: Link kaynağı + yayın linki (monitör ayarı gerekmez)
TikTok LIVE Studio'nun Link kaynağı `localhost` adresini kabul etmez, internet adresi ister. **YAYIN_BASLAT.bat** bunun için oyuna ücretsiz, geçici bir Cloudflare adresi verir (`https://....trycloudflare.com`). Hesap gerekmez.
1. **YAYIN_BASLAT.bat**'a çift tıkla. İlk seferde `cloudflared.exe` bir kez indirilir (~60 MB). Oyun penceresi açılmaz, sadece panel açılır.
2. Birkaç saniye sonra kontrol panelinin en üstünde **📺 TİKTOK LIVE STUDIO LİNKİ** çıkar. **📋 Kopyala**'ya bas.
3. LIVE Studio → dikey sahne → **Kaynak Ekle → Link** → linki yapıştır. Genişlik **1080**, yükseklik **1920**; kaynağı sahnenin tamamına yay. Eski pencere yakalama kaynağını sil.
4. Link **her açılışta değişir**: her yayında LIVE Studio'daki adresi yenisiyle değiştir.
5. Güvenlik: bu linkle sadece oyun ekranı görünür. Kontrol paneli internetten açılmaz ve oyuna dışarıdan komut gönderilemez.
6. Ses gelmiyorsa Link kaynağının ses ayarına ve LIVE Studio'nun masaüstü sesine bak.

#### Yol 2: Ekran yakalama (monitörü dikey yaparak)
Ekran yakalama, monitörde görünen kadar piksel alır. Yatay 1920×1080 bir monitörde dikey pencere en fazla ~600×1080 olur; bu yüzden bulanıklaşır. Monitörü **dikey** yaparsan ekran tam 1080×1920 olur ve oyun bire bir, net görünür.
1. Masaüstü → sağ tık → **Ekran ayarları** → yayın yapacağın monitörü seç → **Ekran yönü: Dikey**. (Monitörü fiziksel olarak çevirmen gerekmez; yalnızca o ekran yan döner. Tek monitörün varsa yayın boyunca ekran yan durur.)
2. **TAM_EKRAN_BASLAT.bat**'a çift tıkla. Oyun o monitörde **tam ekran** açılır (açılmazsa pencereyi o monitöre sürükleyip **F11**'e bas). Çıkmak için F11 ya da Alt+F4.
3. LIVE Studio'da dikey sahnede **Ekran yakalama** ile o monitörü ekle ve sahneye tam yay.
4. Yarışmayı kontrol panelinden (ya da telefondan) yönet.
- Monitörün 4K ise (3840×2160) dikey yapmana gerek kalmayabilir; tam ekranda oyun zaten 1080 genişliği aşar.

#### Yol 3: OBS Sanal Kamera ile (tam kalite)
1. OBS Studio'yu kur (ücretsiz): https://obsproject.com
2. OBS → **Ayarlar → Video**: Temel (Tuval) çözünürlük **1080x1920**, Çıkış çözünürlüğü **1080x1920**, FPS **30**. (Kutuya elle yazılabilir.)
3. **YAYIN_BASLAT.bat**'ı çalıştır.
4. OBS'te **Kaynaklar → + → Tarayıcı**: URL `http://localhost:3002/?temiz=1`, Genişlik **1080**, Yükseklik **1920**. "Sesi OBS üzerinden kontrol et" kutusu **boş** kalsın (ses hoparlörden çıksın).
5. OBS'te sağ alttaki **Sanal Kamerayı Başlat**'a bas.
6. TikTok LIVE Studio'da dikey sahnede: **Kaynak Ekle → Kamera (Video yakalama cihazı)** → **OBS Virtual Camera**. Kaynağı sahnenin tamamına yay. Kamera ayarlarında çözünürlük seçilebiliyorsa en yükseğini seç.
7. Ses: sanal kamera sadece görüntü taşır. Oyunun sesi bilgisayarın hoparlöründen çıkar; LIVE Studio'da **masaüstü sesi / sistem sesi** açık olsun.
8. Yarışmayı kontrol panelinden yönet. OBS'teki oyuna tıklaman gerekirse kaynağa sağ tıkla → **Etkileşim**.

LIVE Studio'nun yayın ayarlarında da (genelde Ayarlar → Video bölümünde) çözünürlüğü **1080×1920**, bit hızını mümkün olan en yüksek değere getir.

**Yayına ekleme:** OBS veya TikTok LIVE Studio'da **Pencere Yakalama** ile oyun penceresini seç.
OBS Tarayıcı kaynağı: 1080×1920, `http://localhost:3002/?temiz=1`. `temiz=1` alttaki sunucu düğmelerini gizler, kontrolü panelden yaparsın.

## Klavye (oyun ekranında)
| Tuş | İş |
|---|---|
| A B C D / 1 2 3 4 | Şık seç |
| Enter | Kilitle |
| Esc | Seçimi geri al |
| R | Soruyu tekrar oku |
| N / Boşluk | Sonraki soru |
| T / L / H | Takip / Beğeni / Hediye iste |
| G | Hediye bildirimini dene |
| O | Otomatik modu aç / kapat |

## Ayarlar (`config.json`)
- `kullaniciAdi`: TikTok kullanıcı adı
- `sesAdi`: okuyucu ses. Varsayılan `tr-TR-AhmetNeural` (erkek); kadın ses için `tr-TR-EmelNeural`.
- `sesHizi`: okuma hızı, örn. `"-5%"` ya da `"+5%"`
- `gulHedefi`: günün gül hedefi (varsayılan 5)
- `hediyeler`: A/B/C/D hediyeleri. `id` ya da `isim` (TikTok'taki İngilizce adı) tutarsa sayılır.
- `signApiKey`: bağlantı sorunu olursa eulerstream.com'dan alınan ücretsiz anahtar

Adres seçenekleri: `?muzik=0` müziği, `?ses=0` seslendirmeyi kapatır, `?temiz=1` alttaki düğmeleri gizler.

> Yapay zekâ sesi için internet gerekir. İnternet yoksa Windows'un kendi Türkçe sesi kullanılır.
