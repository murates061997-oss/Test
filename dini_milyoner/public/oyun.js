// Bilgi Milyoneri — Dini Bilgiler Yarışması
// Klavye: A-D / 1-4 şık seç, Enter kilitle, Esc vazgeç, R tekrar oku, N / Space sonraki soru
import { SORULAR } from './sorular.js';
import { ODULLER, BARAJ, HARF, tlSoz, okunus, M } from './metinler.js';

const $ = (s) => document.querySelector(s);
const PARAM = new URLSearchParams(location.search);

// ------------------------------------------------------------ ekrana sığdır (dikey 1080x1920)
const sahne = $('#sahne');
function sigdir() {
  const o = Math.min(innerWidth / 1080, innerHeight / 1920);
  sahne.style.transform = `translate(-50%, -50%) scale(${o})`;
  sahne.style.transformOrigin = '50% 50%';
}
addEventListener('resize', sigdir); sigdir();

// ------------------------------------------------------------ ödül merdiveni
const tl = (n) => n.toLocaleString('tr-TR') + ' ₺';

// ------------------------------------------------------------ soru havuzu (aynı soru, havuz bitene kadar tekrar gelmez)
const KULLANILAN = 'milyoner_kullanilan';
let kullanilan = new Set(JSON.parse(localStorage.getItem(KULLANILAN) || '[]'));
function soruCek(zorluk, haric = new Set()) {
  let aday = SORULAR.map((q, i) => i).filter((i) => SORULAR[i].z === zorluk && !kullanilan.has(i) && !haric.has(i));
  if (!aday.length) { // bu zorluktaki sorular bitti: sıfırla
    for (const i of [...kullanilan]) if (SORULAR[i].z === zorluk) kullanilan.delete(i);
    aday = SORULAR.map((q, i) => i).filter((i) => SORULAR[i].z === zorluk && !haric.has(i));
  }
  const i = aday[Math.floor(Math.random() * aday.length)];
  kullanilan.add(i); localStorage.setItem(KULLANILAN, JSON.stringify([...kullanilan]));
  return i;
}
function karistir(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const zorlukOf = (seviye) => (seviye < 5 ? 1 : seviye < 10 ? 2 : 3);

// ------------------------------------------------------------ oyun durumu
const O = {
  seviye: 0, soruNo: -1, siklar: [], dogru: 0,
  hal: 'giris',          // giris | okuyor | bekliyor | secili | kilitli | dogru | yanlis | bitti
  secim: -1, silinen: new Set(), elenen: new Set(),
  joker: { j50: false, jcift: false, jdegis: false }, ciftAktif: false,
  oylar: new Map(), // kullanıcıId -> harf index
  kullanilanBuOyun: new Set(),
};

// ------------------------------------------------------------ müzik ve efektler (tamamen bu kodla üretilir — telif yok)
let AC = null, ana = null, muzikKazanc = null, efektKazanc = null;
const MUZIK_SES = PARAM.get('muzik') === '0' ? 0 : 0.2; // kısık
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
  demBaslat();
  muzikDongusu();
}
const nota = (n) => 440 * Math.pow(2, (n - 69) / 12);
// Arka plan: kısık sesli ilahi havası — Uşşak makamında ney ezgisi, alçak dem (ison) ve yumuşak def.
// Hiçbir ses dosyası kullanılmaz; her şey burada üretilir (telifsiz).
const muzik = { sonraki: 0, vurus: 0, mod: 'normal', yanki: null, ezgi: [], nota: 7, dem: null };
// Uşşak (La karar): La, Si(koma bemol), Do, Re, Mi, Fa, Sol
const USSAK = (() => { const la = 110, r = [1, 13 / 12, 32 / 27, 4 / 3, 3 / 2, 8 / 5, 16 / 9], d = []; for (let o = 0; o < 3; o++) for (const x of r) d.push(la * x * 2 ** o); d.push(880); return d; })();
function ses(frek, bas, sure, { tip = 'sine', vol = 0.1, hedef = muzikKazanc, atak = 0.01, filtre = null, yanki = false } = {}) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = tip; o.frequency.value = frek;
  g.gain.setValueAtTime(0.0001, bas); g.gain.linearRampToValueAtTime(vol, bas + atak); g.gain.exponentialRampToValueAtTime(0.0001, bas + sure);
  let son = g;
  if (filtre) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtre; g.connect(f); son = f; }
  o.connect(g); son.connect(hedef); if (yanki && muzik.yanki) son.connect(muzik.yanki);
  o.start(bas); o.stop(bas + sure + 0.05);
}
let _gurultu = null;
function gurultu() {
  if (!_gurultu) { _gurultu = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = _gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const k = AC.createBufferSource(); k.buffer = _gurultu; k.loop = true; return k;
}
// Ney: nefesli, vibratolu, notaya hafifçe kayarak giren ses
function ney(fr, t, sure, vol = 0.2) {
  const o = AC.createOscillator(), o2 = AC.createOscillator(); o2.type = 'triangle';
  for (const [x, k] of [[o, 1], [o2, 2]]) { x.frequency.setValueAtTime(fr * k * 0.982, t); x.frequency.linearRampToValueAtTime(fr * k, t + 0.15); }
  const vib = AC.createOscillator(); vib.frequency.value = 4.8;
  const vg = AC.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(fr * 0.011, t + sure * 0.6);
  vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
  const g = AC.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.25);
  g.gain.setValueAtTime(vol * 0.85, t + sure * 0.75); g.gain.linearRampToValueAtTime(0, t + sure + 0.3);
  const g2 = AC.createGain(); g2.gain.value = 0.1; o.connect(g); o2.connect(g2).connect(g);
  const n = gurultu(), bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr * 3; bp.Q.value = 2.5;
  const ng = AC.createGain(); ng.gain.value = 0.06; n.connect(bp).connect(ng).connect(g);
  g.connect(muzikKazanc); if (muzik.yanki) g.connect(muzik.yanki);
  for (const x of [o, o2, vib, n]) { x.start(t); x.stop(t + sure + 0.4); }
}
// Def: "düm" (pes) ve "tek" (tiz)
function def(t, tur, vol = 1) {
  if (tur === 'dum') {
    const o = AC.createOscillator(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.25);
    const g = AC.createGain(); g.gain.setValueAtTime(0.3 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g).connect(muzikKazanc); o.start(t); o.stop(t + 0.5);
  }
  const n = gurultu(), f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = tur === 'dum' ? 380 : 2400; f.Q.value = 1.2;
  const g = AC.createGain(); g.gain.setValueAtTime((tur === 'dum' ? 0.06 : 0.07) * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + (tur === 'dum' ? 0.15 : 0.08));
  n.connect(f).connect(g).connect(muzikKazanc); n.start(t); n.stop(t + 0.2);
}
// Dem: alçak La + Mi, yavaşça nefes alır
function demBaslat() {
  const g = AC.createGain(); g.gain.value = 0.12;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 450;
  g.connect(f).connect(muzikKazanc);
  for (const [fr, tip, v] of [[55, 'sawtooth', 0.2], [55.15, 'sawtooth', 0.16], [82.5, 'triangle', 0.22], [110, 'triangle', 0.1]]) {
    const o = AC.createOscillator(); o.type = tip; o.frequency.value = fr; const og = AC.createGain(); og.gain.value = v; o.connect(og).connect(g); o.start();
  }
  const lfo = AC.createOscillator(); lfo.frequency.value = 0.08; const lg = AC.createGain(); lg.gain.value = 0.04; lfo.connect(lg).connect(g.gain); lfo.start();
  muzik.dem = { g, f };
}
// Uşşak seyrine uygun bir ezgi cümlesi: güçlü (Re) etrafında gezinip La'da karar verir
function cumleUret() {
  const c = [], hedef = Math.random() < 0.5 ? 10 : 7; // 10 = Re (güçlü), 7 = La (karar)
  let n = muzik.nota; const uz = 5 + Math.floor(Math.random() * 4);
  for (let i = 0; i < uz; i++) {
    let adim = [-1, -1, 1, 1, 2, -2, 0][Math.floor(Math.random() * 7)];
    if (i > uz - 3) adim = Math.sign(hedef - n) || 0;
    n = Math.max(6, Math.min(14, n + adim));
    c.push({ n, v: i === uz - 1 ? 4 : [1, 1, 2, 2, 1.5][Math.floor(Math.random() * 5)] });
  }
  c[c.length - 1].n = hedef; muzik.nota = hedef;
  c.push({ n: null, v: 2 + Math.floor(Math.random() * 2) }); // nefes arası
  return c;
}
function muzikDongusu() {
  const vurus = muzik.mod === 'gerilim' ? 0.55 : 0.82; // saniye
  if (muzik.dem) {
    muzik.dem.f.frequency.setTargetAtTime(muzik.mod === 'gerilim' ? 750 : 450, AC.currentTime, 0.5);
    muzik.dem.g.gain.setTargetAtTime(muzik.mod === 'sessiz' ? 0 : muzik.mod === 'gerilim' ? 0.17 : 0.12, AC.currentTime, 0.5);
  }
  while (muzik.sonraki < AC.currentTime + 0.4) {
    const t = Math.max(muzik.sonraki, AC.currentTime), v = muzik.vurus;
    if (muzik.mod !== 'sessiz') {
      // Sofyan usulü (4 zaman): düm . tek-ke tek
      if (v % 4 === 0) def(t, 'dum');
      if (v % 4 === 2) { def(t, 'tek'); def(t + vurus / 2, 'tek', 0.5); }
      if (v % 4 === 3) def(t, 'tek', 0.7);
      if (muzik.mod === 'gerilim') {
        if (v % 2 === 0) { ses(55, t, 0.18, { vol: 0.35, filtre: 200 }); ses(50, t + 0.16, 0.18, { vol: 0.25, filtre: 200 }); }
      } else {
        if (!muzik.ezgi.length) muzik.ezgi = cumleUret();
        if (muzik.kalan > 0) muzik.kalan--;
        else {
          const not = muzik.ezgi.shift();
          if (not.n != null) ney(USSAK[not.n], t, not.v * vurus * 0.95, 0.18);
          muzik.kalan = Math.ceil(not.v) - 1;
        }
      }
    }
    muzik.vurus++; muzik.sonraki = t + vurus;
  }
  setTimeout(muzikDongusu, 80);
}
function muzikKis(kis) { if (!AC) return; muzikKazanc.gain.setTargetAtTime(kis ? MUZIK_SES * 0.28 : MUZIK_SES, AC.currentTime, 0.25); }
const EFEKT = {
  sec: () => { if (!AC) return; const t = AC.currentTime; ses(660, t, 0.25, { tip: 'triangle', vol: 0.25, hedef: efektKazanc }); ses(990, t + 0.08, 0.3, { tip: 'triangle', vol: 0.18, hedef: efektKazanc }); },
  kilit: () => { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 3; i++) ses(220 * (i + 1), t, 1.6, { tip: 'sawtooth', vol: 0.06, hedef: efektKazanc, filtre: 1200 }); },
  dogru: () => { if (!AC) return; const t = AC.currentTime; [72, 76, 79, 84, 88].forEach((n, i) => ses(nota(n), t + i * 0.09, 0.9, { tip: 'square', vol: 0.09, hedef: efektKazanc, filtre: 3500 })); ses(nota(48), t, 1.5, { tip: 'triangle', vol: 0.3, hedef: efektKazanc }); },
  yanlis: () => { if (!AC) return; const t = AC.currentTime; [64, 63, 62, 58].forEach((n, i) => ses(nota(n - 12), t + i * 0.28, 0.6, { tip: 'sawtooth', vol: 0.1, hedef: efektKazanc, filtre: 900 })); },
  joker: () => { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 6; i++) ses(nota(72 + i * 2), t + i * 0.05, 0.3, { tip: 'sine', vol: 0.12, hedef: efektKazanc }); },
  buyukZafer: () => { if (!AC) return; const t = AC.currentTime; [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((ak, i) => ak.forEach((n) => ses(nota(n), t + i * 0.45, 1.4, { tip: 'square', vol: 0.06, hedef: efektKazanc, filtre: 3000 }))); },
};

// ------------------------------------------------------------ seslendirme
// 1) ses/ klasöründe önceden üretilmiş yapay zekâ sesi varsa onu çalar (hosting'de böyle çalışır)
// 2) yoksa yerel Node sunucusundan anlık üretir (/tts)
// 3) o da yoksa tarayıcının kendi Türkçe sesini kullanır
const SESLENDIR = PARAM.get('ses') !== '0';
let konusmaNo = 0, calan = null;
let LISTE = {};
const listeHazir = fetch('ses/liste.json').then((r) => (r.ok ? r.json() : {})).then((l) => { LISTE = l; }).catch(() => {});
const SUNUCU = location.protocol === 'file:' ? Promise.resolve(false)
  : fetch('tts?yokla=1').then((r) => r.status === 204).catch(() => false);
let sunucuVar = false; SUNUCU.then((v) => { sunucuVar = v; });
function adres(parca) {
  const t = okunus(parca);
  if (LISTE[t]) return 'ses/' + LISTE[t];
  if (sunucuVar) return 'tts?m=' + encodeURIComponent(t);
  return null;
}
// parçalardan çalma listesi: listede olmayan ardışık parçalar sunucuya tek seferde gönderilir
async function calmaListesi(parcalar) {
  await listeHazir; await SUNUCU;
  const l = [];
  for (const p of parcalar.map(okunus).filter(Boolean)) {
    if (LISTE[p]) { l.push({ url: 'ses/' + LISTE[p] }); continue; }
    const son = l[l.length - 1];
    if (son && !son.url) son.metin += ' ' + p; else l.push({ metin: p });
  }
  for (const x of l) if (!x.url && sunucuVar) x.url = 'tts?m=' + encodeURIComponent(x.metin);
  for (const x of l) if (x.url) { x.ses = new Audio(x.url); x.ses.preload = 'auto'; }
  return l;
}
async function konus(parcalar) {
  if (!SESLENDIR || !parcalar?.length) return;
  sus(false);
  const no = ++konusmaNo;
  muzikKis(true);
  try {
    const l = await calmaListesi(parcalar);
    for (const x of l) {
      if (no !== konusmaNo) return;
      if (x.ses) {
        calan = x.ses;
        const oldu = await new Promise((ok) => {
          x.ses.onended = () => ok(true); x.ses.onerror = () => ok(false);
          x.ses.play().catch(() => ok(false));
        });
        if (oldu) continue;
      }
      if (no !== konusmaNo) return;
      await tarayiciSesi(x.metin || '');
    }
  } finally {
    if (no === konusmaNo) muzikKis(false);
  }
}
function tarayiciSesi(m) {
  return new Promise((ok) => {
    if (!m || !('speechSynthesis' in window)) return ok();
    const u = new SpeechSynthesisUtterance(m); u.lang = 'tr-TR'; u.rate = 1;
    const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith('tr')); if (v) u.voice = v;
    u.onend = ok; u.onerror = ok; speechSynthesis.speak(u);
  });
}
function sus(muzikAc = true) {
  konusmaNo++;
  try { calan?.pause(); } catch {}
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (muzikAc) muzikKis(false);
}
// bir sonraki sorunun sesini önceden indir (geçişte bekleme olmaz)
function onYukle(parcalar) { if (SESLENDIR) calmaListesi(parcalar).then((l) => l.forEach((x) => x.url && fetch(x.url).catch(() => {}))); }

// ------------------------------------------------------------ çizim
function merdivenCiz() {
  $('#merdiven').innerHTML = ODULLER.map((t, i) => ({ t, i })).reverse().map(({ t, i }) =>
    `<div class="bas ${BARAJ.includes(i) ? 'baraj' : ''} ${i === O.seviye && O.hal !== 'giris' ? 'simdi' : ''} ${i < O.seviye ? 'gecti' : ''}"><span class="n">${i + 1}</span><span>${BARAJ.includes(i) ? '◆ ' : ''}${tl(t)}</span></div>`).join('');
}
function odulCiz() { $('#odul').innerHTML = `${O.seviye + 1}. Soru • <b>${tl(ODULLER[O.seviye])}</b>`; }
function siklariKur() {
  const q = SORULAR[O.soruNo];
  $('#soru').firstElementChild.textContent = q.s;
  $('#soru').firstElementChild.style.fontSize = q.s.length > 110 ? '38px' : q.s.length > 80 ? '41px' : '44px';
  $('#siklar').innerHTML = O.siklar.map((m, i) => `
    <div class="kutu sik" data-i="${i}" style="top:${i * 120}px">
      <div><span class="bar"></span><span class="harf">${HARF[i]}:</span><span class="metin">${m}</span><span class="oy"></span></div>
    </div>`).join('');
  document.querySelectorAll('.sik').forEach((el) => el.addEventListener('click', () => sec(Number(el.dataset.i))));
  oylariCiz();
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
  merdivenCiz(); odulCiz();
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
  const top = say.reduce((a, b) => a + b, 0);
  const max = Math.max(...say);
  document.querySelectorAll('.sik').forEach((el, i) => {
    const y = top ? Math.round((say[i] / top) * 100) : 0;
    el.querySelector('.bar').style.width = (top ? (say[i] / top) * 100 : 0) + '%';
    el.querySelector('.oy').textContent = top ? `%${y} · ${say[i]}` : '';
    el.classList.toggle('lider', top > 0 && say[i] === max);
  });
  $('#oyToplam').textContent = top ? `🗳 ${top} kişi oy verdi` : 'Henüz oy yok — ilk sen yaz!';
}
function yorumGeldi(m) {
  if (!m.oy) return;
  const i = HARF.indexOf(m.oy);
  if (i < 0) return;
  const k = m.kullanici || {};
  const acik = ['okuyor', 'bekliyor', 'secili'].includes(O.hal);
  if (acik && !O.silinen.has(i) && !O.elenen.has(i)) { O.oylar.set(k.id || k.ad, i); oylariCiz(); }
  akis.unshift({ ...k, harf: m.oy });
  if (akis.length > 5) akis.length = 5;
  $('#akis').innerHTML = akis.map((x) => `<div class="yk">${x.avatar ? `<img src="${x.avatar}" referrerpolicy="no-referrer">` : `<span class="av">${(x.ad || '?')[0].toUpperCase()}</span>`}
    <span class="ad">${kacis(x.ad || 'İzleyici')}</span><span class="h">${x.harf}</span></div>`).join('');
}
const kacis = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------ akış
function soruMetni(no = O.soruNo, siklar = O.siklar, seviye = O.seviye) {
  const q = SORULAR[no];
  return M.soru(seviye, q.s, siklar);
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
  O.secim = -1; O.silinen = new Set(); O.elenen = new Set(); O.oylar = new Map(); O.ciftAktif = false;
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
  konus(M.sec(i));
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
    konus(M.dogru(O.seviye));
  } else if (O.ciftAktif) {
    // çift cevap jokeri: ilk yanlışta bir hak daha
    O.elenen.add(O.secim); O.ciftAktif = false; O.secim = -1; O.hal = 'bekliyor';
    EFEKT.yanlis(); sikDurumu(); bant('❌ Yanlış — ama çift cevap hakkınız var!', 4000);
    konus(M.ciftYanlis());
  } else {
    O.hal = 'yanlis'; EFEKT.yanlis(); sikDurumu();
    const baraj = [...BARAJ].reverse().find((b) => b < O.seviye);
    const kazanc = baraj != null ? ODULLER[baraj] : 0;
    bant(`❌ Yanlış! Doğru cevap ${HARF[O.dogru]}`);
    await konus(M.yanlis(O.dogru, O.siklar[O.dogru]));
    await bekle(1200);
    bitir('YARIŞMA BİTTİ', `Doğru cevap: ${HARF[O.dogru]}) ${O.siklar[O.dogru]}<br>Kazandığınız ödül`, kazanc);
  }
}
function sonraki() {
  if (O.hal !== 'dogru') return;
  sus(); O.seviye++; soruBaslat();
}
function cekil() {
  if (!['okuyor', 'bekliyor', 'secili'].includes(O.hal) || O.seviye === 0) return;
  if (!confirm(`Çekilmek istiyor musunuz? ${tl(ODULLER[O.seviye - 1])} ile ayrılırsınız.`)) return;
  sus();
  O.secim = -1; O.hal = 'bitti'; sikDurumu();
  const kazanc = ODULLER[O.seviye - 1];
  bant(`Doğru cevap ${HARF[O.dogru]} idi`);
  document.querySelectorAll('.sik')[O.dogru].classList.add('dogru');
  konus(M.cekil(O.dogru, kazanc))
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
  await konus(M.buyukOdul());
}
function yeniOyun() {
  sus();
  $('#sonuc').classList.remove('acik'); $('#giris').classList.remove('acik');
  O.seviye = 0; O.hazir = null; O.joker = { j50: false, jcift: false, jdegis: false }; O.kullanilanBuOyun = new Set();
  sesBaslat();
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
  konus(M.joker50(kalan[0], kalan[1]));
}
function jokerCift() {
  if (O.joker.jcift || !['okuyor', 'bekliyor', 'secili'].includes(O.hal)) return;
  sesBaslat(); O.joker.jcift = true; O.ciftAktif = true; EFEKT.joker(); sikDurumu();
  bant('x2 — Çift cevap hakkı aktif', 3000);
  konus(M.jokerCift());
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

// ------------------------------------------------------------ sunucu bağlantısı (TikTok yorumları)
// Hosting'de TikTok yorumları okunamaz (TikTok tarayıcıya izin vermez). İstersen bilgisayarında
// BASLAT.bat açıkken adrese ?yorum=localhost:3002 ekle: yorumlar yerel sunucudan gelir.
const YORUM_SUNUCU = PARAM.get('yorum');
let wsDeneme = 0;
async function baglan() {
  if (location.protocol === 'file:' && !YORUM_SUNUCU) return;
  if (!YORUM_SUNUCU && !(await SUNUCU)) { durumYaz('', 'Hosting modu · yorum oylaması kapalı'); return; }
  const hedef = YORUM_SUNUCU ? `${YORUM_SUNUCU.startsWith('ws') ? '' : 'ws://'}${YORUM_SUNUCU.replace(/\/$/, '')}/ws`
    : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
  const ws = new WebSocket(hedef);
  ws.onopen = () => { wsDeneme = 0; };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'yorum') yorumGeldi(m);
    else if (m.type === 'durum') durumYaz(m.tiktok === 'bagli' ? 'ok' : m.tiktok === 'baglaniyor' ? 'bek' : '', m.kullanici ? `@${m.kullanici}${m.mesaj ? ' — ' + m.mesaj : ''}` : 'TikTok kapalı');
    else if (m.type === 'izleyici') {
      const d = $('#durum span'); if (!d.dataset.ad) d.dataset.ad = d.textContent; d.textContent = `${d.dataset.ad} · 👁 ${m.sayi}`;
    } else if (m.type === 'komut') {
      ({ sec: () => sec(HARF.indexOf(m.deger)), kilitle, vazgec, sonraki, tekrar: () => konus(soruMetni()) })[m.komut]?.();
    }
  };
  ws.onclose = () => { if (++wsDeneme === 3) durumYaz('', 'Yorum sunucusu bağlı değil'); setTimeout(baglan, Math.min(15000, 2000 * wsDeneme)); };
}
function durumYaz(sinif, metin) { const d = $('#durum'); d.className = sinif; const sp = d.querySelector('span'); sp.textContent = metin; delete sp.dataset.ad; }
baglan();

// ------------------------------------------------------------ düğmeler ve klavye
$('#bBasla').onclick = yeniOyun;
$('#bYeniden').onclick = yeniOyun;
$('#bKilitle').onclick = kilitle;
$('#bVazgec').onclick = vazgec;
$('#bSonraki').onclick = sonraki;
$('#bCekil').onclick = cekil;
$('#bTekrar').onclick = () => { sesBaslat(); konus(O.hal === 'secili' ? M.sec(O.secim) : soruMetni()); };
$('#j50').onclick = joker50; $('#jcift').onclick = jokerCift; $('#jdegis').onclick = jokerDegis;
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLocaleUpperCase('tr-TR');
  if (O.hal === 'giris' || O.hal === 'bitti') { if (k === 'ENTER' || k === ' ') { e.preventDefault(); yeniOyun(); } return; }
  const i = HARF.indexOf(k) >= 0 ? HARF.indexOf(k) : ['1', '2', '3', '4'].indexOf(k);
  if (i >= 0) sec(i);
  else if (k === 'ENTER') kilitle();
  else if (k === 'ESCAPE') vazgec();
  else if (k === 'R') $('#bTekrar').click();
  else if (k === 'N' || k === ' ') { e.preventDefault(); sonraki(); }
});
merdivenCiz();
window.oyun = { O, yorumGeldi, kilitle, sec, sonraki };
