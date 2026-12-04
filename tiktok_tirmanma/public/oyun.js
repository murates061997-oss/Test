'use strict';
// =====================================================================
//  500 BLOK TIRMANMA — TikTok canlı yayın etkileşimli oyunu
//  Klavye: SPACE / W / ↑ = zıpla, A = otomatik tırmanma, M = ses,
//          1-9 = test hediyesi, L = test beğeni, R (basılı 2 sn) = turu sıfırla
// =====================================================================

const W = 1080, H = 1920;
const cv = document.getElementById('oyun');
const ctx = cv.getContext('2d');
const PARAM = new URLSearchParams(location.search);
const FONT = '"Segoe UI", "Arial Rounded MT Bold", Arial, sans-serif';

function boyutla() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = W * s + 'px';
  cv.style.height = H * s + 'px';
}
addEventListener('resize', boyutla);
boyutla();

// ------------------------------------------------------------ ayarlar
const VARSAYILAN = {
  blokSayisi: 500,
  oyun: { kazanmaSonrasiSn: 12, otomatikAralikSn: 1.0, checkpointAraligi: 0, maxKalkan: 10, maxDondurmaSn: 60 },
  hediyeler: [
    { ad: 'Rose', gosterim: 'Gül', emoji: '🌹', tip: 'geri', miktar: 1 },
    { ad: 'TikTok', gosterim: 'TikTok', emoji: '🎵', tip: 'ileri', miktar: 1 },
    { ad: 'Finger Heart', gosterim: 'Parmak Kalp', emoji: '💕', tip: 'geri', miktar: 5 },
    { ad: 'Heart Me', gosterim: 'Heart Me', emoji: '💗', tip: 'kalkan', miktar: 1 },
    { ad: 'Ice Cream Cone', gosterim: 'Dondurma', emoji: '🍦', tip: 'dondur', miktar: 5 },
    { ad: 'Friendship Necklace', gosterim: 'Kolye', emoji: '📿', tip: 'ileri', miktar: 10 },
    { ad: 'Perfume', gosterim: 'Parfüm', emoji: '🧴', tip: 'geri', miktar: 20 },
    { ad: 'Doughnut', gosterim: 'Donut', emoji: '🍩', tip: 'geri', miktar: 30 },
    { ad: 'Hand Hearts', gosterim: 'Kalp Eller', emoji: '💖', tip: 'geri', miktar: 100 },
    { ad: 'Galaxy', gosterim: 'Galaksi', emoji: '🌌', tip: 'basa', miktar: 0 },
  ],
  bilinmeyenHediye: { tip: 'geri', coinBasina: 1, max: 50 },
  begeni: { her: 100, tip: 'ileri', miktar: 1 },
  takip: { tip: 'ileri', miktar: 1 },
  paylasim: { tip: 'ileri', miktar: 2 },
};
let CFG = VARSAYILAN;
let N = 500;

// ------------------------------------------------------------ dünya ölçüleri
const B = 112;            // blok boyutu (kare)
const ADIM = 165;         // bloklar arası dikey mesafe
const ZEMIN_Y = 1560;     // yeşil zeminin dünya y'si
const X_MIN = 350, X_MAX = 730; // blok merkezleri bu aralıkta (yan paneller için boşluk)

let blokX = [];
function rastgele(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function bloklariOlustur(seed) {
  const r = rastgele(seed * 9973 + 17);
  blokX = [W / 2];
  let yon = r() < 0.5 ? -1 : 1;
  for (let i = 1; i <= N; i++) {
    const dx = 110 + r() * 150;
    if (r() < 0.4) yon = -yon;
    let x = blokX[i - 1] + yon * dx;
    if (x < X_MIN || x > X_MAX) { yon = -yon; x = blokX[i - 1] + yon * dx; }
    blokX.push(Math.max(X_MIN, Math.min(X_MAX, x)));
  }
}
const blokUstY = (i) => (i <= 0 ? ZEMIN_Y : ZEMIN_Y - i * ADIM);
const ayakPos = (i) => ({ x: blokX[Math.max(0, Math.min(N, i))], y: blokUstY(i) });

// ------------------------------------------------------------ oyun durumu
const KAYIT_ANAHTARI = 'tirmanma500_kayit';
let S;
function yeniDurum() {
  return {
    pos: 0, tur: 1, enIyi: 0, kalkan: 0, dondurBitis: 0,
    geriSkor: {}, yardimSkor: {}, kisiler: {},
    turBaslangic: Date.now(), begeniBirikim: 0, kazananlar: 0, otomatik: false,
  };
}
function yukle() {
  try {
    const k = JSON.parse(localStorage.getItem(KAYIT_ANAHTARI) || 'null');
    if (k && typeof k.pos === 'number') return Object.assign(yeniDurum(), k);
  } catch {}
  return yeniDurum();
}
function kaydet() {
  try { localStorage.setItem(KAYIT_ANAHTARI, JSON.stringify(S)); } catch {}
}
S = yukle();
if (PARAM.has('sifirla')) S = yeniDurum();

// karakter görsel durumu
const K = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, yuz: 1, mod: 'normal', bakis: 0, baslik: 0 };
let kuyruk = [];
let aktif = null;
let kamY = 0;
let durum = 'oyun';          // 'oyun' | 'kazandi'
let kazanmaZamani = 0;
let sarsinti = 0, flas = 0, flasRenk = '#f00';
let sonOtomatik = 0;
let baglanti = { ws: false, tiktok: 'kapali', kullanici: '', izleyici: null };
let hediyeResimleri = {};

function karakteriYerlestir() {
  const p = ayakPos(S.pos);
  K.x = p.x; K.y = p.y; K.rot = 0; K.sx = K.sy = 1; K.mod = 'normal';
  kamY = kameraHedef();
}

// ------------------------------------------------------------ ses (WebAudio)
let AC = null, sesAcik = PARAM.get('ses') !== '0';
function ses() {
  if (!sesAcik) return null;
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function ton(frek, sure, tip = 'square', vol = 0.12, frek2 = null, gecikme = 0) {
  const a = ses(); if (!a) return;
  const t = a.currentTime + gecikme;
  const o = a.createOscillator(), g = a.createGain();
  o.type = tip; o.frequency.setValueAtTime(frek, t);
  if (frek2) o.frequency.exponentialRampToValueAtTime(frek2, t + sure);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + sure + 0.02);
}
function gurultu(sure, vol = 0.2, gecikme = 0) {
  const a = ses(); if (!a) return;
  const t = a.currentTime + gecikme;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * sure), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 900;
  s.buffer = buf; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(t);
}
const SES = {
  zipla: () => ton(380, 0.14, 'square', 0.07, 760),
  kon: () => gurultu(0.08, 0.15),
  dus: (n) => { ton(900, 0.5 + Math.min(1.2, n * 0.02), 'sawtooth', 0.07, 90); },
  carp: () => { gurultu(0.35, 0.35); ton(90, 0.3, 'sine', 0.3, 40); },
  ucus: () => ton(200, 0.8, 'sawtooth', 0.06, 1400),
  kalkan: () => { ton(1200, 0.25, 'sine', 0.12); ton(1800, 0.3, 'sine', 0.08, null, 0.05); },
  don: () => { ton(2000, 0.4, 'triangle', 0.08, 600); ton(2600, 0.3, 'triangle', 0.05, 900, 0.06); },
  hediye: () => { ton(880, 0.12, 'triangle', 0.1); ton(1320, 0.18, 'triangle', 0.1, null, 0.08); },
  kazandi: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => ton(f, 0.3, 'square', 0.08, null, i * 0.13)),
  engel: () => ton(200, 0.15, 'square', 0.08),
};

// ------------------------------------------------------------ efektler
const parcaciklar = [];
const yazilar = [];
const uyarilar = [];
const akis = [];   // son olaylar listesi

function toz(x, y, adet = 10, renk = '#d8c9a0') {
  for (let i = 0; i < adet; i++) parcaciklar.push({
    x, y, vx: (Math.random() - 0.5) * 380, vy: -Math.random() * 220, g: 600, o: 0.6 + Math.random() * 0.4,
    r: 4 + Math.random() * 7, renk, tip: 'daire', dunya: true, omur: 0.6,
  });
}
function konfeti(adet = 160) {
  const renkler = ['#ff3b5c', '#ffd23f', '#3bceac', '#4d8bff', '#ff8c42', '#c86bfa', '#ffffff'];
  for (let i = 0; i < adet; i++) parcaciklar.push({
    x: Math.random() * W, y: -40 - Math.random() * 600, vx: (Math.random() - 0.5) * 120, vy: 200 + Math.random() * 300,
    g: 80, o: 1, r: 8 + Math.random() * 10, renk: renkler[i % renkler.length], tip: 'konfeti',
    a: Math.random() * 6, va: (Math.random() - 0.5) * 12, dunya: false, omur: 6,
  });
}
function kalpler(x, y, adet = 6) {
  for (let i = 0; i < adet; i++) parcaciklar.push({
    x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 120, vy: -200 - Math.random() * 200,
    g: -40, o: 1, r: 28 + Math.random() * 14, renk: '#ff4f7b', tip: 'emoji', emoji: ['💚', '❤️', '✨'][i % 3], dunya: true, omur: 1.4,
  });
}
function yaziEkle(metin, x, y, renk = '#fff', boyut = 56, dunya = true) {
  yazilar.push({ metin, x, y, renk, boyut, t: 0, omur: 1.6, dunya });
}
function uyariEkle(u) {
  uyarilar.push(Object.assign({ t: 0, sure: 2.6 }, u));
  if (uyarilar.length > 12) uyarilar.splice(1, uyarilar.length - 12);
}
function akisEkle(u) {
  akis.unshift(Object.assign({ zaman: performance.now() }, u));
  if (akis.length > 5) akis.length = 5;
}

// avatar / hediye resimleri önbelleği
const resimOnbellek = new Map();
function resimAl(url) {
  if (!url) return null;
  let r = resimOnbellek.get(url);
  if (!r) {
    r = new Image(); r.referrerPolicy = 'no-referrer'; r.src = url;
    r.onerror = () => { r._hata = true; };
    resimOnbellek.set(url, r);
    if (resimOnbellek.size > 400) resimOnbellek.delete(resimOnbellek.keys().next().value);
  }
  return r.complete && r.naturalWidth && !r._hata ? r : null;
}

// ------------------------------------------------------------ kurallar
function kuralBul(hediye) {
  const ad = String(hediye.ad || '').toLowerCase();
  for (const k of CFG.hediyeler || []) {
    if ((k.id && Number(k.id) === Number(hediye.id)) || String(k.ad).toLowerCase() === ad) return k;
  }
  const b = CFG.bilinmeyenHediye;
  if (!b || !b.tip || b.tip === 'yok') return null;
  const coin = Math.max(1, Number(hediye.coin) || 1);
  return { ad: hediye.ad, gosterim: hediye.ad, emoji: '🎁', tip: b.tip, miktar: Math.max(1, Math.min(b.max || 50, Math.round(coin * (b.coinBasina || 1)))) };
}
function efektMetni(tip, n) {
  switch (tip) {
    case 'geri': return { metin: `${n} BLOK GERİ!`, kisa: `-${n}`, renk: '#ff4d4d' };
    case 'ileri': return { metin: `${n} BLOK İLERİ!`, kisa: `+${n}`, renk: '#43e97b' };
    case 'kalkan': return { metin: `+${n} KALKAN!`, kisa: `🛡${n}`, renk: '#5ab8ff' };
    case 'dondur': return { metin: `${n} SN DONDU!`, kisa: `❄${n}s`, renk: '#9fe8ff' };
    case 'basa': return { metin: 'EN BAŞA DÖN!', kisa: 'BAŞA', renk: '#ff2d95' };
    default: return { metin: '', kisa: '', renk: '#fff' };
  }
}
function kisiKaydet(k) {
  if (!k) return 'anonim';
  const id = k.ad || k.id || 'anonim';
  S.kisiler[id] = { ad: k.takmaAd || k.ad || 'İzleyici', avatar: k.avatar || '' };
  return id;
}

// Etkiyi uygula. Dönüş: gerçekleşen etki (kalkan engelledi vs.)
function uygula(tip, n, kisi) {
  const id = kisiKaydet(kisi);
  const simdi = Date.now();
  if (tip === 'geri' || tip === 'basa') {
    if (durum !== 'oyun') return 'pas';
    if (S.kalkan > 0) {
      S.kalkan--;
      SES.kalkan();
      yaziEkle('🛡 ENGELLENDİ!', K.x, K.y - 190, '#7cc8ff', 60);
      kalkanPatlama = 1;
      return 'engel';
    }
    kuyruk.push({ tip: tip === 'basa' ? 'basa' : 'dus', n, kisi: id });
    S.geriSkor[id] = (S.geriSkor[id] || 0) + (tip === 'basa' ? Math.max(1, S.pos) : n);
  } else if (tip === 'ileri') {
    if (durum !== 'oyun') return 'pas';
    S.yardimSkor[id] = (S.yardimSkor[id] || 0) + n;
    if (n <= 6) for (let i = 0; i < n; i++) kuyruk.push({ tip: 'hop', oto: true });
    else kuyruk.push({ tip: 'ucus', n });
  } else if (tip === 'kalkan') {
    S.kalkan = Math.min(CFG.oyun.maxKalkan || 10, S.kalkan + n);
    S.yardimSkor[id] = (S.yardimSkor[id] || 0) + n;
    SES.kalkan();
  } else if (tip === 'dondur') {
    const max = (CFG.oyun.maxDondurmaSn || 60) * 1000;
    S.dondurBitis = Math.min(simdi + max, Math.max(simdi, S.dondurBitis) + n * 1000);
    S.geriSkor[id] = (S.geriSkor[id] || 0) + n;
    SES.don();
  }
  kaydet();
  return 'ok';
}

function etkiUygula(kural, adet, kisi, kaynak) {
  const tip = kural.tip;
  const n = tip === 'basa' ? 0 : Math.max(1, Math.round((Number(kural.miktar) || 1) * adet));
  const sonuc = uygula(tip, n, kisi);
  const e = efektMetni(tip, n);
  return { sonuc, e, n };
}

// ------------------------------------------------------------ gelen olaylar
function hediyeIsle(m) {
  const h = m.hediye || {};
  const adet = Math.max(1, Number(m.adet) || 1);
  const kural = kuralBul(h);
  const kisi = m.kullanici || { ad: 'test', takmaAd: 'Test' };
  SES.hediye();
  if (!kural) {
    akisEkle({ kisi, metin: `${h.ad} x${adet}`, renk: '#fff', resim: hediyeResmi(h) });
    return;
  }
  const { sonuc, e } = etkiUygula(kural, adet, kisi);
  const efekt = sonuc === 'engel' ? '🛡 KALKAN ENGELLEDİ!' : e.metin;
  const renk = sonuc === 'engel' ? '#7cc8ff' : e.renk;
  const buyuk = kural.tip === 'basa' || (kural.tip === 'geri' && (kural.miktar * adet) >= 20) || (kural.tip === 'ileri' && kural.miktar * adet >= 10);
  uyariEkle({
    kisi, hediyeAd: kural.gosterim || h.ad, adet, efekt, renk, emoji: kural.emoji || '🎁',
    resim: hediyeResmi(h), buyuk, sure: buyuk ? 3 : 1.8,
  });
  akisEkle({ kisi, metin: `${kural.emoji || '🎁'} ${kural.gosterim || h.ad} x${adet}`, efekt: sonuc === 'engel' ? '🛡' : e.kisa, renk, resim: hediyeResmi(h) });
}
function hediyeResmi(h) {
  return h.resim || hediyeResimleri[String(h.ad || '').toLowerCase()]?.resim || '';
}
function basitOlay(kuralAd, kisi, adet, ikon, aciklama) {
  const k = CFG[kuralAd];
  if (!k || !k.tip || k.tip === 'yok') return;
  const { sonuc, e } = etkiUygula(k, adet, kisi);
  const efekt = sonuc === 'engel' ? '🛡 ENGELLENDİ' : e.kisa;
  akisEkle({ kisi, metin: `${ikon} ${aciklama}`, efekt, renk: e.renk });
  if (k.tip === 'ileri') kalpler(K.x, K.y - 120, 4);
}
function olay(m) {
  switch (m.type) {
    case 'hediye': hediyeIsle(m); break;
    case 'begeni': {
      const k = CFG.begeni;
      if (!k || !k.her) break;
      S.begeniBirikim += Math.max(1, Number(m.adet) || 1);
      while (S.begeniBirikim >= k.her) {
        S.begeniBirikim -= k.her;
        basitOlay('begeni', m.kullanici, 1, '❤️', `${k.her} beğeni`);
      }
      break;
    }
    case 'takip': basitOlay('takip', m.kullanici, 1, '➕', 'takip etti'); break;
    case 'paylasim': basitOlay('paylasim', m.kullanici, 1, '↗', 'paylaştı'); break;
    case 'durum': baglanti.tiktok = m.tiktok; baglanti.kullanici = m.kullanici; baglanti.mesaj = m.mesaj; break;
    case 'izleyici': baglanti.izleyici = m.sayi; break;
    case 'hediyeListesi': hediyeResimleri = m.resimler || {}; break;
    case 'komut': komut(m); break;
  }
}
function komut(m) {
  switch (m.komut) {
    case 'zipla': zipla(); break;
    case 'oto': S.otomatik = m.deger != null ? !!m.deger : !S.otomatik; break;
    case 'turSifirla': turuSifirla(false); break;
    case 'hepsiniSifirla': S = yeniDurum(); turuSifirla(false); break;
    case 'git': {
      const n = Math.max(0, Math.min(N, Math.round(Number(m.deger) || 0)));
      kuyruk = []; aktif = null; S.pos = n; S.enIyi = Math.max(S.enIyi, n); durum = 'oyun'; karakteriYerlestir(); break;
    }
    case 'ses': sesAcik = m.deger != null ? !!m.deger : !sesAcik; break;
    case 'kalkanSifirla': S.kalkan = 0; break;
    case 'dondurSifirla': S.dondurBitis = 0; break;
  }
  kaydet();
}

// ------------------------------------------------------------ hareket
function dondu() { return Date.now() < S.dondurBitis; }
function zipla() {
  ses();
  if (durum !== 'oyun') return;
  if (dondu()) {
    if (!K._donUyari || performance.now() - K._donUyari > 500) {
      K._donUyari = performance.now();
      yaziEkle('❄ DONDUN!', K.x, K.y - 200, '#9fe8ff', 54); SES.engel();
    }
    return;
  }
  const bekleyenManuel = kuyruk.filter((a) => a.manuel).length + (aktif && aktif.manuel ? 1 : 0);
  if (bekleyenManuel < 2) kuyruk.push({ tip: 'hop', manuel: true });
}
function checkpointTaban() {
  const c = CFG.oyun.checkpointAraligi || 0;
  return c > 0 ? Math.floor(S.pos / c) * c : 0;
}
function aksiyonBaslat(a) {
  const hizli = kuyruk.length > 3;
  a.t = 0;
  a.bas = S.pos;
  if (a.tip === 'hop') {
    if (S.pos >= N) return null;
    a.hedef = S.pos + 1; a.d = hizli ? 0.16 : 0.3; a.yuk = 120;
    SES.zipla();
  } else if (a.tip === 'ucus') {
    a.hedef = Math.min(N, S.pos + a.n);
    if (a.hedef === S.pos) return null;
    a.d = 0.7 + 0.22 * Math.log2(a.n + 1); a.yuk = 260;
    SES.ucus();
  } else if (a.tip === 'dus' || a.tip === 'basa') {
    const taban = checkpointTaban();
    a.hedef = a.tip === 'basa' ? taban : Math.max(taban, S.pos - a.n);
    if (a.hedef >= S.pos) { yaziEkle('🏁 CHECKPOINT!', K.x, K.y - 190, '#ffd23f', 54); return null; }
    const fark = S.pos - a.hedef;
    a.d = fark === 1 ? 0.45 : 0.55 + 0.24 * Math.log2(fark + 1); a.yuk = 200;
    a.yon = Math.random() < 0.5 ? -1 : 1;
    SES.dus(fark);
    if (fark >= 10) { sarsinti = Math.min(40, 10 + fark * 0.3); flas = 0.5; flasRenk = '#ff2030'; }
    const p = ayakPos(S.pos);
    yaziEkle(`-${fark}`, p.x + 120 * a.yon, p.y - 120, '#ff4d4d', 78);
  }
  const p0 = ayakPos(a.bas), p1 = ayakPos(a.hedef);
  a.x0 = p0.x; a.y0 = p0.y; a.x1 = p1.x; a.y1 = p1.y;
  if (a.x1 !== a.x0) K.yuz = a.x1 > a.x0 ? 1 : -1;
  return a;
}
function aksiyonGuncelle(dt) {
  if (!aktif && kuyruk.length) {
    while (kuyruk.length && !aktif) aktif = aksiyonBaslat(kuyruk.shift());
  }
  if (!aktif) return;
  const a = aktif;
  a.t = Math.min(1, a.t + dt / a.d);
  const t = a.t;
  if (a.tip === 'hop') {
    const e = t;
    K.x = a.x0 + (a.x1 - a.x0) * e;
    K.y = a.y0 + (a.y1 - a.y0) * e - a.yuk * 4 * t * (1 - t);
    K.sx = 1 - 0.15 * Math.sin(t * Math.PI); K.sy = 1 + 0.2 * Math.sin(t * Math.PI);
    K.rot = 0; K.mod = 'normal';
  } else if (a.tip === 'ucus') {
    const e = 1 - Math.pow(1 - t, 3);
    K.x = a.x0 + (a.x1 - a.x0) * e;
    K.y = a.y0 + (a.y1 - a.y0) * e - a.yuk * 4 * t * (1 - t);
    K.rot = 0; K.sx = 0.85; K.sy = 1.25; K.mod = 'ucus';
    if (Math.random() < 0.8) parcaciklar.push({ x: K.x + (Math.random() - 0.5) * 30, y: K.y + 10, vx: (Math.random() - 0.5) * 60, vy: 120, g: 0, o: 1, r: 10 + Math.random() * 10, renk: Math.random() < 0.5 ? '#ffd23f' : '#ff8c42', tip: 'daire', dunya: true, omur: 0.5 });
  } else {
    const e = t * t;
    K.x = a.x0 + (a.x1 - a.x0) * t + Math.sin(t * Math.PI) * 140 * a.yon;
    K.y = a.y0 + (a.y1 - a.y0) * e - a.yuk * 4 * t * (1 - t) * (1 - t);
    K.rot = t * Math.PI * 2 * Math.max(1, Math.min(6, Math.round(a.d * 2))) * a.yon;
    K.sx = K.sy = 1; K.mod = 'dusus';
  }
  if (t >= 1) {
    S.pos = a.hedef;
    K.x = a.x1; K.y = a.y1; K.rot = 0; K.sx = 1.25; K.sy = 0.78;
    if (a.tip === 'dus' || a.tip === 'basa') {
      K.mod = 'sersem'; K.sersemBitis = performance.now() + 1300;
      SES.carp(); toz(K.x, K.y, 22, '#bfa77a'); sarsinti = Math.max(sarsinti, 14);
    } else {
      K.mod = 'normal'; SES.kon(); toz(K.x, K.y, a.tip === 'ucus' ? 24 : 8);
      if (a.tip === 'ucus') { kalpler(K.x, K.y - 100, 8); }
    }
    if (S.pos > S.enIyi) S.enIyi = S.pos;
    if (S.pos > 0 && S.pos < N && S.pos % 50 === 0 && a.tip !== 'dus' && a.tip !== 'basa') {
      yaziEkle(`🏁 ${S.pos}. BLOK!`, K.x, K.y - 200, '#ffd23f', 62);
    }
    aktif = null;
    kaydet();
    if (S.pos >= N) kazan();
  }
}
function kazan() {
  durum = 'kazandi';
  kazanmaZamani = performance.now();
  kuyruk = [];
  S.kazananlar++;
  S.sonSure = Date.now() - S.turBaslangic;
  konfeti(220); SES.kazandi();
  kaydet();
}
function turuSifirla(yeniTur = true) {
  if (yeniTur) S.tur++;
  S.pos = 0; S.kalkan = 0; S.dondurBitis = 0; S.turBaslangic = Date.now();
  kuyruk = []; aktif = null; durum = 'oyun';
  bloklariOlustur(S.tur);
  karakteriYerlestir();
  kaydet();
}

// ------------------------------------------------------------ kamera
function kameraHedef() {
  const hedef = K.y - H * 0.6;
  return Math.min(hedef, ZEMIN_Y + 360 - H);
}

// ------------------------------------------------------------ çizim yardımcıları
function yuvarlak(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function karistir(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}
function renkDurak(duraklar, p) {
  for (let i = 1; i < duraklar.length; i++) {
    if (p <= duraklar[i][0]) {
      const [p0, a0, b0] = duraklar[i - 1], [p1, a1, b1] = duraklar[i];
      const t = (p - p0) / (p1 - p0);
      return [karistir(a0, a1, t), karistir(b0, b1, t)];
    }
  }
  const s = duraklar[duraklar.length - 1];
  return [karistir(s[1], s[1], 0), karistir(s[2], s[2], 0)];
}
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function yaziKenarli(metin, x, y, boyut, renk, hiza = 'center', kalin = 900, kenar = 8) {
  ctx.font = `${kalin} ${boyut}px ${FONT}`;
  ctx.textAlign = hiza; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = kenar; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(metin, x, y);
  ctx.fillStyle = renk; ctx.fillText(metin, x, y);
}
function kirp(metin, max, boyut, kalin = 800) {
  ctx.font = `${kalin} ${boyut}px ${FONT}`;
  if (ctx.measureText(metin).width <= max) return metin;
  while (metin.length > 1 && ctx.measureText(metin + '…').width > max) metin = metin.slice(0, -1);
  return metin + '…';
}
function avatarCiz(url, x, y, r, yedekAd = '?') {
  const img = resimAl(url);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath();
  if (img) { ctx.clip(); ctx.drawImage(img, x - r, y - r, r * 2, r * 2); }
  else {
    ctx.fillStyle = `hsl(${Math.floor(hash(yedekAd.length * 13 + yedekAd.charCodeAt(0)) * 360)},70%,55%)`; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `900 ${r}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((yedekAd[0] || '?').toUpperCase(), x, y + 2);
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
}

// ------------------------------------------------------------ arka plan
const GOK = [
  [0.00, '#4fc3ff', '#c9f1ff'],
  [0.30, '#3a9cf0', '#e7f7d8'],
  [0.55, '#ff8a4c', '#ffd27a'],
  [0.72, '#6a3d8f', '#ff7e6b'],
  [0.88, '#151a48', '#5b3a7a'],
  [1.00, '#03040f', '#141a3e'],
];
const yildizlar = Array.from({ length: 140 }, (_, i) => ({ x: hash(i) * W, y: hash(i + 999) * H, r: 1 + hash(i + 77) * 2.6, f: hash(i + 5) * 6 }));

function arkaPlan(zaman) {
  const yukseklik = Math.max(0, (ZEMIN_Y + 360 - H) - kamY);
  const p = Math.min(1, yukseklik / (N * ADIM));
  const [ust, alt] = renkDurak(GOK, p);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, ust); g.addColorStop(1, alt);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // yıldızlar
  const gece = Math.max(0, (p - 0.68) / 0.3);
  if (gece > 0) {
    for (const s of yildizlar) {
      const yy = (s.y - kamY * 0.03) % H;
      ctx.globalAlpha = gece * (0.5 + 0.5 * Math.sin(zaman * 2 + s.f));
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(s.x, yy < 0 ? yy + H : yy, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // güneş / ay
  if (p > 0.35) {
    const a = Math.min(1, (p - 0.35) / 0.2);
    const ay = p > 0.75;
    ctx.globalAlpha = a;
    ctx.fillStyle = ay ? '#f4f1d0' : '#ffde7a';
    ctx.shadowColor = ay ? '#fff' : '#ffb340'; ctx.shadowBlur = 60;
    ctx.beginPath(); ctx.arc(860, 520 + (p - 0.35) * 300, ay ? 70 : 95, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }

  // bulutlar (paralaks)
  const f = 0.55, hucre = 520;
  const pk = kamY * f;
  const j0 = Math.floor(pk / hucre) - 1, j1 = Math.floor((pk + H) / hucre) + 1;
  ctx.fillStyle = `rgba(255,255,255,${0.85 - gece * 0.6})`;
  for (let j = j0; j <= j1; j++) {
    const dunyaY = j * hucre;
    if (dunyaY > ZEMIN_Y * f - 300) continue;
    for (let k = 0; k < 2; k++) {
      const h1 = hash(j * 3.1 + k * 17.7);
      const x = ((h1 * 1.6 - 0.3) * W + zaman * (12 + 10 * k) * (k ? -1 : 1)) % (W + 500);
      const cx = x < -250 ? x + W + 500 : x;
      const y = dunyaY + hash(j + k * 51) * hucre - pk;
      const s = 0.7 + hash(j * 7 + k) * 0.8;
      bulut(cx, y, s);
    }
  }

  // uzak tepeler + orman (paralaks)
  const kam0 = ZEMIN_Y + 360 - H;
  const uzakY = ZEMIN_Y - 40 - kam0 - (kamY - kam0) * 0.7;
  if (uzakY < H + 400) {
    ctx.fillStyle = '#7fc48a';
    ctx.beginPath(); ctx.moveTo(0, uzakY + 600);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, uzakY - 160 - 90 * Math.sin(x / 170) - 50 * Math.sin(x / 63 + 1));
    ctx.lineTo(W, uzakY + 600); ctx.fill();
    for (let i = 0; i < 22; i++) cam(hash(i + 300) * W, uzakY - 60 - hash(i + 40) * 60, 0.6 + hash(i) * 0.3, '#4f9a5c', '#3f7d4a');
  }
}
function bulut(x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 110 * s, 42 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 60 * s, y + 8 * s, 60 * s, 34 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 55 * s, y - 18 * s, 70 * s, 48 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 5 * s, y - 34 * s, 55 * s, 40 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}
function cam(x, yTaban, s, renk1, renk2) {
  // çam ağacı
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 10 * s, yTaban - 40 * s, 20 * s, 40 * s);
  for (let k = 0; k < 3; k++) {
    const w = (110 - k * 25) * s, top = yTaban - 30 * s - k * 55 * s;
    ctx.fillStyle = k % 2 ? renk2 : renk1;
    ctx.beginPath(); ctx.moveTo(x - w / 2, top); ctx.lineTo(x + w / 2, top); ctx.lineTo(x, top - 95 * s); ctx.closePath(); ctx.fill();
  }
}
function yuvarlakAgac(x, yTaban, s, renk) {
  ctx.fillStyle = '#7a4b25';
  ctx.fillRect(x - 12 * s, yTaban - 90 * s, 24 * s, 90 * s);
  ctx.fillStyle = renk;
  ctx.beginPath();
  ctx.arc(x, yTaban - 140 * s, 70 * s, 0, Math.PI * 2);
  ctx.arc(x - 55 * s, yTaban - 105 * s, 50 * s, 0, Math.PI * 2);
  ctx.arc(x + 55 * s, yTaban - 105 * s, 50 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.arc(x - 20 * s, yTaban - 165 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
}

const agaclar = Array.from({ length: 16 }, (_, i) => ({
  x: (i / 15) * (W + 120) - 60 + (hash(i + 3) - 0.5) * 50, s: 0.8 + hash(i + 8) * 0.6, tip: hash(i + 21) < 0.5 ? 'cam' : 'yuvarlak', arka: i % 2 === 0,
}));
const cicekler = Array.from({ length: 40 }, (_, i) => ({ x: hash(i + 500) * W, y: 20 + hash(i + 600) * 280, r: ['#ff5d8f', '#ffd23f', '#ffffff', '#c86bfa'][i % 4] }));

function zeminCiz() {
  const y = ZEMIN_Y - kamY;
  if (y > H + 300) return;
  // arka sıra ağaçlar
  for (const a of agaclar) if (a.arka) {
    if (a.tip === 'cam') cam(a.x, y - 10, a.s * 1.25, '#2f7d3b', '#276a32');
    else yuvarlakAgac(a.x, y - 10, a.s * 1.1, '#3a8f45');
  }
  // çimen + toprak
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(0, y + 40, W, H);
  const g = ctx.createLinearGradient(0, y, 0, y + 400);
  g.addColorStop(0, '#5fd35f'); g.addColorStop(1, '#2f9a3a');
  ctx.fillStyle = g; ctx.fillRect(0, y, W, 400);
  ctx.fillStyle = '#7be37a';
  for (let x = 0; x < W; x += 18) {
    ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + 9, y - 14 - (x * 7 % 11)); ctx.lineTo(x + 18, y + 2); ctx.fill();
  }
  for (const c of cicekler) {
    ctx.fillStyle = c.r; ctx.beginPath(); ctx.arc(c.x, y + c.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(c.x, y + c.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // ön sıra ağaçlar (blok sütununun kenarlarında)
  for (const a of agaclar) if (!a.arka && (a.x < X_MIN - 120 || a.x > X_MAX + 120)) {
    if (a.tip === 'cam') cam(a.x, y + 6, a.s * 1.45, '#3fa34d', '#2f8a3c');
    else yuvarlakAgac(a.x, y + 6, a.s * 1.35, '#47ad52');
  }
  // başlangıç tabelası
  const tx = 150;
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(tx - 7, y - 120, 14, 120);
  yuvarlak(tx - 75, y - 175, 150, 70, 10); ctx.fillStyle = '#b07a3e'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#6b4423'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `900 30px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('BAŞLA ↑', tx, y - 140);
}

// ------------------------------------------------------------ bloklar
const BOLGELER = [
  { kadar: 100, ust: '#5fd35f', govde: '#9a6a3c', koyu: '#6e4a28', ad: 'ORMAN' },
  { kadar: 200, ust: '#c98f4e', govde: '#b07a3e', koyu: '#7d5328', ad: 'AHŞAP' },
  { kadar: 300, ust: '#b8bcc6', govde: '#8b919e', koyu: '#5e6370', ad: 'TAŞ' },
  { kadar: 400, ust: '#e6fbff', govde: '#8fd6f0', koyu: '#4ea4c8', ad: 'BUZ' },
  { kadar: 1e9, ust: '#fff2a8', govde: '#f0c23a', koyu: '#b8891c', ad: 'ALTIN' },
];
function bolge(i) { const o = (i - 1) / N * 500; return BOLGELER.find((b) => o < b.kadar); }

function bloklariCiz(zaman) {
  const ust = kamY - 200, alt = kamY + H + 200;
  const i0 = Math.max(1, Math.floor((ZEMIN_Y - alt) / ADIM));
  const i1 = Math.min(N, Math.ceil((ZEMIN_Y - ust) / ADIM) + 1);

  // checkpoint çizgileri
  for (let i = Math.ceil(i0 / 50) * 50; i <= i1; i += 50) {
    if (i <= 0) continue;
    const y = blokUstY(i) - kamY + B / 2;
    ctx.setLineDash([18, 16]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
  }
  for (let i = i0; i <= i1; i++) {
    const x = blokX[i] - B / 2, y = blokUstY(i) - kamY;
    const b = bolge(i);
    const zirve = i === N;
    const cp = i % 50 === 0;
    // gölge
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    yuvarlak(x + 8, y + 10, B, B, 14); ctx.fill();
    // gövde
    yuvarlak(x, y, B, B, 14);
    ctx.fillStyle = zirve ? '#ffd23f' : b.govde; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = zirve ? '#b8891c' : b.koyu; ctx.stroke();
    // doku
    ctx.save(); yuvarlak(x, y, B, B, 14); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let k = 0; k < 4; k++) {
      const hx = x + hash(i * 5 + k) * (B - 20) + 6, hy = y + 34 + hash(i * 9 + k) * (B - 50);
      ctx.fillRect(hx, hy, 14 + hash(i + k) * 14, 6);
    }
    ctx.fillStyle = zirve ? '#fff6c2' : b.ust; ctx.fillRect(x, y, B, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, B, 8);
    if (b.ad === 'ORMAN' && !zirve) {
      ctx.fillStyle = b.ust;
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + 12 + k * 22, y + 26, 10, 0, Math.PI); ctx.fill(); }
    }
    ctx.restore();
    // numara
    ctx.font = `900 ${i >= 100 ? 32 : 36}px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(String(i), x + B / 2, y + 70);
    ctx.fillStyle = cp ? '#ffd23f' : '#fff'; ctx.fillText(String(i), x + B / 2, y + 70);
    // checkpoint bayrağı
    if (cp && !zirve) {
      const fx = x + B - 14, fy = y;
      ctx.fillStyle = '#eee'; ctx.fillRect(fx, fy - 90, 6, 90);
      ctx.fillStyle = S.pos >= i ? '#3bd16f' : '#ff3b5c';
      const dal = Math.sin(zaman * 6 + i) * 6;
      ctx.beginPath(); ctx.moveTo(fx + 6, fy - 90); ctx.lineTo(fx + 66, fy - 74 + dal); ctx.lineTo(fx + 6, fy - 56); ctx.fill();
    }
    if (zirve) {
      ctx.font = `120px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('🏆', x + B / 2, y - 10 + Math.sin(zaman * 3) * 8);
      yaziKenarli('ZİRVE', x + B / 2, y - 170, 54, '#ffd23f');
    }
  }
}

// ------------------------------------------------------------ karakter
let kalkanPatlama = 0;
function karakterCiz(zaman) {
  const x = K.x, y = K.y - kamY;
  // geri yaylanma (squash)
  K.sx += (1 - K.sx) * 0.18; K.sy += (1 - K.sy) * 0.18;
  if (K.mod === 'sersem' && performance.now() > K.sersemBitis) K.mod = 'normal';
  const nefes = aktif ? 0 : Math.sin(zaman * 4) * 0.03;

  // gölge
  if (!aktif) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 42, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(K.rot);
  ctx.scale(K.sx * K.yuz, K.sy + nefes);
  const s = 1;
  // bacaklar
  const adimSal = aktif ? Math.sin(zaman * 30) * 8 : 0;
  ctx.fillStyle = '#1f3a5f';
  yuvarlak(-26, -30 + adimSal * 0.3, 18, 30, 7); ctx.fill();
  yuvarlak(8, -30 - adimSal * 0.3, 18, 30, 7); ctx.fill();
  ctx.fillStyle = '#222';
  yuvarlak(-30, -6, 26, 10, 5); ctx.fill(); yuvarlak(6, -6, 26, 10, 5); ctx.fill();
  // sırt çantası
  ctx.fillStyle = '#c0392b';
  yuvarlak(-50, -100, 22, 52, 9); ctx.fill();
  // gövde
  yuvarlak(-38 * s, -118, 76, 92, 26);
  const gg = ctx.createLinearGradient(0, -118, 0, -26);
  gg.addColorStop(0, '#ffa24c'); gg.addColorStop(1, '#ff6a1a');
  ctx.fillStyle = gg; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#b84a0c'; ctx.stroke();
  // kollar
  const kol = aktif ? -30 : 0;
  ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(30, -70); ctx.lineTo(48, -48 + kol); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-30, -70); ctx.lineTo(-46, -48 + kol); ctx.stroke();
  // kafa bandı
  ctx.fillStyle = '#2ecc71';
  ctx.fillRect(-38, -106, 76, 14);
  const dalga = Math.sin(zaman * 12) * 6;
  ctx.beginPath(); ctx.moveTo(-36, -102); ctx.quadraticCurveTo(-60, -110 + dalga, -74, -92 + dalga); ctx.lineTo(-70, -84 + dalga); ctx.quadraticCurveTo(-56, -98, -36, -92); ctx.fill();
  // gözler
  if (K.mod === 'sersem' || K.mod === 'dusus') {
    ctx.strokeStyle = '#222'; ctx.lineWidth = 5;
    for (const ex of [-2, 22]) {
      ctx.beginPath(); ctx.moveTo(ex - 8, -84); ctx.lineTo(ex + 8, -70); ctx.moveTo(ex + 8, -84); ctx.lineTo(ex - 8, -70); ctx.stroke();
    }
    ctx.fillStyle = '#7a2a00';
    ctx.beginPath(); ctx.ellipse(10, -52, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-2, -77, 11, 13, 0, 0, Math.PI * 2); ctx.ellipse(22, -77, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    const gy = aktif ? -6 : 0;
    ctx.beginPath(); ctx.arc(2, -76 + gy, 5.5, 0, Math.PI * 2); ctx.arc(26, -76 + gy, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a2a00'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(12, -56, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,90,90,0.35)';
    ctx.beginPath(); ctx.arc(-14, -58, 7, 0, Math.PI * 2); ctx.arc(34, -58, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // sersemlik yıldızları
  if (K.mod === 'sersem') {
    for (let k = 0; k < 3; k++) {
      const a = zaman * 5 + k * 2.1;
      ctx.font = `30px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('⭐', x + Math.cos(a) * 48, y - 140 + Math.sin(a) * 12);
    }
  }
  // donma
  if (dondu()) {
    const kalan = Math.ceil((S.dondurBitis - Date.now()) / 1000);
    ctx.fillStyle = 'rgba(160,230,255,0.45)';
    yuvarlak(x - 62, y - 150, 124, 156, 18); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x - 48, y - 138, 12, 60);
    yaziKenarli(`❄ ${kalan}`, x, y - 190, 50, '#bff3ff');
  }
  // kalkan baloncuğu
  if (S.kalkan > 0 || kalkanPatlama > 0) {
    const r = 105 + Math.sin(zaman * 4) * 4 + kalkanPatlama * 60;
    ctx.globalAlpha = S.kalkan > 0 ? 1 : kalkanPatlama;
    const kg = ctx.createRadialGradient(x, y - 70, r * 0.6, x, y - 70, r);
    kg.addColorStop(0, 'rgba(90,184,255,0)'); kg.addColorStop(1, 'rgba(90,184,255,0.55)');
    ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(x, y - 70, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(180,225,255,0.9)'; ctx.stroke();
    ctx.globalAlpha = 1;
    if (S.kalkan > 0) yaziKenarli(`🛡 ${S.kalkan}`, x + 105, y - 165, 40, '#9fd6ff');
  }
  if (kalkanPatlama > 0) kalkanPatlama = Math.max(0, kalkanPatlama - 0.03);
}

// ------------------------------------------------------------ parçacık & yazılar
function efektleriCiz(dt) {
  for (let i = parcaciklar.length - 1; i >= 0; i--) {
    const p = parcaciklar[i];
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.omur -= dt;
    if (p.tip === 'konfeti') { p.a += p.va * dt; p.x += Math.sin(p.y / 60) * 1.2; }
    if (p.omur <= 0 || (!p.dunya && p.y > H + 50)) { parcaciklar.splice(i, 1); continue; }
    const yy = p.dunya ? p.y - kamY : p.y;
    ctx.globalAlpha = Math.min(1, p.omur * 2) * p.o;
    if (p.tip === 'daire') { ctx.fillStyle = p.renk; ctx.beginPath(); ctx.arc(p.x, yy, p.r, 0, Math.PI * 2); ctx.fill(); }
    else if (p.tip === 'konfeti') {
      ctx.save(); ctx.translate(p.x, yy); ctx.rotate(p.a); ctx.fillStyle = p.renk; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
    } else if (p.tip === 'emoji') {
      ctx.font = `${p.r}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.emoji, p.x, yy);
    }
  }
  ctx.globalAlpha = 1;
  for (let i = yazilar.length - 1; i >= 0; i--) {
    const y = yazilar[i];
    y.t += dt;
    if (y.t > y.omur) { yazilar.splice(i, 1); continue; }
    const a = 1 - Math.max(0, (y.t - y.omur * 0.6) / (y.omur * 0.4));
    const olcek = Math.min(1, y.t * 6) * (1 + 0.15 * Math.max(0, 1 - y.t * 4));
    ctx.globalAlpha = a;
    const yy = (y.dunya ? y.y - kamY : y.y) - y.t * 70;
    ctx.save(); ctx.translate(y.x, yy); ctx.scale(olcek, olcek);
    yaziKenarli(y.metin, 0, 0, y.boyut, y.renk, 'center', 900, 10);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------ HUD
const UST = Number(PARAM.get('ust') ?? 170);   // TikTok üst arayüzü için boşluk
function sureYaz(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const dk = Math.floor(s / 60), sn = s % 60;
  return dk >= 60 ? `${Math.floor(dk / 60)}:${String(dk % 60).padStart(2, '0')}:${String(sn).padStart(2, '0')}` : `${String(dk).padStart(2, '0')}:${String(sn).padStart(2, '0')}`;
}
function panel(x, y, w, h, renk = 'rgba(10,20,30,0.62)') {
  ctx.fillStyle = renk; yuvarlak(x, y, w, h, 22); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.stroke();
}
function hudCiz(zaman, dt) {
  // üst ilerleme paneli
  const y0 = UST;
  panel(20, y0, W - 40, 170);
  yaziKenarli('🌲 500 BLOK TIRMANMA 🌲'.replace('500', N), W / 2, y0 + 38, 40, '#ffe66d', 'center', 900, 7);
  ctx.font = `900 64px ${FONT}`;
  yaziKenarli(`${S.pos}`, W / 2 - 14, y0 + 98, 66, '#ffffff', 'right', 900, 9);
  yaziKenarli(`/ ${N}`, W / 2 - 4, y0 + 104, 40, '#cfe8ff', 'left', 900, 7);
  // sol/sağ bilgiler
  yaziKenarli(`⏱ ${sureYaz((durum === 'kazandi' ? S.sonSure : Date.now() - S.turBaslangic) || 0)}`, 50, y0 + 98, 32, '#fff', 'left', 800, 6);
  yaziKenarli(`🏅 Rekor ${S.enIyi}`, W - 50, y0 + 82, 30, '#ffd23f', 'right', 800, 6);
  yaziKenarli(`🏆 Zirve ${S.kazananlar}`, W - 50, y0 + 116, 28, '#fff', 'right', 800, 6);
  // ilerleme çubuğu
  const bx = 50, by = y0 + 136, bw = W - 100, bh = 22;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; yuvarlak(bx, by, bw, bh, 11); ctx.fill();
  const oran = S.pos / N;
  if (oran > 0) {
    const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    pg.addColorStop(0, '#43e97b'); pg.addColorStop(0.5, '#ffd23f'); pg.addColorStop(1, '#ff4d4d');
    ctx.fillStyle = pg; yuvarlak(bx, by, Math.max(bh, bw * oran), bh, 11); ctx.fill();
  }
  for (let k = 1; k < 5; k++) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx + bw * k / 5 - 1, by + 3, 2, bh - 6); }
  // bağlantı durumu
  const durRenk = baglanti.tiktok === 'bagli' ? '#3bd16f' : baglanti.tiktok === 'baglaniyor' ? '#ffd23f' : '#ff5d5d';
  ctx.fillStyle = durRenk; ctx.beginPath(); ctx.arc(46, y0 + 36, 8, 0, Math.PI * 2); ctx.fill();
  if (baglanti.izleyici != null) yaziKenarli(`👁 ${baglanti.izleyici}`, 64, y0 + 37, 24, '#fff', 'left', 700, 5);

  legendCiz(y0 + 190);
  liderCiz(y0 + 190);
  akisCiz();
  uyarilariCiz(zaman, dt);

  // otomatik mod göstergesi
  if (S.otomatik) yaziKenarli('🤖 OTOMATİK', W / 2, y0 + 205, 28, '#9fffb0', 'center', 800, 6);
}
function legendCiz(y) {
  const liste = (CFG.hediyeler || []).slice(0, 12);
  const ekstra = [];
  if (CFG.begeni && CFG.begeni.tip && CFG.begeni.tip !== 'yok') ekstra.push({ emoji: '❤️', gosterim: `${CFG.begeni.her} Beğeni`, tip: CFG.begeni.tip, miktar: CFG.begeni.miktar });
  if (CFG.takip && CFG.takip.tip && CFG.takip.tip !== 'yok') ekstra.push({ emoji: '➕', gosterim: 'Takip', tip: CFG.takip.tip, miktar: CFG.takip.miktar });
  const satirlar = liste.concat(ekstra);
  const sh = 48, w = 262, x = 14;
  const h = 56 + satirlar.length * sh;
  panel(x, y, w, h);
  yaziKenarli('🎁 HEDİYELER', x + w / 2, y + 30, 28, '#ffe66d', 'center', 900, 6);
  satirlar.forEach((k, i) => {
    const yy = y + 76 + i * sh;
    const img = resimAl(hediyeResimleri[String(k.ad || '').toLowerCase()]?.resim);
    if (img) ctx.drawImage(img, x + 10, yy - 20, 40, 40);
    else { ctx.font = `34px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(k.emoji || '🎁', x + 30, yy + 2); }
    const ad = kirp(k.gosterim || k.ad, 138, 21);
    yaziKenarli(ad, x + 54, yy, 21, '#fff', 'left', 800, 5);
    const e = efektMetni(k.tip, k.miktar);
    yaziKenarli(e.kisa, x + w - 10, yy, 26, e.renk, 'right', 900, 6);
  });
}
function siraliListe(obj, n) {
  return Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n);
}
function liderCiz(y) {
  const w = 262, x = W - w - 14;
  const geri = siraliListe(S.geriSkor, 3), yardim = siraliListe(S.yardimSkor, 3);
  const h = 56 + Math.max(1, geri.length) * 58 + 56 + Math.max(1, yardim.length) * 58 + 10;
  panel(x, y, w, h);
  let yy = y + 30;
  yaziKenarli('😈 GERİ ATANLAR', x + w / 2, yy, 26, '#ff7b7b', 'center', 900, 6);
  yy += 50;
  const satir = (liste, renk, isaret) => {
    if (!liste.length) { yaziKenarli('— henüz yok —', x + w / 2, yy, 22, 'rgba(255,255,255,0.6)', 'center', 700, 4); yy += 58; return; }
    liste.forEach(([id, puan], i) => {
      const kisi = S.kisiler[id] || { ad: id };
      avatarCiz(kisi.avatar, x + 36, yy, 22, kisi.ad);
      ctx.font = `900 20px ${FONT}`;
      yaziKenarli(['🥇', '🥈', '🥉'][i], x + 52, yy + 16, 18, '#fff', 'center', 900, 0);
      yaziKenarli(kirp(kisi.ad, 120, 22), x + 66, yy, 22, '#fff', 'left', 800, 5);
      yaziKenarli(`${isaret}${puan}`, x + w - 12, yy, 26, renk, 'right', 900, 6);
      yy += 58;
    });
  };
  satir(geri, '#ff6b6b', '-');
  yaziKenarli('💚 YARDIMCILAR', x + w / 2, yy + 2, 26, '#7dffa5', 'center', 900, 6);
  yy += 52;
  satir(yardim, '#43e97b', '+');
}
function akisCiz() {
  // sağ alt: son olaylar (TikTok sağ butonlarının solunda kalacak şekilde)
  const simdi = performance.now();
  const x = W - 14 - 262, w = 262;
  let y = H * 0.5;
  akis.forEach((a, i) => {
    const yas = (simdi - a.zaman) / 1000;
    if (yas > 25) return;
    const alfa = Math.min(1, (25 - yas) / 3);
    ctx.globalAlpha = alfa * (1 - i * 0.12);
    panel(x, y, w, 64, 'rgba(0,0,0,0.5)');
    avatarCiz(a.kisi?.avatar, x + 34, y + 32, 22, a.kisi?.takmaAd || a.kisi?.ad || '?');
    yaziKenarli(kirp(a.kisi?.takmaAd || a.kisi?.ad || 'İzleyici', 110, 20), x + 64, y + 20, 20, '#fff', 'left', 800, 4);
    yaziKenarli(kirp(a.metin, 130, 18), x + 64, y + 45, 18, '#ddd', 'left', 700, 4);
    if (a.efekt) yaziKenarli(a.efekt, x + w - 10, y + 32, 26, a.renk, 'right', 900, 6);
    y += 72;
  });
  ctx.globalAlpha = 1;
}
function uyarilariCiz(zaman, dt) {
  if (!uyarilar.length) return;
  const u = uyarilar[0];
  const hiz = Math.min(4, 1 + (uyarilar.length - 1) * 0.6);
  u.t += dt * hiz;
  if (u.t >= u.sure) { uyarilar.shift(); return; }
  const giris = Math.min(1, u.t / 0.25), cikis = Math.min(1, (u.sure - u.t) / 0.3);
  const ol = 0.6 + 0.4 * easeOutBack(giris);
  const w = 720, h = u.buyuk ? 190 : 160;
  const cx = W / 2, cy = UST + 600;
  ctx.save();
  ctx.globalAlpha = Math.min(giris, cikis);
  ctx.translate(cx, cy); ctx.scale(ol, ol);
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, 'rgba(20,10,40,0.92)'); g.addColorStop(1, 'rgba(40,10,60,0.92)');
  ctx.fillStyle = g; yuvarlak(-w / 2, -h / 2, w, h, 30); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = u.renk; ctx.stroke();
  if (u.buyuk) { ctx.shadowColor = u.renk; ctx.shadowBlur = 30 + Math.sin(zaman * 10) * 10; ctx.stroke(); ctx.shadowBlur = 0; }
  avatarCiz(u.kisi?.avatar, -w / 2 + 85, 0, 56, u.kisi?.takmaAd || u.kisi?.ad || '?');
  const ad = kirp(u.kisi?.takmaAd || u.kisi?.ad || 'İzleyici', 380, 38);
  yaziKenarli(ad, -w / 2 + 160, -h / 2 + 44, 38, '#fff', 'left', 900, 7);
  yaziKenarli(kirp(`${u.hediyeAd} x${u.adet} gönderdi`, 380, 28), -w / 2 + 160, -h / 2 + 88, 28, '#ddd', 'left', 800, 5);
  yaziKenarli(u.efekt, -w / 2 + 160, h / 2 - 38, u.buyuk ? 48 : 40, u.renk, 'left', 900, 8);
  const img = resimAl(u.resim);
  if (img) ctx.drawImage(img, w / 2 - 140, -60, 120, 120);
  else { ctx.font = `100px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(u.emoji, w / 2 - 80, 4); }
  ctx.restore();
}
function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

function kazanmaCiz(zaman) {
  if (durum !== 'kazandi') return;
  const gecen = (performance.now() - kazanmaZamani) / 1000;
  const kalan = Math.max(0, Math.ceil((CFG.oyun.kazanmaSonrasiSn || 12) - gecen));
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H);
  const ol = 1 + Math.sin(zaman * 4) * 0.05;
  ctx.save(); ctx.translate(W / 2, H * 0.42); ctx.scale(ol, ol);
  yaziKenarli('🏆 ZİRVEYE ULAŞILDI! 🏆', 0, 0, 70, '#ffd23f', 'center', 900, 12);
  ctx.restore();
  yaziKenarli(`Süre: ${sureYaz(S.sonSure || 0)}`, W / 2, H * 0.42 + 100, 50, '#fff');
  yaziKenarli(`Yeni tur ${kalan} sn içinde...`, W / 2, H * 0.42 + 170, 38, '#cfe8ff');
  if (Math.random() < 0.15) konfeti(6);
  if (gecen >= (CFG.oyun.kazanmaSonrasiSn || 12)) turuSifirla(true);
}

function hizCizgileri() {
  if (!aktif || (aktif.tip !== 'dus' && aktif.tip !== 'basa' && aktif.tip !== 'ucus')) return;
  const fark = Math.abs(aktif.hedef - aktif.bas);
  if (fark < 6) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4;
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * W, y = Math.random() * H, l = 80 + Math.random() * 200;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + (aktif.tip === 'ucus' ? l : -l)); ctx.stroke();
  }
}

// ------------------------------------------------------------ ana döngü
let onceki = performance.now();
function dongu(simdi) {
  const dt = Math.min(0.05, (simdi - onceki) / 1000);
  onceki = simdi;
  const zaman = simdi / 1000;

  // otomatik tırmanma
  if (S.otomatik && durum === 'oyun' && !aktif && !kuyruk.length && !dondu() &&
      simdi - sonOtomatik > (CFG.oyun.otomatikAralikSn || 1) * 1000) {
    sonOtomatik = simdi; zipla();
  }
  aksiyonGuncelle(dt);

  // kamera
  const hedef = kameraHedef();
  if (aktif && aktif.tip !== 'hop') kamY += (hedef - kamY) * Math.min(1, dt * 14);
  else kamY += (hedef - kamY) * Math.min(1, dt * 6);

  ctx.save();
  if (sarsinti > 0.5) {
    ctx.translate((Math.random() - 0.5) * sarsinti, (Math.random() - 0.5) * sarsinti);
    sarsinti *= 0.9;
  }
  arkaPlan(zaman);
  zeminCiz();
  bloklariCiz(zaman);
  hizCizgileri();
  karakterCiz(zaman);
  efektleriCiz(dt);
  ctx.restore();

  if (flas > 0) {
    ctx.globalAlpha = flas * 0.5; ctx.fillStyle = flasRenk; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    flas = Math.max(0, flas - dt * 1.5);
  }
  hudCiz(zaman, dt);
  kazanmaCiz(zaman);
  requestAnimationFrame(dongu);
}

// ------------------------------------------------------------ giriş
const TEST_KISILER = ['ayse_42', 'mehmet.k', 'zeynepp', 'trollkral', 'ali_veli', 'canan'];
function testKisi() {
  const ad = TEST_KISILER[Math.floor(Math.random() * TEST_KISILER.length)];
  return { id: ad, ad, takmaAd: ad, avatar: '' };
}
let rBasili = 0;
addEventListener('keydown', (e) => {
  ses();
  if (e.repeat && e.code !== 'KeyR') return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); zipla(); }
  else if (e.code === 'KeyA') { S.otomatik = !S.otomatik; kaydet(); }
  else if (e.code === 'KeyM') { sesAcik = !sesAcik; }
  else if (e.code === 'KeyL') olay({ type: 'begeni', kullanici: testKisi(), adet: CFG.begeni?.her || 100 });
  else if (e.code === 'KeyR') { if (!rBasili) rBasili = performance.now(); else if (performance.now() - rBasili > 2000) { rBasili = 0; turuSifirla(false); } }
  else if (/^Digit[1-9]$/.test(e.code)) {
    const k = (CFG.hediyeler || [])[Number(e.code.slice(5)) - 1];
    if (k) olay({ type: 'hediye', kullanici: testKisi(), hediye: { ad: k.ad, id: k.id || 0, coin: 1 }, adet: 1 });
  }
});
addEventListener('keyup', (e) => { if (e.code === 'KeyR') rBasili = 0; });
cv.addEventListener('pointerdown', () => zipla());

// ------------------------------------------------------------ sunucu bağlantısı
function wsBaglan() {
  if (location.protocol === 'file:' && !PARAM.get('ws')) return;
  const url = PARAM.get('ws') || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
  let ws;
  try { ws = new WebSocket(url); } catch { setTimeout(wsBaglan, 3000); return; }
  ws.onopen = () => { baglanti.ws = true; };
  ws.onmessage = (ev) => { try { olay(JSON.parse(ev.data)); } catch (e) { console.error(e); } };
  ws.onclose = () => { baglanti.ws = false; setTimeout(wsBaglan, 2000); };
}

async function basla() {
  try {
    if (location.protocol !== 'file:') {
      const r = await fetch('/config', { cache: 'no-store' });
      if (r.ok) CFG = await r.json();
    }
  } catch {}
  CFG.oyun = Object.assign({}, VARSAYILAN.oyun, CFG.oyun || {});
  N = Math.max(10, Math.min(5000, Number(CFG.blokSayisi) || 500));
  if (S.pos > N) S.pos = N;
  bloklariOlustur(S.tur);
  karakteriYerlestir();
  if (S.pos >= N) turuSifirla(true);
  wsBaglan();
  setInterval(kaydet, 3000);
  requestAnimationFrame(dongu);
}
basla();

// konsoldan test için
window.oyun = { olay, zipla, komut, durum: () => S };
