// TikTok Canlı Yayın -> Tırmanma oyunu köprüsü
// Kullanım:  npm start            (config.json içindeki kullaniciAdi ile)
//            node server.js @kullaniciadi
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const KLASOR = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_YOLU = path.join(KLASOR, 'config.json');

function configOku() {
  return JSON.parse(fs.readFileSync(CONFIG_YOLU, 'utf8'));
}
let config = configOku();

const kullaniciAdi = String(process.argv[2] || process.env.TIKTOK_KULLANICI || config.kullaniciAdi || '')
  .trim().replace(/^@/, '');
const PORT = Number(process.env.PORT || config.port || 3000);

// ---------------------------------------------------------------- web sunucu
const app = express();
app.use(express.static(path.join(KLASOR, 'public')));
app.get('/config', (_req, res) => {
  try { config = configOku(); } catch (e) { console.error('config.json okunamadı:', e.message); }
  res.json(config);
});
app.get('/kontrol', (_req, res) => res.sendFile(path.join(KLASOR, 'public', 'kontrol.html')));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

let tiktokDurum = { type: 'durum', tiktok: kullaniciAdi ? 'baglaniyor' : 'kapali', kullanici: kullaniciAdi, mesaj: '' };
let hediyeListesi = null;

function yayinla(mesaj) {
  const veri = JSON.stringify(mesaj);
  for (const c of wss.clients) if (c.readyState === 1) c.send(veri);
}
function durumGuncelle(tiktok, mesaj = '') {
  tiktokDurum = { type: 'durum', tiktok, kullanici: kullaniciAdi, mesaj };
  yayinla(tiktokDurum);
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify(tiktokDurum));
  if (hediyeListesi) ws.send(JSON.stringify(hediyeListesi));
  // Kontrol panelinden gelen komutlar / test hediyeleri tüm oyun ekranlarına iletilir
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw.toString()); } catch { return; }
    if (!m || typeof m.type !== 'string') return;
    if (['komut', 'hediye', 'begeni', 'takip', 'paylasim'].includes(m.type)) {
      if (m.type !== 'komut') m.test = true;
      yayinla(m);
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

const seriler = new Map(); // hediye serileri (streak): anahtar -> {adet, zaman}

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

let baglanti = null;
let yenidenDenemeZamanlayici = null;

function yenidenDene(sn) {
  clearTimeout(yenidenDenemeZamanlayici);
  console.log(`  ${sn} sn sonra yeniden bağlanılacak...`);
  yenidenDenemeZamanlayici = setTimeout(tiktokBaglan, sn * 1000);
}

async function tiktokBaglan() {
  if (!kullaniciAdi) return;
  if (baglanti) { try { await baglanti.disconnect(); } catch {} baglanti = null; }
  durumGuncelle('baglaniyor');
  console.log(`TikTok'a bağlanılıyor: @${kullaniciAdi}`);

  const secenekler = { enableExtendedGiftInfo: true, processInitialData: false };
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
        // Seri (combo) hediyeleri: her olayda sadece yeni eklenen adedi gönder
        const anahtar = kullanici.id + ':' + hediye.id;
        const onceki = seriler.get(anahtar)?.adet || 0;
        adet = Math.max(0, tekrar - onceki);
        if (d.repeatEnd) seriler.delete(anahtar);
        else seriler.set(anahtar, { adet: Math.max(onceki, tekrar), zaman: Date.now() });
      } else {
        adet = tekrar;
      }
      if (adet <= 0) return;
      console.log(`🎁 ${kullanici.ad} -> ${hediye.ad} (id ${hediye.id}, ${hediye.coin} coin) x${adet}`);
      yayinla({ type: 'hediye', kullanici, hediye, adet });
    } catch (e) { console.error('Hediye işlenemedi:', e); }
  });

  conn.on(WebcastEvent.LIKE, (d) => {
    yayinla({ type: 'begeni', kullanici: kullaniciCoz(d), adet: Number(d.likeCount || 1), toplam: Number(d.totalLikeCount || 0) });
  });
  conn.on(WebcastEvent.FOLLOW, (d) => {
    const kullanici = kullaniciCoz(d);
    console.log(`➕ Takip: ${kullanici.ad}`);
    yayinla({ type: 'takip', kullanici });
  });
  conn.on(WebcastEvent.SHARE, (d) => {
    const kullanici = kullaniciCoz(d);
    console.log(`↗ Paylaşım: ${kullanici.ad}`);
    yayinla({ type: 'paylasim', kullanici });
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
    try {
      const liste = await conn.fetchAvailableGifts();
      const resimler = {};
      for (const g of liste || []) {
        const ad = g.name || g.giftName;
        const url = g.image?.url_list?.[0] || g.image?.urlList?.[0] || g.icon?.url_list?.[0];
        if (ad && url) resimler[ad.toLowerCase()] = { resim: url, coin: g.diamond_count ?? g.diamondCount, id: g.id };
      }
      hediyeListesi = { type: 'hediyeListesi', resimler };
      yayinla(hediyeListesi);
      console.log(`  ${Object.keys(resimler).length} hediye resmi yüklendi.`);
    } catch (e) { console.warn('Hediye listesi alınamadı (önemli değil):', e?.message || e); }
  } catch (e) {
    const msg = e?.message || String(e);
    console.error('❌ Bağlanılamadı:', msg);
    durumGuncelle('kapali', /offline|online|not live|UserOffline/i.test(msg) ? 'Yayın açık değil' : 'Bağlanılamadı');
    yenidenDene(30);
  }
}

// Eski seri kayıtlarını temizle
setInterval(() => {
  const simdi = Date.now();
  for (const [k, v] of seriler) if (simdi - v.zaman > 120000) seriler.delete(k);
}, 30000);

server.listen(PORT, () => {
  const ipler = Object.values(os.networkInterfaces()).flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log('');
  console.log('==================================================');
  console.log('   500 BLOK TIRMANMA - TikTok Canlı Oyunu');
  console.log('==================================================');
  console.log(`Oyun ekranı  : http://localhost:${PORT}/`);
  console.log(`Kontrol paneli: http://localhost:${PORT}/kontrol`);
  for (const ip of ipler) console.log(`Telefondan   : http://${ip}:${PORT}/kontrol`);
  console.log('');
  if (!kullaniciAdi) {
    console.log('⚠ TikTok kullanıcı adı girilmedi -> sadece TEST modu.');
    console.log('  config.json içine "kullaniciAdi" yazın ya da:  node server.js @kullaniciadi');
  }
  tiktokBaglan();
});
