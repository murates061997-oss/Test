// DİNİ MİLYONER — yerel sunucu
// - Oyun sayfasını sunar (http://localhost:3002) ve kontrol panelini (http://localhost:3002/panel.html)
// - Soruları yapay zekâ sesiyle (Microsoft Edge neural TTS) mp3'e çevirir: /tts?m=metin
// - TikTok canlı yayın yorumlarını dinler; A/B/C/D yazanların oyunu oyun ekranına iletir
// - TikTok hediyelerini dinler; config.json'daki A/B/C/D hediyeleri o şıkka oy olarak sayılır
// - Her hediyede oyun ekranında "DEĞERLİ DESTEKÇİMİZ" teşekkür bildirimi açılır, günün gül hedefi güncellenir
// Kullanım:  npm start            ya da   node server.js @kullaniciadi
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const KLASOR = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(KLASOR, 'config.json'), 'utf8'));
const kullaniciAdi = String(process.argv[2] ?? config.kullaniciAdi ?? '').trim().replace(/^@/, '');
const PORT = Number(process.env.PORT || config.port || 3002);

const app = express();
// Tünel (internet) üzerinden gelen istekler: Cloudflare bu başlıkları ekler. Bunlara kontrol paneli açılmaz.
const disaridan = (req) => !!(req.headers['cf-connecting-ip'] || req.headers['cf-ray']);
app.use((req, res, next) => {
  if (disaridan(req) && /^\/panel(\.html)?$/i.test(req.path)) return res.status(403).type('text/plain; charset=utf-8').send('Kontrol paneli sadece bu bilgisayardan / yerel ağdan açılır.');
  next();
});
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
app.get('/ayar', (req, res) => res.json({ hediyeler: HEDIYELER, hediyeOyDegeri: HEDIYE_OY, kullanici: kullaniciAdi, gulHedefi: GUL_HEDEF, salavatHediye: SALAVAT_HEDIYE, salavatHedefi: SALAVAT_HEDEF }));

// ---------------------------------------------------------------- SALAVAT ZİNCİRİ
// Yorumlara "salavat" (ya da "Allahümme salli", "aleyhisselam", "sav", ﷺ, 🤲 ...) yazan her izleyici +1 ekler
// (aynı kişi en fazla 3 sn'de bir). Hediyeler jeton değerine göre ekler: 1 jeton = salavatHediye (varsayılan 10).
// Hedefe ulaşınca toplu dua okunur, sonraki hedef başlar. Sayı salavat.json'da tutulur, gün değişince sıfırlanır.
const SALAVAT_HEDEF = Math.max(10, Number(config.salavatHedefi || 1000));
const SALAVAT_HEDIYE = Math.max(1, Number(config.salavatHediye || 10));
const SALAVAT_BEKLEME = Math.max(0, Number(config.salavatYorumBekleme ?? 3)) * 1000;
const SALAVAT_DOSYA = path.join(KLASOR, 'salavat.json');
let salavat = { tarih: '', sayi: 0, hedef: SALAVAT_HEDEF };
try { const s = JSON.parse(fs.readFileSync(SALAVAT_DOSYA, 'utf8')); if (s && typeof s.tarih === 'string') salavat = { tarih: s.tarih, sayi: Math.max(0, Number(s.sayi) || 0), hedef: Math.max(SALAVAT_HEDEF, Number(s.hedef) || SALAVAT_HEDEF) }; } catch { /* ilk çalıştırma */ }
const salavatKaydet = () => fs.writeFile(SALAVAT_DOSYA, JSON.stringify(salavat), () => {});
function salavatDurumu(ek = {}) {
  const g = new Date().toLocaleDateString('sv-SE');
  if (salavat.tarih !== g) { salavat = { tarih: g, sayi: 0, hedef: SALAVAT_HEDEF }; salavatKaydet(); }
  return { type: 'salavat', sayi: salavat.sayi, hedef: salavat.hedef, adim: SALAVAT_HEDEF, ...ek };
}
function salavatEkle(miktar, kim, kaynak) {
  miktar = Math.max(1, Math.round(miktar));
  const d = salavatDurumu();
  salavat.sayi = d.sayi + miktar;
  let ulasilan = 0;
  while (salavat.sayi >= salavat.hedef) { ulasilan = salavat.hedef; salavat.hedef += SALAVAT_HEDEF; } // sonraki hedef
  salavatKaydet();
  yayinla(salavatDurumu({ artis: miktar, kim: kim ? { ad: kim.ad, avatar: kim.avatar } : null, kaynak, ulasilan }));
  if (ulasilan) console.log(`🤲 Salavat hedefi tamamlandı: ${ulasilan}. Yeni hedef: ${salavat.hedef}`);
}
// yorum salavat mı?
const SALAVAT_RE = /sala?va+t|salav[aâ]t|sal[aâ]t[uü]|allah[uü]mm?e\s*sall?i|sallall?ah|aleyhiss?el[aâ]m|aleyhiss?al[aâ]t|\bs\.?\s?a\.?\s?v\.?(?=\s|$|[!.,])|\bsav\b|ﷺ|🤲/i;
const salavatMi = (y) => SALAVAT_RE.test(String(y || '').toLocaleLowerCase('tr-TR'));
const sonSalavat = new Map(); // kullanıcı -> zaman
function yorumIsle(m) {
  yayinla(m);
  if (!salavatMi(m.yorum)) return;
  const k = m.kullanici || {}; const id = String(k.id || k.ad || '?'); const simdi = Date.now();
  if (simdi - (sonSalavat.get(id) || 0) < SALAVAT_BEKLEME) return; // aynı kişi art arda yazarsa 3 sn'de bir sayılır
  sonSalavat.set(id, simdi);
  if (sonSalavat.size > 5000) sonSalavat.clear();
  salavatEkle(1, k, 'yorum');
}
// bir hediyenin jeton değeri: TikTok'un verdiği elmas, yoksa config.json'daki jeton, yoksa 1
function hediyeJetonu(h) {
  if (Number(h.elmas) > 0) return Number(h.elmas);
  for (const g of Object.values(HEDIYELER)) {
    if ((g.id && Number(g.id) === Number(h.giftId)) || (h.hediyeAd && [g.isim, g.ad].filter(Boolean).map(sade).includes(sade(h.hediyeAd)))) return Number(g.jeton) || 1;
  }
  return 1;
}
app.get('/salavat', (req, res) => res.json(salavatDurumu()));

// ---------------------------------------------------------------- günün gül hedefi
// Gelen her gül (seri gönderimler dahil, adediyle) sayılır. Sayı gul_hedef.json'da tutulur, gün değişince sıfırlanır.
const GUL_HEDEF = Math.max(1, Number(config.gulHedefi || 5));
const GUL = { id: Number(config.gulHediyeId || HEDIYELER.A?.id || 5655), adlar: ['rose', 'gül', 'gul', sade(HEDIYELER.A?.isim), sade(HEDIYELER.A?.ad)].filter(Boolean) };
const gulMu = (id, ad) => (id != null && id !== '' && Number(id) === GUL.id) || (!!ad && GUL.adlar.includes(sade(ad)));
const GUL_DOSYA = path.join(KLASOR, 'gul_hedef.json');
const bugun = () => new Date().toLocaleDateString('sv-SE'); // YYYY-AA-GG (yerel saat)
let gulSayac = { tarih: bugun(), sayi: 0 };
try { const g = JSON.parse(fs.readFileSync(GUL_DOSYA, 'utf8')); if (g?.tarih === bugun()) gulSayac = { tarih: g.tarih, sayi: Math.max(0, Number(g.sayi) || 0) }; } catch { /* ilk çalıştırma */ }
const gulKaydet = () => fs.writeFile(GUL_DOSYA, JSON.stringify(gulSayac), () => {});
function gulDurumu(ek = {}) {
  if (gulSayac.tarih !== bugun()) { gulSayac = { tarih: bugun(), sayi: 0 }; gulKaydet(); }
  return { type: 'gulHedef', sayi: gulSayac.sayi, hedef: GUL_HEDEF, ...ek };
}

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
wss.on('connection', (ws, req) => {
  const dis = disaridan(req); // tünelden bağlanan oyun ekranı (TikTok LIVE Studio Link kaynağı)
  ws.send(JSON.stringify(durum));
  if (sonOyunDurumu) ws.send(JSON.stringify(sonOyunDurumu));
  ws.send(JSON.stringify(gulDurumu()));
  ws.send(JSON.stringify(salavatDurumu()));
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw.toString()); } catch { return; }
    if (!m) return;
    if (dis && m.type !== 'oyunDurum') return; // internetten gelen bağlantı oyunu yönetemez, sadece durumunu bildirir
    // test yorumları / test hediyeleri / kontrol paneli komutları
    if (m.type === 'komut') yayinla({ ...m, test: true });
    else if (m.type === 'yorum') yorumIsle({ ...m, test: true });
    else if (m.type === 'hediye') { // panelden deneme hediyesi: gerçek hediyeyle aynı yoldan geçer
      const k = m.kullanici || {};
      hediyeYayinla({ kullanici: { id: String(k.id || 'test'), ad: String(k.ad || 'Deneme'), kadi: String(k.kadi || ''), avatar: String(k.avatar || '') },
        harf: HEDIYELER[m.harf] ? m.harf : null, giftId: m.giftId ?? HEDIYELER[m.harf]?.id ?? '', hediyeAd: String(m.hediyeAd || ''), adet: m.adet,
        resim: String(m.resim || ''), elmas: Number(m.elmas) || 0, seri: `test|${Math.random()}`, seriBitti: true, test: true });
    } else if (m.type === 'salavatSifirla') { salavat = { tarih: new Date().toLocaleDateString('sv-SE'), sayi: 0, hedef: SALAVAT_HEDEF }; salavatKaydet(); yayinla(salavatDurumu()); }
    else if (m.type === 'gulHedefSifirla') { gulSayac = { tarih: bugun(), sayi: 0 }; gulKaydet(); yayinla(gulDurumu()); }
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
    id: String(u.userId || u.id || u.uniqueId || u.displayId || Math.random()),
    ad: u.nickname || u.uniqueId || u.displayId || 'İzleyici',
    kadi: u.uniqueId || u.displayId || '', // @kullanıcı adı
    avatar: r(u.avatarThumb) || r(u.avatarMedium) || r(u.avatarLarge) || '',
  };
}
// TikTok'un hediye listesi (id -> ad, tip, resim): olayda eksik gelen bilgiler buradan tamamlanır
const hediyeListesi = new Map();
// köşelerdeki kartlarda gerçek TikTok hediye resimleri görünsün (alınamazsa emoji kalır)
async function hediyeResimleriniAl(c) {
  try {
    const liste = await c.fetchAvailableGifts();
    if (!Array.isArray(liste)) return;
    const resimler = {};
    for (const g of liste) {
      const gr = g.image?.url_list?.[0] || g.image?.urlList?.[0] || g.icon?.url_list?.[0] || '';
      hediyeListesi.set(String(g.id), { ad: g.name || '', tip: g.type, resim: gr, elmas: g.diamond_count ?? g.diamondCount });
      const harf = hediyeHarfi(g.id, g.name);
      const url = g.image?.url_list?.[0] || g.image?.urlList?.[0] || g.icon?.url_list?.[0] || '';
      if (harf && url && !resimler[harf]) resimler[harf] = url;
    }
    if (Object.keys(resimler).length) { durum = { ...durum, hediyeResimleri: resimler }; yayinla(durum); }
  } catch (e) { console.log('Hediye resimleri alınamadı (önemli değil):', e?.message || e); }
}
// ---------------------------------------------------------------- TikTok hediye olayları
// - Aynı olay iki kez gelirse (yeniden bağlanma, tekrar gönderim) msgId ile ayıklanır, iki kez sayılmaz.
// - Seri gönderilebilen hediyelerde (gül, parmak kalp...) TikTok adedi BİRİKEREK gönderir (1, 2, 3 ... 10):
//   yalnızca artış sayılır, böylece 10'lu bir seri tam 10 hediye sayılır.
const gorulenOlaylar = new Map(); // anahtar -> zaman
function dahaOnceGeldi(anahtar, sureMs = 10 * 60 * 1000) {
  const simdi = Date.now();
  if (gorulenOlaylar.has(anahtar) && simdi - gorulenOlaylar.get(anahtar) < sureMs) return true;
  gorulenOlaylar.set(anahtar, simdi);
  if (gorulenOlaylar.size > 5000) for (const [k, t] of gorulenOlaylar) { if (simdi - t > sureMs || gorulenOlaylar.size > 4000) gorulenOlaylar.delete(k); else break; }
  return false;
}
const seriler = new Map(); // kullanıcı|hediye|grup -> { sayi, t }
function hediyeOlayi(d) {
  const det = d.gift || d.giftDetails || {};
  const giftId = String(d.giftId ?? det.id ?? '');
  const liste = hediyeListesi.get(giftId) || {};
  const ext = d.extendedGiftInfo || {};
  const ad = det.name || det.giftName || d.giftName || ext.name || liste.ad || '';
  const tip = det.type ?? det.giftType ?? d.giftType ?? ext.type ?? liste.tip;
  const sayi = Math.max(1, Number(d.repeatCount) || Number(d.comboCount) || 1);
  const seriBitti = !!Number(d.repeatEnd);
  const k = kisi(d);

  // 1) tekrar gelen olayı ayıkla
  const msgId = d.common?.msgId || d.msgId;
  const olayAnahtari = msgId ? `m:${msgId}` : `o:${k.id}|${giftId}|${d.groupId || ''}|${sayi}|${seriBitti ? 1 : 0}`;
  if (dahaOnceGeldi(olayAnahtari, msgId ? 10 * 60 * 1000 : 4000)) return;

  // 2) adedi hesapla
  let adet = sayi;
  const seriOlabilir = tip === 1 || tip == null; // tip bilinmiyorsa güvenli taraf: seri gibi davran
  if (seriOlabilir) {
    const anahtar = `${k.id}|${giftId}|${d.groupId || ''}`;
    const simdi = Date.now();
    const onceki = seriler.get(anahtar);
    const oncekiSayi = onceki && simdi - onceki.t < 60000 ? onceki.sayi : 0;
    if (sayi > oncekiSayi) adet = sayi - oncekiSayi;          // seri devam ediyor: sadece artış
    else if (seriBitti) adet = 0;                              // serinin kapanış mesajı: zaten sayıldı
    else adet = sayi;                                          // aynı hediye yeniden gönderildi (yeni seri)
    if (seriBitti) seriler.delete(anahtar); else seriler.set(anahtar, { sayi, t: simdi });
    if (seriler.size > 2000) for (const [a, v] of seriler) { if (simdi - v.t > 60000) seriler.delete(a); }
  }
  if (adet <= 0) return;

  const resim = det.image?.urlList?.[0] || det.image?.url_list?.[0] || det.giftImage?.giftPictureUrl || det.giftImage?.urlList?.[0]
    || d.giftPictureUrl || ext.image?.url_list?.[0] || liste.resim || '';
  const elmas = Number(det.diamondCount ?? ext.diamond_count ?? liste.elmas) || 0;
  hediyeYayinla({ kullanici: k, giftId, hediyeAd: ad, adet, resim, elmas, seri: `${k.id}|${giftId}|${d.groupId || ''}`, seriBitti });
}
// gerçek ya da test hediyesi: oyun ekranına/panele ilet, gül hedefini güncelle
function hediyeYayinla(h) {
  const harf = h.harf !== undefined ? h.harf : hediyeHarfi(h.giftId, h.hediyeAd);
  const adet = Math.max(1, Math.min(10000, Number(h.adet) || 1));
  const salavatArtis = adet * hediyeJetonu(h) * SALAVAT_HEDIYE; // hediyeler salavat zincirini büyütür
  yayinla({ ...h, type: 'hediye', harf, adet, salavat: salavatArtis });
  salavatEkle(salavatArtis, h.kullanici, 'hediye');
  console.log(`🎁 ${h.kullanici?.ad || 'İzleyici'}: ${h.hediyeAd || 'hediye'} x${adet}${harf ? ' → ' + harf : ''}${h.test ? ' (deneme)' : ''}`);
  if (gulMu(h.giftId, h.hediyeAd) || (harf && HEDIYELER[harf] && gulMu(HEDIYELER[harf].id, HEDIYELER[harf].isim))) {
    const once = gulDurumu().sayi;
    gulSayac.sayi = once + adet; gulKaydet();
    yayinla(gulDurumu({ artis: adet, ulasti: once < GUL_HEDEF && gulSayac.sayi >= GUL_HEDEF }));
  }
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
    yorumIsle({ type: 'yorum', kullanici: kisi(d), yorum, oy: oyCoz(yorum) });
  });
  c.on(WebcastEvent.GIFT, (d) => {
    try { hediyeOlayi(d); } catch (e) { console.error('Hediye okunamadı:', e?.message || e); }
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

// ---------------------------------------------------------------- yayın linki (Cloudflare tüneli)
// TikTok LIVE Studio'nun Link kaynağı "localhost" adresini kabul etmez. TUNEL=1 iken (YAYIN_BASLAT.bat)
// ücretsiz Cloudflare hızlı tüneli açılır ve oyuna https://....trycloudflare.com adresi verilir.
// Adres her açılışta değişir; kontrol panelinin en üstünde görünür, oradan kopyalanır.
let tunelSureci = null, tunelDeneme = 0;
const TUNEL_LOG = path.join(KLASOR, 'tunel_log.txt');
function tunelDurum(mesaj, link = '') {
  durum = { ...durum, yayinLinki: link, tunelMesaj: mesaj }; yayinla(durum);
}
function tunelBaslat() {
  if (!(process.env.TUNEL === '1' || config.tunel === true)) return;
  const exe = path.join(KLASOR, process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared');
  if (!fs.existsSync(exe)) {
    console.error(`⚠ ${path.basename(exe)} bulunamadı. YAYIN_BASLAT.bat indirememiş ya da antivirüs silmiş olabilir.`);
    console.error('  Elle indir: https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe');
    console.error(`  İndirdiğin dosyanın adını cloudflared.exe yap ve şu klasöre koy: ${KLASOR}`);
    tunelDurum('cloudflared.exe bulunamadı (antivirüs silmiş olabilir). Siyah penceredeki açıklamaya bakın.');
    return;
  }
  tunelDeneme++;
  console.log(`🌐 Yayın linki hazırlanıyor (Cloudflare tüneli, deneme ${tunelDeneme})...`);
  tunelDurum('Yayın linki hazırlanıyor… (10–30 sn sürebilir)');
  try { fs.writeFileSync(TUNEL_LOG, `--- ${new Date().toLocaleString('tr-TR')} deneme ${tunelDeneme}\n`, { flag: 'a' }); } catch {}
  // http2 (TCP 443): UDP/QUIC'i engelleyen modem ve ağlarda da çalışır
  // dosya yarım/bozuk indiyse (gerçek dosya ~60 MB) sil: YAYIN_BASLAT.bat bir dahakine yeniden indirir
  let boyut = 0; try { boyut = fs.statSync(exe).size; } catch {}
  if (boyut < 5 * 1024 * 1024) {
    try { fs.unlinkSync(exe); } catch {}
    console.error(`⚠ ${path.basename(exe)} eksik/bozuk inmiş (${Math.round(boyut / 1024)} KB), silindi. YAYIN_BASLAT.bat'ı kapatıp yeniden açın, tekrar indirilecek.`);
    tunelDurum('cloudflared.exe bozuk inmiş, silindi. YAYIN_BASLAT.bat\'ı kapatıp yeniden açın.');
    return;
  }
  let p;
  try {
    p = spawn(exe, ['tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', `http://localhost:${PORT}`], { windowsHide: true });
  } catch (e) {
    // Windows programı çalıştırmayı reddetti: oyun çalışmaya devam eder, sadece yayın linki açılmaz
    const kod = e?.code || e?.message || String(e);
    console.error('');
    console.error(`⚠ Yayın linki programı (cloudflared.exe) Windows tarafından çalıştırılamadı. Hata: ${kod}`);
    if (/UNKNOWN|EPERM|EACCES/i.test(kod)) {
      console.error('  Büyük ihtimalle Windows Defender / antivirüs ya da "Akıllı Uygulama Denetimi" bu dosyayı engelliyor.');
      console.error(`  Çözüm: Windows Güvenliği > Virüs ve tehdit koruması > Ayarları yönet > Dışlamalar > Klasör ekle: ${KLASOR}`);
      console.error('  Sonra cloudflared.exe dosyasını silip YAYIN_BASLAT.bat\'ı yeniden açın.');
    } else if (/EBUSY/i.test(kod)) {
      console.error('  Dosya şu an antivirüs tarafından taranıyor olabilir; 30 sn sonra yeniden denenecek.');
      setTimeout(tunelBaslat, 30000);
    }
    console.error('  Oyun ve panel normal çalışmaya devam ediyor; sadece yayın linki yok.');
    console.error('');
    tunelDurum(`Yayın linki programı çalıştırılamadı (${kod}). Antivirüs engelliyor olabilir — siyah penceredeki açıklamaya bakın.`);
    return;
  }
  tunelSureci = p;
  let tampon = '', bulundu = false, sonHata = '';
  const oku = (veri) => {
    const metin = String(veri);
    try { fs.appendFileSync(TUNEL_LOG, metin); } catch {}
    tampon = (tampon + metin).slice(-8000); // link satırı parça parça gelebilir: birleştirip ara
    for (const satir of metin.split(/\r?\n/)) {
      if (/\bERR\b|error|failed/i.test(satir) && !/Thank you for trying/i.test(satir)) {
        sonHata = satir.replace(/^\S+\s+ERR\s+/, '').trim().slice(0, 200);
        console.error('  [tünel] ' + satir.trim().slice(0, 300));
      }
    }
    if (bulundu) {
      if (/Registered tunnel connection/i.test(metin)) { console.log('✅ Yayın linki internete bağlandı, LIVE Studio\'ya eklenebilir.'); tunelDurum('', durum.yayinLinki); }
      return;
    }
    const m = tampon.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (!m) return;
    bulundu = true; tunelDeneme = 0;
    const link = m[0] + '/?temiz=1';
    tunelDurum('', link);
    console.log('');
    console.log('==================================================');
    console.log(' 📺 TikTok LIVE Studio > Kaynak Ekle > Link adresi:');
    console.log('    ' + link);
    console.log(' (Kontrol panelinin en üstünden de kopyalayabilirsin)');
    console.log('==================================================');
    console.log('');
  };
  p.stdout.on('data', oku); p.stderr.on('data', oku);
  p.on('error', (e) => {
    sonHata = e?.message || String(e);
    console.error('⚠ cloudflared çalıştırılamadı:', sonHata, '(antivirüs engellemiş olabilir)');
  });
  p.on('close', (kod) => {
    if (tunelSureci !== p) return;
    tunelSureci = null;
    const bekle = Math.min(60, 5 * Math.max(1, tunelDeneme)); // art arda hata olursa daha seyrek dene
    console.log(`⚠ Yayın linki açılamadı / kapandı (kod ${kod}). ${sonHata ? 'Sebep: ' + sonHata + ' — ' : ''}${bekle} sn sonra yeniden denenecek.`);
    console.log(`  Ayrıntılar: ${TUNEL_LOG}`);
    tunelDurum(`Link açılamadı${sonHata ? ': ' + sonHata : ''}. ${bekle} sn sonra yeniden denenecek.`);
    setTimeout(tunelBaslat, bekle * 1000);
  });
}
const tunelKapat = () => { const p = tunelSureci; tunelSureci = null; try { p?.kill(); } catch {} };
process.on('exit', tunelKapat);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { tunelKapat(); process.exit(0); });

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
  console.log(`Gül hedefi     : ${gulDurumu().sayi}/${GUL_HEDEF} (bugün)`);
  console.log(`Salavat        : ${salavatDurumu().sayi}/${salavat.hedef} (bugün; 1 jeton = ${SALAVAT_HEDIYE} salavat)`);
  console.log('');
  if (!kullaniciAdi) console.log('⚠ TikTok kullanıcı adı yok -> yorum oylaması kapalı (test modu).');
  baglan();
  tunelBaslat();
});
