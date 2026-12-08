// DİNİ MİLYONER — TikTok canlı yayın yarışması
// Klavye: A-D / 1-4 şık seç, Enter kilitle, Esc vazgeç, R tekrar oku, N / Space sonraki soru
//         T takip iste, L beğeni iste, H hediye iste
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
  $('#hediyeKartlari').innerHTML = HARF.map((h, i) => {
    const g = AYAR.hediyeler[h] || {};
    return `<div class="hk ${poz[i].y}" id="hk${h}" style="left:${poz[i].l}px;top:${poz[i].t}px">
      <div class="h">${h}</div><div class="say"></div>
      <div class="ikon">${hediyeIkon(g)}</div><div class="ad">${kacis(g.ad || 'Hediye')}</div>
      <div class="jt">${g.jeton ? g.jeton + ' jeton' : ''} = +${AYAR.hediyeOyDegeri} oy</div></div>`;
  }).join('');
  $('#girisHediye').innerHTML = `🎁 Köşedeki <b>hediyeler</b> de oy sayılır (1 hediye = <b>${AYAR.hediyeOyDegeri} oy</b>)`;
  hediyeSayaclari();
}
function hediyeSayaclari() {
  HARF.forEach((h, i) => {
    const el = document.querySelector(`#hk${h} .say`); if (!el) return;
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
const MUZIK_SES = PARAM.get('muzik') === '0' ? 0 : 0.32;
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
function muzikKis(kis) { if (!AC) return; muzikKazanc.gain.setTargetAtTime(kis ? MUZIK_SES * 0.28 : MUZIK_SES, AC.currentTime, 0.25); }
const EFEKT = {
  sec: () => { if (!AC) return; const t = AC.currentTime; ses(660, t, 0.25, { tip: 'triangle', vol: 0.25, hedef: efektKazanc }); ses(990, t + 0.08, 0.3, { tip: 'triangle', vol: 0.18, hedef: efektKazanc }); },
  kilit: () => { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 3; i++) ses(220 * (i + 1), t, 1.6, { tip: 'sawtooth', vol: 0.06, hedef: efektKazanc, filtre: 1200 }); },
  dogru: () => { if (!AC) return; const t = AC.currentTime; [72, 76, 79, 84, 88].forEach((n, i) => ses(nota(n), t + i * 0.09, 0.9, { tip: 'square', vol: 0.09, hedef: efektKazanc, filtre: 3500 })); ses(nota(48), t, 1.5, { tip: 'triangle', vol: 0.3, hedef: efektKazanc }); },
  yanlis: () => { if (!AC) return; const t = AC.currentTime; [64, 63, 62, 58].forEach((n, i) => ses(nota(n - 12), t + i * 0.28, 0.6, { tip: 'sawtooth', vol: 0.1, hedef: efektKazanc, filtre: 900 })); },
  joker: () => { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 6; i++) ses(nota(72 + i * 2), t + i * 0.05, 0.3, { tip: 'sine', vol: 0.12, hedef: efektKazanc }); },
  hediye: () => { if (!AC) return; const t = AC.currentTime; [84, 88, 91, 96].forEach((n, i) => ses(nota(n), t + i * 0.06, 0.5, { tip: 'sine', vol: 0.12, hedef: efektKazanc })); },
  popup: () => { if (!AC) return; const t = AC.currentTime; [67, 72, 76, 79, 84].forEach((n, i) => ses(nota(n), t + i * 0.07, 1.2, { tip: 'triangle', vol: 0.13, hedef: efektKazanc })); ses(nota(55), t, 1.4, { tip: 'sine', vol: 0.25, hedef: efektKazanc }); },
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
  const no = ++konusmaNo;
  sus(false);
  muzikKis(true);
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
    metin: () => `<div class="hsira">${HARF.map((h) => { const g = AYAR.hediyeler[h] || {}; return `<div><div class="e">${hediyeIkon(g)}</div>${kacis(g.ad || '')}<br><b>${h}</b></div>`; }).join('')}</div>
      <p>Hediyen seçtiğin şıkka <b>+${AYAR.hediyeOyDegeri} oy</b> olur!</p><div class="dua" id="popupDua"></div>`,
    tanecik: ['🎁', '🌹', '✨', '💎', '🤲'],
    sesler: [
      'Hediye gönderenlerin Allah dualarını kabul etsin. Hediye gönderenlerin Allah günahlarını affetsin. Âmin.',
      'Hediye gönderen kardeşlerimizin Allah rızkını bereketli kılsın, dualarını kabul etsin. Âmin.',
      'Hediye gönderenlerin Allah gönlüne göre versin, günahlarını affetsin. Âmin.',
      'Hediye gönderenlerden Allah razı olsun. Allah dualarını kabul etsin, sağlık ve huzur versin. Âmin.',
    ],
  },
};
const istekSira = { takip: 0, begeni: 0, hediye: 0 };
const duyuruOynatici = new Audio();
let popupZaman = null, duyuruNo = 0;
async function istek(tur) {
  const t = ISTEK[tur]; if (!t) return;
  sesBaslat();
  const sesMetni = t.sesler[istekSira[tur]++ % t.sesler.length];
  const p = $('#popup');
  p.className = tur;
  p.querySelector('.ikon').textContent = t.ikon;
  p.querySelector('h2').textContent = t.baslik;
  p.querySelector('.icerik').innerHTML = tur === 'hediye' ? t.metin() : `<p>${t.metin()}</p>`;
  const dua = $('#popupDua'); if (dua) dua.textContent = '🤲 ' + sesMetni.replace(/\s*Âmin\.?$/, '') + ' Âmin 🤲';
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
async function duyuru(metin) {
  if (!SESLENDIR) return bekle(3000);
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
  const POZ = [[204, 0], [548, 0], [204, 140], [548, 140]];
  $('#siklar').innerHTML = O.siklar.map((m, i) => `
    <div class="kutu sik" data-i="${i}" style="left:${POZ[i][0]}px;top:${POZ[i][1]}px">
      <div><span class="bar"></span><span class="harf">${HARF[i]}</span><span class="metin" style="font-size:${m.length > 24 ? 22 : m.length > 16 ? 25 : 29}px">${m}</span><span class="oy"></span></div>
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
    ? `<div class="yk hed">${avatarHtml(x)}<span class="ad">${kacis(x.ad || 'İzleyici')}</span><span class="h">${hediyeIkon(x.hediye, 'hi')} ×${x.adet}${x.harf ? ' → ' + x.harf : ''}</span></div>`
    : `<div class="yk">${avatarHtml(x)}<span class="ad">${kacis(x.ad || 'İzleyici')}</span><span class="h">${x.harf}</span></div>`).join('');
}
// ------------------------------------------------------------ TikTok hediyeleri
function hediyeGeldi(m) {
  const k = m.kullanici || {};
  const adet = Math.max(1, Number(m.adet) || 1);
  const i = HARF.indexOf(m.harf);
  const g = i >= 0 ? { ...AYAR.hediyeler[m.harf], ...(m.resim ? { resim: m.resim } : {}) } : { ad: m.hediyeAd, resim: m.resim, emoji: '🎁' };
  akis.unshift({ ...k, harf: m.harf || '', hediye: g, adet });
  if (akis.length > 6) akis.length = 6;
  akisCiz();
  EFEKT.hediye?.();
  if (i < 0) return;
  const acik = ['okuyor', 'bekliyor', 'secili'].includes(O.hal) && !O.silinen.has(i) && !O.elenen.has(i);
  const kart = $('#hk' + m.harf);
  kart.classList.remove('vurdu'); void kart.offsetWidth; kart.classList.add('vurdu');
  if (!acik) return;
  O.hediyeOy[i] += adet * (AYAR.hediyeOyDegeri || 1);
  hediyeUcur(i, g, () => { oylariCiz(); const s = document.querySelectorAll('.sik')[i]; if (s) { s.classList.remove('vurus'); void s.offsetWidth; s.classList.add('vurus'); } });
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
    sayim: O.sayim || [0, 0, 0, 0], silinen: [...O.silinen], elenen: [...O.elenen], joker: O.joker, ciftAktif: O.ciftAktif,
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
        durumIste: () => durumGonder(),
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
    hediyeKartlariCiz();
  } catch {}
}
hediyeKartlariCiz();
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
  if (O.hal === 'giris' || O.hal === 'bitti') { if (k === 'ENTER' || k === ' ') { e.preventDefault(); yeniOyun(); } return; }
  const i = HARF.indexOf(k) >= 0 ? HARF.indexOf(k) : ['1', '2', '3', '4'].indexOf(k);
  if (i >= 0) sec(i);
  else if (k === 'ENTER') kilitle();
  else if (k === 'ESCAPE') vazgec();
  else if (k === 'R') $('#bTekrar').click();
  else if (k === 'N' || k === ' ') { e.preventDefault(); sonraki(); }
});
merdivenCiz();
window.oyun = { O, yorumGeldi, hediyeGeldi, istek, kilitle, sec, sonraki };
