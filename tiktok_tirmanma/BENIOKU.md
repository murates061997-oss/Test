# 🌲 500 Blok Tırmanma — TikTok Canlı Yayın Oyunu

Yeşil, ağaçlık bir ormandan başlayıp gökyüzüne kadar çıkan **500 kare blokluk** bir parkur.
**İleri sen zıplıyorsun**, izleyiciler **hediye göndererek seni geri düşürüyor** (ya da yardım edip ileri fırlatıyor).

- Blok 1–100 orman, 100–200 ahşap, 200–300 taş, 300–400 buz, 400–500 altın
- Gökyüzü yükseldikçe değişiyor: gündüz → gün batımı → gece/yıldızlar
- Her 50 blokta bir bayrak, 500'de 🏆 ZİRVE
- Hediye gelince ekranda büyük bildirim (avatar + kullanıcı adı + etkisi)
- **"Geri Atanlar" ve "Yardımcılar" sıralaması**, son olaylar listesi, süre, rekor
- Kalkan 🛡 (bir sonraki geri düşmeyi engeller), dondurma ❄ (X saniye zıplayamazsın), başa dön 🌌
- Beğeni / takip / paylaşım da etki yapabilir (ayarlanabilir)
- Sayfa yenilense bile ilerleme kaybolmaz

---

## 1) Kurulum (bir kere)

1. **Node.js** kurun (sürüm 20 veya üstü): https://nodejs.org → "LTS" sürümünü indirip kurun.
2. Bu klasörü (`tiktok_tirmanma`) bilgisayarınıza kopyalayın.
3. `config.json` dosyasını Not Defteri ile açın, kendi TikTok kullanıcı adınızı yazın:
   ```json
   "kullaniciAdi": "sizin_kullanici_adiniz",
   ```
   (`@` işareti olmadan da olur, olsa da olur.)

## 2) Her yayında

1. `BASLAT.bat` dosyasına çift tıklayın (ilk seferde paketleri kendisi yükler).
   Mac/Linux: terminalde `npm install` (bir kere) sonra `npm start`.
2. **Önce TikTok'ta yayını açın.** Program yayın açılınca otomatik bağlanır (açık değilse 30 sn'de bir tekrar dener).
3. Siyah pencerede `✅ Bağlandı!` yazısını görünce hazırsınız. O pencereyi **kapatmayın**.

## ⭐ Bilgisayardan oynama (önerilen)

1. `BASLAT.bat`'a çift tıklayın → birkaç saniye sonra oyun **ayrı, dikey bir pencerede** kendiliğinden açılır.
2. OBS'de **Pencere Yakalama** (TikTok LIVE Studio'da *Pencere Yakalama / Window Capture*) ekleyip **"[msedge.exe]: 500 Blok Tırmanma"** penceresini seçin.
3. Oyun penceresine bir kez tıklayın, sonra **SPACE** (ya da ↑ / W) ile zıplayın.
   ⚠ Zıplamak için oyun penceresi seçili (en önde) olmalı. OBS'ye veya başka pencereye tıklarsanız tekrar oyun penceresine tıklayın.

Pencere kapanırsa tekrar açmak için tarayıcıda `http://localhost:3000/` adresini açabilirsiniz.

## 3) Oyunu yayına ekleme (diğer yöntemler)

Oyun ekranı dikey: **1080 × 1920**.

### OBS Studio
- Kaynaklar → **+** → **Tarayıcı (Browser)**
- URL: `http://localhost:3000/`
- Genişlik **1080**, Yükseklik **1920**
- "Sesi OBS üzerinden kontrol et" işaretlenebilir (oyun sesleri için)
- OBS'den TikTok'a yayın için TikTok'un verdiği *Sunucu URL + Yayın Anahtarı*'nı kullanın.

### TikTok LIVE Studio
- Chrome/Edge'de `http://localhost:3000/` adresini açın (F11 ile tam ekran yapabilirsiniz)
- LIVE Studio → Kaynak ekle → **Pencere Yakalama (Window Capture)** → o tarayıcı penceresini seçin
- Dikey (portre) yayın düzeni seçin.

## 4) Zıplamak (ileri gitmek)

OBS'nin tarayıcı kaynağı klavyeyi duymaz, bu yüzden **Kontrol Paneli** var:

- Bilgisayarda: `http://localhost:3000/kontrol` → **SPACE** veya **↑** tuşu ya da büyük **ZIPLA** butonu
- **Telefondan** (aynı Wi-Fi'de): siyah pencerede yazan `http://192.168.x.x:3000/kontrol` adresini telefonda açın → dev ZIPLA butonu 📱
  (Windows güvenlik duvarı sorarsa "İzin ver" deyin.)

Oyun penceresinin kendisi seçiliyken (LIVE Studio'da pencere yakalama kullanıyorsanız) klavye doğrudan çalışır:

| Tuş | İş |
|---|---|
| SPACE / W / ↑ / fare tıklama | Zıpla (1 blok ileri) |
| A | Otomatik tırmanma aç/kapa |
| M | Ses aç/kapa |
| 1 – 9 | Test hediyesi gönder (config'deki sıraya göre) |
| L | Test beğenisi |
| R (2 sn basılı) | Turu sıfırla |

Kontrol panelinde ayrıca: otomatik tırmanma, belirli bir bloğa ışınlanma, tur sıfırlama, skor sıfırlama, test hediyeleri ve **gelen gerçek hediyelerin adları** (config'e yazmak için) var.

## 5) Hediyeleri ayarlama — `config.json`

```json
{ "ad": "Rose", "gosterim": "Gül", "emoji": "🌹", "tip": "geri", "miktar": 1 }
```

| Alan | Anlamı |
|---|---|
| `ad` | TikTok'un gönderdiği hediye adı (İngilizce). Emin değilseniz kontrol panelindeki "Gelen olaylar" listesinden bakın. İsterseniz `"id": 5655` gibi hediye numarası da yazabilirsiniz. |
| `gosterim` | Ekranda görünecek ad |
| `emoji` | Hediye resmi yüklenemezse görünecek simge |
| `tip` | `geri` · `ileri` · `kalkan` · `dondur` · `basa` |
| `miktar` | Kaç blok / kaç kalkan / kaç saniye. Hediye x5 gelirse miktar 5 ile çarpılır. |

Varsayılan ayarlar:

| Hediye | Etki |
|---|---|
| 🌹 Gül (Rose) | 1 blok geri |
| 🎵 TikTok | 1 blok ileri |
| 💕 Parmak Kalp (Finger Heart) | 5 blok geri |
| 💗 Heart Me | +1 kalkan |
| 🍦 Dondurma (Ice Cream Cone) | 5 sn donma |
| 📿 Kolye (Friendship Necklace) | 10 blok ileri |
| 🧴 Parfüm (Perfume) | 20 blok geri |
| 🍩 Donut (Doughnut) | 30 blok geri |
| 💖 Kalp Eller (Hand Hearts) | 100 blok geri |
| 🌌 Galaksi (Galaxy) | En başa dön |
| Listede olmayan hediye | coin değeri kadar geri (en fazla 50) |
| Her 100 beğeni | 1 blok ileri |
| Takip | 1 blok ileri |
| Paylaşım | 2 blok ileri |

Diğer ayarlar:
- `blokSayisi`: 500 (istediğiniz sayıyı yazabilirsiniz)
- `oyun.checkpointAraligi`: `0` = kapalı. Örn. `50` yazarsanız 50, 100, 150… bloklarını geçtikten sonra oraya altına düşülmez.
- `oyun.kazanmaSonrasiSn`: zirveden sonra yeni turun kaç saniyede başlayacağı
- `oyun.otomatikAralikSn`: otomatik tırmanmada iki zıplama arası süre
- `bilinmeyenHediye.tip`: `"yok"` yazarsanız listede olmayan hediyeler hiçbir şey yapmaz
- `begeni` / `takip` / `paylasim`: `"tip": "yok"` ile kapatılabilir

`config.json` değişince oyun sayfasını yenileyin (OBS'de kaynağa sağ tık → *Yenile*). İlerleme kaybolmaz.

## 6) Yerleşim ve URL seçenekleri

Ekranın üstü (TikTok'un profil/izleyici alanı) ve alt-sol (yorumlar) TikTok tarafından kapatılır; oyun bilgileri bu yüzden üst-orta ve yanlarda.

- `http://localhost:3000/?ust=250` → üst paneli aşağı kaydırır (varsayılan 170)
- `http://localhost:3000/?ses=0` → oyun sesleri kapalı başlar
- `http://localhost:3000/?sifirla=1` → her şeyi sıfırdan başlatır

## Sorun giderme

- **"Yayın açık değil"**: Önce TikTok'ta yayını açın; program kendiliğinden bağlanır.
- **Bağlanamıyor / sık kopuyor**: TikTok bağlantısı ücretsiz Euler Stream imza sunucusu üzerinden yapılır ve bazen yoğun olabilir. https://www.eulerstream.com adresinden ücretsiz API anahtarı alıp `config.json` içindeki `signApiKey` alanına yazabilirsiniz.
- **Hediye etkisi çalışmıyor**: Kontrol panelinde "Gelen olaylar" bölümündeki hediye adını aynen `config.json`'daki `ad` alanına yazın.
- **Telefondan kontrol paneli açılmıyor**: Telefon ve bilgisayar aynı Wi-Fi'de olmalı; Windows güvenlik duvarında Node.js'e izin verin.

> Not: TikTok bağlantısı resmi olmayan `tiktok-live-connector` kütüphanesiyle yapılır (TikFinity vb. araçlar gibi). TikTok tarafındaki değişikliklerde kütüphaneyi `npm update` ile güncellemek gerekebilir.
