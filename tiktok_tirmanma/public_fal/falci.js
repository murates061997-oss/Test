// Falcı Bacı: orta yaşlı, güzel bir falcı. Tamamen kodla kurulan 3D karakter.
// Yüz bir tuvale çizilir (göz, kaş, sürme, dudak) ve her karede canlandırılır (göz kırpma, konuşma).
import * as THREE from 'three';

const TEN = '#c98e68';
const TEN_RENK = new THREE.Color(TEN);

// ---------------------------------------------------------------- yüz tuvali
const YW = 640, YH = 512;

function gozCiz(c, x, y, acik, bakX, bakY, ayna) {
  const w = 96, h = 38;
  c.save();
  c.translate(x, y);
  if (ayna) c.scale(-1, 1);
  // göz kapağı gölgesi / far (altın-kahve)
  const far = c.createRadialGradient(0, -14, 4, 0, -12, 58);
  far.addColorStop(0, 'rgba(120,60,40,0.55)');
  far.addColorStop(0.55, 'rgba(150,80,60,0.25)');
  far.addColorStop(1, 'rgba(150,80,60,0)');
  c.fillStyle = far; c.beginPath(); c.ellipse(0, -14, 60, 30, 0, 0, Math.PI * 2); c.fill();
  // göz altı hafif gölge (orta yaş)
  c.strokeStyle = 'rgba(120,70,55,0.22)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-26, h * 0.62); c.quadraticCurveTo(0, h * 0.95, 30, h * 0.5); c.stroke();

  const a = Math.max(0, Math.min(1, acik));
  if (a < 0.12) {
    // kapalı göz: sürmeli tek çizgi
    c.strokeStyle = '#1a0b07'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-w / 2 + 4, 0); c.quadraticCurveTo(0, h * 0.35, w / 2 + 4, -4); c.stroke();
    c.beginPath(); c.moveTo(w / 2 + 2, -4); c.lineTo(w / 2 + 22, -13); c.stroke();
    c.restore(); return;
  }
  const ust = -h * 0.82 * a, alt = h * 0.55 * Math.max(0.35, a);
  // badem göz şekli
  const yol = new Path2D();
  yol.moveTo(-w / 2, 2);
  yol.bezierCurveTo(-w / 4, ust, w / 4, ust - 2, w / 2 + 4, -5);
  yol.bezierCurveTo(w / 4, alt, -w / 4, alt, -w / 2, 2);
  c.save(); c.clip(yol);
  c.fillStyle = '#f3e9e2'; c.fillRect(-w, -h * 2, w * 2, h * 4);
  // iris
  const ix = bakX * 12 * (ayna ? -1 : 1) + 3, iy = bakY * 6 + 1;
  const ir = c.createRadialGradient(ix, iy, 2, ix, iy, 21);
  ir.addColorStop(0, '#2a140a'); ir.addColorStop(0.35, '#6b3c1c'); ir.addColorStop(0.8, '#4a2812'); ir.addColorStop(1, '#1e0f06');
  c.fillStyle = ir; c.beginPath(); c.arc(ix, iy, 21, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#0b0503'; c.beginPath(); c.arc(ix, iy, 8.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(ix - 5, iy - 6, 4, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(ix + 6, iy + 5, 2, 0, Math.PI * 2); c.fill();
  // üst kapak gölgesi
  const kg = c.createLinearGradient(0, ust, 0, ust + 14);
  kg.addColorStop(0, 'rgba(60,25,15,0.55)'); kg.addColorStop(1, 'rgba(60,25,15,0)');
  c.fillStyle = kg; c.fillRect(-w, ust - 2, w * 2, 18);
  c.restore();
  // sürme (kalın, kuyruklu)
  c.strokeStyle = '#140805'; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = 6.5;
  c.beginPath(); c.moveTo(-w / 2 - 2, 3);
  c.bezierCurveTo(-w / 4, ust - 1, w / 4, ust - 3, w / 2 + 4, -5);
  c.lineTo(w / 2 + 24, -16); c.stroke();
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(-w / 2 + 2, 3); c.bezierCurveTo(-w / 4, alt + 1, w / 4, alt + 1, w / 2 + 6, -3); c.stroke();
  // kirpikler
  c.lineWidth = 2.5;
  for (let i = 0; i < 7; i++) {
    const t = 0.25 + i * 0.12;
    const px = -w / 2 + t * (w + 4), py = ust * (1 - Math.pow((t - 0.5) * 2, 2)) * 0.95 - 1;
    c.beginPath(); c.moveTo(px, py); c.lineTo(px + 5 + i * 1.6, py - 9 - i * 0.6); c.stroke();
  }
  // göz kapağı çizgisi
  c.strokeStyle = 'rgba(90,40,25,0.5)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(-w / 2 + 6, -12); c.bezierCurveTo(-w / 5, ust - 16, w / 5, ust - 18, w / 2, -18); c.stroke();
  c.restore();
}

function kasCiz(c, x, y, kalk, ayna) {
  c.save(); c.translate(x, y - kalk * 6); if (ayna) c.scale(-1, 1);
  c.fillStyle = '#2a1510';
  c.beginPath();
  c.moveTo(-50, 12);
  c.bezierCurveTo(-24, -10, 22, -20, 58, 2);
  c.bezierCurveTo(28, -8, -16, -2, -50, 19);
  c.closePath(); c.fill();
  c.restore();
}

function dudakCiz(c, x, y, agiz, gulumse) {
  const w = 84, ac = agiz * 26;
  const kose = -3 - gulumse * 4;
  c.save(); c.translate(x, y);
  // ağız içi
  if (ac > 1) {
    c.fillStyle = '#3b0c12';
    c.beginPath(); c.moveTo(-w + 6, kose); c.quadraticCurveTo(0, -4, w - 6, kose);
    c.quadraticCurveTo(0, ac + 6, -w + 6, kose); c.fill();
    c.fillStyle = '#f2ebe4';
    c.beginPath(); c.moveTo(-w * 0.55, -2); c.quadraticCurveTo(0, -5, w * 0.55, -2);
    c.lineTo(w * 0.5, Math.min(7, ac * 0.4)); c.quadraticCurveTo(0, Math.min(9, ac * 0.5), -w * 0.5, Math.min(7, ac * 0.4)); c.fill();
  }
  // üst dudak (kalp yayı)
  const ust = c.createLinearGradient(0, -20, 0, 2);
  ust.addColorStop(0, '#8c1f30'); ust.addColorStop(1, '#a5283c');
  c.fillStyle = ust;
  c.beginPath();
  c.moveTo(-w, kose);
  c.bezierCurveTo(-w * 0.6, -12, -w * 0.25, -20, -2, -12);
  c.bezierCurveTo(w * 0.25, -20, w * 0.6, -12, w, kose);
  c.quadraticCurveTo(0, -2 + (ac > 1 ? -1 : 2), -w, kose);
  c.fill();
  // alt dudak
  const alt = c.createLinearGradient(0, ac, 0, ac + 22);
  alt.addColorStop(0, '#b02e44'); alt.addColorStop(1, '#7e1a2b');
  c.fillStyle = alt;
  c.beginPath();
  c.moveTo(-w, kose);
  c.quadraticCurveTo(0, ac + (ac > 1 ? 2 : 4), w, kose);
  c.bezierCurveTo(w * 0.6, ac + 22, -w * 0.6, ac + 22, -w, kose);
  c.fill();
  // parlaklık
  c.fillStyle = 'rgba(255,220,220,0.35)';
  c.beginPath(); c.ellipse(-4, ac + 11, 16, 4, 0, 0, Math.PI * 2); c.fill();
  // köşeler
  c.strokeStyle = 'rgba(90,30,30,0.35)'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(-w - 2, kose + 1, 4, -0.6, 1.2); c.stroke();
  c.beginPath(); c.arc(w + 2, kose + 1, 4, Math.PI - 1.2, Math.PI + 0.6); c.stroke();
  c.restore();
}

function yuzCiz(c, s) {
  c.fillStyle = TEN; c.fillRect(0, 0, YW, YH);
  const cx = YW / 2;
  // alın ve yanaklarda hafif gölge-ışık
  let g = c.createRadialGradient(cx, 300, 60, cx, 300, 330);
  g.addColorStop(0, 'rgba(255,225,200,0.18)'); g.addColorStop(1, 'rgba(255,225,200,0)');
  c.fillStyle = g; c.fillRect(0, 0, YW, YH);
  // allık
  for (const sx of [-1, 1]) {
    g = c.createRadialGradient(cx + sx * 128, 392, 4, cx + sx * 128, 392, 80);
    g.addColorStop(0, 'rgba(210,95,95,0.33)'); g.addColorStop(1, 'rgba(210,95,95,0)');
    c.fillStyle = g; c.fillRect(0, 0, YW, YH);
  }
  // burun gölgesi ve delikleri
  c.strokeStyle = 'rgba(120,65,45,0.35)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(cx - 16, 306); c.quadraticCurveTo(cx - 22, 350, cx - 26, 370); c.stroke();
  c.fillStyle = 'rgba(90,40,30,0.55)';
  c.beginPath(); c.ellipse(cx - 14, 378, 7, 3.6, 0.3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(cx + 14, 378, 7, 3.6, -0.3, 0, Math.PI * 2); c.fill();
  // gülme çizgileri (orta yaş, çok hafif)
  c.strokeStyle = 'rgba(130,70,50,0.18)'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(cx - 46, 384); c.quadraticCurveTo(cx - 76, 414, cx - 80, 446); c.stroke();
  c.beginPath(); c.moveTo(cx + 46, 384); c.quadraticCurveTo(cx + 76, 414, cx + 80, 446); c.stroke();
  // kaşlar, gözler
  kasCiz(c, cx - 108, 240, s.kas, false);
  kasCiz(c, cx + 108, 240, s.kas, true);
  gozCiz(c, cx - 104, 300, s.goz, s.bakX, s.bakY, true);
  gozCiz(c, cx + 104, 300, s.goz, s.bakX, s.bakY, false);
  // dudak
  dudakCiz(c, cx, 438, s.agiz, s.gulumse);
  // ben (güzellik beni)
  c.fillStyle = '#3a1c12'; c.beginPath(); c.arc(cx + 78, 414, 4.5, 0, Math.PI * 2); c.fill();
  // çene altı gölge
  g = c.createLinearGradient(0, 470, 0, YH);
  g.addColorStop(0, 'rgba(110,60,45,0)'); g.addColorStop(1, 'rgba(110,60,45,0.25)');
  c.fillStyle = g; c.fillRect(0, 470, YW, 42);
}

// ---------------------------------------------------------------- yardımcılar
function desenDokusu(arka, on, cizim, boyut = 256) {
  const cv = document.createElement('canvas'); cv.width = cv.height = boyut;
  const c = cv.getContext('2d');
  c.fillStyle = arka; c.fillRect(0, 0, boyut, boyut);
  cizim(c, boyut, on);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function damlaDesen(c, b, on) {
  // şal üzerinde altın damla (şal deseni) motifleri
  c.fillStyle = on; c.strokeStyle = on; c.lineWidth = 3;
  for (const [x, y, r] of [[64, 64, 1], [192, 192, 1], [192, 64, -1], [64, 192, -1]]) {
    c.save(); c.translate(x, y); c.rotate(r * 0.6);
    c.beginPath(); c.moveTo(0, -34); c.bezierCurveTo(26, -10, 22, 24, 0, 28); c.bezierCurveTo(-22, 24, -26, -10, 0, -34);
    c.globalAlpha = 0.9; c.stroke();
    c.beginPath(); c.arc(0, 6, 9, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  c.globalAlpha = 0.6;
  for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(Math.random() * b, Math.random() * b, 2, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = 1;
}

function uzuvGuncelle(mesh, a, b) {
  const yon = new THREE.Vector3().subVectors(b, a);
  const uz = yon.length();
  mesh.position.copy(a).addScaledVector(yon, 0.5);
  mesh.scale.set(1, uz, 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), yon.normalize());
}

// İki kemikli basit ters kinematik: omuz -> dirsek -> el
function dirsekBul(S, H, L1, L2, kutup) {
  const d = new THREE.Vector3().subVectors(H, S);
  let uz = Math.min(d.length(), L1 + L2 - 0.002);
  const yon = d.normalize();
  const a = (L1 * L1 - L2 * L2 + uz * uz) / (2 * uz);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const p = kutup.clone().addScaledVector(yon, -kutup.dot(yon)).normalize();
  return S.clone().addScaledVector(yon, a).addScaledVector(p, h);
}

// ---------------------------------------------------------------- karakter
export function falciOlustur(altinEnv) {
  const grup = new THREE.Group();

  const tenMat = new THREE.MeshStandardMaterial({ color: TEN_RENK, roughness: 0.62 });
  const sacMat = new THREE.MeshStandardMaterial({ color: '#21120d', roughness: 0.42, metalness: 0.05 });
  const elbiseMat = new THREE.MeshPhysicalMaterial({ color: '#3a1450', roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#b070d8'), sheenRoughness: 0.5 });
  const salDoku = desenDokusu('#7d1326', '#e7b552', damlaDesen); salDoku.repeat.set(5, 2);
  const salMat = new THREE.MeshPhysicalMaterial({ map: salDoku, roughness: 0.7, sheen: 0.3, sheenColor: new THREE.Color('#a05050'), side: THREE.DoubleSide });
  const esarpDoku = desenDokusu('#5c0f2a', '#e3b04f', damlaDesen); esarpDoku.repeat.set(4, 2);
  const esarpMat = new THREE.MeshPhysicalMaterial({ map: esarpDoku, roughness: 0.75, sheen: 0.25, sheenColor: new THREE.Color('#a04060'), side: THREE.DoubleSide });
  const altinMat = new THREE.MeshStandardMaterial({ color: '#d9a443', metalness: 0.9, roughness: 0.38, envMap: altinEnv, envMapIntensity: 0.4 });

  // --- gövde (oturuyor, belden aşağısı masanın arkasında)
  const profil = [[0, 0.62], [0.15, 0.62], [0.158, 0.8], [0.145, 0.95], [0.158, 1.06], [0.17, 1.15], [0.18, 1.23],
    [0.178, 1.28], [0.16, 1.32], [0.11, 1.355], [0.05, 1.37], [0.044, 1.375]].map(([r, y]) => new THREE.Vector2(r, y));
  const govde = new THREE.Mesh(new THREE.LatheGeometry(profil, 40), elbiseMat);
  govde.scale.set(1.05, 1, 0.66);
  grup.add(govde);

  // dekolte değil, kapalı yaka: altın işlemeli yaka bandı
  const yaka = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.008, 8, 32), altinMat);
  yaka.rotation.x = Math.PI / 2; yaka.position.set(0, 1.365, 0.004); yaka.scale.set(1.05, 0.7, 1);
  grup.add(yaka);

  // şal (omuzlara atılmış)
  const salProfil = [[0.2, 1.1], [0.205, 1.18], [0.198, 1.26], [0.17, 1.315], [0.12, 1.35], [0.07, 1.365]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const sal = new THREE.Mesh(new THREE.LatheGeometry(salProfil, 48, -Math.PI * 0.42, Math.PI * 1.84), salMat);
  sal.scale.set(1.04, 1, 0.68);
  grup.add(sal);
  // şal püskülleri
  const puskulGeo = new THREE.CylinderGeometry(0.0025, 0.004, 0.05, 5);
  const puskul = new THREE.InstancedMesh(puskulGeo, altinMat, 44);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 44; i++) {
    const a = -Math.PI * 0.42 + (i / 43) * Math.PI * 1.84;
    m4.makeTranslation(Math.sin(a) * 0.2 * 1.04, 1.075, Math.cos(a) * 0.2 * 0.68);
    puskul.setMatrixAt(i, m4);
  }
  grup.add(puskul);

  // boyun
  const boyun = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.037, 0.12, 20), tenMat);
  boyun.position.set(0, 1.42, 0.0);
  grup.add(boyun);

  // gerdanlık: altın paralar
  const kolye = new THREE.Group();
  const kolyeIp = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.003, 6, 40, Math.PI), altinMat);
  kolyeIp.rotation.set(Math.PI / 2 + 0.5, 0, Math.PI); kolyeIp.position.set(0, 1.35, 0.012); kolyeIp.scale.set(1, 0.8, 1);
  kolye.add(kolyeIp);
  const paraGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.002, 16);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.12 + 0.76 * (i / 8));
    const p = new THREE.Mesh(paraGeo, altinMat);
    p.position.set(Math.cos(a) * 0.072, 1.336 - Math.sin(a) * 0.036 - (i === 4 ? 0.012 : 0), 0.05 + Math.sin(a) * 0.015);
    p.rotation.x = Math.PI / 2 - 0.35;
    kolye.add(p);
  }
  grup.add(kolye);

  // --- baş
  const R = 0.1;
  const basPivot = new THREE.Group(); basPivot.position.set(0, 1.445, 0.005); grup.add(basPivot);
  const bas = new THREE.Group(); bas.position.set(0, 0.09, 0.012); basPivot.add(bas);
  const OLCEK = new THREE.Vector3(0.86, 1.12, 0.95);

  // küreyi yüz biçimine sok: çene sivri ve kısa, elmacık kemikleri belirgin
  const yuzBicim = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < 0) {
        const t = Math.min(1, -y / R);
        x *= 1 - 0.3 * Math.pow(t, 1.6);
        z *= 1 - 0.12 * t * t;
        y *= 1 - 0.1 * t;
      } else {
        x *= 1 + 0.03 * Math.sin((y / R) * Math.PI); // şakaklar hafif dolgun
      }
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const kafa = new THREE.Mesh(yuzBicim(new THREE.SphereGeometry(R, 48, 36)), tenMat);
  kafa.scale.copy(OLCEK); bas.add(kafa);

  // yüz: kafanın önündeki parça, tuval dokulu
  const yuzTuval = document.createElement('canvas'); yuzTuval.width = YW; yuzTuval.height = YH;
  const yc = yuzTuval.getContext('2d');
  const yuzDoku = new THREE.CanvasTexture(yuzTuval); yuzDoku.colorSpace = THREE.SRGBColorSpace; yuzDoku.anisotropy = 8;
  const yuzMat = new THREE.MeshStandardMaterial({ map: yuzDoku, roughness: 0.6 });
  const PHI_UZ = 2.2, TH0 = 0.55, TH_UZ = 1.75;
  const yuzGeo = new THREE.SphereGeometry(R * 1.002, 64, 48, Math.PI / 2 - PHI_UZ / 2, PHI_UZ, TH0, TH_UZ);
  { // aynı biçimlendirme (yarıçap 1.002 farkıyla)
    const p = yuzGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < 0) { const t = Math.min(1, -y / R); x *= 1 - 0.3 * Math.pow(t, 1.6); z *= 1 - 0.12 * t * t; y *= 1 - 0.1 * t; }
      else x *= 1 + 0.03 * Math.sin((y / R) * Math.PI);
      p.setXYZ(i, x, y, z);
    }
    yuzGeo.computeVertexNormals();
  }
  const yuz = new THREE.Mesh(yuzGeo, yuzMat);
  yuz.scale.copy(OLCEK); bas.add(yuz);

  // burun (hafif kabartma)
  const burunSirt = new THREE.Mesh(new THREE.SphereGeometry(R * 0.075, 16, 12), tenMat);
  burunSirt.scale.set(0.8, 2.4, 0.9);
  burunSirt.position.set(0, -R * 0.12 * OLCEK.y, R * 0.95 * OLCEK.z);
  bas.add(burunSirt);
  const burunUc = new THREE.Mesh(new THREE.SphereGeometry(R * 0.068, 16, 12), tenMat);
  burunUc.scale.set(1.15, 0.8, 0.75);
  burunUc.position.set(0, -R * 0.24 * OLCEK.y, R * 0.955 * OLCEK.z);
  bas.add(burunUc);
  // dudak kabartması
  const dudakKab = new THREE.Mesh(new THREE.SphereGeometry(R * 0.16, 16, 10), tenMat);
  dudakKab.scale.set(1.5, 0.55, 0.55);
  dudakKab.position.set(0, -R * 0.47 * OLCEK.y, R * 0.86 * OLCEK.z);
  dudakKab.visible = false; // dokudaki dudak yeterli; açılırsa gölge ekler
  bas.add(dudakKab);

  // saç: yüzün etrafı ve arkası
  const sacArka = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 40, 30, Math.PI / 2 + 0.92, Math.PI * 2 - 1.84, 0, 2.15), sacMat);
  sacArka.scale.copy(OLCEK); sacArka.position.z = -0.004; bas.add(sacArka);
  // alnın iki yanında dalgalı perçemler
  for (const sx of [-1, 1]) {
    const egri = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.03, 0.085, 0.085), new THREE.Vector3(sx * 0.07, 0.06, 0.07),
      new THREE.Vector3(sx * 0.092, 0.0, 0.045), new THREE.Vector3(sx * 0.095, -0.07, 0.02),
      new THREE.Vector3(sx * 0.1, -0.14, 0.0),
    ]);
    const pervcem = new THREE.Mesh(new THREE.TubeGeometry(egri, 24, 0.018, 10), sacMat);
    bas.add(pervcem);
  }
  // omuzlara dökülen uzun dalgalı saçlar
  const saclar = [];
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    const ofs = k * 0.016;
    const noktalar = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      noktalar.push(new THREE.Vector3(
        sx * (0.085 + ofs * 0.6 + t * 0.07 + Math.sin(t * 9 + k) * 0.012),
        1.55 - t * 0.36,
        -0.02 + ofs * 0.6 + t * 0.05 - k * 0.02,
      ));
    }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar), 40, 0.02 - k * 0.003, 8), sacMat);
    grup.add(m); saclar.push(m);
  }
  // arkada uzun saç kütlesi
  const sacKutle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), sacMat);
  sacKutle.scale.set(1.05, 1.5, 0.55); sacKutle.position.set(0, 1.42, -0.09); grup.add(sacKutle);

  // eşarp: başın üstü + alnın üstünde altın paralı bant
  const esarp = new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 40, 20, 0, Math.PI * 2, 0, 1.05), esarpMat);
  esarp.scale.copy(OLCEK); esarp.position.set(0, 0.004, -0.006); esarp.rotation.x = -0.12; bas.add(esarp);
  // eşarp arkadan sarkan uçlar
  for (const sx of [-1, 1]) {
    const uc = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.32, 4, 10), esarpMat);
    const p = uc.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getY(i) * 18 + sx) * 0.012);
    uc.geometry.computeVertexNormals();
    uc.position.set(sx * 0.07, 1.4, -0.1); uc.rotation.set(0.25, sx * 0.35, sx * 0.12);
    grup.add(uc);
  }
  // alın bandı + sallanan paralar
  const bandY = R * OLCEK.y * Math.cos(1.0), bandR = R * 1.1 * Math.sin(1.0);
  const bant = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0055 / bandR, 8, 48, Math.PI * 1.1), altinMat);
  bant.scale.set(bandR * 0.9, bandR, bandR);
  bant.rotation.set(Math.PI / 2 - 0.12, 0, -Math.PI * 0.05);
  bant.position.set(0, bandY - 0.002, -0.002);
  bas.add(bant);
  const alinParalari = [];
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.2 + 0.6 * (i / 10));
    const piv = new THREE.Group();
    piv.position.set(Math.cos(a) * bandR * 0.9, bandY - 0.006, Math.sin(a) * bandR * 0.98 + 0.004);
    const para = new THREE.Mesh(paraGeo, altinMat);
    const buyuk = i === 5;
    para.scale.setScalar(buyuk ? 0.8 : 0.6);
    para.rotation.x = Math.PI / 2; para.position.y = -0.012 - (buyuk ? 0.006 : 0);
    piv.rotation.y = -(a - Math.PI / 2);
    piv.add(para); bas.add(piv); alinParalari.push(piv);
  }

  // küpeler (büyük altın halka + damla)
  const kupeler = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(sx * R * 0.86 * 0.98, -R * 0.2, 0.0);
    const halka = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0028, 8, 32), altinMat);
    halka.position.y = -0.024; halka.rotation.y = Math.PI / 2;
    const damla = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), new THREE.MeshStandardMaterial({ color: '#c0102c', roughness: 0.2, metalness: 0.2, emissive: '#400008' }));
    damla.position.y = -0.048;
    piv.add(halka, damla); bas.add(piv); kupeler.push(piv);
  }

  // --- kollar ve eller
  const L1 = 0.27, L2 = 0.25;
  const kolMat = elbiseMat;
  const kollar = [];
  for (const sx of [-1, 1]) {
    const omuz = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 14), salMat);
    omuz.position.set(sx * 0.165, 1.29, -0.005); omuz.scale.set(1, 0.9, 0.9);
    grup.add(omuz);
    const ust = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.05, 1, 16), kolMat);
    const alt = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.044, 1, 20, 1, true), kolMat); // çan kol
    alt.material = elbiseMat.clone(); alt.material.side = THREE.DoubleSide;
    const dirsek = new THREE.Mesh(new THREE.SphereGeometry(0.047, 14, 10), kolMat);
    const bilek = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1, 12), tenMat);
    const bilezik1 = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0035, 8, 24), altinMat);
    const bilezik2 = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0028, 8, 24), altinMat);
    // el: avuç + parmaklar
    const el = new THREE.Group();
    const avuc = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), tenMat);
    avuc.scale.set(1.05, 0.42, 1.25); avuc.position.z = 0.03; el.add(avuc);
    const parmakGeo = new THREE.CapsuleGeometry(0.0075, 0.04, 4, 8);
    const parmaklar = [];
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(parmakGeo, tenMat);
      p.rotation.x = Math.PI / 2;
      p.position.set((i - 1.5) * 0.016, 0, 0.088 - Math.abs(i - 1.3) * 0.006);
      el.add(p); parmaklar.push(p);
      if (i === 2) { // yüzük
        const y = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0022, 6, 16), altinMat);
        y.position.copy(p.position); y.position.z -= 0.012; el.add(y);
        const tas = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshStandardMaterial({ color: '#2fa060', emissive: '#0a3018', roughness: 0.15 }));
        tas.position.copy(y.position); tas.position.y += 0.009; el.add(tas);
      }
    }
    const bas_ = new THREE.Mesh(parmakGeo, tenMat);
    bas_.rotation.set(Math.PI / 2, 0, sx * 0.9); bas_.position.set(-sx * 0.036, 0.004, 0.042); el.add(bas_);
    // tırnaklar (kırmızı oje) - parmak uçlarında küçük noktalar
    for (const p of parmaklar) {
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), new THREE.MeshStandardMaterial({ color: '#9e1a30', roughness: 0.25 }));
      t.scale.set(1, 0.5, 1.2); t.position.set(p.position.x, 0.004, p.position.z + 0.024); el.add(t);
    }
    grup.add(ust, alt, dirsek, bilek, bilezik1, bilezik2, el);
    kollar.push({ sx, ust, alt, dirsek, bilek, bilezik1, bilezik2, el, parmaklar, S: new THREE.Vector3(sx * 0.17, 1.28, 0.0) });
  }

  // ---------------------------------------------------------------- animasyon
  const durum = {
    goz: 1, sonrakiKirp: 2, kirpT: -1,
    agiz: 0, agizHedef: 0, bakX: 0, bakY: 0, bakHedefX: 0, bakHedefY: 0, sonrakiBakis: 1,
    kas: 0, gulumse: 0.6, el: 0,
  };
  let sonYuz = '';
  const elHedef = [new THREE.Vector3(), new THREE.Vector3()];
  const geciciV = new THREE.Vector3();

  function yuzGuncelle() {
    const anahtar = [durum.goz, durum.agiz, durum.bakX, durum.bakY, durum.kas].map((x) => x.toFixed(2)).join();
    if (anahtar === sonYuz) return;
    sonYuz = anahtar;
    yuzCiz(yc, durum);
    yuzDoku.needsUpdate = true;
  }

  // dünya koordinatında kürenin yerini, falcının yerel koordinatına çevirmek için
  let kureYerel = new THREE.Vector3(0, 0.93, 0.55);
  function kureAyarla(dunya) { kureYerel = grup.worldToLocal(dunya.clone()); }

  function guncelle(t, dt, d) {
    // nefes
    const nefes = Math.sin(t * 1.6) * 0.5 + 0.5;
    govde.scale.set(1.05 + nefes * 0.008, 1, 0.66 + nefes * 0.01);
    sal.position.y = nefes * 0.002;

    // göz kırpma
    if (durum.kirpT < 0 && t > durum.sonrakiKirp) { durum.kirpT = 0; }
    if (durum.kirpT >= 0) {
      durum.kirpT += dt;
      const k = durum.kirpT / 0.16;
      durum.goz = k < 0.5 ? 1 - k * 2 : Math.min(1, (k - 0.5) * 2);
      if (k >= 1) { durum.kirpT = -1; durum.goz = 1; durum.sonrakiKirp = t + 2 + Math.random() * 3.5; }
    }
    if (d.okuyor && !d.konusuyor) durum.goz = Math.min(durum.goz, 0.75); // fincana/küreye bakarken kısık göz

    // bakış yönü
    if (t > durum.sonrakiBakis) {
      durum.sonrakiBakis = t + 1.2 + Math.random() * 2.5;
      if (d.okuyor && Math.random() < 0.35) { durum.bakHedefX = 0; durum.bakHedefY = 0.9; } // küreye bak
      else { durum.bakHedefX = (Math.random() - 0.5) * 0.5; durum.bakHedefY = (Math.random() - 0.5) * 0.3; }
    }
    durum.bakX += (durum.bakHedefX - durum.bakX) * Math.min(1, dt * 6);
    durum.bakY += (durum.bakHedefY - durum.bakY) * Math.min(1, dt * 6);

    // konuşma: ağız açılıp kapanır
    if (d.konusuyor) {
      const n = Math.abs(Math.sin(t * 13.5) * 0.6 + Math.sin(t * 7.3 + 1) * 0.4);
      durum.agizHedef = 0.12 + n * 0.62 * (0.6 + 0.4 * (d.nabiz || 0));
    } else durum.agizHedef = 0;
    durum.agiz += (durum.agizHedef - durum.agiz) * Math.min(1, dt * 18);
    durum.kas += ((d.konusuyor ? 0.4 + Math.sin(t * 2.1) * 0.4 : 0) - durum.kas) * Math.min(1, dt * 3);
    yuzGuncelle();

    // baş hareketi
    const kureyeBak = durum.bakHedefY > 0.5 ? 1 : 0;
    basPivot.rotation.x += ((kureyeBak * 0.28 + Math.sin(t * 0.7) * 0.03 + (d.konusuyor ? Math.sin(t * 3.1) * 0.025 : 0)) - basPivot.rotation.x) * Math.min(1, dt * 3);
    basPivot.rotation.y = Math.sin(t * 0.45) * 0.1 + durum.bakX * 0.25;
    basPivot.rotation.z = Math.sin(t * 0.33 + 1) * 0.05 + (d.konusuyor ? Math.sin(t * 1.7) * 0.03 : 0);

    // sallanan takılar
    alinParalari.forEach((p, i) => { p.rotation.x = Math.sin(t * 3 + i) * 0.12 - basPivot.rotation.x * 0.6; });
    kupeler.forEach((p, i) => { p.rotation.z = Math.sin(t * 2.2 + i * 2) * 0.18 - basPivot.rotation.z; p.rotation.x = -basPivot.rotation.x * 0.8; });

    // eller: okurken kürenin üzerinde daireler çizer, beklerken masada dinlenir
    durum.el += ((d.okuyor ? 1 : 0) - durum.el) * Math.min(1, dt * 2.2);
    kollar.forEach((k, i) => {
      const sx = k.sx;
      const dinlen = geciciV.set(sx * 0.2, 0.8, 0.4);
      const faz = t * 1.4 + i * Math.PI;
      const oku = new THREE.Vector3(
        kureYerel.x + sx * (0.135 + Math.sin(faz) * 0.02),
        kureYerel.y + 0.04 + Math.cos(faz) * 0.035,
        kureYerel.z - 0.03 + Math.sin(faz * 0.7) * 0.025,
      );
      elHedef[i].copy(dinlen).lerp(oku, durum.el);
      const S = k.S;
      const H = elHedef[i];
      const E = dirsekBul(S, H, L1, L2, new THREE.Vector3(sx * 1.0, -1.2, -0.5));
      uzuvGuncelle(k.ust, S, E);
      // çan kol: bileğe kadar uzanır
      const bilekNokta = H.clone().addScaledVector(new THREE.Vector3().subVectors(H, E).normalize(), -0.035);
      uzuvGuncelle(k.alt, E, bilekNokta);
      k.dirsek.position.copy(E);
      uzuvGuncelle(k.bilek, bilekNokta.clone().addScaledVector(new THREE.Vector3().subVectors(H, E).normalize(), -0.03), H);
      const kolYon = new THREE.Vector3().subVectors(H, E).normalize();
      for (const [b, o] of [[k.bilezik1, -0.012], [k.bilezik2, -0.024]]) {
        b.position.copy(H).addScaledVector(kolYon, o);
        b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), kolYon);
      }
      // el yönü: okurken avuçlar küreye dönük, dinlenirken masaya düz
      k.el.position.copy(H);
      const ileri = kolYon.clone();
      const m = new THREE.Matrix4();
      const yukari = new THREE.Vector3(0, 1, 0).lerp(new THREE.Vector3(-sx, 0.2, 0).normalize(), durum.el * 0.85).normalize();
      m.lookAt(new THREE.Vector3(), ileri, yukari);
      k.el.quaternion.setFromRotationMatrix(m);
      k.el.rotateY(Math.PI); // lookAt -z'ye bakar, parmaklar +z
      // parmaklar hafifçe oynar
      k.parmaklar.forEach((p, j) => { p.rotation.y = Math.sin(t * 4 + j + i) * 0.15 * durum.el; });
    });
  }

  return { grup, guncelle, kureAyarla, basPivot };
}
