# 💰 DİNİ MİLYONER (TikTok Canlı)

Dikey (1080×1920) ekranlı, 4 şıklı dini bilgi yarışması. Süre sınırı yok.
Sorular **yapay zekâ sesiyle** okunur. Arkada kodla üretilmiş **telifsiz müzik** çalar.
İzleyiciler yorumlara **A / B / C / D** (ya da 1–4) yazar ya da **hediye gönderir**. Oylar ekranda yüzde olarak görünür. **Cevabı sen seçersin.**

## Sorular: 12 aşama × 50 = 600 soru
- Yarışma **12 aşamalıdır**: 1.000 ₺'den 1.000.000 ₺'ye. **2. ve 7. sorular barajdır.**
- Her aşamanın **kendine ait 50 sorusu** vardır. 1. aşama en kolay, 12. aşama en zordur.
- **Sorular tekrar etmez:** Sorulan her soru `kullanilan.json` dosyasına yazılır. Sunucuyu kapatıp açsan da, art arda kaç yarışma yapsan da, bir aşamanın 50 sorusunun hepsi sorulmadan aynı soru gelmez. Her yarışma her aşamadan 1 soru kullandığı için yaklaşık **50 yarışma boyunca hiçbir soru tekrarlanmaz** ("Soru Değiştir" jokeri o aşamadan bir soru daha harcar). 50 soru bitince o aşama kendiliğinden baştan başlar.
- Sıfırdan başlatmak istersen sunucu kapalıyken `kullanilan.json` dosyasını sil.
- Sorular `public/sorular/` klasöründedir (`asama01-04.js`, `asama05-08.js`, `asama09-12.js`). Her satır şöyledir: `["Soru?", "DOĞRU CEVAP", "yanlış", "yanlış", "yanlış"]`. **İlk cevap her zaman doğrudur**, oyun şıkları kendisi karıştırır.

## Hediyeler (köşelerde)
Şıklar 2×2 dizilir. Her şıkkın yanındaki köşede bir TikTok hediyesi durur:

| Şık | Hediye | Jeton |
|---|---|---|
| A (sol üst) | 🌹 Gül (Rose) | 1 |
| B (sağ üst) | 🎵 TikTok | 1 |
| C (sol alt) | 🍦 Dondurma (Ice Cream Cone) | 1 |
| D (sağ alt) | 💗 Parmak Kalp (Finger Heart) | 5 |

- Her hediye o şıkka **+5 oy** ekler. Seri gönderimde her hediye ayrı sayılır.
- Hediye gelince simge köşeden şıkka uçar ve köşede sayaç (×3 gibi) görünür.
- Yayın açıkken gerçek TikTok hediye resimleri kendiliğinden gelir. Gelmezse emoji görünür.
- Hediyeleri veya oy değerini `config.json` → `hediyeler` / `hediyeOyDegeri` ile değiştirebilirsin.

## Kontrol paneli
`BASLAT.bat` oyunla birlikte **kontrol panelini** de açar: `http://localhost:3002/panel.html`.
Telefondan da açılır: siyah pencerede yazan `http://192.168.x.x:3002/panel.html` adresini kullan.

- **➕ Takip İste**, **❤️ Beğeni İste** ve **🎁 Hediye İste** düğmeleri oyun ekranında 3 saniyelik animasyonlu bir popup açar ve sesli anons yapar.
  - Hediye İste her basışta sırayla başka bir dua okur. Örnek: *"Hediye gönderenlerin Allah dualarını kabul etsin. Hediye gönderenlerin Allah günahlarını affetsin. Âmin."*
  - Soru okunurken basarsan okuma durur. Anons bitince kaldığı yerden devam eder.
- Şık seçme, Kilitle, Vazgeç, Sonraki, Tekrar, Çekil, Başla ve jokerler de panelde var. Oy yüzdeleri panelde canlı görünür.
- **Deneme** bölümü: yayın kapalıyken sahte yorum ve hediye göndererek test edebilirsin.

## Kurulum ve açma
1. **Node.js** (LTS) kur: https://nodejs.org
2. **BASLAT.bat**'a çift tıkla. Oyun ve panel ayrı Edge pencerelerinde açılır.
3. Siyah pencereyi kapatma. TikTok'ta yayın açıksa `config.json` → `kullaniciAdi` hesabına kendiliğinden bağlanır.
4. **BAŞLA**'ya bas (ekrandan ya da panelden).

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

## Ayarlar (`config.json`)
- `kullaniciAdi`: TikTok kullanıcı adı
- `sesAdi`: okuyucu ses. Varsayılan `tr-TR-AhmetNeural` (erkek); kadın ses için `tr-TR-EmelNeural`.
- `sesHizi`: okuma hızı, örn. `"-5%"` ya da `"+5%"`
- `hediyeOyDegeri`: bir hediyenin kaç oy sayılacağı (varsayılan 5)
- `hediyeler`: A/B/C/D hediyeleri. `id` ya da `isim` (TikTok'taki İngilizce adı) tutarsa sayılır.
- `signApiKey`: bağlantı sorunu olursa eulerstream.com'dan alınan ücretsiz anahtar

Adres seçenekleri: `?muzik=0` müziği, `?ses=0` seslendirmeyi kapatır, `?temiz=1` alttaki düğmeleri gizler.

> Yapay zekâ sesi için internet gerekir. İnternet yoksa Windows'un kendi Türkçe sesi kullanılır.
