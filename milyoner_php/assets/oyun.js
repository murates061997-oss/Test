// Bilgi Milyoneri — tarayıcı tarafı
// Oyun kuralları sunucuda (api.php). Bu dosya ekranı çizer, sesleri çalar.
// Bütün sesler tek bir Web Audio bağlamından çalınır: telefonda hafif çalışır, otomatik oynatma engeline takılmaz.
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const HARF = ['A', 'B', 'C', 'D'];
  const PARAM = new URLSearchParams(location.search);
  const tl = (n) => n.toLocaleString('tr-TR') + ' ₺';
  let D = { hal: 'giris' };            // sunucudan gelen durum
  let mesgul = false;                   // kilitle beklemesi sürerken düğmeler kapalı
  let oylar = new Map();                // TikTok oyları (kullanıcı -> şık)

  // ================================================================ SES
  let AC = null, muzikG = null, konusG = null, efektG = null, muzikKaynak = null;
  let muzikAcik = localStorage.getItem('milyoner_muzik') !== '0' && PARAM.get('muzik') !== '0';
  const MUZIK_SES = 0.22, MUZIK_KISIK = 0.07;
  function sesAc() { // mutlaka bir dokunuş içinde çağrılır
    if (AC) { if (AC.state !== 'running') AC.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    AC = new C();
    const komp = AC.createDynamicsCompressor(); komp.connect(AC.destination);
    muzikG = AC.createGain(); muzikG.gain.value = 0; muzikG.connect(komp);
    konusG = AC.createGain(); konusG.gain.value = 1; konusG.connect(komp);
    efektG = AC.createGain(); efektG.gain.value = 0.5; efektG.connect(komp);
    // iOS: sessiz bir an çalarak bağlamı aç
    const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0);
    muzikYukle();
  }
  async function muzikYukle() {
    try {
      const r = await fetch('assets/muzik.mp3');
      const buf = await decode(await r.arrayBuffer());
      muzikKaynak = AC.createBufferSource(); muzikKaynak.buffer = buf; muzikKaynak.loop = true;
      muzikKaynak.connect(muzikG); muzikKaynak.start();
      muzikSeviye();
    } catch (e) { console.warn('müzik yüklenemedi', e); }
  }
  function decode(ab) {
    return new Promise((ok, hata) => { const p = AC.decodeAudioData(ab, ok, hata); if (p && p.catch) p.catch(hata); });
  }
  let konusuyor = false;
  function muzikSeviye() {
    if (!AC) return;
    const h = !muzikAcik ? 0 : konusuyor ? MUZIK_KISIK : MUZIK_SES;
    muzikG.gain.setTargetAtTime(h, AC.currentTime, 0.3);
  }
  $('#bMuzik').onclick = () => {
    sesAc(); muzikAcik = !muzikAcik; localStorage.setItem('milyoner_muzik', muzikAcik ? '1' : '0');
    $('#bMuzik').classList.toggle('opacity-50', !muzikAcik); muzikSeviye();
  };
  $('#bMuzik').classList.toggle('opacity-50', !muzikAcik);

  // ---- yapay zekâ okuması: hazır mp3 parçaları sırayla çalınır
  const onbellek = new Map(); // url -> Promise<AudioBuffer>
  function parcaAl(url) {
    if (!onbellek.has(url)) {
      const p = fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(decode);
      p.catch(() => onbellek.delete(url));
      onbellek.set(url, p);
      if (onbellek.size > 40) onbellek.delete(onbellek.keys().next().value);
    }
    return onbellek.get(url);
  }
  let konusmaNo = 0, calan = null;
  function sus() {
    konusmaNo++;
    try { calan && calan.stop(); } catch (e) {}
    calan = null;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    konusuyor = false; muzikSeviye();
  }
  async function konus(liste) {
    if (!liste || !liste.length || PARAM.get('ses') === '0') return;
    sus();
    const no = ++konusmaNo;
    konusuyor = true; muzikSeviye();
    const yuk = liste.map((x) => (x.url && AC ? parcaAl(x.url).catch(() => null) : Promise.resolve(null)));
    try {
      for (let i = 0; i < liste.length; i++) {
        const buf = await yuk[i];
        if (no !== konusmaNo) return;
        if (buf) await calBuffer(buf, no);
        else await tarayiciSesi(liste[i].metin);
        if (no !== konusmaNo) return;
      }
    } finally {
      if (no === konusmaNo) { konusuyor = false; muzikSeviye(); }
    }
  }
  function calBuffer(buf, no) {
    return new Promise((ok) => {
      if (no !== konusmaNo) return ok();
      const s = AC.createBufferSource(); s.buffer = buf; s.connect(konusG);
      s.onended = () => { if (calan === s) calan = null; ok(); };
      calan = s; s.start();
    });
  }
  function tarayiciSesi(m) {
    return new Promise((ok) => {
      if (!m || !('speechSynthesis' in window)) return ok();
      const u = new SpeechSynthesisUtterance(m); u.lang = 'tr-TR';
      const v = speechSynthesis.getVoices().find((x) => (x.lang || '').startsWith('tr')); if (v) u.voice = v;
      u.onend = ok; u.onerror = ok; speechSynthesis.speak(u);
      setTimeout(ok, 1500 + m.length * 120); // bazı telefonlarda onend gelmeyebilir
    });
  }
  function onYukle(liste) { if (AC && liste) liste.forEach((x) => x.url && parcaAl(x.url)); }

  // ---- efektler (kısa, kodla üretilir)
  function ton(fr, t, sure, tip = 'sine', vol = 0.2) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = tip; o.frequency.value = fr;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(g); g.connect(efektG); o.start(t); o.stop(t + sure + 0.05);
  }
  const nota = (n) => 440 * Math.pow(2, (n - 69) / 12);
  let kalpZ = null;
  const EFEKT = {
    sec: (t) => { ton(660, t, 0.2, 'triangle'); ton(990, t + 0.07, 0.25, 'triangle', 0.15); },
    kilit: (t) => { [220, 330, 440].forEach((f) => ton(f, t, 1.2, 'sawtooth', 0.04)); },
    dogru: (t) => { [72, 76, 79, 84].forEach((n, i) => ton(nota(n), t + i * 0.09, 0.8, 'triangle', 0.18)); },
    baraj: (t) => { EFEKT.dogru(t); [84, 88, 91].forEach((n, i) => ton(nota(n), t + 0.45 + i * 0.1, 0.9, 'triangle', 0.15)); },
    yanlis: (t) => { [64, 63, 62, 58].forEach((n, i) => ton(nota(n - 12), t + i * 0.25, 0.5, 'sawtooth', 0.07)); },
    ciftYanlis: (t) => EFEKT.yanlis(t),
    joker: (t) => { for (let i = 0; i < 6; i++) ton(nota(72 + i * 2), t + i * 0.05, 0.25, 'sine', 0.12); },
    zafer: (t) => { [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]].forEach((a, i) => a.forEach((n) => ton(nota(n), t + i * 0.4, 1.2, 'triangle', 0.1))); },
    cekil: () => {},
  };
  function efekt(ad) { if (AC && ad && EFEKT[ad]) EFEKT[ad](AC.currentTime); }
  function kalpAtisi(ac) {
    clearInterval(kalpZ); kalpZ = null;
    if (!ac || !AC) return;
    const vur = () => { const t = AC.currentTime; ton(55, t, 0.16, 'sine', 0.5); ton(48, t + 0.17, 0.16, 'sine', 0.35); };
    vur(); kalpZ = setInterval(vur, 850);
  }

  // ================================================================ SUNUCU
  async function api(islem, veri = {}) {
    try {
      const r = await fetch('api.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ islem, ...veri }), credentials: 'same-origin' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      bant('⚠ Bağlantı hatası, tekrar deneyin', 3000);
      return null;
    }
  }

  // ================================================================ ÇİZİM
  function bant(m, sure = 0) {
    const b = $('#bant'); b.textContent = m || '';
    clearTimeout(bant.z); if (sure) bant.z = setTimeout(() => { b.textContent = ''; }, sure);
  }
  function merdivenCiz() {
    const s = D.seviye ?? -1, od = D.oduller || [], br = D.baraj || [];
    $('#serit').innerHTML = od.map((_, i) => `<i class="${br.includes(i) ? 'baraj' : ''} ${i < s ? 'gecti' : ''} ${i === s ? 'simdi' : ''}"></i>`).join('');
    $('#merdiven').innerHTML = od.map((t, i) => ({ t, i })).reverse().map(({ t, i }) =>
      `<li class="${br.includes(i) ? 'baraj' : ''} ${i < s ? 'gecti' : ''} ${i === s ? 'simdi' : ''}"><span>${i + 1}</span><span>${br.includes(i) ? '◆ ' : ''}${tl(t)}</span></li>`).join('');
  }
  let sikImza = '';
  function ciz(kilitliSecim = -1) {
    merdivenCiz();
    if (D.hal === 'giris') return;
    $('#soruNo').textContent = `${D.seviye + 1}. Soru`;
    $('#odul').textContent = D.odul;
    $('#garanti').textContent = `Garanti: ${D.kazanc}`;
    $('#soru').textContent = D.soru;
    // şıkları yalnızca soru değişince yeniden kur (dokunma sırasında DOM sökülmesin)
    const imza = D.soru + '|' + D.siklar.join('|');
    if (imza !== sikImza) {
      sikImza = imza; oylar = new Map();
      $('#siklar').innerHTML = D.siklar.map((m, i) =>
        `<button type="button" class="sik" data-i="${i}"><span class="bar"></span><span class="harf">${HARF[i]}:</span><span class="metin"></span><span class="oy"></span></button>`).join('');
      document.querySelectorAll('.sik').forEach((el, i) => { el.querySelector('.metin').textContent = D.siklar[i]; });
    }
    document.querySelectorAll('.sik').forEach((el, i) => {
      el.className = 'sik';
      if (D.silinen.includes(i)) el.classList.add('silindi');
      if (D.elenen.includes(i)) el.classList.add('yanlis', 'elendi');
      if (i === D.secim || i === kilitliSecim) el.classList.add('secili');
      if (i === kilitliSecim) el.classList.add('kilitli');
      if (D.dogru != null && D.hal !== 'soru') {
        el.classList.remove('secili', 'kilitli');
        if (i === D.dogru) el.classList.add('dogru');
        else if (i === sonSecim) el.classList.add('yanlis');
      }
    });
    for (const j of ['j50', 'jcift', 'jdegis']) $('#' + j).classList.toggle('kullanildi', !!D.joker[j]);
    $('#jcift').classList.toggle('aktif', !!D.cift);
    const soru = D.hal === 'soru' && !mesgul, secili = soru && D.secim >= 0;
    $('#bTekrar').classList.toggle('d-none', !soru || secili);
    $('#bCekil').classList.toggle('d-none', !soru || secili || !D.cekilebilir);
    $('#bVazgec').classList.toggle('d-none', !secili);
    $('#bKilitle').classList.toggle('d-none', !secili);
    $('#bSonraki').classList.toggle('d-none', D.hal !== 'dogru' || mesgul);
    oylariCiz();
  }
  let sonSecim = -1;
  function oylariCiz() {
    const say = [0, 0, 0, 0];
    for (const h of oylar.values()) if (!D.silinen || !D.silinen.includes(h)) say[h]++;
    const top = say.reduce((a, b) => a + b, 0), max = Math.max(...say);
    document.querySelectorAll('.sik').forEach((el, i) => {
      el.querySelector('.bar').style.width = top ? (say[i] / top) * 100 + '%' : '0';
      el.querySelector('.oy').textContent = top ? `%${Math.round((say[i] / top) * 100)}` : '';
      el.classList.toggle('lider', top > 0 && say[i] === max);
    });
    $('#oyToplam').textContent = top ? `🗳 ${top} kişi oy verdi` : '';
  }
  function sonucGoster() {
    if (!D.sonuc) return;
    $('#sonucBaslik').textContent = D.sonuc.baslik;
    $('#sonucMetin').textContent = D.sonuc.metin;
    $('#sonucTutar').textContent = D.sonuc.tutar;
    bootstrap.Modal.getOrCreateInstance('#mSonuc').show();
  }

  // ================================================================ AKIŞ
  async function uygula(r, { oku = true } = {}) {
    if (!r) return;
    D = r.durum;
    if (D.secim >= 0) sonSecim = D.secim;
    ciz();
    if (oku) await konus(r.oku);
  }
  async function yeniOyun() {
    sesAc();
    $('#giris').classList.add('gizli');
    bootstrap.Modal.getOrCreateInstance('#mSonuc').hide();
    sonSecim = -1; sikImza = '';
    bant('');
    const r = await api('yeni');
    await uygula(r);
    if (D.hal === 'soru' && D.secim < 0) bant('💬 Cevaplarınızı yorumlara yazın!', 4000);
  }
  async function devam() {
    sesAc();
    $('#giris').classList.add('gizli');
    const r = await api('durum');
    await uygula(r, { oku: false });
    if (D.hal === 'bitti') sonucGoster();
    else if (D.hal === 'soru') konus((await api('tekrar'))?.oku);
  }
  async function sec(i) {
    if (D.hal !== 'soru' || mesgul) return;
    if (D.silinen.includes(i) || D.elenen.includes(i)) return;
    sesAc();
    // ekranda hemen göster, sunucuya sonra yaz
    D.secim = i; sonSecim = i; ciz(); efekt('sec'); bant(`${HARF[i]} — Son kararınız mı?`);
    const r = await api('sec', { i });
    if (r) await uygula(r);
  }
  async function vazgec() {
    if (D.hal !== 'soru' || mesgul) return;
    sus(); D.secim = -1; ciz(); bant('');
    uygula(await api('vazgec'), { oku: false });
  }
  async function kilitle() {
    if (D.hal !== 'soru' || D.secim < 0 || mesgul) return;
    sesAc(); sus();
    const secim = D.secim; sonSecim = secim;
    mesgul = true; ciz(secim);
    document.body.classList.add('gerilim');
    bant(`🔒 ${HARF[secim]} kilitlendi...`);
    efekt('kilit'); kalpAtisi(true);
    const bekleme = new Promise((r) => setTimeout(r, 2600 + Math.min(3000, (D.seviye || 0) * 220)));
    const [r] = await Promise.all([api('kilitle'), bekleme]);
    kalpAtisi(false); document.body.classList.remove('gerilim');
    mesgul = false;
    if (!r) { ciz(); return; }
    D = r.durum;
    ciz(); efekt(r.efekt);
    if (r.efekt === 'dogru' || r.efekt === 'baraj') { bant(`✅ DOĞRU! ${D.odul}`); konfeti(r.efekt === 'baraj' ? 160 : 70); }
    else if (r.efekt === 'ciftYanlis') bant('❌ Yanlış — ama çift cevap hakkınız var!', 4000);
    else if (r.efekt === 'yanlis') bant(`❌ Yanlış! Doğru cevap ${HARF[D.dogru]}`);
    else if (r.efekt === 'zafer') { bant('🏆 BİR MİLYON!'); konfeti(250); }
    await konus(r.oku);
    if (D.hal === 'bitti') setTimeout(sonucGoster, 600);
  }
  async function sonraki() {
    if (D.hal !== 'dogru' || mesgul) return;
    sus(); bant(''); sonSecim = -1;
    await uygula(await api('sonraki'));
  }
  async function cekilOnay() {
    bootstrap.Modal.getOrCreateInstance('#mCekil').hide();
    sus();
    const r = await api('cekil');
    if (!r) return;
    D = r.durum; ciz(); bant(`Doğru cevap ${HARF[D.dogru]} idi`);
    await konus(r.oku);
    sonucGoster();
  }
  async function joker(ad) {
    if (D.hal !== 'soru' || mesgul || D.joker[ad]) return;
    sesAc(); sus();
    const r = await api(ad);
    if (!r) return;
    efekt(r.efekt);
    if (ad === 'jdegis') { sonSecim = -1; bant('↻ Soru değiştirildi', 2500); }
    if (ad === 'j50') bant('%50 — İki yanlış şık silindi', 3000);
    if (ad === 'jcift') bant('x2 — Çift cevap hakkı aktif', 3000);
    await uygula(r);
  }

  // ================================================================ KONFETİ (hafif)
  const kc = $('#konfeti'), kx = kc.getContext('2d');
  let parca = [], akiyor = false;
  function konfeti(n) {
    kc.width = innerWidth; kc.height = innerHeight; // telefon belleği için cihaz pikseli kullanılmaz
    const renk = ['#f5c542', '#ffe9a0', '#ffffff', '#4b6bff', '#1fcf5a', '#ff9a1f'];
    for (let i = 0; i < n; i++) parca.push({ x: Math.random() * kc.width, y: -20 - Math.random() * kc.height * 0.5, vx: (Math.random() - 0.5) * 80,
      vy: 160 + Math.random() * 220, r: 5 + Math.random() * 7, a: Math.random() * 6, va: (Math.random() - 0.5) * 8, c: renk[i % renk.length] });
    if (parca.length > 300) parca.splice(0, parca.length - 300);
    if (!akiyor) { akiyor = true; onceki = performance.now(); requestAnimationFrame(kare); }
  }
  let onceki = 0;
  function kare(t) {
    const dt = Math.min(0.05, (t - onceki) / 1000); onceki = t;
    kx.clearRect(0, 0, kc.width, kc.height);
    for (let i = parca.length - 1; i >= 0; i--) {
      const p = parca[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.y > kc.height + 20) { parca.splice(i, 1); continue; }
      kx.save(); kx.translate(p.x, p.y); kx.rotate(p.a); kx.fillStyle = p.c; kx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); kx.restore();
    }
    if (parca.length) requestAnimationFrame(kare); else { akiyor = false; kx.clearRect(0, 0, kc.width, kc.height); }
  }

  // ================================================================ TikTok oyları (isteğe bağlı)
  // Bilgisayarda BASLAT.bat (dini_milyoner) açıkken adrese ?yorum=localhost:3002 eklenirse yorum oyları gelir.
  const YORUM = PARAM.get('yorum');
  function yorumBaglan() {
    if (!YORUM) return;
    let ws;
    try { ws = new WebSocket((YORUM.startsWith('ws') ? '' : 'ws://') + YORUM.replace(/\/$/, '') + '/ws'); } catch (e) { return; }
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.type !== 'yorum' || !m.oy || D.hal !== 'soru' || mesgul) return;
      const i = HARF.indexOf(m.oy);
      if (i < 0 || D.silinen.includes(i) || D.elenen.includes(i)) return;
      const k = m.kullanici || {}; oylar.set(k.id || k.ad, i); oylariCiz();
    };
    ws.onclose = () => setTimeout(yorumBaglan, 5000);
  }
  yorumBaglan();

  // ================================================================ TAM EKRAN
  const tamEkranMi = () => !!(document.fullscreenElement || document.webkitFullscreenElement) ||
    matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
  function tamEkranYap() {
    const el = document.documentElement;
    const f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return false;
    try {
      const p = f.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(() => { try { screen.orientation.lock('portrait').catch(() => {}); } catch (e) {} }).catch(() => {});
      return true;
    } catch (e) { return false; }
  }
  $('#bTamEkran').onclick = () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document); return;
    }
    if (!tamEkranYap()) bootstrap.Modal.getOrCreateInstance('#mTamEkran').show(); // iPhone: ana ekrana ekleme yardımı
  };
  if (tamEkranMi()) $('#bTamEkran').classList.add('d-none'); // ana ekrandan açıldıysa düğmeye gerek yok
  // Telefonda BAŞLA / DEVAM'a basınca kendiliğinden tam ekran (destekleyen tarayıcılarda)
  const telefon = matchMedia('(pointer: coarse)').matches;
  for (const id of ['#bBasla', '#bDevam']) { const b = $(id); if (b && telefon) b.addEventListener('click', () => { if (!tamEkranMi()) tamEkranYap(); }); }

  // ================================================================ DÜĞMELER
  $('#siklar').addEventListener('click', (e) => { const b = e.target.closest('.sik'); if (b) sec(Number(b.dataset.i)); });
  $('#bBasla').onclick = yeniOyun;
  if ($('#bDevam')) $('#bDevam').onclick = devam;
  $('#bYeniden').onclick = yeniOyun;
  $('#bKilitle').onclick = kilitle;
  $('#bVazgec').onclick = vazgec;
  $('#bSonraki').onclick = sonraki;
  $('#bTekrar').onclick = async () => { sesAc(); konus((await api('tekrar'))?.oku); };
  $('#bCekil').onclick = () => {
    if (D.hal !== 'soru' || !D.cekilebilir) return;
    $('#cekilMetin').textContent = tl(D.oduller[D.seviye - 1]) + ' ile ayrılırsınız.';
    bootstrap.Modal.getOrCreateInstance('#mCekil').show();
  };
  $('#bCekilEvet').onclick = cekilOnay;
  document.querySelectorAll('.joker').forEach((b) => { b.onclick = () => joker(b.dataset.joker); });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.target.closest('input,textarea')) return;
    const k = e.key.toLocaleUpperCase('tr-TR');
    if (!$('#giris').classList.contains('gizli')) { if (k === 'ENTER' || k === ' ') { e.preventDefault(); ($('#bDevam') || $('#bBasla')).click(); } return; }
    const i = HARF.indexOf(k) >= 0 ? HARF.indexOf(k) : ['1', '2', '3', '4'].indexOf(k);
    if (i >= 0) sec(i);
    else if (k === 'ENTER') { e.preventDefault(); D.hal === 'bitti' ? yeniOyun() : kilitle(); }
    else if (k === 'ESCAPE') vazgec();
    else if (k === 'R') $('#bTekrar').click();
    else if (k === 'N' || k === ' ') { e.preventDefault(); sonraki(); }
  });
  window.oyun = { get D() { return D; }, oylar, oylariCiz };
  merdivenCiz();
})();
