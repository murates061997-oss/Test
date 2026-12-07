// Bilgi Milyoneri — Dini Bilgiler Yarışması
// Klavye: A-D / 1-4 şık seç, Enter kilitle, Esc vazgeç, R tekrar oku, N / Space sonraki soru
import { SORULAR } from './sorular.js';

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
const ODULLER = [500, 1000, 2000, 3000, 5000, 7500, 15000, 30000, 60000, 125000, 250000, 400000, 600000, 800000, 1000000];
const BARAJ = [4, 9]; // 5. ve 10. soru
const tl = (n) => n.toLocaleString('tr-TR') + ' ₺';
const tlSoz = (n) => n === 1000000 ? 'bir milyon lira' : n.toLocaleString('tr-TR') + ' lira';
const HARF = ['A', 'B', 'C', 'D'];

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
function cekil() {
  if (!['okuyor', 'bekliyor', 'secili'].includes(O.hal) || O.seviye === 0) return;
  if (!confirm(`Çekilmek istiyor musunuz? ${tl(ODULLER[O.seviye - 1])} ile ayrılırsınız.`)) return;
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
  await konus('İnanılmaz! On beş sorunun hepsini doğru bildiniz ve bir milyon lirayı kazandınız! Yorumlarda yardım eden herkese teşekkürler!');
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

// ------------------------------------------------------------ sunucu bağlantısı (TikTok yorumları)
function baglan() {
  if (location.protocol === 'file:') return;
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'yorum') yorumGeldi(m);
    else if (m.type === 'durum') {
      const d = $('#durum'); d.className = m.tiktok === 'bagli' ? 'ok' : m.tiktok === 'baglaniyor' ? 'bek' : '';
      d.querySelector('span').textContent = m.kullanici ? `@${m.kullanici}${m.mesaj ? ' — ' + m.mesaj : ''}` : 'TikTok kapalı';
    } else if (m.type === 'izleyici') {
      const d = $('#durum span'); if (!d.dataset.ad) d.dataset.ad = d.textContent; d.textContent = `${d.dataset.ad} · 👁 ${m.sayi}`;
    } else if (m.type === 'komut') {
      ({ sec: () => sec(HARF.indexOf(m.deger)), kilitle, vazgec, sonraki, tekrar: () => konus(soruMetni()) })[m.komut]?.();
    }
  };
  ws.onclose = () => setTimeout(baglan, 2000);
}
baglan();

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
