# 💰 Bilgi Milyoneri — PHP + Bootstrap sürümü (hosting için)

Telefona uygun, dikey bilgi yarışması. 100 dini soru ve 4 şık var, süre sınırı yok.
Sorular yapay zekâ sesiyle okunur. Arkada kısık sesle telifsiz ilahi havası çalar (ney, dem, def).

## Yükleme
1. Bu klasörün **içindekileri** PHP destekli bir hosting'e yükle. cPanel'de `public_html/milyoner/` klasörü olabilir.
   PHP 7.4 veya üstü gerekir; veritabanı gerekmez.
2. `https://siteadin.com/milyoner/` adresini aç ve **BAŞLA**'ya bas.

## Nasıl çalışır
- Oyunun kuralları sunucudadır (`api.php`, `inc/oyun.php`). Doğru cevap sayfa kaynağında görünmez.
- Oyun PHP oturumunda saklanır. Sayfa yenilense ya da telefon kilitlense bile **DEVAM ET** ile kaldığın yerden sürer.
- Sesler: `ses/` klasöründe her cümle için hazır yapay zekâ sesi (mp3) vardır. Hepsi tek bir ses motorundan çalınır; telefonda hafiftir.
  Telefon sessizdeyse (iPhone yan tuşu) ses gelmeyebilir. Sessiz modu kapat.
- Müzik `assets/muzik.mp3` dosyasıdır ve kodla üretilmiştir, telifsizdir. 🎵 düğmesi müziği açıp kapatır.

## Tam ekran
- **Android:** üstteki ⛶ düğmesine bas. BAŞLA'ya basınca da kendiliğinden tam ekran olur.
- **iPhone:** Safari → Paylaş (⬆️) → **Ana Ekrana Ekle**. Ana ekrandaki 💰 Milyoner simgesinden açınca adres çubuğu olmadan tam ekran açılır.

## Kullanım
Şıkka dokun → **KİLİTLE** → gerilim → sonuç → **SONRAKİ SORU**.
- Jokerler: %50, x2 Çift Cevap, ↻ Soru Değiştir.
- **Çekil:** kazandığın ödülle bitirir.
- 🏆 düğmesi ödül merdivenini gösterir.

Bilgisayar klavyesiyle:

| Tuş | İş |
|---|---|
| A–D / 1–4 | Şık seç |
| Enter | Kilitle |
| Esc | Seçimi geri al |
| R | Tekrar oku |
| N / Boşluk | Sonraki soru |

## Soruları değiştirmek
Sorular `data/sorular.json` dosyasındadır. Her sorunun **ilk şıkkı doğru cevaptır**; şıklar oyunda karıştırılır. `z` zorluktur (1, 2 veya 3).
Yeni eklenen bir cümlenin hazır sesi yoksa telefonun kendi sesi okur.
Yapay zekâ sesini üretmek için `dini_milyoner` klasöründe şu komutu çalıştır:
```
node araclar/sesleri_uret.mjs
```
Sonra oluşan `public/ses` klasörünü buradaki `ses/` ile değiştir.

## TikTok yorum oylaması (isteğe bağlı)
Hosting'den TikTok yorumları okunamaz. Bilgisayarında `dini_milyoner/BASLAT.bat` açıkken adresin sonuna `?yorum=localhost:3002` eklersen yorumlardaki A/B/C/D oyları şıklarda yüzde olarak görünür.
