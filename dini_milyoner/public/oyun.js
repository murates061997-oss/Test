// DİNİ MİLYONER — TikTok canlı yayın yarışması
// Klavye: A-D / 1-4 şık seç, Enter kilitle, Esc vazgeç, R tekrar oku, N / Space sonraki soru
//         T takip iste, L beğeni iste, H hediye iste, G hediye bildirimi dene, O otomatik mod aç/kapat
import { SORULAR } from './sorular.js';

const $ = (s) => document.querySelector(s);
const PARAM = new URLSearchParams(location.search);
if (PARAM.get('temiz') === '1') document.getElementById('sahne').classList.add('temiz'); // yayında alt düğmeleri gizle

// ------------------------------------------------------------ ekrana sığdır (dikey 1080x1920)
const sahne = $('#sahne');
function sigdir() {
  const o = Math.min(innerWidth / 1080, innerHeight / 1920);
  sahne.style.transform = `translate(-50%, -50%) scale(${o})`;
  sahne.style.transformOrigin = '50% 50%';
}
addEventListener('resize', sigdir); sigdir();

// ------------------------------------------------------------ ödül merdiveni
const ODULLER = [1000, 2000, 3000, 5000, 7500, 15000, 30000, 60000, 125000, 250000, 500000, 1000000]; // 12 aşama
const BARAJ = [1, 6]; // 2. ve 7. soru
const tl = (n) => n.toLocaleString('tr-TR') + ' ₺';
const tlSoz = (n) => n === 1000000 ? 'bir milyon lira' : n.toLocaleString('tr-TR') + ' lira';
const HARF = ['A', 'B', 'C', 'D'];

// ------------------------------------------------------------ hediye ayarları (sunucudaki config.json'dan gelir)
const AYAR = {
  kullanici: '',
  hediyeOyDegeri: 5,
  salavatHediye: 10, // 1 jeton = 10 salavat (config.json -> salavatHediye)
  hediyeler: {
    A: { ad: 'Gül', emoji: '🌹', jeton: 1 },
    B: { ad: 'TikTok', emoji: '🎵', jeton: 1 },
    C: { ad: 'Dondurma', emoji: '🍦', jeton: 1 },
    D: { ad: 'Parmak Kalp', emoji: '💗', jeton: 5 },
  },
};
const hediyeIkon = (h, sinif = '') => (h?.resim ? `<img class="${sinif}" src="${h.resim}" referrerpolicy="no-referrer" alt="">` : (h?.emoji || '🎁'));
function hediyeKartlariCiz() {
  // şıklar 2x2: A sol üst, B sağ üst, C sol alt, D sağ alt — hediyeler aynı köşelerde
  const poz = [{ l: 24, t: 622, y: 'sol' }, { l: 888, t: 622, y: 'sag' }, { l: 24, t: 762, y: 'sol' }, { l: 888, t: 762, y: 'sag' }];
  if ($('#hediyeKartlari')) $('#hediyeKartlari').innerHTML = HARF.map((h, i) => {
    const g = AYAR.hediyeler[h] || {};
    return `<div class="hk ${poz[i].y}" id="hk${h}" style="left:${poz[i].l}px;top:${poz[i].t}px">
      <div class="h">${h}</div><div class="say"></div>
      <div class="ikon">${hediyeIkon(g)}</div><div class="ad">${kacis(g.ad || 'Hediye')}</div>
      <div class="jt">${g.jeton ? g.jeton + ' jeton' : ''} = +${AYAR.hediyeOyDegeri} oy</div></div>`;
  }).join('');
  $('#girisHediye').innerHTML = `🤲 Yorumlara <b>salavat</b> yaz · 🎁 Hediyeler salavatı artırır (🌹 = <b>+${salavatDegeri(AYAR.hediyeler.A)}</b>)`;
  hediyeSayaclari();
}
function hediyeSayaclari() {
  HARF.forEach((h, i) => {
    const el = document.querySelector(`#hk${h} .say`); if (!el) return; // köşe hediye kartları kaldırıldı
    const n = O.hediyeOy[i] / (AYAR.hediyeOyDegeri || 1);
    el.textContent = '×' + Math.round(n); el.classList.toggle('var', n > 0);
    $('#hk' + h).classList.toggle('pasif', O.silinen.has(i) || O.elenen.has(i));
  });
}

// ------------------------------------------------------------ soru havuzu
// Her aşamanın kendi 50 sorusu var. Sorulan soru sunucudaki kullanilan.json'a yazılır; o aşamanın
// 50 sorusunun hepsi sorulmadan aynı soru tekrar gelmez (sunucu kapansa, sayfa yenilense bile).
const KULLANILAN = 'milyoner_kullanilan2';
let kullanilan = new Set(JSON.parse(localStorage.getItem(KULLANILAN) || '[]'));
const kullanilanYerel = () => localStorage.setItem(KULLANILAN, JSON.stringify([...kullanilan]));
function kullanilanSunucu(govde) {
  fetch('/kullanilan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) }).catch(() => {});
}
async function kullanilanYukle() {
  try {
    const liste = await (await fetch('/kullanilan', { cache: 'no-store' })).json();
    if (Array.isArray(liste)) { kullanilan = new Set(liste); kullanilanYerel(); }
  } catch { /* sunucuya ulaşılamadı: tarayıcıdaki kayıtla devam */ }
}
function soruCek(asama, haric = new Set()) {
  const havuz = SORULAR.map((q, i) => i).filter((i) => SORULAR[i].a === asama && !haric.has(i));
  let aday = havuz.filter((i) => !kullanilan.has(SORULAR[i].id));
  if (!aday.length) { // bu aşamanın 50 sorusu da soruldu: aşamayı baştan başlat
    const sil = havuz.map((i) => SORULAR[i].id);
    sil.forEach((id) => kullanilan.delete(id));
    kullanilanSunucu({ sil });
    aday = havuz;
  }
  const i = aday[Math.floor(Math.random() * aday.length)];
  kullanilan.add(SORULAR[i].id); kullanilanYerel();
  kullanilanSunucu({ ekle: SORULAR[i].id });
  return i;
}
function karistir(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const zorlukOf = (seviye) => seviye + 1; // 1. soru → 1. aşama ... 12. soru → 12. aşama

// ------------------------------------------------------------ oyun durumu
const O = {
  seviye: 0, soruNo: -1, siklar: [], dogru: 0,
  hal: 'giris',          // giris | okuyor | bekliyor | secili | kilitli | dogru | yanlis | bitti
  secim: -1, silinen: new Set(), elenen: new Set(),
  joker: { j50: false, jcift: false, jdegis: false }, ciftAktif: false,
  oylar: new Map(), // kullanıcıId -> harf index
  hediyeOy: [0, 0, 0, 0], // hediyelerden gelen ek oylar
  kullanilanBuOyun: new Set(),
};

// ------------------------------------------------------------ müzik ve efektler (tamamen bu kodla üretilir — telif yok)
let AC = null, ana = null, muzikKazanc = null, efektKazanc = null;
// müzik sesi: 0–100 (50 = varsayılan). Kontrol panelinden değiştirilir, bu tarayıcıda hatırlanır. ?muzik=0 ile kapalı başlar.
const MUZIK_TAM = 0.64; // 100'deki ses
let muzikSeviye = PARAM.get('muzik') === '0' ? 0 : Math.max(0, Math.min(100, Number(localStorage.getItem('milyoner_muzik') ?? 50)));
if (!Number.isFinite(muzikSeviye)) muzikSeviye = 50;
let MUZIK_SES = (muzikSeviye / 100) * MUZIK_TAM;
let muzikKisik = false;
function muzikSesAyarla(v) {
  muzikSeviye = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  MUZIK_SES = (muzikSeviye / 100) * MUZIK_TAM;
  localStorage.setItem('milyoner_muzik', String(muzikSeviye));
  if (AC) muzikKazanc.gain.setTargetAtTime(muzikKisik ? MUZIK_SES * 0.28 : MUZIK_SES, AC.currentTime, 0.15);
  durumGonder();
}
function sesBaslat() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  AC = new (window.AudioContext || window.webkitAudioContext)();
  ana = AC.createGain(); ana.gain.value = 1; ana.connect(AC.destination);
  const komp = AC.createDynamicsCompressor(); komp.connect(ana);
  muzikKazanc = AC.createGain(); muzikKazanc.gain.value = MUZIK_SES; muzikKazanc.connect(komp);
  efektKazanc = AC.createGain(); efektKazanc.gain.value = 0.55; efektKazanc.connect(komp);
  // yankı
  const yanki = AC.createConvolver(); const uz = AC.sampleRate * 2.2; const ir = AC.createBuffer(2, uz, AC.sampleRate);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < uz; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / uz, 3); }
  yanki.buffer = ir; const yG = AC.createGain(); yG.gain.value = 0.35; yanki.connect(yG).connect(muzikKazanc);
  muzik.yanki = yanki;
  muzikDongusu();
}
const nota = (n) => 440 * Math.pow(2, (n - 69) / 12);
// La minör gerilim akorları (Am - F - Dm - E)
const AKORLAR = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]];
const muzik = { sonraki: 0, adim: 0, mod: 'normal', yanki: null };
function ses(frek, bas, sure, { tip = 'sine', vol = 0.1, hedef = muzikKazanc, atak = 0.01, filtre = null, yanki = false } = {}) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = tip; o.frequency.value = frek;
  g.gain.setValueAtTime(0.0001, bas); g.gain.linearRampToValueAtTime(vol, bas + atak); g.gain.exponentialRampToValueAtTime(0.0001, bas + sure);
  let son = g;
  if (filtre) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtre; g.connect(f); son = f; }
  o.connect(g); son.connect(hedef); if (yanki && muzik.yanki) son.connect(muzik.yanki);
  o.start(bas); o.stop(bas + sure + 0.05);
}
function muzikDongusu() {
  const ileri = 0.25;
  const tempo = muzik.mod === 'gerilim' ? 0.2 : 0.3 - Math.min(0.06, O.seviye * 0.004); // 16'lık süresi
  while (muzik.sonraki < AC.currentTime + ileri) {
    const t = Math.max(muzik.sonraki, AC.currentTime);
    const adim = muzik.adim;
    const akor = AKORLAR[Math.floor(adim / 16) % 4];
    if (muzik.mod !== 'sessiz') {
      // pad: her ölçü başında uzun akor
      if (adim % 16 === 0) for (const n of akor) ses(nota(n), t, tempo * 17, { tip: 'sawtooth', vol: 0.035, atak: tempo * 4, filtre: muzik.mod === 'gerilim' ? 1400 : 800, yanki: true });
      // bas nabzı
      if (adim % 4 === 0) ses(nota(akor[0] - 24), t, tempo * 3, { tip: 'triangle', vol: muzik.mod === 'gerilim' ? 0.22 : 0.16, filtre: 300 });
      // arpej (zil)
      if (adim % 2 === 0) { const n = akor[(adim / 2) % 3] + 12 + (adim % 8 === 6 ? 12 : 0); ses(nota(n), t, tempo * 3, { tip: 'sine', vol: 0.045, yanki: true }); }
      // gerilimde kalp atışı
      if (muzik.mod === 'gerilim' && adim % 4 === 0) { ses(55, t, 0.18, { tip: 'sine', vol: 0.4, filtre: 200 }); ses(50, t + 0.16, 0.18, { tip: 'sine', vol: 0.3, filtre: 200 }); }
    }
    muzik.adim++; muzik.sonraki = t + tempo;
  }
  setTimeout(muzikDongusu, 60);
}
function muzikKis(kis) { muzikKisik = kis; if (!AC) return; muzikKazanc.gain.setTargetAtTime(kis ? MUZIK_SES * 0.28 : MUZIK_SES, AC.currentTime, 0.25); }
const EFEKT = {
  sec: () => { if (!AC) return; const t = AC.currentTime; ses(660, t, 0.25, { tip: 'triangle', vol: 0.25, hedef: efektKazanc }); ses(990, t + 0.08, 0.3, { tip: 'triangle', vol: 0.18, hedef: efektKazanc }); },
  kilit: () => { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 3; i++) ses(220 * (i + 1), t, 1.6, { tip: 'sawtooth', vol: 0.06, hedef: efektKazanc, filtre: 1200 }); },
  dogru: () => { if (!AC) return; const t = AC.currentTime; [72, 76, 79, 84, 88].forEach((n, i) => ses(nota(n), t + i * 0.09, 0.9, { tip: 'square', vol: 0.09, hedef: efektKazanc, filtre: 3500 })); ses(nota(48), t, 1.5, { tip: 'triangle', vol: 0.3, hedef: efektKazanc }); },
  yanlis: () => { if (!AC) return; const t = AC.currentTime; [64, 63, 62, 58].forEach((n, i) => ses(nota(n - 12), t + i * 0.28, 0.6, { tip: 'sawtooth', vol: 0.1, hedef: efektKazanc, filtre: 900 })); },
  joker: () => { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 6; i++) ses(nota(72 + i * 2), t + i * 0.05, 0.3, { tip: 'sine', vol: 0.12, hedef: efektKazanc }); },
  hediye: () => { if (!AC) return; const t = AC.currentTime; [84, 88, 91, 96].forEach((n, i) => ses(nota(n), t + i * 0.06, 0.5, { tip: 'sine', vol: 0.12, hedef: efektKazanc })); },
  popup: () => { if (!AC) return; const t = AC.currentTime; [67, 72, 76, 79, 84].forEach((n, i) => ses(nota(n), t + i * 0.07, 1.2, { tip: 'triangle', vol: 0.13, hedef: efektKazanc })); ses(nota(55), t, 1.4, { tip: 'sine', vol: 0.25, hedef: efektKazanc }); },
  destek: () => { if (!AC) return; const t = AC.currentTime; [79, 83, 86, 91, 95, 98].forEach((n, i) => ses(nota(n), t + i * 0.08, 1.4, { tip: 'sine', vol: 0.1, hedef: efektKazanc, yanki: true })); [67, 71, 74].forEach((n) => ses(nota(n), t, 1.8, { tip: 'triangle', vol: 0.08, hedef: efektKazanc })); },
  buyukZafer: () => { if (!AC) return; const t = AC.currentTime; [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((ak, i) => ak.forEach((n) => ses(nota(n), t + i * 0.45, 1.4, { tip: 'square', vol: 0.06, hedef: efektKazanc, filtre: 3000 }))); },
};

// ------------------------------------------------------------ seslendirme (yapay zekâ sesi sunucudan; olmazsa tarayıcı sesi)
const SESLENDIR = PARAM.get('ses') !== '0';
let konusmaNo = 0;
const oynatici = new Audio();
function okunus(m) {
  return m.replace(/\bHz\./g, 'Hazreti').replace(/₺/g, 'lira').replace(/"/g, '');
}
async function konus(metin) {
  if (!SESLENDIR || !metin) return;
  sus(false);
  const no = ++konusmaNo;
  muzikKis(true);
  // teşekkür anonsu okunuyorsa üst üste binmesin: bitmesini bekle (en çok 6 sn, sonra kes)
  if (tesekkurAktif) {
    await tesekkurBekle(6000);
    if (no !== konusmaNo) return;
    if (tesekkurAktif) tesekkurKes();
    muzikKis(true);
  }
  try {
    if (location.protocol === 'file:') throw new Error('sunucu yok');
    oynatici.src = '/tts?m=' + encodeURIComponent(okunus(metin));
    await new Promise((ok, hata) => {
      oynatici.onended = ok; oynatici.onerror = () => hata(new Error('tts'));
      oynatici.play().catch(hata);
    });
  } catch {
    if (no !== konusmaNo) return;
    await tarayiciSesi(okunus(metin));
  } finally {
    if (no === konusmaNo) muzikKis(false);
  }
}
function tarayiciSesi(m) {
  return new Promise((ok) => {
    if (!('speechSynthesis' in window)) return ok();
    const u = new SpeechSynthesisUtterance(m); u.lang = 'tr-TR'; u.rate = 1;
    const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith('tr')); if (v) u.voice = v;
    u.onend = ok; u.onerror = ok; speechSynthesis.speak(u);
  });
}
function sus(muzikAc = true) {
  konusmaNo++;
  try { oynatici.pause(); } catch {}
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (muzikAc) muzikKis(false);
}
// bir sonraki sorunun sesini önceden hazırla (sunucu önbelleğe alır, bekleme olmaz)
function onYukle(metin) { if (SESLENDIR && location.protocol !== 'file:') fetch('/tts?m=' + encodeURIComponent(okunus(metin))).catch(() => {}); }

// ------------------------------------------------------------ etkileşim istekleri: takip / beğeni / hediye (popup + ses)
const ISTEK = {
  takip: {
    ikon: '➕', baslik: 'TAKİP ET!',
    metin: () => `Yarışmayı kaçırmamak için${AYAR.kullanici ? ` <b>@${kacis(AYAR.kullanici)}</b>` : ''}<br>hesabını <b>takip etmeyi</b> unutma!`,
    tanecik: ['➕', '⭐', '✨', '🔔'],
    sesler: [
      'Yarışmayı kaçırmamak için takip etmeyi unutmayın!',
      'Henüz takip etmeyen kardeşlerimiz, takip butonuna basmayı unutmasın!',
      'Her gün yeni sorular için bizi takip edin!',
    ],
  },
  begeni: {
    ikon: '❤️', baslik: 'BEĞENİ GÖNDER!',
    metin: () => 'Ekrana <b>çift dokun</b>, beğeni yağdır!<br>Beğeniler yarışmayı daha çok kişiye ulaştırır.',
    tanecik: ['❤️', '💖', '💗', '💕', '🤍'],
    sesler: [
      'Ekrana dokunarak beğeni göndermeyi unutmayın! Allah razı olsun.',
      'Beğenileriniz yarışmamızı daha çok kişiye ulaştırıyor. Haydi ekrana dokunun!',
      'Beğeni yağmuru başlasın! Ekrana çift dokunun.',
    ],
  },
  hediye: {
    ikon: '🎁', baslik: 'HEDİYE GÖNDER!',
    metin: () => `<div class="hsira">${HARF.map((h) => { const g = AYAR.hediyeler[h] || {}; return `<div><div class="e">${hediyeIkon(g)}</div>${kacis(g.ad || '')}<br><b class="sv">+${salavatDegeri(g)} 🤲</b></div>`; }).join('')}</div>
      <p>Her hediye <b>salavat zincirimizi</b> büyütür!</p>
      <div class="phedef">🌹 Bugünkü gül hedefimiz: <b>${Math.min(GH.sayi, GH.hedef)} / ${GH.hedef}</b>${GH.sayi >= GH.hedef ? ' ✅' : ''}</div><div class="dua" id="popupDua"></div>`,
    tanecik: ['🎁', '🌹', '✨', '💎', '🤲'],
    rastgele: true, // her basışta 15 anonstan rastgele biri; aynı anons art arda gelmez
    sesler: [
      'Sevgili yarışmacılarımız, küçük bir gül göndererek yayınımıza destek olabilirsiniz.',
      'Yarışmamızı beğendiyseniz bir parmak kalp göndererek bize destek olabilirsiniz.',
      'Bugünkü hedefimiz sadece 5 gül. Dileyen yarışmacılarımız destek olabilir.',
      'Küçük hediyeleriniz bu güzel yarışmayı sürdürmemize yardımcı oluyor.',
      'Yayınımıza destek olmak isteyen yarışmacılarımızdan küçük bir gül bekliyoruz.',
      'Bir gül de sizden gelsin! Katılan herkesten Allah razı olsun.',
      'Yarışmamız hoşunuza gidiyorsa küçük bir hediyeyle desteğinizi gösterebilirsiniz.',
      'Hediye gönderen destekçilerimizin isimleri ekranda özel olarak gösterilmektedir.',
      'Bu güzel bilgi yarışmasına siz de küçük bir hediyeyle destek olabilirsiniz.',
      'Bakalım bugünkü gül hedefimize ulaşabilecek miyiz?',
      'Yarışmamızı daha da geliştirmemize küçük hediyelerinizle katkıda bulunabilirsiniz.',
      'Aramızda yayınımıza bir gülle destek olmak isteyen yarışmacımız var mı?',
      'Küçük bir parmak kalple yayınımıza destek olabilirsiniz. Herkese teşekkür ediyoruz.',
      'Desteğiniz bizim için çok kıymetli. Allah hepinizden razı olsun.',
      'Yarışmamıza katılmak tamamen ücretsizdir. Dileyen izleyicilerimiz küçük hediyelerle destek olabilir.',
    ],
  },
};
const istekSira = { takip: 0, begeni: 0, hediye: 0 };
const istekSon = { takip: -1, begeni: -1, hediye: -1 };
// sıradaki anons: rastgele olanlarda bir önceki anons tekrar seçilmez
function istekMetni(tur) {
  const t = ISTEK[tur];
  if (!t.rastgele) return t.sesler[istekSira[tur]++ % t.sesler.length];
  let i = Math.floor(Math.random() * t.sesler.length);
  if (t.sesler.length > 1 && i === istekSon[tur]) i = (i + 1 + Math.floor(Math.random() * (t.sesler.length - 1))) % t.sesler.length;
  istekSon[tur] = i;
  return t.sesler[i];
}
const duyuruOynatici = new Audio();
let popupZaman = null, duyuruNo = 0;
async function istek(tur) {
  const t = ISTEK[tur]; if (!t) return;
  sesBaslat();
  const sesMetni = istekMetni(tur);
  const p = $('#popup');
  p.className = tur;
  p.querySelector('.ikon').textContent = t.ikon;
  p.querySelector('h2').textContent = t.baslik;
  p.querySelector('.icerik').innerHTML = tur === 'hediye' ? t.metin() : `<p>${t.metin()}</p>`;
  const dua = $('#popupDua'); if (dua) dua.textContent = '✨ ' + sesMetni + ' ✨';
  void p.offsetWidth; p.classList.add('acik');
  EFEKT.popup(); tanecikYagdir(t.tanecik, tur === 'begeni' ? 46 : 26);
  const sure = p.querySelector('.sure');
  sure.getAnimations().forEach((a) => a.cancel());
  const enAz = 3000;
  sure.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: enAz, fill: 'forwards' });
  clearTimeout(popupZaman);
  const no = ++duyuruNo;
  const basla = performance.now();
  durumGonder({ istek: tur });
  await duyuru(sesMetni);
  if (no !== duyuruNo) return;
  const kalan = Math.max(0, enAz - (performance.now() - basla));
  popupZaman = setTimeout(() => { if (no === duyuruNo) p.classList.remove('acik'); }, kalan + 300);
}
// duyuru sesi: soru okunuyorsa durdurur, duyurudan sonra kaldığı yerden devam eder
let duyuruAktif = false, duyuruJeton = 0;
async function duyuru(metin) {
  if (!SESLENDIR) return bekle(3000);
  const jeton = ++duyuruJeton;
  duyuruAktif = true;
  try { await duyuruOku(metin); } finally { if (jeton === duyuruJeton) duyuruAktif = false; }
}
async function duyuruOku(metin) {
  if (tesekkurAktif) { await tesekkurBekle(5000); if (tesekkurAktif) tesekkurKes(); }
  const anaCaliyordu = !oynatici.paused && !oynatici.ended;
  if (anaCaliyordu) oynatici.pause();
  const tarayiciCaliyordu = 'speechSynthesis' in window && speechSynthesis.speaking;
  if (tarayiciCaliyordu) speechSynthesis.pause();
  muzikKis(true);
  try {
    if (location.protocol === 'file:') throw new Error('sunucu yok');
    duyuruOynatici.pause();
    duyuruOynatici.src = '/tts?m=' + encodeURIComponent(okunus(metin));
    await Promise.race([
      new Promise((ok, hata) => { duyuruOynatici.onended = ok; duyuruOynatici.onerror = () => hata(new Error('tts')); duyuruOynatici.play().catch(hata); }),
      bekle(15000),
    ]);
  } catch {
    if (tarayiciCaliyordu) speechSynthesis.cancel();
    await Promise.race([tarayiciSesi(okunus(metin)), bekle(12000)]);
  }
  if (anaCaliyordu) oynatici.play().catch(() => {});
  else muzikKis(false);
}
function tanecikYagdir(liste, n) {
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'); el.className = 'tanecik';
    el.textContent = liste[i % liste.length];
    el.style.fontSize = 40 + Math.random() * 50 + 'px';
    sahne.appendChild(el);
    const x = Math.random() * 1000, kay = (Math.random() - .5) * 300;
    el.animate([
      { transform: `translate(${x}px, 1950px) rotate(0deg)`, opacity: 0 },
      { opacity: 1, offset: .15 },
      { transform: `translate(${x + kay}px, ${-150 - Math.random() * 200}px) rotate(${(Math.random() - .5) * 120}deg)`, opacity: .9 },
    ], { duration: 2600 + Math.random() * 1800, delay: Math.random() * 900, fill: 'backwards', easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => el.remove();
  }
}
// sesler anında çalsın diye: tüm duyuruları sunucuda önceden hazırlat
function duyurulariHazirla() { for (const t of Object.values(ISTEK)) t.sesler.forEach((s, i) => setTimeout(() => onYukle(s), 400 * i)); }

// ------------------------------------------------------------ teşekkür sesi (soru/cevap okumasıyla ve duyurularla çakışmaz)
// Teşekkürler sıraya girer; ancak soru okunmuyor ve duyuru yapılmıyorken seslendirilir.
// Bu sırada soru okunmaya başlarsa soru, teşekkürün bitmesini bekler (en çok 6 sn).
const tesekkurOynatici = new Audio();
const tesekkurKuyruk = [];
const tesekkurBitti = new Set();
let tesekkurAktif = false, tesekkurTarayicida = false, tesekkurDonuyor = false;
function anaSesMesgul() {
  const tarayici = 'speechSynthesis' in window && speechSynthesis.speaking && !tesekkurTarayicida;
  return duyuruAktif || tarayici || (!oynatici.paused && !oynatici.ended);
}
function tesekkurBekle(ms) {
  if (!tesekkurAktif) return Promise.resolve();
  return new Promise((ok) => { const f = () => { clearTimeout(z); tesekkurBitti.delete(f); ok(); }; const z = setTimeout(f, ms); tesekkurBitti.add(f); });
}
function tesekkurKes() {
  try { tesekkurOynatici.pause(); } catch {}
  tesekkurOynatici.onended?.();
  if (tesekkurTarayicida && 'speechSynthesis' in window) speechSynthesis.cancel();
}
function tesekkurSoyle(metin) {
  if (!SESLENDIR || !metin) return;
  tesekkurKuyruk.push({ metin, t: Date.now() });
  if (tesekkurKuyruk.length > 4) tesekkurKuyruk.splice(0, tesekkurKuyruk.length - 4); // çok hediye gelirse en yenileri kalsın
  onYukle(metin);
  tesekkurDongusu();
}
async function tesekkurDongusu() {
  if (tesekkurDonuyor) return;
  tesekkurDonuyor = true;
  try {
    while (tesekkurKuyruk.length) {
      const bas = Date.now();
      while (anaSesMesgul() && Date.now() - bas < 60000) await bekle(250);
      const is = tesekkurKuyruk.shift();
      if (!is || Date.now() - is.t > 45000) continue; // çok bekleyen teşekkür artık geçti
      await tesekkurOku(is.metin);
      await bekle(300);
    }
  } finally { tesekkurDonuyor = false; }
}
async function tesekkurOku(metin) {
  tesekkurAktif = true;
  muzikKis(true);
  try {
    if (location.protocol === 'file:') throw new Error('sunucu yok');
    tesekkurOynatici.src = '/tts?m=' + encodeURIComponent(okunus(metin));
    await Promise.race([
      new Promise((ok, hata) => { tesekkurOynatici.onended = ok; tesekkurOynatici.onerror = () => hata(new Error('tts')); tesekkurOynatici.play().catch(hata); }),
      bekle(12000),
    ]);
  } catch {
    if ('speechSynthesis' in window && !speechSynthesis.speaking && !anaSesMesgul()) {
      tesekkurTarayicida = true;
      try { await Promise.race([tarayiciSesi(okunus(metin)), bekle(10000)]); } finally { tesekkurTarayicida = false; }
    }
  } finally {
    try { tesekkurOynatici.pause(); } catch {}
    tesekkurOynatici.onended = null;
    tesekkurAktif = false;
    [...tesekkurBitti].forEach((f) => f());
    if (!anaSesMesgul()) muzikKis(false);
  }
}

// ------------------------------------------------------------ DEĞERLİ DESTEKÇİMİZ: otomatik hediye bildirimi
// Her hediye 5 sn'lik altın renkli bir teşekkür kartı açar. Birden çok hediye sırayla gösterilir.
// Aynı kişinin aynı hediyesi seri gelirse (×1, ×2, ×3 ...) tek kartta toplanır, adet canlı artar.
const DESTEK_SURE = 5000;
const TESEKKURLER = [
  (a) => `Sayın ${a}, güzel hediyeniz için çok teşekkür ederiz.`,
  (a) => `${a}, değerli desteğiniz için teşekkür ediyoruz.`,
  (a) => `${a} yarışmamıza destek oldu. Çok teşekkür ederiz.`,
  (a) => `Güzel hediyeniz için teşekkürler, ${a}.`,
  (a) => `${a}, desteğiniz bizi çok mutlu etti.`,
];
let sonTesekkur = -1;
function tesekkurMetni(ad) {
  let i = Math.floor(Math.random() * TESEKKURLER.length);
  if (i === sonTesekkur) i = (i + 1 + Math.floor(Math.random() * (TESEKKURLER.length - 1))) % TESEKKURLER.length;
  sonTesekkur = i;
  return TESEKKURLER[i](ad);
}
// kullanıcı adını sesli okunabilir hale getir (emoji, simge, alt çizgi vb. temizlenir)
function okunacakAd(k) {
  const temizle = (x) => String(x || '').normalize('NFKC').replace(/[\p{Extended_Pictographic}\p{S}\u200d\ufe0f]/gu, ' ')
    .replace(/[_.\-|~*#@+=/\\]+/g, ' ').replace(/[^\p{L}\p{N}' ]/gu, ' ').replace(/\s+/g, ' ').trim();
  let a = temizle(k.ad);
  if (a.replace(/[^\p{L}]/gu, '').length < 2) a = temizle(k.kadi) || a;
  if (!a) return 'değerli izleyicimiz';
  return a.length > 32 ? a.slice(0, 32).replace(/\s\S*$/, '') || a.slice(0, 32) : a;
}
// sık gelen hediyelerin Türkçe adları (config.json'daki hediyeler ayrıca kendi adıyla görünür)
const HEDIYE_TR = { rose: 'Gül', fingerheart: 'Parmak Kalp', icecreamcone: 'Dondurma', tiktok: 'TikTok', heartme: 'Kalbim', handhearts: 'El Kalp',
  doughnut: 'Donut', perfume: 'Parfüm', galaxy: 'Galaksi', lion: 'Aslan', universe: 'Evren', gg: 'GG', friendshipnecklace: 'Dostluk Kolyesi',
  heart: 'Kalp', sunglasses: 'Güneş Gözlüğü', cap: 'Şapka', confetti: 'Konfeti', lovebang: 'Aşk Patlaması', moneygun: 'Para Tabancası' };
const sadeAd = (x) => String(x || '').toLocaleLowerCase('en').replace(/[^a-z0-9]/g, '');
function destekHediyesi(m) {
  const i = HARF.indexOf(m.harf);
  if (i >= 0) { const g = AYAR.hediyeler[m.harf] || {}; return { ad: g.ad || m.hediyeAd || 'Hediye', resim: m.resim || g.resim || '', emoji: g.emoji || '🎁' }; }
  const conf = Object.values(AYAR.hediyeler).find((g) => sadeAd(g.isim) && sadeAd(g.isim) === sadeAd(m.hediyeAd));
  return { ad: conf?.ad || HEDIYE_TR[sadeAd(m.hediyeAd)] || m.hediyeAd || 'Hediye', resim: m.resim || conf?.resim || '', emoji: conf?.emoji || (sadeAd(m.hediyeAd) === 'rose' ? '🌹' : '🎁') };
}
const destekKuyruk = [];
let destekSimdi = null, destekZaman = null, destekBitis = 0;
function destekBildir(m) {
  const k = m.kullanici || {};
  const adet = Math.max(1, Number(m.adet) || 1);
  const anahtar = `${k.id || k.ad}|${m.giftId || sadeAd(m.hediyeAd) || m.harf || ''}`;
  // aynı kişinin aynı hediyesi ekranda ya da sırada: adedi topla
  const sal = Number(m.salavat) || 0;
  if (destekSimdi && destekSimdi.anahtar === anahtar && !destekSimdi.kapaniyor) {
    destekSimdi.adet += adet; destekSimdi.salavat += sal; destekAdetCiz(true);
    if (destekBitis - performance.now() < 1800) destekZamanla(1800); // seri sürerken kart hemen kapanmasın
    return;
  }
  const bekleyen = destekKuyruk.find((x) => x.anahtar === anahtar);
  if (bekleyen) { bekleyen.adet += adet; bekleyen.salavat += sal; return; }
  destekKuyruk.push({ anahtar, kullanici: k, hediye: destekHediyesi(m), adet, salavat: sal });
  if (destekKuyruk.length > 40) destekKuyruk.splice(0, destekKuyruk.length - 40);
  if (!destekSimdi) destekSonraki();
}
function destekZamanla(ms) {
  clearTimeout(destekZaman);
  destekBitis = performance.now() + ms;
  const bar = $('#destek .d-sure');
  bar.getAnimations().forEach((a) => a.cancel());
  bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' });
  destekZaman = setTimeout(destekKapat, ms);
}
function destekAdetCiz(vurgu) {
  const el = $('#destek .d-adet'); if (!el || !destekSimdi) return;
  el.textContent = '×' + destekSimdi.adet;
  const sv = $('#destek .d-salavat'); if (sv) sv.textContent = destekSimdi.salavat ? `🤲 +${destekSimdi.salavat.toLocaleString('tr-TR')} salavat` : '';
  if (vurgu) { el.classList.remove('vur'); void el.offsetWidth; el.classList.add('vur'); }
}
function destekSonraki() {
  const d = destekKuyruk.shift();
  if (!d) { destekSimdi = null; return; }
  destekSimdi = d;
  const k = d.kullanici, g = d.hediye;
  const el = $('#destek');
  el.querySelector('.d-avatar .foto').innerHTML = k.avatar ? `<img src="${kacis(k.avatar)}" referrerpolicy="no-referrer" alt="">` : `<span>${kacis((k.ad || '?').trim()[0]?.toLocaleUpperCase('tr-TR') || '?')}</span>`;
  const img = el.querySelector('.d-avatar img'); if (img) img.onerror = () => { img.replaceWith(Object.assign(document.createElement('span'), { textContent: (k.ad || '?').trim()[0]?.toLocaleUpperCase('tr-TR') || '?' })); };
  el.querySelector('.d-ad').textContent = k.ad || 'İzleyici';
  el.querySelector('.d-kadi').textContent = k.kadi && k.kadi !== k.ad ? '@' + k.kadi : '';
  el.querySelector('.d-ikon').innerHTML = g.resim ? `<img src="${kacis(g.resim)}" referrerpolicy="no-referrer" alt="">` : kacis(g.emoji || '🎁');
  el.querySelector('.d-hadi').textContent = g.ad;
  destekAdetCiz(false);
  el.querySelector('.d-ad').style.fontSize = (k.ad || '').length > 18 ? '46px' : (k.ad || '').length > 12 ? '54px' : '62px';
  el.classList.remove('acik', 'kapan'); void el.offsetWidth; el.classList.add('acik');
  destekPirilti();
  sesBaslat(); EFEKT.destek();
  destekZamanla(DESTEK_SURE);
  tesekkurSoyle(tesekkurMetni(okunacakAd(k)));
  durumGonder({ destek: { ad: k.ad || 'İzleyici', hediye: g.ad, adet: d.adet } });
}
function destekKapat() {
  const el = $('#destek');
  if (destekSimdi) destekSimdi.kapaniyor = true;
  el.classList.add('kapan');
  setTimeout(() => { el.classList.remove('acik', 'kapan'); destekSimdi = null; destekSonraki(); }, 480);
}
// kartın çevresinde altın parıltılar
function destekPirilti() {
  const kutu = $('#destek .d-pirilti'); kutu.innerHTML = '';
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('i');
    p.textContent = i % 3 ? '✦' : '✧';
    p.style.left = Math.random() * 100 + '%'; p.style.top = Math.random() * 100 + '%';
    p.style.fontSize = 16 + Math.random() * 30 + 'px';
    kutu.appendChild(p);
    p.animate([{ opacity: 0, transform: 'scale(.2) rotate(0deg)' }, { opacity: 1, transform: 'scale(1.2) rotate(90deg)', offset: .5 }, { opacity: 0, transform: 'scale(.2) rotate(180deg)' }],
      { duration: 1200 + Math.random() * 1200, delay: Math.random() * 3800, iterations: 1, fill: 'both' });
  }
}

// ------------------------------------------------------------ günün gül hedefi (sunucuda tutulur, gelen güllerle otomatik artar)
const GH = { sayi: 0, hedef: 5 };
function gulHedefCiz(artis = 0) {
  const el = $('#gulHedef'); if (!el) return;
  const tamam = GH.sayi >= GH.hedef;
  const slot = Math.min(GH.hedef, 10), dolu = Math.min(slot, Math.floor((Math.min(GH.sayi, GH.hedef) / GH.hedef) * slot));
  el.querySelector('.gh-guller').innerHTML = Array.from({ length: slot }, (_, i) => `<span class="${i < dolu ? 'dolu' : ''} ${artis && i < dolu && i >= dolu - artis ? 'yeni' : ''}">🌹</span>`).join('');
  el.querySelector('.gh-say').innerHTML = `<b>${GH.sayi}</b>/${GH.hedef}`;
  el.querySelector('.gh-ust').textContent = tamam ? '✅ GÜL HEDEFİ TAMAM' : '🌹 GÜNÜN GÜL HEDEFİ';
  el.classList.toggle('tamam', tamam);
  if (artis) { el.classList.remove('vur'); void el.offsetWidth; el.classList.add('vur'); }
}
function gulHedefGeldi(m) {
  GH.sayi = Math.max(0, Number(m.sayi) || 0); GH.hedef = Math.max(1, Number(m.hedef) || 5);
  gulHedefCiz(Math.max(0, Number(m.artis) || 0));
  if (m.ulasti) {
    konfeti(160);
    bant('🌹 Bugünkü gül hedefimize ulaştık! 🤲', 5000);
    tesekkurSoyle('Elhamdülillah, bugünkü gül hedefimize ulaştık! Destek olan herkesten Allah razı olsun.');
  }
}

// ------------------------------------------------------------ SALAVAT ZİNCİRİ (sunucuda sayılır)
const SV = { sayi: 0, hedef: 1000, adim: 1000, gosterilen: 0, anim: null };
const salavatDegeri = (g) => (Number(g?.jeton) || 1) * (AYAR.salavatHediye || 10);
function salavatCiz() {
  const once = SV.hedef - SV.adim; // bu hedefin başlangıcı (ör. 1000 -> 2000 arası)
  const oran = Math.max(0, Math.min(1, (SV.sayi - once) / (SV.adim || 1)));
  $('#salavatHedef').textContent = SV.hedef.toLocaleString('tr-TR');
  $('#salavat .s-dolu').style.width = (oran * 100) + '%';
  $('#salavat .s-yuzde').textContent = `%${Math.floor(oran * 100)} · hedefe ${Math.max(0, SV.hedef - SV.sayi).toLocaleString('tr-TR')} salavat kaldı`;
  // sayı yumuşakça artsın
  cancelAnimationFrame(SV.anim);
  const bas = SV.gosterilen, son = SV.sayi, t0 = performance.now(), sure = Math.min(1200, 250 + Math.abs(son - bas) * 8);
  const adim = (t) => {
    const k = Math.min(1, (t - t0) / sure); SV.gosterilen = Math.round(bas + (son - bas) * (1 - Math.pow(1 - k, 3)));
    $('#salavatSayi').textContent = SV.gosterilen.toLocaleString('tr-TR');
    if (k < 1) SV.anim = requestAnimationFrame(adim);
  };
  SV.anim = requestAnimationFrame(adim);
}
function salavatUcur(miktar, hediyeden) {
  const el = document.createElement('div'); el.className = 's-ucan' + (hediyeden ? ' buyuk' : '');
  el.textContent = `+${miktar.toLocaleString('tr-TR')} 🤲`;
  sahne.appendChild(el);
  const x = 620 + Math.random() * 260, y = 300;
  el.animate([{ transform: `translate(${x}px, ${y}px) scale(.5)`, opacity: 0 }, { transform: `translate(${x}px, ${y - 60}px) scale(1.1)`, opacity: 1, offset: .25 },
    { transform: `translate(${x}px, ${y - 170}px) scale(1)`, opacity: 0 }], { duration: hediyeden ? 1800 : 1200, easing: 'ease-out' }).onfinish = () => el.remove();
}
function salavatGeldi(m) {
  const ilk = !SV.yuklendi; SV.yuklendi = true;
  SV.sayi = Math.max(0, Number(m.sayi) || 0); SV.hedef = Math.max(1, Number(m.hedef) || 1000); SV.adim = Math.max(1, Number(m.adim) || SV.adim);
  if (ilk || !m.artis) SV.gosterilen = SV.sayi;
  salavatCiz();
  if (!m.artis) return;
  const say = $('#salavat .s-say'); say.classList.remove('vur'); void say.offsetWidth; say.classList.add('vur');
  salavatUcur(Number(m.artis), m.kaynak === 'hediye');
  if (m.kim) $('#salavat .s-son').textContent = `${m.kim.ad || 'İzleyici'} +${Number(m.artis).toLocaleString('tr-TR')}`;
  if (m.kaynak === 'yorum' && m.kim) { akis.unshift({ ...m.kim, sal: Number(m.artis) }); if (akis.length > 6) akis.length = 6; akisCiz(); }
  if (m.ulasti || m.ulasilan) {
    const hedef = Number(m.ulasilan).toLocaleString('tr-TR');
    const s = $('#salavat'); s.classList.remove('tamam'); void s.offsetWidth; s.classList.add('tamam');
    konfeti(220); EFEKT.buyukZafer?.();
    bant(`🤲 ${hedef} salavat tamamlandı! Allah kabul etsin`, 6000);
    tesekkurSoyle(`Elhamdülillah, ${hedef} salavat hedefimize ulaştık. Allâhümme salli alâ seyyidinâ Muhammedin ve alâ âli seyyidinâ Muhammed. Katılan herkesten Allah razı olsun, dualarımızı kabul eylesin. Âmin.`);
  }
}

// ------------------------------------------------------------ çizim
function merdivenCiz() {
  $('#merdiven').innerHTML = ODULLER.map((t, i) => ({ t, i })).reverse().map(({ t, i }) =>
    `<div class="bas ${BARAJ.includes(i) ? 'baraj' : ''} ${i === O.seviye && O.hal !== 'giris' ? 'simdi' : ''} ${i < O.seviye ? 'gecti' : ''}"><span class="n">${i + 1}</span><span>${BARAJ.includes(i) ? '◆ ' : ''}${tl(t)}</span></div>`).join('');
}
function odulCiz() { $('#odul').innerHTML = `${O.seviye + 1}. Soru • <b>${tl(ODULLER[O.seviye])}</b>`; }
function siklariKur() {
  const q = SORULAR[O.soruNo];
  $('#soru').firstElementChild.textContent = q.s;
  $('#soru').firstElementChild.style.fontSize = q.s.length > 125 ? '33px' : q.s.length > 100 ? '36px' : q.s.length > 75 ? '39px' : '42px';
  const POZ = [[40, 0], [552, 0], [40, 140], [552, 140]];
  $('#siklar').innerHTML = O.siklar.map((m, i) => `
    <div class="kutu sik" data-i="${i}" style="left:${POZ[i][0]}px;top:${POZ[i][1]}px">
      <div><span class="bar"></span><span class="harf">${HARF[i]}</span><span class="metin" style="font-size:${m.length > 34 ? 25 : m.length > 24 ? 28 : 31}px">${m}</span><span class="oy"></span></div>
    </div>`).join('');
  document.querySelectorAll('.sik').forEach((el) => el.addEventListener('click', () => sec(Number(el.dataset.i))));
  yaziSigdir();
  oylariCiz();
}
// uzun soru/cevap metinlerini kutuya sığana kadar küçült
function yaziSigdir() {
  const s = $('#soru').firstElementChild, kutu = $('#soru');
  for (let p = parseFloat(s.style.fontSize); s.scrollHeight > kutu.clientHeight - 6 && p > 26; p--) s.style.fontSize = p + 'px';
  // 2 satıra sığmayan cevap: scrollHeight, kutunun yarım satırdan fazlasını aşar
  const tasar = (m) => m.scrollHeight > m.clientHeight + parseFloat(getComputedStyle(m).lineHeight) / 2;
  document.querySelectorAll('.sik .metin').forEach((m) => {
    for (let p = parseFloat(m.style.fontSize); tasar(m) && p > 17; p--) m.style.fontSize = (p - 1) + 'px';
  });
}
function sikDurumu() {
  document.querySelectorAll('.sik').forEach((el, i) => {
    el.className = 'kutu sik';
    if (O.silinen.has(i)) el.classList.add('silindi');
    if (O.elenen.has(i)) el.classList.add('yanlis', 'elendi');
    if (O.secim === i && ['secili', 'kilitli'].includes(O.hal)) el.classList.add('secili');
    if (O.secim === i && O.hal === 'kilitli') el.classList.add('kilitli');
    if (['dogru', 'yanlis', 'bitti'].includes(O.hal) && O.secim >= 0) {
      if (i === O.dogru) el.classList.add('dogru');
      else if (i === O.secim) el.classList.add('yanlis');
    }
  });
  const h = O.hal;
  $('#bKilitle').hidden = h !== 'secili';
  $('#bVazgec').hidden = h !== 'secili';
  $('#bSonraki').hidden = h !== 'dogru';
  $('#bCekil').hidden = !['okuyor', 'bekliyor'].includes(h) || O.seviye === 0;
  $('#bTekrar').hidden = !['okuyor', 'bekliyor'].includes(h);
  for (const j of ['j50', 'jcift', 'jdegis']) {
    $('#' + j).classList.toggle('kullanildi', O.joker[j]);
  }
  $('#jcift').classList.toggle('aktif', O.ciftAktif);
  sahne.classList.toggle('gerilim', h === 'kilitli');
  merdivenCiz(); odulCiz(); hediyeSayaclari(); durumGonder();
}
function bant(metin, sure = 0) {
  const b = $('#bant'); b.textContent = metin; b.classList.toggle('acik', !!metin);
  clearTimeout(bant.z); if (sure) bant.z = setTimeout(() => b.classList.remove('acik'), sure);
}

// ------------------------------------------------------------ oylar (TikTok yorumları)
const akis = [];
function oylariCiz() {
  const say = [0, 0, 0, 0];
  for (const h of O.oylar.values()) if (!O.silinen.has(h)) say[h]++;
  O.hediyeOy.forEach((n, i) => { if (!O.silinen.has(i) && !O.elenen.has(i)) say[i] += n; });
  const top = say.reduce((a, b) => a + b, 0);
  const max = Math.max(...say);
  document.querySelectorAll('.sik').forEach((el, i) => {
    const y = top ? Math.round((say[i] / top) * 100) : 0;
    el.querySelector('.bar').style.width = (top ? (say[i] / top) * 100 : 0) + '%';
    el.querySelector('.oy').textContent = top ? `%${y} · ${say[i]}` : '';
    el.classList.toggle('lider', top > 0 && say[i] === max);
  });
  const kisi = O.oylar.size, hed = O.hediyeOy.reduce((a, b) => a + b, 0);
  $('#oyToplam').textContent = top ? `🗳 ${kisi} kişi yorumla${hed ? ` · 🎁 ${hed} hediye oyu` : ''} oy verdi` : 'Henüz oy yok — ilk sen yaz!';
  O.sayim = say;
  hediyeSayaclari();
  durumGonder();
}
function avatarHtml(x) {
  return x.avatar ? `<img class="av" src="${x.avatar}" referrerpolicy="no-referrer" alt="">` : `<span class="av">${kacis((x.ad || '?')[0].toUpperCase())}</span>`;
}
function akisCiz() {
  $('#akis').innerHTML = akis.map((x) => x.hediye
    ? `<div class="yk hed">${avatarHtml(x)}<span class="ad">${kacis(x.ad || 'İzleyici')}</span><span class="h">${hediyeIkon(x.hediye, 'hi')} ×${x.adet}${x.salavat ? ' · +' + x.salavat + ' 🤲' : ''}</span></div>`
    : x.sal ? `<div class="yk sal">${avatarHtml(x)}<span class="ad">${kacis(x.ad || 'İzleyici')}</span><span class="h">🤲 +${x.sal}</span></div>`
    : `<div class="yk">${avatarHtml(x)}<span class="ad">${kacis(x.ad || 'İzleyici')}</span><span class="h">${x.harf}</span></div>`).join('');
}
// ------------------------------------------------------------ TikTok hediyeleri
function hediyeGeldi(m) {
  const k = m.kullanici || {};
  const adet = Math.max(1, Number(m.adet) || 1);
  const i = HARF.indexOf(m.harf);
  const g = i >= 0 ? { ...AYAR.hediyeler[m.harf], ...(m.resim ? { resim: m.resim } : {}) } : { ad: m.hediyeAd, resim: m.resim, emoji: '🎁' };
  akis.unshift({ ...k, harf: '', hediye: g, adet, salavat: Number(m.salavat) || 0 });
  if (akis.length > 6) akis.length = 6;
  akisCiz();
  EFEKT.hediye?.();
  destekBildir(m); // DEĞERLİ DESTEKÇİMİZ kartı + sesli teşekkür
  // hediyeler artık şıklara oy eklemez; salavat zincirini büyütür (sunucu sayar, 'salavat' mesajıyla gelir)
}
function hediyeUcur(i, g, bitti) {
  const kart = $('#hk' + HARF[i]), sik = document.querySelectorAll('.sik')[i];
  if (!kart || !sik) return bitti();
  const el = document.createElement('div'); el.className = 'ucan'; el.innerHTML = hediyeIkon(g);
  sahne.appendChild(el);
  const x0 = kart.offsetLeft + 50, y0 = kart.offsetTop + 30;
  const x1 = sik.offsetLeft + 134, y1 = 622 + sik.offsetTop + 30;
  el.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(.6)`, opacity: 0 },
    { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 90}px) scale(1.5)`, opacity: 1, offset: .5 },
    { transform: `translate(${x1}px, ${y1}px) scale(.8)`, opacity: 0 },
  ], { duration: 750, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => { el.remove(); bitti(); };
}
function yorumGeldi(m) {
  if (!m.oy) return;
  const i = HARF.indexOf(m.oy);
  if (i < 0) return;
  const k = m.kullanici || {};
  const acik = ['okuyor', 'bekliyor', 'secili'].includes(O.hal);
  if (acik && !O.silinen.has(i) && !O.elenen.has(i)) { O.oylar.set(k.id || k.ad, i); oylariCiz(); }
  akis.unshift({ ...k, harf: m.oy });
  if (akis.length > 6) akis.length = 6;
  akisCiz();
}
const kacis = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------ akış
function soruMetni(no = O.soruNo, siklar = O.siklar, seviye = O.seviye) {
  const q = SORULAR[no];
  const sira = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu', 'Onuncu', 'On birinci', 'On ikinci', 'On üçüncü', 'On dördüncü', 'On beşinci'][seviye];
  const sikMetni = siklar.map((m, i) => `${HARF[i]}: ${m}.`).join(' ');
  return `${sira} soru, ${tlSoz(ODULLER[seviye])} değerinde. ${q.s} ${sikMetni}`;
}
// bir sonraki soruyu şimdiden seç ve sesini sunucuda hazırlat (geçişte bekleme olmasın)
function sonrakiniHazirla() {
  const seviye = O.seviye + 1;
  if (seviye >= ODULLER.length) return;
  const no = soruCek(zorlukOf(seviye), O.kullanilanBuOyun);
  const sira = karistir([0, 1, 2, 3]);
  O.hazir = { no, sira, seviye };
  onYukle(soruMetni(no, sira.map((k) => SORULAR[no].c[k]), seviye));
}
function soruHazirla(soruNo, sira = karistir([0, 1, 2, 3])) {
  O.soruNo = soruNo;
  const q = SORULAR[soruNo];
  O.siklar = sira.map((k) => q.c[k]);
  O.dogru = sira.indexOf(0);
  O.secim = -1; O.silinen = new Set(); O.elenen = new Set(); O.oylar = new Map(); O.hediyeOy = [0, 0, 0, 0]; O.ciftAktif = false;
}
async function soruBaslat() {
  O.hal = 'okuyor';
  if (O.hazir && O.hazir.seviye === O.seviye) soruHazirla(O.hazir.no, O.hazir.sira);
  else soruHazirla(soruCek(zorlukOf(O.seviye), O.kullanilanBuOyun));
  O.hazir = null;
  O.kullanilanBuOyun.add(O.soruNo);
  siklariKur(); sikDurumu(); bant('');
  muzik.mod = 'normal';
  const metin = soruMetni();
  await konus(metin);
  if (O.hal === 'okuyor') { O.hal = 'bekliyor'; sikDurumu(); bant('💬 Cevaplarınızı yorumlara yazın!', 4000); }
}
function sec(i) {
  if (!['okuyor', 'bekliyor', 'secili'].includes(O.hal)) return;
  if (O.silinen.has(i) || O.elenen.has(i)) return;
  sesBaslat();
  O.secim = i; O.hal = 'secili';
  EFEKT.sec(); sikDurumu();
  bant(`${HARF[i]} — Son kararınız mı?`);
  konus(`${HARF[i]} diyorsunuz. Son kararınız mı?`);
}
function vazgec() {
  if (O.hal !== 'secili') return;
  O.secim = -1; O.hal = 'bekliyor'; sus(); bant(''); sikDurumu();
}
async function kilitle() {
  if (O.hal !== 'secili') return;
  O.hal = 'kilitli'; sus(); sikDurumu();
  bant(`🔒 ${HARF[O.secim]} kilitlendi...`);
  muzik.mod = 'gerilim'; EFEKT.kilit();
  const sure = 2600 + Math.min(3000, O.seviye * 220);
  await bekle(sure);
  muzik.mod = 'normal';
  if (O.secim === O.dogru) {
    O.hal = 'dogru'; EFEKT.dogru(); sikDurumu();
    const kazanilan = ODULLER[O.seviye];
    if (O.seviye === ODULLER.length - 1) { bant(''); return buyukOdul(); }
    bant(`✅ DOĞRU! ${tl(kazanilan)}`);
    konfeti(BARAJ.includes(O.seviye) ? 180 : 70);
    sonrakiniHazirla();
    konus(BARAJ.includes(O.seviye) ? `Doğru cevap! Tebrikler, barajı geçtiniz. ${tlSoz(kazanilan)} artık garanti.` : `Doğru cevap! Tebrikler, ${tlSoz(kazanilan)} kazandınız.`);
  } else if (O.ciftAktif) {
    // çift cevap jokeri: ilk yanlışta bir hak daha
    O.elenen.add(O.secim); O.ciftAktif = false; O.secim = -1; O.hal = 'bekliyor';
    EFEKT.yanlis(); sikDurumu(); bant('❌ Yanlış — ama çift cevap hakkınız var!', 4000);
    konus('Bu cevap yanlış. Ama çift cevap hakkınız var, bir şık daha seçebilirsiniz.');
  } else {
    O.hal = 'yanlis'; EFEKT.yanlis(); sikDurumu();
    const baraj = [...BARAJ].reverse().find((b) => b < O.seviye);
    const kazanc = baraj != null ? ODULLER[baraj] : 0;
    bant(`❌ Yanlış! Doğru cevap ${HARF[O.dogru]}`);
    await konus(`Maalesef yanlış. Doğru cevap ${HARF[O.dogru]} şıkkı: ${O.siklar[O.dogru]}.`);
    await bekle(1200);
    bitir('YARIŞMA BİTTİ', `Doğru cevap: ${HARF[O.dogru]}) ${O.siklar[O.dogru]}<br>Kazandığınız ödül`, kazanc);
  }
}
function sonraki() {
  if (O.hal !== 'dogru') return;
  sus(); O.seviye++; soruBaslat();
}
function cekil(onayli = false) {
  if (!['okuyor', 'bekliyor', 'secili'].includes(O.hal) || O.seviye === 0) return;
  if (onayli !== true && !confirm(`Çekilmek istiyor musunuz? ${tl(ODULLER[O.seviye - 1])} ile ayrılırsınız.`)) return;
  sus();
  O.secim = -1; O.hal = 'bitti'; sikDurumu();
  const kazanc = ODULLER[O.seviye - 1];
  bant(`Doğru cevap ${HARF[O.dogru]} idi`);
  document.querySelectorAll('.sik')[O.dogru].classList.add('dogru');
  konus(`Yarışmadan çekildiniz. Bu arada doğru cevap ${HARF[O.dogru]} şıkkıydı. ${tlSoz(kazanc)} kazandınız, tebrikler.`)
    .then(() => bitir('ÇEKİLDİNİZ', 'Kazandığınız ödül', kazanc));
}
function bitir(baslik, metin, tutar) {
  O.hal = 'bitti'; sikDurumu();
  $('#sonucBaslik').textContent = baslik; $('#sonucMetin').innerHTML = metin; $('#sonucTutar').textContent = tl(tutar);
  $('#sonuc').classList.add('acik');
}
async function buyukOdul() {
  EFEKT.buyukZafer(); konfeti(400);
  $('#sonucBaslik').textContent = '🏆 BİR MİLYON! 🏆';
  $('#sonucMetin').innerHTML = 'Tüm soruları doğru bildiniz!';
  $('#sonucTutar').textContent = tl(1000000);
  $('#sonuc').classList.add('acik');
  O.hal = 'bitti';
  await konus('İnanılmaz! On iki sorunun hepsini doğru bildiniz ve bir milyon lirayı kazandınız! Yorumlarda yardım eden herkese teşekkürler!');
}
async function yeniOyun() {
  sus();
  $('#sonuc').classList.remove('acik'); $('#giris').classList.remove('acik');
  O.seviye = 0; O.hazir = null; O.joker = { j50: false, jcift: false, jdegis: false }; O.kullanilanBuOyun = new Set();
  sesBaslat();
  await kullanilanYukle(); // başka ekranda (OBS vb.) sorulanları da al
  soruBaslat();
}

// ------------------------------------------------------------ jokerler
function joker50() {
  if (O.joker.j50 || !['okuyor', 'bekliyor', 'secili'].includes(O.hal)) return;
  sesBaslat(); O.joker.j50 = true; EFEKT.joker();
  const yanlislar = karistir([0, 1, 2, 3].filter((i) => i !== O.dogru && !O.elenen.has(i))).slice(0, 2);
  yanlislar.forEach((i) => O.silinen.add(i));
  if (O.silinen.has(O.secim)) { O.secim = -1; O.hal = 'bekliyor'; }
  sikDurumu(); oylariCiz(); bant('%50 — İki yanlış şık silindi', 3000);
  const kalan = [0, 1, 2, 3].filter((i) => !O.silinen.has(i)).map((i) => HARF[i]);
  konus(`Yarı yarıya jokeri. İki yanlış şık silindi. Geriye ${kalan[0]} ve ${kalan[1]} kaldı.`);
}
function jokerCift() {
  if (O.joker.jcift || !['okuyor', 'bekliyor', 'secili'].includes(O.hal)) return;
  sesBaslat(); O.joker.jcift = true; O.ciftAktif = true; EFEKT.joker(); sikDurumu();
  bant('x2 — Çift cevap hakkı aktif', 3000);
  konus('Çift cevap jokeri. İlk cevabınız yanlış olursa bir hakkınız daha olacak.');
}
function jokerDegis() {
  if (O.joker.jdegis || !['okuyor', 'bekliyor', 'secili'].includes(O.hal)) return;
  sesBaslat(); O.joker.jdegis = true; EFEKT.joker(); sus();
  bant('↻ Soru değiştiriliyor...', 2000);
  setTimeout(() => soruBaslat(), 700);
}

// ------------------------------------------------------------ konfeti
const kc = $('#konfeti').getContext('2d');
const parca = [];
function konfeti(n) {
  const renk = ['#f5c542', '#ffe9a0', '#ffffff', '#4b6bff', '#1fcf5a', '#ff9a1f'];
  for (let i = 0; i < n; i++) parca.push({ x: Math.random() * 1080, y: -20 - Math.random() * 500, vx: (Math.random() - .5) * 120, vy: 250 + Math.random() * 350,
    r: 8 + Math.random() * 12, a: Math.random() * 6, va: (Math.random() - .5) * 10, c: renk[i % renk.length], o: 6 });
}
let onceki = performance.now();
function ciz(t) {
  const dt = Math.min(0.05, (t - onceki) / 1000); onceki = t;
  kc.clearRect(0, 0, 1080, 1920);
  for (let i = parca.length - 1; i >= 0; i--) {
    const p = parca[i]; p.x += p.vx * dt + Math.sin(p.y / 50) * 1.2; p.y += p.vy * dt; p.a += p.va * dt; p.o -= dt;
    if (p.y > 1950 || p.o <= 0) { parca.splice(i, 1); continue; }
    kc.save(); kc.translate(p.x, p.y); kc.rotate(p.a); kc.fillStyle = p.c; kc.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); kc.restore();
  }
  yildizCiz(t / 1000);
  requestAnimationFrame(ciz);
}
const yc = $('#yildizlar').getContext('2d');
const yildiz = Array.from({ length: 90 }, () => ({ x: Math.random() * 1080, y: Math.random() * 1920, r: Math.random() * 2.2 + .5, f: Math.random() * 6 }));
let sonYildiz = 0;
function yildizCiz(t) {
  if (t - sonYildiz < 0.08) return; sonYildiz = t;
  yc.clearRect(0, 0, 1080, 1920);
  for (const s of yildiz) { yc.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.f)); yc.fillStyle = '#cfe0ff'; yc.beginPath(); yc.arc(s.x, s.y, s.r, 0, 7); yc.fill(); }
  yc.globalAlpha = 1;
}
requestAnimationFrame(ciz);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ sunucu bağlantısı (TikTok yorumları, hediyeler, kontrol paneli)
let ws = null;
let durumZaman = null;
// oyunun durumunu kontrol paneline bildir (kısa aralıklarla toplanır)
function durumGonder(ek) {
  if (ek) return wsGonder({ type: 'oyunDurum', ...oyunOzeti(), ...ek });
  clearTimeout(durumZaman);
  durumZaman = setTimeout(() => wsGonder({ type: 'oyunDurum', ...oyunOzeti() }), 120);
}
function oyunOzeti() {
  const q = SORULAR[O.soruNo];
  return {
    hal: O.hal, seviye: O.seviye, odul: tl(ODULLER[O.seviye]), soru: q?.s || '', siklar: O.siklar, secim: O.secim,
    sayim: O.sayim || [0, 0, 0, 0], silinen: [...O.silinen], elenen: [...O.elenen], joker: O.joker, ciftAktif: O.ciftAktif, muzik: muzikSeviye,
    oto: OTO.acik, otoKalan: OTO.kalan,
  };
}
function wsGonder(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
function baglan() {
  if (location.protocol === 'file:') return;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => { wsGonder({ type: 'oyunKayit' }); durumGonder(); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'yorum') yorumGeldi(m);
    else if (m.type === 'hediye') hediyeGeldi(m);
    else if (m.type === 'gulHedef') gulHedefGeldi(m);
    else if (m.type === 'salavat') salavatGeldi(m);
    else if (m.type === 'durum') {
      const d = $('#durum'); d.className = m.tiktok === 'bagli' ? 'ok' : m.tiktok === 'baglaniyor' ? 'bek' : '';
      const sp = d.querySelector('span'); delete sp.dataset.ad;
      sp.textContent = m.kullanici ? `@${m.kullanici}${m.mesaj ? ' — ' + m.mesaj : ''}` : 'TikTok kapalı';
      if (m.kullanici) AYAR.kullanici = m.kullanici;
      if (m.hediyeResimleri) { let degisti = false; for (const [h, r] of Object.entries(m.hediyeResimleri)) if (AYAR.hediyeler[h] && r && AYAR.hediyeler[h].resim !== r) { AYAR.hediyeler[h].resim = r; degisti = true; } if (degisti) hediyeKartlariCiz(); }
    } else if (m.type === 'izleyici') {
      const d = $('#durum span'); if (!d.dataset.ad) d.dataset.ad = d.textContent; d.textContent = `${d.dataset.ad} · 👁 ${m.sayi}`;
    } else if (m.type === 'komut') {
      ({
        sec: () => sec(HARF.indexOf(m.deger)), kilitle, vazgec, sonraki, tekrar: () => $('#bTekrar').click(),
        basla: () => { if (['giris', 'bitti'].includes(O.hal)) yeniOyun(); },
        cekil: () => cekil(true), joker50, jokerCift, jokerDegis,
        istek: () => istek(m.deger),
        destekTest: () => destekTest(),
        durumIste: () => durumGonder(),
        muzik: () => muzikSesAyarla(m.deger),
        oto: () => otoAyarla(m.deger === true || m.deger === 'ac' || m.deger === 1),
      })[m.komut]?.();
    }
  };
  ws.onclose = () => setTimeout(baglan, 2000);
}
// hediye ayarlarını sunucudan al
async function ayarYukle() {
  if (location.protocol === 'file:') return;
  try {
    const a = await (await fetch('/ayar')).json();
    if (a.hediyeler) for (const h of HARF) if (a.hediyeler[h]) AYAR.hediyeler[h] = { ...AYAR.hediyeler[h], ...a.hediyeler[h] };
    if (a.hediyeOyDegeri) AYAR.hediyeOyDegeri = Number(a.hediyeOyDegeri);
    if (a.kullanici) AYAR.kullanici = a.kullanici;
    if (a.gulHedefi) { GH.hedef = Number(a.gulHedefi) || GH.hedef; gulHedefCiz(); }
    if (a.salavatHediye) AYAR.salavatHediye = Number(a.salavatHediye) || AYAR.salavatHediye;
    hediyeKartlariCiz();
  } catch {}
}
hediyeKartlariCiz();
gulHedefCiz();
ayarYukle();
if (location.protocol !== 'file:') kullanilanYukle();
baglan();
duyurulariHazirla();

// ------------------------------------------------------------ düğmeler ve klavye
$('#bBasla').onclick = yeniOyun;
$('#bYeniden').onclick = yeniOyun;
$('#bKilitle').onclick = kilitle;
$('#bVazgec').onclick = vazgec;
$('#bSonraki').onclick = sonraki;
$('#bCekil').onclick = cekil;
$('#bTekrar').onclick = () => { sesBaslat(); konus(O.hal === 'secili' ? `${HARF[O.secim]} diyorsunuz. Son kararınız mı?` : soruMetni()); };
$('#j50').onclick = joker50; $('#jcift').onclick = jokerCift; $('#jdegis').onclick = jokerDegis;
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLocaleUpperCase('tr-TR');
  const ist = { T: 'takip', L: 'begeni', H: 'hediye' }[k];
  if (ist) return istek(ist);
  if (k === 'G') return destekTest();
  if (k === 'O') return otoAyarla(!OTO.acik);
  if (O.hal === 'giris' || O.hal === 'bitti') { if (k === 'ENTER' || k === ' ') { e.preventDefault(); yeniOyun(); } return; }
  const i = HARF.indexOf(k) >= 0 ? HARF.indexOf(k) : ['1', '2', '3', '4'].indexOf(k);
  if (i >= 0) sec(i);
  else if (k === 'ENTER') kilitle();
  else if (k === 'ESCAPE') vazgec();
  else if (k === 'R') $('#bTekrar').click();
  else if (k === 'N' || k === ' ') { e.preventDefault(); sonraki(); }
});
// ------------------------------------------------------------ OTOMATİK MOD
// Açıkken yarışma kendi kendine akar:
//  - Soru okuması bittikten 10 sn sonra doğru şık seçilir ve kilitlenir.
//  - Okuma biter bitmez etkileşim istenir: baraj sorularında (2., 7.) ve 1 milyonluk soruda HEDİYE,
//    diğer sorularda sırayla bir TAKİP bir BEĞENİ.
//  - Doğru cevaptan sonra konuşma bitince sonraki soruya geçilir.
//  - Yarışma bitince (1 milyon kazanılınca) ekranda 10 sn geri sayım başlar, sonra yeni yarışma açılır.
// Duyurular ve teşekkür sesleri bitmeden kilitleme / geçiş yapılmaz; sesler üst üste binmez.
const OTO_KILIT_SN = 10, OTO_YENI_SN = 10;
const OTO = { acik: localStorage.getItem('milyoner_oto') === '1', halAnahtar: '', halT: 0, soruAnahtar: '', kilitZaman: 0, kilitAsama: 0, kilitAn: 0,
  bosT: 0, yeniZaman: 0, sira: 0, kalan: null };
const otoSimdi = () => performance.now();
const otoSesMesgul = () => anaSesMesgul() || tesekkurAktif;
function otoAyarla(acik) {
  OTO.acik = !!acik;
  localStorage.setItem('milyoner_oto', OTO.acik ? '1' : '0');
  OTO.halAnahtar = ''; OTO.soruAnahtar = ''; OTO.kilitAsama = 0; OTO.yeniZaman = 0; OTO.kalan = null;
  otoCiz();
  bant(OTO.acik ? '🤖 Otomatik mod açık' : 'Otomatik mod kapalı', 2500);
  durumGonder();
}
function otoIstek() {
  const s = O.seviye;
  if (BARAJ.includes(s) || s === ODULLER.length - 1) return istek('hediye');
  istek(OTO.sira++ % 2 === 0 ? 'takip' : 'begeni');
}
function otoCiz() {
  const kilitGoster = OTO.acik && ['okuyor', 'bekliyor', 'secili'].includes(O.hal) && OTO.kilitZaman && OTO.soruAnahtar === `${O.seviye}|${O.soruNo}` && OTO.kilitAsama === 0;
  const kalan = kilitGoster ? Math.max(0, Math.ceil((OTO.kilitZaman - otoSimdi()) / 1000)) : null;
  const s = $('#otoSayac');
  s.classList.toggle('acik', kalan != null);
  if (kalan != null) { s.querySelector('b').textContent = kalan; s.classList.toggle('az', kalan <= 3); }
  const yeniGoster = OTO.acik && ['giris', 'bitti'].includes(O.hal) && OTO.yeniZaman;
  const yk = yeniGoster ? Math.max(0, Math.ceil((OTO.yeniZaman - otoSimdi()) / 1000)) : null;
  const y = $('#yeniSayac');
  y.classList.toggle('acik', yk != null);
  if (yk != null) y.querySelector('b').textContent = yk;
  const yeniKalan = kalan ?? yk;
  if (yeniKalan !== OTO.kalan) { OTO.kalan = yeniKalan; durumGonder(); }
}
function otoTik() {
  if (!OTO.acik) { otoCiz(); return; }
  const simdi = otoSimdi();
  const anahtar = `${O.hal}|${O.seviye}|${O.soruNo}`;
  if (anahtar !== OTO.halAnahtar) { OTO.halAnahtar = anahtar; OTO.halT = simdi; OTO.bosT = 0; }
  const h = O.hal;
  if (h === 'okuyor') {
    // güvenlik: okuma sesi bir sebeple yarıda kaldıysa (8 sn sessizlik) okumayı bitmiş say
    if (otoSesMesgul()) OTO.bosT = 0; else if (!OTO.bosT) OTO.bosT = simdi;
    else if (simdi - OTO.bosT > 8000 && simdi - OTO.halT > 8000) { O.hal = 'bekliyor'; sikDurumu(); }
  } else if (h === 'bekliyor' || h === 'secili') {
    const soru = `${O.seviye}|${O.soruNo}`;
    if (OTO.soruAnahtar !== soru) { // bu sorunun okuması yeni bitti: 10 sn say, etkileşim iste
      OTO.soruAnahtar = soru; OTO.kilitZaman = simdi + OTO_KILIT_SN * 1000; OTO.kilitAsama = 0;
      otoIstek();
    } else if (OTO.kilitAsama === 0 && simdi >= OTO.kilitZaman) {
      // duyuru / teşekkür okunuyorsa bitmesini bekle (en çok 15 sn)
      if (!(duyuruAktif || tesekkurAktif) || simdi - OTO.kilitZaman > 15000) {
        OTO.kilitAsama = 1;
        if (!(O.hal === 'secili' && O.secim === O.dogru)) sec(O.dogru);
        OTO.kilitAn = simdi + 1500;
      }
    } else if (OTO.kilitAsama === 1 && O.hal === 'secili' && simdi >= OTO.kilitAn && (!otoSesMesgul() || simdi - OTO.kilitAn > 6000)) {
      OTO.kilitAsama = 2;
      if (O.secim !== O.dogru) sec(O.dogru);
      kilitle();
    }
  } else if (h === 'dogru') {
    // "Doğru cevap" konuşması bitince sonraki soruya geç
    if (simdi - OTO.halT > 3000 && (!(otoSesMesgul() || duyuruAktif) || simdi - OTO.halT > 25000)) sonraki();
  } else if (h === 'giris' || h === 'bitti') {
    if (!OTO.yeniZaman || OTO.yeniAnahtar !== anahtar) { OTO.yeniAnahtar = anahtar; OTO.yeniZaman = simdi + OTO_YENI_SN * 1000; }
    else if (simdi >= OTO.yeniZaman) { OTO.yeniZaman = 0; OTO.yeniAnahtar = ''; yeniOyun(); }
  }
  if (!['giris', 'bitti'].includes(h)) { OTO.yeniZaman = 0; OTO.yeniAnahtar = ''; }
  otoCiz();
}
setInterval(otoTik, 250);

// klavyeden (G) hediye bildirimi denemesi: sunucu üzerinden gerçek hediye yolunu izler
function destekTest() {
  const adlar = ['Ahmet_34', 'Zeynep.nur', 'Yusuf 🌙', 'ayse_hanim', 'Mehmet Ali', 'Fatma🌹', 'Ömer.Faruk', 'Elif_Su'];
  const ad = adlar[Math.floor(Math.random() * adlar.length)];
  const h = ['A', 'A', 'A', 'D', 'B', 'C'][Math.floor(Math.random() * 6)];
  const g = AYAR.hediyeler[h] || {};
  const m = { type: 'hediye', kullanici: { id: 'test-' + ad, ad, kadi: ad.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9_.ğüşıöç]/g, ''), avatar: '' }, harf: null,
    giftId: g.id || '', hediyeAd: g.isim || g.ad || 'Rose', adet: [1, 1, 1, 3, 5, 10][Math.floor(Math.random() * 6)] };
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); else hediyeGeldi(m);
}
merdivenCiz();
window.oyun = { O, yorumGeldi, hediyeGeldi, istek, kilitle, sec, sonraki, destekBildir, destekTest, gulHedefGeldi };
