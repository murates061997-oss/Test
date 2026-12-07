// TikTok Canlı Yayın -> 3D Fal Odası (Falcı Bacı)
// Kullanım:  node fal_server.js            (config.json içindeki kullaniciAdi ile, port 3001)
//            node fal_server.js @kullaniciadi
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const KLASOR = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(KLASOR, 'config.json'), 'utf8'));

const kullaniciAdi = String(process.argv[2] || process.env.TIKTOK_KULLANICI || config.kullaniciAdi || '')
  .trim().replace(/^@/, '');
const PORT = Number(process.env.FAL_PORT || config.falPort || 3001);

// ---------------------------------------------------------------- web sunucu
const app = express();
app.use(express.static(path.join(KLASOR, 'public_fal')));
app.use('/three', express.static(path.join(KLASOR, 'node_modules', 'three')));

app.get('/panel', (_req, res) => res.redirect('/panel.html'));

// ---------------------------------------------------------------- seslendirme: sunucu Emel sesiyle mp3 üretir
// Fal ekranı (telefon ya da bilgisayar) bu sesi indirip çalar -> her cihazda aynı kadın sesi, ekran paylaşımına da gider.
const SES_ADI = config.sesAdi || 'tr-TR-EmelNeural';
const sesOnbellek = new Map(); // metin -> Promise<Buffer>
let ttsBaglanti = null;
async function ttsAl() {
  if (!ttsBaglanti) {
    const t = new MsEdgeTTS({ connectionTimeoutMs: 10000, synthesisTimeoutMs: 20000 });
    ttsBaglanti = t.setMetadata(SES_ADI, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3).then(() => t);
    ttsBaglanti.catch(() => { ttsBaglanti = null; });
  }
  return ttsBaglanti;
}
const xmlKacis = (s) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
async function sesUret(metin, deneme = 0) {
  try {
    const tts = await ttsAl();
    const { audioStream } = await tts.toStream(xmlKacis(metin), { rate: config.sesHizi || '-4%' });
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
  const metin = String(req.query.m || '').slice(0, 600).trim();
  if (!metin) return res.status(400).end();
  let is = sesOnbellek.get(metin);
  if (!is) {
    is = sesUret(metin);
    sesOnbellek.set(metin, is);
    is.catch(() => sesOnbellek.delete(metin));
    if (sesOnbellek.size > 400) sesOnbellek.delete(sesOnbellek.keys().next().value);
  }
  try {
    const ses = await is;
    res.set({ 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=86400' }).send(ses);
  } catch (e) {
    console.error('⚠ Seslendirme üretilemedi (internet?):', e?.message || e);
    res.status(503).end();
  }
});

let sesBilgisi = null;
app.get('/sesler', (_req, res) => res.json(sesBilgisi || {}));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

let tiktokDurum = { type: 'durum', tiktok: kullaniciAdi ? 'baglaniyor' : 'kapali', kullanici: kullaniciAdi, mesaj: '' };

function yayinla(mesaj) {
  const veri = JSON.stringify(mesaj);
  for (const c of wss.clients) if (c.readyState === 1) c.send(veri);
}
function durumGuncelle(tiktok, mesaj = '') {
  tiktokDurum = { type: 'durum', tiktok, kullanici: kullaniciAdi, mesaj };
  yayinla(tiktokDurum);
}

// açık fal ekranları (telefon / bilgisayar) -> kontrol panelinde görünür
function ekranlariYayinla() {
  const liste = [...wss.clients].filter((c) => c.ekran).map((c) => c.ekran);
  yayinla({ type: 'ekranlar', liste });
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify(tiktokDurum));
  ekranlariYayinla();
  ws.on('close', () => { if (ws.ekran) setTimeout(ekranlariYayinla, 50); });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw.toString()); } catch { return; }
    if (m && ['komut', 'hediye', 'falDurum'].includes(m.type)) { if (m.type === 'hediye') m.test = true; yayinla(m); }
    if (m?.type === 'sesBilgisi') {
      sesBilgisi = m;
      const yeni = !ws.ekran || ws.ekran.basladi !== m.basladi;
      ws.ekran = { id: m.ekranId, cihaz: m.cihaz || '?', basladi: !!m.basladi, ses: m.secilen || '' };
      if (yeni) console.log(`🔊 ${m.cihaz || 'Ekran'}: ses ${m.secilen || 'varsayılan tr-TR'}${m.basladi ? ' (başladı)' : ' (dokunma bekliyor)'}`);
      if (yeni && /tolga|ahmet|male/i.test(m.secilen || '')) console.log('⚠ ERKEK ses! Kadın ses (Emel) sadece Microsoft Edge\'de var. Fal ekranını Edge ile açın (BASLAT_FAL_PC.bat).');
      ekranlariYayinla();
    }
  });
});

// ---------------------------------------------------------------- TikTok
function kullaniciCoz(d) {
  const u = d?.user || {};
  const resim = (o) => o?.urlList?.[0] || o?.url?.[0];
  return {
    id: String(u.userId ?? u.idStr ?? u.id ?? d?.userId ?? u.uniqueId ?? u.displayId ?? '?'),
    ad: u.uniqueId || u.displayId || d?.uniqueId || 'izleyici',
    takmaAd: u.nickname || d?.nickname || u.uniqueId || u.displayId || 'İzleyici',
    avatar: resim(u.avatarThumb) || resim(u.avatarMedium) || resim(u.avatarLarge) || d?.profilePictureUrl || '',
  };
}
function hediyeCoz(d) {
  const gd = d.giftDetails || {};
  const ex = d.extendedGiftInfo || {};
  return {
    id: Number(d.giftId ?? gd.id ?? ex.id ?? 0),
    ad: gd.giftName || ex.name || d.giftName || 'Hediye',
    coin: Number(gd.diamondCount ?? ex.diamond_count ?? d.diamondCount ?? 0),
    resim: gd.giftImage?.url?.[0] || gd.giftImage?.urlList?.[0] || ex.image?.url_list?.[0] || d.giftPictureUrl || '',
    tur: Number(gd.giftType ?? d.giftType ?? 0),
  };
}

const seriler = new Map();
let baglanti = null;
let zamanlayici = null;
function yenidenDene(sn) {
  clearTimeout(zamanlayici);
  console.log(`  ${sn} sn sonra yeniden bağlanılacak...`);
  zamanlayici = setTimeout(tiktokBaglan, sn * 1000);
}

async function tiktokBaglan() {
  if (!kullaniciAdi) return;
  if (baglanti) { try { await baglanti.disconnect(); } catch {} baglanti = null; }
  durumGuncelle('baglaniyor');
  console.log(`TikTok'a bağlanılıyor: @${kullaniciAdi}`);
  const tam = !!config.signApiKey;
  const secenekler = { enableExtendedGiftInfo: tam, fetchRoomInfoOnConnect: tam, processInitialData: false };
  if (config.signApiKey) secenekler.signApiKey = config.signApiKey;
  const conn = new TikTokLiveConnection(kullaniciAdi, secenekler);
  baglanti = conn;

  conn.on(WebcastEvent.GIFT, (d) => {
    try {
      const kullanici = kullaniciCoz(d);
      const hediye = hediyeCoz(d);
      const tekrar = Number(d.repeatCount || 1);
      let adet;
      if (hediye.tur === 1) {
        const anahtar = kullanici.id + ':' + hediye.id;
        const onceki = seriler.get(anahtar)?.adet || 0;
        adet = Math.max(0, tekrar - onceki);
        if (d.repeatEnd) seriler.delete(anahtar);
        else seriler.set(anahtar, { adet: Math.max(onceki, tekrar), zaman: Date.now() });
      } else adet = tekrar;
      if (adet <= 0) return;
      console.log(`🎁 ${kullanici.takmaAd} (@${kullanici.ad}) -> ${hediye.ad} (${hediye.coin} coin) x${adet}`);
      yayinla({ type: 'hediye', kullanici, hediye, adet });
    } catch (e) { console.error('Hediye işlenemedi:', e); }
  });
  conn.on(WebcastEvent.ROOM_USER, (d) => {
    if (d?.viewerCount != null) yayinla({ type: 'izleyici', sayi: Number(d.viewerCount) });
  });
  conn.on(WebcastEvent.STREAM_END, () => {
    console.log('Yayın sona erdi.');
    durumGuncelle('kapali', 'Yayın bitti');
    yenidenDene(30);
  });
  conn.on(ControlEvent.DISCONNECTED, () => {
    if (baglanti !== conn) return;
    console.log('TikTok bağlantısı koptu.');
    durumGuncelle('baglaniyor', 'Bağlantı koptu');
    yenidenDene(10);
  });
  conn.on(ControlEvent.ERROR, (e) => console.error('TikTok hata:', e?.info || e?.message || e));

  try {
    const s = await conn.connect();
    console.log(`✅ Bağlandı! Oda: ${s.roomId}`);
    durumGuncelle('bagli');
  } catch (e) {
    const msg = e?.message || String(e);
    console.error('❌ Bağlanılamadı:', msg);
    durumGuncelle('kapali', /offline|online|not live|UserOffline/i.test(msg) ? 'Yayın açık değil' : 'Bağlanılamadı');
    yenidenDene(15);
  }
}

setInterval(() => {
  const simdi = Date.now();
  for (const [k, v] of seriler) if (simdi - v.zaman > 120000) seriler.delete(k);
}, 30000);

server.listen(PORT, () => {
  console.log('');
  console.log('==================================================');
  console.log('   🔮 FALCI BACI - 3D Fal Odası (TikTok Canlı)');
  console.log('==================================================');
  console.log(`Fal ekranı : http://localhost:${PORT}/`);
  console.log(`Kontrol    : http://localhost:${PORT}/panel`);
  console.log('');
  if (!kullaniciAdi) console.log('⚠ TikTok kullanıcı adı yok -> sadece TEST modu (klavye 1-4).');
  tiktokBaglan();
});
