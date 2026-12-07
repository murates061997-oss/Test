// Fotoğraftan canlı fal odası: resim (falci.webp) her karede yeniden çizilir ve üzerine
// göz kırpma, konuşan dudak, titreyen mumlar, parlayan lamba/küre, tütsü dumanı, fincan buharı,
// havada uçuşan toz ve iki katmanlı derinlik (ön plandaki sandalye daha çok kayar) eklenir.
// Tüm koordinatlar resmin kendi pikselleridir (941 x 1672).

const RW = 941, RH = 1672;
const W = 1080, H = 1920;

// --- resimdeki noktalar
const GOZLER = [
  { x: 598.5, y: 337, w: 30, h: 11, aci: -0.32 },   // sol (izleyiciye göre)
  { x: 660.5, y: 315.5, w: 30, h: 11, aci: -0.32 }, // sağ
];
const AGIZ = { x: 648.5, y: 392.5, aci: -0.26, gen: 66, ust: 14, alt: 26 };
const ALEVLER = [
  { x: 224.5, y: 620, w: 12, h: 34, isik: 1.0 },    // sol mum
  { x: 919, y: 744, w: 11, h: 30, isik: 0.9 },      // sağ fener içindeki mum
];
const PARILTI = [
  { x: 224, y: 600, r: 150, renk: '255,170,70', g: 0.30 },   // sol mum hâlesi
  { x: 285, y: 751, r: 70, renk: '255,150,60', g: 0.35 },    // mozaik mumluk
  { x: 907, y: 760, r: 120, renk: '255,160,70', g: 0.30 },   // sağ fener
  { x: 265, y: 407, r: 120, renk: '255,140,60', g: 0.28 },   // mozaik lamba
];
const KURE = { x: 305.5, y: 589.5, r: 52 };
const TUTSU = { x: 412, y: 390 };
const FINCAN = { x: 503, y: 784 };
// ön plandaki sandalyenin kabaca sınırı (derinlik için ayrı katman)
const SANDALYE = [[0, 760], [90, 772], [170, 818], [222, 900], [236, 1008], [330, 1012], [352, 1080], [332, 1172],
  [480, 1166], [604, 1228], [668, 1318], [664, 1424], [640, 1672], [0, 1672]];

function tuval(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

export async function fotoSahneKur(kap, ayar = {}) {
  const resim = new Image();
  // decode() arka plandaki pencerede bekletilebiliyor; onload hemen gelir
  await new Promise((tamam, hata) => { resim.onload = tamam; resim.onerror = hata; resim.src = ayar.resim || 'falci.webp'; });

  // HD resim gelirse (ör. 2 kat), koordinatlar yine RW x RH üzerinden; resim RW x RH'ye ölçeklenerek çizilir
  const K = resim.naturalWidth / RW;
  const cv = tuval(W, H);
  kap.prepend(cv);
  const c = cv.getContext('2d');
  c.imageSmoothingQuality = 'high';

  // --- sandalye katmanı (kenarları yumuşatılmış)
  const sandalye = tuval(Math.round(RW * K), Math.round(RH * K));
  {
    const m = tuval(RW, RH), mc = m.getContext('2d');
    mc.filter = 'blur(4px)'; mc.fillStyle = '#fff';
    mc.beginPath(); SANDALYE.forEach(([x, y], i) => (i ? mc.lineTo(x, y) : mc.moveTo(x, y))); mc.closePath(); mc.fill();
    const sc = sandalye.getContext('2d');
    sc.drawImage(resim, 0, 0);
    sc.globalCompositeOperation = 'destination-in'; sc.drawImage(m, 0, 0, sandalye.width, sandalye.height);
  }

  // --- yüz parçaları: göz ve ağız bölgeleri, yatay olacak şekilde döndürülüp ayrı tuvallere alınır
  const BOY = 4; // parçalar 4 kat çözünürlükte (kenarlar keskin kalsın)
  function parcaAl(x, y, aci, w, h) {
    const p = tuval(w * BOY, h * BOY), pc = p.getContext('2d');
    pc.imageSmoothingQuality = 'high';
    pc.scale(BOY, BOY); pc.translate(w / 2, h / 2); pc.rotate(-aci); pc.translate(-x, -y);
    pc.drawImage(resim, 0, 0, RW, RH);
    return p;
  }
  const gozParca = GOZLER.map((g) => ({ ...g, pw: 48, ph: 34, src: parcaAl(g.x, g.y, g.aci, 48, 34), cv: tuval(48 * BOY, 34 * BOY) }));
  const agizP = { pw: 92, ph: 64 };
  const agizSrc = parcaAl(AGIZ.x, AGIZ.y, AGIZ.aci, agizP.pw, agizP.ph);
  const agizCv = tuval(agizP.pw * BOY, agizP.ph * BOY);
  const agizMaske = (() => {
    const m = tuval(agizP.pw * BOY, agizP.ph * BOY), mc = m.getContext('2d');
    mc.scale(BOY, BOY);
    const g = mc.createRadialGradient(agizP.pw / 2, agizP.ph / 2 + 3, 4, agizP.pw / 2, agizP.ph / 2 + 3, 40);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.62, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mc.save(); mc.translate(agizP.pw / 2, agizP.ph / 2 + 3); mc.scale(1, 0.62); mc.translate(-agizP.pw / 2, -(agizP.ph / 2 + 3));
    mc.fillStyle = g; mc.fillRect(0, 0, agizP.pw, agizP.ph * 2); mc.restore();
    return m;
  })();

  function gozCiz(g, kapali) {
    const pc = g.cv.getContext('2d');
    const { pw, ph } = g;
    pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, pw * BOY, ph * BOY);
    pc.drawImage(g.src, 0, 0);
    if (kapali <= 0.02) return false;
    pc.scale(BOY, BOY);
    const cx = pw / 2, cy = ph / 2;
    const ust = cy - g.h / 2 - 0.5;          // göz açıklığının üstü
    const kapak = 6;                          // üstteki kapak derisi kalınlığı
    const kenar = ust + (g.h + 1.5) * kapali; // kapağın ulaştığı yer
    pc.save();
    pc.beginPath(); pc.ellipse(cx, cy, g.w / 2 + 2, g.h / 2 + 2.5, 0, 0, Math.PI * 2); pc.clip();
    // kapak derisini aşağı doğru ger
    pc.drawImage(g.src, 0, (ust - kapak) * BOY, pw * BOY, kapak * BOY, 0, ust - kapak, pw, kenar - (ust - kapak));
    pc.restore();
    // kirpik çizgisi
    pc.strokeStyle = 'rgba(25,10,6,0.85)'; pc.lineWidth = 1.6; pc.lineCap = 'round';
    pc.beginPath();
    pc.moveTo(cx - g.w / 2 + 1, cy + 0.5);
    pc.quadraticCurveTo(cx, kenar + 1.5 * (1 - kapali) + 1, cx + g.w / 2 + 1, cy - 1);
    pc.stroke();
    return true;
  }

  function agizCiz(acik) {
    const pc = agizCv.getContext('2d');
    const { pw, ph } = agizP;
    pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, pw * BOY, ph * BOY);
    if (acik <= 0.03) return false;
    pc.scale(BOY, BOY);
    const cx = pw / 2, cy = ph / 2;
    const d = acik * 6.5; // çene düşüşü (piksel)
    // ağız içi (dudakların arası)
    pc.save();
    pc.fillStyle = '#2a0a0c';
    pc.beginPath(); pc.ellipse(cx + 1, cy + d * 0.45, 22, d * 0.62 + 0.6, 0, 0, Math.PI * 2); pc.fill();
    if (d > 2.5) { // üst dişler
      pc.fillStyle = 'rgba(235,225,215,0.85)';
      pc.beginPath(); pc.ellipse(cx + 1, cy + 0.4, 15, Math.min(2.2, d * 0.28), 0, 0, Math.PI); pc.fill();
    }
    pc.restore();
    // satır satır: çizginin üstü hafif kalkar, altı (alt dudak + çene) iner, uzaklaştıkça etki azalır
    for (let y = 0; y < ph; y += 0.5) {
      const uz = y - cy;
      let kay;
      if (uz < 0) kay = -d * 0.18 * Math.max(0, 1 + uz / 10);
      else kay = d * Math.pow(Math.max(0, 1 - uz / 30), 0.8);
      if (uz >= 0 && uz < 1) continue; // dudak çizgisi: ağız içi görünsün
      pc.drawImage(agizSrc, 0, y * BOY, pw * BOY, 0.5 * BOY, 0, y + kay, pw, 0.5 + 0.05);
    }
    // kenarlara doğru yumuşak geçiş
    pc.setTransform(1, 0, 0, 1, 0, 0);
    pc.globalCompositeOperation = 'destination-in';
    pc.drawImage(agizMaske, 0, 0);
    pc.globalCompositeOperation = 'source-over';
    return true;
  }

  // --- parçacıklar
  const rnd = (a, b) => a + Math.random() * (b - a);
  const duman = Array.from({ length: 34 }, () => ({ yas: rnd(0, 6), omur: rnd(4.5, 6.5), sap: rnd(-1, 1), boy: rnd(0.7, 1.3) }));
  const buhar = Array.from({ length: 10 }, () => ({ yas: rnd(0, 3), omur: rnd(2.2, 3.2), sap: rnd(-1, 1) }));
  const toz = Array.from({ length: 70 }, () => ({ x: rnd(0, RW), y: rnd(0, RH), z: rnd(0.3, 1.6), hiz: rnd(4, 14), faz: rnd(0, 6) }));
  const kureSis = Array.from({ length: 6 }, (_, i) => ({ a: (i / 6) * Math.PI * 2, r: rnd(12, 30), hiz: rnd(0.3, 0.8) * (i % 2 ? 1 : -1), renk: ['170,120,255', '110,190,255', '255,130,220'][i % 3] }));

  // yumuşak nokta dokusu
  const nokta = tuval(64, 64);
  { const n = nokta.getContext('2d'); const g = n.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); n.fillStyle = g; n.fillRect(0, 0, 64, 64); }

  // --- durum
  let kirpma = { t: -1, sonraki: 1.5 };
  let agizAcik = 0;
  let simge = null, simgeOpak = 0, simgeHedef = 0;
  let parlak = 0;
  let yakinlik = 0;
  // kamera çekimleri (resim koordinatı: odak noktası + yakınlık)
  const CEKIMLER = {
    genis: { z: 1.045, x: 470, y: 760 },
    orta: { z: 1.25, x: 560, y: 560 },   // falcı belden yukarı + masa ucu
    yakin: { z: 1.5, x: 625, y: 390 },  // yüz
    masa: { z: 1.32, x: 420, y: 700 },   // kristal küre, fincan, kartlar
  };
  const cekim = { ad: 'genis', bitis: 6, okuyor: false };
  const kam = { ...CEKIMLER.genis };

  function simgeGoster(emoji) {
    if (emoji) simge = emoji;
    simgeHedef = emoji ? 1 : 0;
  }

  function kare(t, dt, d) {
    // göz kırpma (zaman zaman çift)
    if (kirpma.t < 0 && t > kirpma.sonraki) kirpma.t = 0;
    let kapali = 0;
    if (kirpma.t >= 0) {
      kirpma.t += dt;
      const k = kirpma.t / 0.17;
      kapali = k < 0.45 ? k / 0.45 : Math.max(0, 1 - (k - 0.45) / 0.55);
      if (k >= 1) { kirpma.t = -1; kirpma.sonraki = t + (Math.random() < 0.15 ? 0.25 : rnd(2.2, 5.5)); }
    }
    if (window.__gozKapali != null) kapali = window.__gozKapali; // geliştirme testi
    // konuşma
    let hedef = 0;
    if (d.konusuyor) {
      const n = Math.abs(Math.sin(t * 12.7) * 0.55 + Math.sin(t * 7.9 + 1.3) * 0.35 + Math.sin(t * 19.1) * 0.1);
      hedef = 0.15 + n * 0.85 * (0.65 + 0.35 * (d.nabiz || 0));
    }
    agizAcik += (hedef - agizAcik) * Math.min(1, dt * 20);
    parlak += ((d.okuyor ? 1 : 0) - parlak) * Math.min(1, dt * 1.2);
    yakinlik += ((d.okuyor ? 1 : 0) - yakinlik) * Math.min(1, dt * 0.35);
    simgeOpak += (simgeHedef - simgeOpak) * Math.min(1, dt * 1.8);

    // kamera: çekim değiştirir (geniş / orta / yakın yüz / masa), aralarında yumuşakça kayar
    if (t >= cekim.bitis || cekim.okuyor !== !!d.okuyor) {
      const okurken = !!d.okuyor;
      const once = cekim.ad;
      let secenek;
      if (okurken) secenek = once === 'yakin' ? ['orta', 'masa', 'genis'] : once === 'orta' ? ['yakin', 'yakin', 'masa'] : ['yakin', 'orta'];
      else secenek = once === 'genis' ? ['genis', 'genis', 'orta', 'yakin'] : ['genis'];
      if (cekim.okuyor !== okurken && okurken) secenek = ['orta'];   // fal başlarken önce yaklaş
      if (cekim.okuyor !== okurken && !okurken) secenek = ['genis']; // fal bitince geniş açıya dön
      cekim.ad = secenek[Math.floor(Math.random() * secenek.length)];
      cekim.okuyor = okurken;
      const sure = cekim.ad === 'genis' ? (okurken ? 5 : rnd(9, 16)) : cekim.ad === 'yakin' ? rnd(5, 8) : rnd(6, 9);
      cekim.bitis = t + sure;
    }
    const hedefCekim = window.__cekim ? CEKIMLER[window.__cekim] : CEKIMLER[cekim.ad];
    const yumus = Math.min(1, dt * 0.55);
    for (const k of ['z', 'x', 'y']) kam[k] += (hedefCekim[k] - kam[k]) * yumus;
    const olcek0 = W / RW;
    const z = kam.z + Math.sin(t * 0.09) * 0.012;
    const odakX = kam.x, odakY = kam.y;
    const kx = Math.sin(t * 0.071) * 9, ky = Math.sin(t * 0.053 + 1) * 6;
    // görüntünün kenardan taşmaması için odak noktasını sınırla
    const yarimW = (W / (olcek0 * z)) / 2, yarimH = (H / (olcek0 * z)) / 2;
    const fx = Math.min(RW - yarimW - 12, Math.max(yarimW + 12, odakX));
    const fy = Math.min(RH - yarimH - 12, Math.max(yarimH + 12, odakY));
    const yerles = (katsayi) => {
      c.setTransform(olcek0 * z, 0, 0, olcek0 * z, W / 2 - fx * olcek0 * z + kx * katsayi * olcek0, H / 2 - fy * olcek0 * z + ky * katsayi * olcek0);
    };

    // 1) arka plan + falcı
    yerles(0.6);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.drawImage(resim, 0, 0, RW, RH);

    // 2) gözler
    for (const g of gozParca) {
      if (gozCiz(g, kapali)) {
        c.save(); c.translate(g.x, g.y); c.rotate(g.aci);
        c.drawImage(g.cv, -g.pw / 2, -g.ph / 2, g.pw, g.ph);
        c.restore();
      }
    }
    // 3) ağız
    if (agizCiz(agizAcik)) {
      c.save(); c.translate(AGIZ.x, AGIZ.y); c.rotate(AGIZ.aci);
      c.drawImage(agizCv, -agizP.pw / 2, -agizP.ph / 2, agizP.pw, agizP.ph);
      c.restore();
    }

    // 4) ışıklar: mum titremesi, lamba, genel sıcak ışık nefesi
    c.globalCompositeOperation = 'lighter';
    const tit = (f) => Math.sin(t * 13 + f) * 0.45 + Math.sin(t * 23 + f * 2) * 0.3 + Math.sin(t * 5.3 + f) * 0.25;
    PARILTI.forEach((p, i) => {
      const k = Math.max(0, p.g * (0.75 + tit(i * 1.7) * 0.25));
      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(${p.renk},${k})`); g.addColorStop(1, `rgba(${p.renk},0)`);
      c.fillStyle = g; c.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    });
    // yüze vuran mum ışığı (hafif titrek)
    {
      const k = 0.06 + tit(4) * 0.025;
      const g = c.createRadialGradient(640, 380, 10, 640, 380, 260);
      g.addColorStop(0, `rgba(255,170,90,${k})`); g.addColorStop(1, 'rgba(255,170,90,0)');
      c.fillStyle = g; c.fillRect(380, 120, 520, 520);
    }
    // alevler: hafif sallanan, uzayıp kısalan
    c.globalCompositeOperation = 'source-over';
    ALEVLER.forEach((a, i) => {
      const s = tit(i * 3.1);
      c.save();
      c.translate(a.x, a.y);
      c.transform(1, 0, Math.sin(t * 3.1 + i) * 0.12 + s * 0.04, 1, 0, 0);
      c.scale(1 + s * 0.06, 1 + s * 0.12);
      c.drawImage(resim, (a.x - a.w / 2) * K, (a.y - a.h) * K, a.w * K, a.h * K, -a.w / 2, -a.h, a.w, a.h);
      c.restore();
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(a.x, a.y - a.h * 0.55, 0, a.x, a.y - a.h * 0.55, a.h * 1.1);
      g.addColorStop(0, `rgba(255,220,150,${0.35 + s * 0.12})`); g.addColorStop(1, 'rgba(255,200,120,0)');
      c.fillStyle = g; c.fillRect(a.x - a.h * 1.2, a.y - a.h * 1.7, a.h * 2.4, a.h * 2.4);
      c.globalCompositeOperation = 'source-over';
    });

    // 5) kristal küre: içinde dönen renkli sis, okurken parlar; fincandaki şekil belirir
    c.save();
    c.beginPath(); c.arc(KURE.x, KURE.y, KURE.r - 1, 0, Math.PI * 2); c.clip();
    c.globalCompositeOperation = 'screen';
    for (const s of kureSis) {
      s.a += s.hiz * dt * (1 + parlak * 1.5);
      const x = KURE.x + Math.cos(s.a) * s.r * 0.8, y = KURE.y + Math.sin(s.a * 1.3) * s.r * 0.6;
      const r = 26 + parlak * 10;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${s.renk},${0.18 + parlak * 0.32})`); g.addColorStop(1, `rgba(${s.renk},0)`);
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (simge && simgeOpak > 0.01) {
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = simgeOpak * 0.92;
      c.font = '50px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = 'rgba(200,160,255,0.95)'; c.shadowBlur = 18;
      c.fillText(simge, KURE.x, KURE.y + 2 + Math.sin(t * 1.6) * 2);
      c.shadowBlur = 0; c.globalAlpha = 1;
    }
    c.restore();
    c.globalCompositeOperation = 'lighter';
    {
      const r = KURE.r * (1.6 + parlak * 0.6);
      const g = c.createRadialGradient(KURE.x, KURE.y, KURE.r * 0.4, KURE.x, KURE.y, r);
      g.addColorStop(0, `rgba(160,110,255,${0.05 + parlak * (0.22 + Math.sin(t * 3) * 0.05)})`); g.addColorStop(1, 'rgba(160,110,255,0)');
      c.fillStyle = g; c.fillRect(KURE.x - r, KURE.y - r, r * 2, r * 2);
    }

    // 6) tütsü dumanı ve fincan buharı
    c.globalCompositeOperation = 'screen';
    for (const p of duman) {
      p.yas += dt;
      if (p.yas > p.omur) { p.yas = 0; p.omur = rnd(4.5, 6.5); p.sap = rnd(-1, 1); }
      const k = p.yas / p.omur;
      const x = TUTSU.x + Math.sin(t * 0.8 + p.sap * 3 + k * 5) * 10 * k + p.sap * 8 * k + k * 18;
      const y = TUTSU.y - k * 190;
      const r = (4 + k * 34) * p.boy;
      c.globalAlpha = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.22;
      c.drawImage(nokta, x - r, y - r, r * 2, r * 2);
    }
    for (const p of buhar) {
      p.yas += dt;
      if (p.yas > p.omur) { p.yas = 0; p.omur = rnd(2.2, 3.2); p.sap = rnd(-1, 1); }
      const k = p.yas / p.omur;
      const x = FINCAN.x + p.sap * 14 + Math.sin(t * 2 + p.sap * 4) * 5 * k;
      const y = FINCAN.y - k * 70;
      const r = 5 + k * 14;
      c.globalAlpha = Math.sin(k * Math.PI) * 0.13;
      c.drawImage(nokta, x - r, y - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;

    // 7) ön plan: sandalye daha fazla kayar (derinlik hissi)
    yerles(1.9);
    c.globalCompositeOperation = 'source-over';
    c.drawImage(sandalye, 0, 0, RW, RH);

    // 8) havada süzülen toz zerreleri (öndekiler büyük ve daha hızlı kayar)
    c.globalCompositeOperation = 'lighter';
    for (const p of toz) {
      p.y -= p.hiz * dt * 0.6; p.x += Math.sin(t * 0.4 + p.faz) * dt * 3;
      if (p.y < -10) { p.y = RH + 10; p.x = rnd(0, RW); }
      if (p.x > 520 && p.x < 790 && p.y > 200 && p.y < 480) continue; // yüzün üstünde leke gibi durmasın
      yerles(p.z * 1.4);
      const r = 0.8 + p.z * 1.4;
      c.globalAlpha = (0.25 + 0.25 * Math.sin(t * 1.5 + p.faz)) * (p.x < 300 || p.y < 700 ? 1 : 0.55);
      c.drawImage(nokta, p.x - r * 2, p.y - r * 2, r * 4, r * 4);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';

    // 9) kenar kararması (vinyet)
    c.setTransform(1, 0, 0, 1, 0, 0);
    const v = c.createRadialGradient(W / 2, H * 0.42, H * 0.3, W / 2, H * 0.5, H * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,8,0.55)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  return { kare, simgeGoster };
}
