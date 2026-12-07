// Dini Bilgi Milyoner Yarışması — yerel sunucu
// - Oyun sayfasını sunar (http://localhost:3002)
// - Soruları yapay zekâ sesiyle (Microsoft Edge neural TTS) mp3'e çevirir: /tts?m=metin
// - TikTok canlı yayın yorumlarını dinler; A/B/C/D yazanların oyunu oyun ekranına iletir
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
  if (req.query.yokla) return res.status(204).end(); // oyun sayfası sunucu var mı diye bakar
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
wss.on('connection', (ws) => {
  ws.send(JSON.stringify(durum));
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw.toString()); } catch { return; }
    if (m && (m.type === 'yorum' || m.type === 'komut')) yayinla({ ...m, test: true }); // test yorumları / uzaktan kumanda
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
  c.on(WebcastEvent.ROOM_USER, (d) => { if (d?.viewerCount != null) yayinla({ type: 'izleyici', sayi: Number(d.viewerCount) }); });
  c.on(WebcastEvent.STREAM_END, () => { durumGuncelle('kapali', 'Yayın bitti'); tekrarDene(30); });
  c.on(ControlEvent.DISCONNECTED, () => { if (baglanti === c) { durumGuncelle('baglaniyor', 'Bağlantı koptu'); tekrarDene(10); } });
  c.on(ControlEvent.ERROR, (e) => console.error('TikTok hata:', e?.info || e?.message || e));
  try {
    const s = await c.connect();
    console.log(`✅ TikTok'a bağlandı (oda ${s.roomId}). Yorumlardaki A/B/C/D oyları ekrana gelecek.`);
    durumGuncelle('bagli');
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
  console.log('   💰 DİNİ BİLGİ MİLYONER YARIŞMASI');
  console.log('==================================================');
  console.log(`Bilgisayarda : http://localhost:${PORT}/`);
  for (const ip of ipler) console.log(`Telefonda    : http://${ip}:${PORT}/   (aynı Wi-Fi)`);
  console.log(`Ses          : ${SES_ADI}`);
  console.log('');
  if (!kullaniciAdi) console.log('⚠ TikTok kullanıcı adı yok -> yorum oylaması kapalı (test modu).');
  baglan();
});
