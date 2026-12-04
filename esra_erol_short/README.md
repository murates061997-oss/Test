# Esra Erol shorts videosu

`esra_erol_short.mp4`: 1080x1920, 30 fps, ~50,5 sn, H.264 + AAC.

- **Ses:** `audio/voice_raw.mp3` (senin kaydın). Cümle arasındaki uzun boşluklar kısaltıldı (52,2 sn → 49,1 sn).
- **Altyazı:** kelime kelime senkron (faster-whisper ile zamanlandı, metin senin yazdığın metin). Konuşulan kelime renkli ve
  koyu kutulu, isim ve sayılar renkli. Ekranın ~%73 yüksekliğinde, Shorts arayüzünün altında kalmayacak yerde.
- **Görseller:** Programdan gerçek kareler (Esra Erol, Enes, Gülşah, Gülten Hanım: ATV / OdaTV). Otogar, yüzük ve çocuk
  sahnelerinde Wikimedia Commons'tan temsili fotoğraflar. Ayrıntılar `CREDITS.md`.
- **Grafikler:** GÜNDEM başlığı, 35 vs 19 yaş kartları, "6 AYDIR HABER YOK", "OTOGARDA TANIŞTILAR", CANLI YAYIN,
  "AİLESİ KARŞI", "4 ÇOCUĞA KİM BAKACAK?", tansiyon sahnesi (kırmızı nabız + sarsıntı), EVET/HAYIR anketi, "YORUMLARA YAZ".
- **Müzik:** kodla üretilen gerilimli altlık + geçiş whoosh'ları (telifsiz).

Yeniden üretmek için:

```bash
python3 build.py                      # video
python3 build.py --preview 5,20,45    # sadece önizleme kareleri (onizleme/)
```
