# 💰 Bilgi Milyoneri — Dini Bilgiler Yarışması (TikTok Canlı)

Dikey (1080×1920), telefona uygun, 4 şıklı bilgi yarışması. **100 dini soru** var, süre sınırı yok.
Sorular ve şıklar **yapay zekâ sesiyle** okunur. Arkada kısık sesle, kodla üretilmiş **telifsiz ilahi havası** çalar: Uşşak makamında ney, dem ve def. Soru okunurken müzik daha da kısılır.
İzleyiciler yorumlara **A / B / C / D** (ya da 1–4) yazar. Oylar ekranda yüzde olarak görünür. **Cevabı sen seçersin.**

## Kurulum ve açma
1. **Node.js** (LTS) kur: https://nodejs.org
2. `dini_milyoner` klasöründeki **BASLAT.bat**'a çift tıkla. İlk seferde paketleri kendisi yükler.
   Oyun ayrı, dikey bir Edge penceresinde açılır: `http://localhost:3002/`
3. Siyah pencereyi kapatma. TikTok'ta yayın açıksa @kullanıcı adına kendiliğinden bağlanır (`config.json` → `kullaniciAdi`).
4. Ekranda **BAŞLA**'ya bas. Bu dokunuş sesin açılması için gerekli.

**Telefondan:** Telefon ile bilgisayar aynı Wi-Fi'de olmalı. Siyah pencerede yazan `http://192.168.x.x:3002/` adresini telefonda aç.
Windows güvenlik duvarı sorarsa "İzin ver" de.

**Yayına ekleme:** OBS veya TikTok LIVE Studio'da **Pencere Yakalama** ile oyun penceresini seç.
OBS'de Tarayıcı kaynağı da kullanabilirsin (1080×1920, `http://localhost:3002/`).

## Oynanış
- 15 basamaklı ödül merdiveni var. Barajlar 5. ve 10. sorularda.
- Sorular 100'lük havuzdan zorluğa göre rastgele gelir ve aynı soru tekrar gelmez.
- Akış: Soru okunur → yorumlar oylar → sen bir şıkka dokunursun → **Kilitle** → gerilim → doğru (yeşil) ya da yanlış (kırmızı).
- Jokerler:
  - **%50:** iki yanlış şıkkı siler.
  - **Çift Cevap:** ilk tahmin yanlışsa ikinci hak verir.
  - **Soru Değiştir:** soruyu yenisiyle değiştirir.
- **Çekil:** kazandığın ödülle yarışmayı bitirir.

| Tuş | İş |
|---|---|
| A B C D / 1 2 3 4 | Şık seç |
| Enter | Kilitle |
| Esc | Seçimi geri al |
| R | Soruyu tekrar oku |
| N / Boşluk | Sonraki soru |

## Ayarlar (`config.json`)
- `kullaniciAdi`: TikTok kullanıcı adı
- `sesAdi`: okuyucu ses. Varsayılan `tr-TR-AhmetNeural` (erkek); kadın ses için `tr-TR-EmelNeural`.
- `sesHizi`: okuma hızı, örn. `"-5%"` ya da `"+5%"`
- `signApiKey`: bağlantı sorunu olursa eulerstream.com'dan alınan ücretsiz anahtar

Adres seçenekleri:
- `?muzik=0`: müzik kapalı
- `?ses=0`: seslendirme kapalı

Sorular `public/sorular.js` dosyasındadır. Her sorunun ilk şıkkı doğru cevaptır; şıklar oyunda karıştırılır.

> Yapay zekâ sesi için internet gerekir. İnternet yoksa Windows'un kendi Türkçe sesi kullanılır.

---

## 🌐 Hosting'de çalıştırma (sunucusuz, düz HTML)

`public` klasörünün **içindekiler** tek başına bir web sitesidir. Node.js gerekmez, her hosting'de çalışır:
cPanel / FTP, Netlify, GitHub Pages, Vercel, Cloudflare Pages ve benzerleri.

1. `public` klasörünün içindekileri hosting'e yükle (ör. `public_html/milyoner/`):
   - `index.html`, `oyun.js`, `sorular.js`, `metinler.js`
   - `ses/` klasörü
2. Adresi aç, ör. `https://siteadin.com/milyoner/`. Oyun dikey ekran ve telefon için hazırdır.

**Yapay zekâ okuması:** Bütün sorular, şıklar ve sunucu cümleleri yapay zekâ sesiyle önceden mp3'e çevrildi.
Bu 387 dosya `ses/` klasöründe, toplam yaklaşık 8 MB. Hosting'de sunucu olmadan aynı ses çalar.

**Soru eklersen ya da değiştirirsen** (`sorular.js`) veya sesi değiştirirsen (`config.json` → `sesAdi`), bilgisayarda bir kez şunu çalıştır:
```
node araclar/sesleri_uret.mjs
```
Komut sadece eksik sesleri üretir. Sonra `ses/` klasörünü tekrar yükle.
Sesi değiştirdiysen komutu `--hepsi` ile çalıştır. Sesi henüz üretilmemiş bir cümle olursa tarayıcının kendi sesi okur.

**TikTok yorum oylaması:** Normal hosting'de TikTok yorumları okunamaz, çünkü TikTok buna tarayıcıdan izin vermez.
Sen cevabı yine kendin seçersin. Oyların ekranda görünmesini istersen:
- Bilgisayarında `BASLAT.bat` açıkken hosting adresinin sonuna `?yorum=localhost:3002` ekle (Chrome/Edge'de çalışır).
- Ya da bu klasörün tamamını Node.js destekli bir hosting'e (Render, Railway, VPS) koyup `npm start` ile çalıştır. Port, `PORT` ortam değişkeninden okunur.
