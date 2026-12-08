// DİNİ MİLYONER — yerel sunucu
// - Oyun sayfasını sunar (http://localhost:3002) ve kontrol panelini (http://localhost:3002/panel.html)
// - Soruları yapay zekâ sesiyle (Microsoft Edge neural TTS) mp3'e çevirir: /tts?m=metin
// - TikTok canlı yayın yorumlarını dinler; A/B/C/D yazanların oyunu oyun ekranına iletir
// - TikTok hediyelerini dinler; config.json'daki A/B/C/D hediyeleri o şıkka oy olarak sayılır
// Kullanım:  npm start            ya da   node server.js @kullaniciadi
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const KLASOR = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(KLASOR, 'config.json'), 'utf8'));
const kullaniciAdi = String(process.argv[2] ?? config.kullaniciAdi ?? '').trim().replace(/^@/, '');
const PORT = Number(process.env.PORT || config.port || 3002);

const app = express();
app.use(express.static(path.join(KLASOR, 'public')));

// ---------------------------------------------------------------- hediye → şık eşlemesi
// id: TikTok hediye numarası, isim: TikTok'un (İngilizce) hediye adı — ikisinden biri tutarsa sayılır
const HEDIYELER = config.hediyeler || {
  A: { ad: 'Gül', isim: 'Rose', id: 5655, emoji: '🌹', jeton: 1 },
  B: { ad: 'TikTok', isim: 'TikTok', id: 5269, emoji: '🎵', jeton: 1 },
  C: { ad: 'Dondurma', isim: 'Ice Cream Cone', id: 5827, emoji: '🍦', jeton: 1 },
  D: { ad: 'Parmak Kalp', isim: 'Finger Heart', id: 5487, emoji: '💗', jeton: 5 },
};
const HEDIYE_OY = Number(config.hediyeOyDegeri || 5);
const sade = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşıöç]/g, '');
function hediyeHarfi(id, ad) {
  for (const [harf, h] of Object.entries(HEDIYELER)) {
    if (h.id && Number(h.id) === Number(id)) return harf;
    const adlar = [h.isim, h.ad, ...(h.digerAdlar || [])].filter(Boolean).map(sade);
    if (ad && adlar.includes(sade(ad))) return harf;
  }
  return null;
}
app.get('/ayar', (req, res) => res.json({ hediyeler: HEDIYELER, hediyeOyDegeri: HEDIYE_OY, kullanici: kullaniciAdi }));

// ---------------------------------------------------------------- sorulmuş sorular (tekrar etmesin)
// kullanilan.json dosyasında tutulur: sunucu kapanıp açılsa da, OBS ya da tarayıcı değişse de aynı soru
// o aşamanın 50 sorusu bitene kadar tekrar gelmez. Sıfırlamak için dosyayı silmeniz yeterli.
const KULLANILAN_DOSYA = path.join(KLASOR, 'kullanilan.json');
let kullanilan = [];
try { kullanilan = JSON.parse(fs.readFileSync(KULLANILAN_DOSYA, 'utf8')).filter((x) => typeof x === 'string'); } catch { /* ilk çalıştırma */ }
const kullanilanKaydet = () => fs.writeFile(KULLANILAN_DOSYA, JSON.stringify(kullanilan), () => {});
app.get('/kullanilan', (req, res) => res.json(kullanilan));
app.post('/kullanilan', express.json({ limit: '64kb' }), (req, res) => {
  const { ekle, sil } = req.body || {};
  const gecerli = (x) => typeof x === 'string' && /^\d{1,2}-\d{1,3}$/.test(x);
  if (Array.isArray(sil)) { const s = new Set(sil.filter(gecerli)); kullanilan = kullanilan.filter((x) => !s.has(x)); }
  if (gecerli(ekle) && !kullanilan.includes(ekle)) kullanilan.push(ekle);
  kullanilanKaydet();
  res.json({ tamam: true, adet: kullanilan.length });
});

// ---------------------------------------------------------------- yapay zekâ seslendirme
const SES_ADI = config.sesAdi || 'tr-TR-AhmetNeural';
const sesOnbellek = new Map();
let ttsBaglanti = null;
function ttsAl() {
  if (!ttsBaglanti) {
    const t = new MsEdgeTTS({ connectionTimeoutMs: 10000, synthesisTimeoutMs: 25000 });
    ttsBaglanti = t.setMetadata(SES_ADI, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3).then(() => t);
    ttsBaglanti.catch(() => { ttsBaglanti = null; });
  }
  return ttsBaglanti;
}
const xmlKacis = (s) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
async function sesUret(metin, deneme = 0) {
  try {
    const tts = await ttsAl();
    const { audioStream } = await tts.toStream(xmlKacis(metin), { rate: config.sesHizi || '-2%' });
    return await new Promise((ok, hata) => {
      const parca = [];
      audioStream.on('data', (d) => parca.push(d));
      audioStream.on('close', () => (parca.length ? ok(Buffer.concat(parca)) : hata(new Error('boş ses'))));
      audioStream.on('error', hata);
    });
  } catch (e) {
    try { (await ttsBaglanti)?.close(); } catch {}
    ttsBaglanti = null;
    if (deneme < 1) return sesUret(metin, deneme + 1);
    throw e;
  }
}
app.get('/tts', async (req, res) => {
  const metin = String(req.query.m || '').slice(0, 900).trim();
  if (!metin) return res.status(400).end();
  let is = sesOnbellek.get(metin);
  if (!is) {
    is = sesUret(metin);
    sesOnbellek.set(metin, is);
    is.catch(() => sesOnbellek.delete(metin));
    if (sesOnbellek.size > 500) sesOnbellek.delete(sesOnbellek.keys().next().value);
  }
  try {
    const ses = await is;
    res.set({ 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=86400' }).send(ses);
  } catch (e) {
    console.error('⚠ Seslendirme üretilemedi (internet bağlantısı?):', e?.message || e);
    res.status(503).end();
  }
});

// ---------------------------------------------------------------- WebSocket
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
let durum = { type: 'durum', tiktok: kullaniciAdi ? 'baglaniyor' : 'kapali', kullanici: kullaniciAdi, mesaj: '' };
function yayinla(m) {
  const v = JSON.stringify(m);
  for (const c of wss.clients) if (c.readyState === 1) c.send(v);
}
function durumGuncelle(tiktok, mesaj = '') { durum = { ...durum, tiktok, mesaj }; yayinla(durum); }
let sonOyunDurumu = null;
wss.on('connection', (ws) => {
  ws.send(JSON.stringify(durum));
  if (sonOyunDurumu) ws.send(JSON.stringify(sonOyunDurumu));
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw.toString()); } catch { return; }
    if (!m) return;
    // test yorumları / test hediyeleri / kontrol paneli komutları
    if (m.type === 'yorum' || m.type === 'komut' || m.type === 'hediye') yayinla({ ...m, test: true });
    else if (m.type === 'oyunDurum') { sonOyunDurumu = m; yayinla(m); } // oyun ekranından panele
  });
});

// ---------------------------------------------------------------- TikTok yorumları
// Yorumun başındaki harf oy sayılır: "A", "b", "C)", "cevap d", "1".."4" de olur
function oyCoz(yorum) {
  const t = String(yorum || '').trim().toLocaleUpperCase('tr-TR');
  let m = t.match(/^(?:CEVAP\s*[:\-]?\s*)?([ABCD1-4])(?:$|[\s).!,:;\-])/);
  if (!m) return null;
  return { 1: 'A', 2: 'B', 3: 'C', 4: 'D' }[m[1]] || m[1];
}
function kisi(d) {
  const u = d?.user || {};
  const r = (o) => o?.urlList?.[0] || o?.url?.[0];
  return {
    id: String(u.userId ?? u.uniqueId ?? u.displayId ?? Math.random()),
    ad: u.nickname || u.uniqueId || u.displayId || 'İzleyici',
    avatar: r(u.avatarThumb) || r(u.avatarMedium) || r(u.avatarLarge) || '',
  };
}
const seriler = new Map();
// köşelerdeki kartlarda gerçek TikTok hediye resimleri görünsün (alınamazsa emoji kalır)
async function hediyeResimleriniAl(c) {
  try {
    const liste = await c.fetchAvailableGifts();
    if (!Array.isArray(liste)) return;
    const resimler = {};
    for (const g of liste) {
      const harf = hediyeHarfi(g.id, g.name);
      const url = g.image?.url_list?.[0] || g.image?.urlList?.[0] || g.icon?.url_list?.[0] || '';
      if (harf && url && !resimler[harf]) resimler[harf] = url;
    }
    if (Object.keys(resimler).length) { durum = { ...durum, hediyeResimleri: resimler }; yayinla(durum); }
  } catch (e) { console.log('Hediye resimleri alınamadı (önemli değil):', e?.message || e); }
}
let zamanlayici = null;
function tekrarDene(sn) { clearTimeout(zamanlayici); zamanlayici = setTimeout(baglan, sn * 1000); console.log(`  ${sn} sn sonra tekrar denenecek...`); }
let baglanti = null;
async function baglan() {
  if (!kullaniciAdi) return;
  if (baglanti) { try { await baglanti.disconnect(); } catch {} }
  durumGuncelle('baglaniyor');
  console.log(`TikTok'a bağlanılıyor: @${kullaniciAdi}`);
  const opt = { processInitialData: false };
  if (config.signApiKey) opt.signApiKey = config.signApiKey;
  const c = new TikTokLiveConnection(kullaniciAdi, opt);
  baglanti = c;
  c.on(WebcastEvent.CHAT, (d) => {
    const yorum = String(d.comment || '');
    yayinla({ type: 'yorum', kullanici: kisi(d), yorum, oy: oyCoz(yorum) });
  });
  c.on(WebcastEvent.GIFT, (d) => {
    try {
      const det = d.giftDetails || d;
      const giftId = d.giftId ?? det.id;
      const ad = det.giftName || d.giftName || d.extendedGiftInfo?.name || '';
      const tip = det.giftType ?? d.giftType;
      const sayi = Number(d.repeatCount) || 1;
      const k = kisi(d);
      // seri gönderilebilen hediyelerde (tip 1) sayı birikerek gelir: sadece artışı say
      let adet = sayi;
      if (tip === 1) {
        const anahtar = `${k.id}|${giftId}|${d.groupId || ''}`;
        adet = sayi - (seriler.get(anahtar) || 0);
        if (d.repeatEnd) seriler.delete(anahtar); else seriler.set(anahtar, sayi);
        if (seriler.size > 2000) seriler.delete(seriler.keys().next().value);
      }
      if (adet <= 0) return;
      const harf = hediyeHarfi(giftId, ad);
      const resim = det.giftImage?.giftPictureUrl || d.giftPictureUrl || d.extendedGiftInfo?.image?.url_list?.[0] || '';
      yayinla({ type: 'hediye', kullanici: k, harf, adet, hediyeAd: ad, resim });
      console.log(`🎁 ${k.ad}: ${ad} x${adet}${harf ? ' → ' + harf : ''}`);
    } catch (e) { console.error('Hediye okunamadı:', e?.message || e); }
  });
  c.on(WebcastEvent.ROOM_USER, (d) => { if (d?.viewerCount != null) yayinla({ type: 'izleyici', sayi: Number(d.viewerCount) }); });
  c.on(WebcastEvent.STREAM_END, () => { durumGuncelle('kapali', 'Yayın bitti'); tekrarDene(30); });
  c.on(ControlEvent.DISCONNECTED, () => { if (baglanti === c) { durumGuncelle('baglaniyor', 'Bağlantı koptu'); tekrarDene(10); } });
  c.on(ControlEvent.ERROR, (e) => console.error('TikTok hata:', e?.info || e?.message || e));
  try {
    const s = await c.connect();
    console.log(`✅ TikTok'a bağlandı (oda ${s.roomId}). Yorumlardaki A/B/C/D oyları ve hediyeler ekrana gelecek.`);
    durumGuncelle('bagli');
    hediyeResimleriniAl(c);
  } catch (e) {
    const msg = e?.message || String(e);
    console.error('❌ Bağlanılamadı:', msg);
    durumGuncelle('kapali', /offline|online|not live/i.test(msg) ? 'Yayın açık değil' : 'Bağlanılamadı');
    tekrarDene(30);
  }
}

server.listen(PORT, () => {
  const ipler = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log('');
  console.log('==================================================');
  console.log('   💰 DİNİ MİLYONER');
  console.log('==================================================');
  console.log(`Oyun ekranı    : http://localhost:${PORT}/`);
  console.log(`Kontrol paneli : http://localhost:${PORT}/panel.html`);
  for (const ip of ipler) console.log(`Telefonda panel: http://${ip}:${PORT}/panel.html   (aynı Wi-Fi)`);
  console.log('Hediyeler      : ' + Object.entries(HEDIYELER).map(([h, g]) => `${h}=${g.ad}`).join('  ') + `  (1 hediye = ${HEDIYE_OY} oy)`);
  console.log(`Ses            : ${SES_ADI}`);
  console.log('');
  if (!kullaniciAdi) console.log('⚠ TikTok kullanıcı adı yok -> yorum oylaması kapalı (test modu).');
  baglan();
});
