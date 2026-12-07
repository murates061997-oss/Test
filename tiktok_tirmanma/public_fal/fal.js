// 🔮 Falcı Bacı — canlı fal odası. TikTok'tan hediye gönderenler sıraya girer (en çok coin gönderen önce),
// falcı sırayla her birinin kahve falına bakar ve sesli okur (~30 sn).
// Varsayılan: fotoğraftan canlandırılmış oda (foto.js). ?mod=3d ile kodla kurulmuş 3D oda (sahne3d.js).
import { falUret, adTemizle, cinsiyetTahmin, BEKLEME_SOZLERI, FAL_TURLERI, turBul, hediyedenTur } from './fallar.js';
import { FalMuzigi } from './muzik.js';

const PARAM = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);

// ---------------------------------------------------------------- sahne kurulumu
const W = 1080, H = 1920;
const sahneDiv = $('#sahne');
function olcekle() {
  const o = Math.min(innerWidth / W, innerHeight / H);
  sahneDiv.style.transform = `translate(-50%, -50%) scale(${o})`;
  sahneDiv.style.transformOrigin = '50% 50%';
}
addEventListener('resize', olcekle); olcekle();

const sahneKatmani = PARAM.get('mod') === '3d'
  ? await (await import('./sahne3d.js')).sahne3dKur(sahneDiv, PARAM)
  : await (await import('./foto.js')).fotoSahneKur(sahneDiv, { resim: PARAM.get('resim') || undefined });
const oda = { simgeGoster: (e) => sahneKatmani.simgeGoster(e) };

// ---------------------------------------------------------------- ses: müzik + seslendirme
const muzik = new FalMuzigi();
if (PARAM.get('muzik') === '0') muzik.acik = false;

let sesler = [];
let secilenSes = null;
function sesSec() {
  sesler = speechSynthesis.getVoices();
  const tr = sesler.filter((v) => /^tr/i.test(v.lang));
  secilenSes =
    tr.find((v) => /emel/i.test(v.name)) ||                       // Edge: Microsoft Emel Online (Natural) - kadın
    tr.find((v) => /(female|kadın|seda|filiz|yelda|google)/i.test(v.name)) ||
    tr.find((v) => !/(tolga|ahmet|male)/i.test(v.name)) ||
    tr[0] || null;
  uyari(secilenSes ? '' : (sesler.length ? '⚠ Türkçe ses bulunamadı (Edge ile açın)' : ''));
  if (secilenSes) console.log('Seslendirme:', secilenSes.name);
  sesBilgisiGonder();
}
var sunucu = null;
const EKRAN_ID = Math.random().toString(36).slice(2, 8);
function sesBilgisiGonder() {
  if (sunucu?.readyState !== 1) return;
  sunucu.send(JSON.stringify({ type: 'sesBilgisi', ekranId: EKRAN_ID, cihaz: matchMedia('(pointer: coarse)').matches ? 'Telefon' : 'Bilgisayar',
    basladi: typeof basladi !== 'undefined' && basladi,
    secilen: (typeof sunucuSesi !== 'undefined' && sunucuSesi) ? 'Emel (sunucu sesi)' : (secilenSes?.name || ''), turkce: sesler.filter((v) => /^tr/i.test(v.lang)).map((v) => v.name) }));
}
if ('speechSynthesis' in window) { sesSec(); speechSynthesis.onvoiceschanged = sesSec; }

let konusuyor = false;
let nabiz = 0;
let iptalSayaci = 0;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// --- Sunucu sesi (Emel): sunucu mp3 üretir, sayfa WebAudio ile çalar. Hem telefonda hem bilgisayarda aynı kadın sesi,
// ekran paylaşımı da bu sesi yakalar. Sunucu ses üretemezse (internet yok) tarayıcının kendi sesine düşer.
// ?ses=tarayici -> her zaman tarayıcı sesi, ?ses=0 -> sessiz (sadece alt yazı)
const SES_MODU = PARAM.get('ses') || 'sunucu';
var sunucuSesi = false;
const sesTampon = new Map(); // metin -> Promise<ArrayBuffer|null>
function sesHazirla(metin) {
  if (SES_MODU !== 'sunucu') return Promise.resolve(null);
  let p = sesTampon.get(metin);
  if (!p) {
    p = (async () => {
      const ctrl = new AbortController(); const zt = setTimeout(() => ctrl.abort(), 15000);
      try {
        const r = await fetch('/tts?m=' + encodeURIComponent(metin), { signal: ctrl.signal });
        if (!r.ok) return null;
        const ab = await r.arrayBuffer();
        if (!sunucuSesi) { sunucuSesi = true; sesBilgisiGonder(); }
        return ab;
      } catch { return null; } finally { clearTimeout(zt); }
    })();
    p.then((x) => { if (!x) sesTampon.delete(metin); });
    sesTampon.set(metin, p);
    if (sesTampon.size > 80) sesTampon.delete(sesTampon.keys().next().value);
  }
  return p;
}
let calanKaynak = null;
async function sesCal(ab) {
  const ctx = muzik.ctx;
  if (ctx.state === 'suspended') await ctx.resume();
  const tampon = await ctx.decodeAudioData(ab.slice(0));
  return new Promise((bitir) => {
    const kaynak = ctx.createBufferSource(); kaynak.buffer = tampon;
    const analiz = ctx.createAnalyser(); analiz.fftSize = 512;
    const kazanc = ctx.createGain(); kazanc.gain.value = 1.0;
    kaynak.connect(kazanc); kazanc.connect(analiz); analiz.connect(ctx.destination);
    const veri = new Float32Array(analiz.fftSize);
    // ağız hareketi: sesin şiddetine göre
    const olcer = setInterval(() => {
      analiz.getFloatTimeDomainData(veri);
      let t = 0; for (let i = 0; i < veri.length; i++) t += veri[i] * veri[i];
      const rms = Math.sqrt(t / veri.length);
      konusuyor = rms > 0.015; if (konusuyor) nabiz = Math.min(1, rms * 7);
    }, 50);
    calanKaynak = kaynak;
    muzik.konusma(true);
    let bitti = false;
    const son = () => { if (bitti) return; bitti = true; clearInterval(olcer); calanKaynak = null; konusuyor = false; muzik.konusma(false); bitir(); };
    kaynak.onended = son;
    setTimeout(son, (tampon.duration + 2) * 1000);
    kaynak.start();
  });
}
async function soyle(metin) {
  if (SES_MODU === 'sunucu' && muzik.ctx) {
    const ab = await sesHazirla(metin);
    if (ab) { try { return await sesCal(ab); } catch (e) { console.warn('Ses çalınamadı:', e); } }
  }
  return tarayiciSoyle(metin);
}

function tarayiciSoyle(metin) {
  return new Promise((bitir) => {
    const kelime = metin.split(/\s+/).length;
    let bitti = false;
    const son = () => { if (bitti) return; bitti = true; konusuyor = false; muzik.konusma(false); bitir(); };
    if (!('speechSynthesis' in window) || SES_MODU === '0') {
      // ses yoksa sadece alt yazı + ağız hareketi
      konusuyor = true; muzik.konusma(true);
      setTimeout(son, 600 + kelime * 420);
      return;
    }
    const u = new SpeechSynthesisUtterance(metin);
    // Türkçe ses listede görünmese de (bazı telefonlar listeyi geç/eksik verir) tr-TR ile okut
    if (secilenSes) u.voice = secilenSes;
    u.lang = secilenSes?.lang?.replace('_', '-') || 'tr-TR';
    u.rate = Number(PARAM.get('hiz') || 0.96); u.pitch = 1.0; u.volume = 1;
    u.onstart = () => { konusuyor = true; muzik.konusma(true); };
    u.onboundary = () => { nabiz = 1; };
    u.onend = son; u.onerror = son;
    speechSynthesis.speak(u);
    // ses motoru takılırsa bekleyip geç
    setTimeout(() => { if (!bitti) { speechSynthesis.cancel(); son(); } }, (kelime * 0.75 + 6) * 1000);
  });
}
function sustur() { iptalSayaci++; try { speechSynthesis.cancel(); } catch {} try { calanKaynak?.stop(); } catch {} konusuyor = false; muzik.konusma(false); }

// ---------------------------------------------------------------- sıra (en çok hediye gönderen önce)
const KAYIT = 'falci_baci_sira';
const sira = new Map();
let bakilanSayisi = 0;
try {
  const k = JSON.parse(localStorage.getItem(KAYIT) || '{}');
  for (const x of k.sira || []) sira.set(x.kullanici.id, x);
  bakilanSayisi = k.bakilan || 0;
} catch {}
function kaydet() { localStorage.setItem(KAYIT, JSON.stringify({ sira: [...sira.values()], bakilan: bakilanSayisi })); }
function sirali() { return [...sira.values()].sort((a, b) => b.coin - a.coin || a.zaman - b.zaman); }

const kacis = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VARSAYILAN_AVATAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#6a2a7a"/><circle cx="32" cy="24" r="12" fill="#e8b64c"/><path d="M10 60c4-14 14-20 22-20s18 6 22 20" fill="#e8b64c"/></svg>');
const avatarHtml = (k) => `<img class="av" src="${kacis(k.avatar || VARSAYILAN_AVATAR)}" onerror="this.src='${VARSAYILAN_AVATAR}'" alt="">`;

// kişinin falının türü: panelden seçildiyse o, yoksa gönderdiği en büyük hediyeye göre
function falTuru(x) { return x.tur ? turBul(x.tur) : hediyedenTur(x.enBuyuk || x.coin || 1); }

// sol üst: hangi hediye hangi falı açar
function menuCiz(aktifTur) {
  $('#menu').innerHTML = '<h4 class="altin">✨ FAL ÇEŞİTLERİ</h4>' + FAL_TURLERI.map((t) =>
    `<div class="tur ${aktifTur === t.id ? 'aktif' : ''}"><span class="ts">${t.simge}</span><span class="ta">${t.ad}</span><span class="th">${t.hediyeSimge} ${t.minCoin}+💎</span></div>`).join('');
}

// kontrol paneline durum gönder
function durumYayinla() {
  if (sunucu?.readyState !== 1) return;
  sunucu.send(JSON.stringify({ type: 'falDurum',
    aktif: aktif ? { ad: aktif.kullanici.takmaAd || aktif.kullanici.ad, tur: falTuru(aktif).ad } : null,
    sira: sirali().map((x) => ({ ad: x.kullanici.takmaAd || x.kullanici.ad, coin: x.coin, tur: falTuru(x).ad })),
    bakilan: bakilanSayisi }));
}

function siraCiz() {
  const liste = sirali();
  const el = $('#siraListe');
  if (!liste.length) {
    el.innerHTML = '<div class="bos">Sırada kimse yok.<br>🎁 Hediye gönder,<br>falın hemen bakılsın!</div>';
  } else {
    el.innerHTML = liste.slice(0, 4).map((x, i) => `
      <div class="kisi ${i === 0 ? 'ilk' : ''}">
        <div class="no">${i + 1}</div>${avatarHtml(x.kullanici)}
        <div class="bilgi"><div class="ad">${kacis(x.kullanici.takmaAd || x.kullanici.ad)}</div><div class="coin">💎 ${x.coin} · ${falTuru(x).simge}</div></div>
      </div>`).join('') + (liste.length > 4 ? `<div class="fazla">+${liste.length - 4} kişi daha</div>` : '');
  }
  $('#sayac').textContent = `🔮 Bakılan fal: ${bakilanSayisi}`;
  durumYayinla();
}

function bildirim(html) {
  const d = document.createElement('div'); d.className = 'bildirim'; d.innerHTML = html;
  $('#bildirimler').prepend(d);
  setTimeout(() => d.remove(), 5200);
  while ($('#bildirimler').children.length > 4) $('#bildirimler').lastChild.remove();
}

function hediyeGeldi(m) {
  const k = m.kullanici || {};
  if (!k.id) return;
  const birim = Math.max(1, Number(m.hediye?.coin) || 1);
  const coin = birim * Math.max(1, Number(m.adet) || 1);
  let x = sira.get(k.id);
  if (!x) { x = { kullanici: k, coin: 0, enBuyuk: 0, zaman: Date.now() }; sira.set(k.id, x); }
  x.coin += coin; x.kullanici = k;
  x.enBuyuk = Math.max(x.enBuyuk || 0, birim);
  if (m.falTuru && FAL_TURLERI.some((t) => t.id === m.falTuru)) x.tur = m.falTuru;
  kaydet(); siraCiz();
  const sirasi = sirali().findIndex((s) => s.kullanici.id === k.id) + 1;
  bildirim(`${avatarHtml(k)}<div><b>${kacis(k.takmaAd || k.ad)}</b> ${m.adet > 1 ? m.adet + '× ' : ''}${kacis(m.hediye?.ad || 'hediye')} gönderdi<br>${falTuru(x).simge} ${falTuru(x).ad} · sırası: <b>${sirasi}.</b></div>`);
  sesKutu('hediye');
}

// küçük "çın" sesi (hediye gelince)
function sesKutu() {
  const ctx = muzik.ctx; if (!ctx || !muzik.acik) return;
  [1318, 1760, 2093].forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = ctx.createGain(); const t = ctx.currentTime + i * 0.07;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.85);
  });
}

// ---------------------------------------------------------------- fal okuma akışı
let aktif = null;   // şu an falına bakılan kişi
let okuyor = false;
let sonKonusma = performance.now();

function altyazi(metin) {
  const a = $('#altyazi');
  if (!metin) { a.classList.remove('acik'); return; }
  a.textContent = metin; a.classList.add('acik');
}

async function falBak(x) {
  const benim = ++iptalSayaci;
  aktif = x; okuyor = true;
  const k = x.kullanici;
  const ad = adTemizle(k.takmaAd, k.ad);
  const cins = k.cinsiyet === 'k' || k.cinsiyet === 'e' ? k.cinsiyet : cinsiyetTahmin(ad, k.takmaAd);
  const tur = falTuru(x);
  const fal = falUret(ad, cins, tur.id);
  console.log(`🔮 ${tur.ad}: ${k.takmaAd} (@${k.ad}) -> ad "${ad}", cinsiyet ${cins}`);
  menuCiz(tur.id); durumYayinla();
  fal.cumleler.forEach(sesHazirla); // sesleri önceden hazırla, cümleler arasında boşluk olmasın

  const simdi = $('#simdi');
  simdi.querySelector('.yazi').textContent = `${tur.simge} ${tur.ad} bakılıyor`;
  simdi.querySelector('img').src = k.avatar || VARSAYILAN_AVATAR;
  simdi.querySelector('img').onerror = function () { this.src = VARSAYILAN_AVATAR; };
  simdi.querySelector('.ad').textContent = k.takmaAd || k.ad;
  simdi.classList.add('acik');
  const il = $('#ilerleme');
  il.innerHTML = fal.cumleler.map(() => '<i></i>').join(''); il.classList.add('acik');
  $('#altBaslik').textContent = '☕ Fincanı açıyorum...';
  await bekle(1600);

  for (let i = 0; i < fal.cumleler.length; i++) {
    if (benim !== iptalSayaci) break;
    if (i === 1) oda.simgeGoster(fal.simge);
    altyazi(fal.cumleler[i]);
    await soyle(fal.cumleler[i]);
    il.children[i]?.classList.add('tamam');
    if (benim !== iptalSayaci) break;
    await bekle(380);
  }
  if (benim === iptalSayaci) {
    bakilanSayisi++; kaydet();
    await bekle(1200);
  }
  altyazi(''); oda.simgeGoster(null);
  simdi.classList.remove('acik'); il.classList.remove('acik');
  $('#altBaslik').textContent = 'Hediye gönder, falına bakayım!';
  aktif = null; okuyor = false; sonKonusma = performance.now();
  menuCiz(null); siraCiz();
}

async function bekleKonusmasi() {
  const benim = iptalSayaci;
  const soz = BEKLEME_SOZLERI[Math.floor(Math.random() * BEKLEME_SOZLERI.length)];
  altyazi(soz);
  await soyle(soz);
  if (benim === iptalSayaci && !okuyor) altyazi('');
  sonKonusma = performance.now();
}

let bekleKonusuyor = false;
async function dongu() {
  if (!basladi) return;
  if (!okuyor && !bekleKonusuyor) {
    const ilk = sirali()[0];
    if (ilk) {
      sira.delete(ilk.kullanici.id); kaydet(); siraCiz();
      falBak(ilk);
    } else if (performance.now() - sonKonusma > 50000) {
      bekleKonusuyor = true;
      bekleKonusmasi().finally(() => { bekleKonusuyor = false; });
    }
  }
}
setInterval(dongu, 500);

// ---------------------------------------------------------------- başlatma (ses izni)
var basladi = false;
function basla() {
  if (basladi) return;
  basladi = true;
  setTimeout(sesBilgisiGonder, 300);
  $('#basla').classList.remove('acik');
  telefonHazirla();
  muzik.baslat();
  sonKonusma = performance.now() - 44000; // birkaç saniye sonra ilk selamlama
}
// Telefon: iPhone'da sessiz moddayken de ses çıksın, ekran kararmasın, Android'de tam ekran olsun
const telefonMu = matchMedia('(pointer: coarse)').matches;
let ekranKilidi = null;
async function ekranAcikTut() {
  try { if ('wakeLock' in navigator && !ekranKilidi) { ekranKilidi = await navigator.wakeLock.request('screen'); ekranKilidi.onrelease = () => { ekranKilidi = null; }; } } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && basladi) ekranAcikTut(); });
function telefonHazirla() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  // iOS: sessiz bir ses dosyasını döngüde çalmak, sessiz düğmesi açıkken de web seslerinin duyulmasını sağlar
  try {
    const sr = 8000, n = sr / 2, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const yaz = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    yaz(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); yaz(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    yaz(36, 'data'); v.setUint32(40, n * 2, true);
    const a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); a.loop = true; a.volume = 0.01; a.play().catch(() => {});
  } catch {}
  // seslendirmeyi kullanıcı dokunuşu içinde bir kez "uyandır" (iOS/Android bunu istiyor)
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch {}
  ekranAcikTut();
  if (telefonMu && document.documentElement.requestFullscreen && !document.fullscreenElement) {
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  }
}
function baslamayiDene() {
  // Edge --autoplay-policy=no-user-gesture-required ile açıldıysa tıklamadan başlar
  const AC = window.AudioContext || window.webkitAudioContext;
  let izin = false;
  try { const c = new AC(); izin = c.state === 'running'; c.close(); } catch {}
  if (izin || navigator.userActivation?.hasBeenActive) basla();
  else $('#basla').classList.add('acik');
}
addEventListener('pointerdown', basla, { capture: true });

// ---------------------------------------------------------------- klavye (test / kontrol)
const TEST_ISIMLER = [['Ayşe 🌸', 'ayse.k'], ['Mehmet', 'mehmet_34'], ['Zeynep✨', 'zeyno'], ['Burak', 'burak.06'], ['🦋 Elif', 'elif.x'], ['kral_44', 'kral44'], ['Selin', 'selinn'], ['Emre', 'emre.tr']];
const TEST_HEDIYE = [['Rose', 1], ['Finger Heart', 5], ['Doughnut', 30], ['Galaxy', 1000]];
function testHediye(i) {
  const [takmaAd, ad] = TEST_ISIMLER[Math.floor(Math.random() * TEST_ISIMLER.length)];
  const [hAd, coin] = TEST_HEDIYE[i];
  hediyeGeldi({ kullanici: { id: 'test-' + ad, ad, takmaAd, avatar: '' }, hediye: { ad: hAd, coin }, adet: 1 + Math.floor(Math.random() * 3) });
}
addEventListener('keydown', (e) => {
  basla();
  if (e.key >= '1' && e.key <= '4') testHediye(Number(e.key) - 1);
  else if (e.key === 'm' || e.key === 'M') uyari(muzik.sesAcKapa() ? '🎵 Müzik açık' : '🔇 Müzik kapalı', 1500);
  else if (e.key === 's' || e.key === 'S') { if (okuyor) sustur(); }
  else if (e.key === 'c' || e.key === 'C') { sira.clear(); kaydet(); siraCiz(); uyari('Sıra temizlendi', 1500); }
});

var uyariZaman = null;
function uyari(metin, sure) {
  const u = $('#uyari');
  u.textContent = metin; u.style.display = metin ? 'block' : 'none';
  clearTimeout(uyariZaman);
  if (sure) uyariZaman = setTimeout(() => { u.style.display = 'none'; }, sure);
}

// ---------------------------------------------------------------- sunucu bağlantısı
function baglan() {
  const ws = sunucu = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => { sesBilgisiGonder(); durumYayinla(); };
  ws.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.type === 'hediye') hediyeGeldi(m);
    else if (m.type === 'durum') {
      $('#durum').className = m.tiktok === 'bagli' ? 'bagli' : '';
      $('#durum span').textContent = m.tiktok === 'bagli' ? `@${m.kullanici}` : (m.mesaj || 'Bağlanıyor...');
    } else if (m.type === 'komut' && m.komut === 'durumIste') durumYayinla();
    else if (m.type === 'komut' && m.komut === 'gec' && okuyor) sustur();
    else if (m.type === 'komut' && m.komut === 'sifirla') { // sıra ve sayaç sıfırlanır (test kayıtlarını silmek için)
      if (okuyor) sustur();
      sira.clear(); bakilanSayisi = 0; kaydet(); siraCiz();
    }
  };
  ws.onclose = () => setTimeout(baglan, 2000);
}
if (location.protocol.startsWith('http')) baglan();

// ---------------------------------------------------------------- çizim döngüsü
const FPS = sahneKatmani.fps || 30;
let birikim = 0, onceki = performance.now(), gecen = 0;
function kare(simdi) {
  requestAnimationFrame(kare);
  const dt = Math.min(0.1, ((simdi ?? performance.now()) - onceki) / 1000); onceki = simdi ?? performance.now();
  birikim += dt;
  if (birikim < 1 / FPS - 0.002) return;
  const adim = Math.min(0.1, birikim); birikim = 0; gecen += adim;
  nabiz = Math.max(0, nabiz - adim * 4);
  sahneKatmani.kare(gecen, adim, { okuyor, konusuyor, nabiz });
}

menuCiz(null);
siraCiz();
baslamayiDene();
kare();
window.fal = { hediyeGeldi, testHediye, sira, durum: () => ({ okuyor, konusuyor, aktif, ses: secilenSes?.name }) };
