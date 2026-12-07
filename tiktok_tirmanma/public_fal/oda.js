// Fal odası: kemerli duvar, kadife perdeler, mozaik lambalar, fal masası, kristal küre, mumlar,
// Türk kahvesi fincanları, tarot kartları, tütsü dumanı.
import * as THREE from 'three';

function tuval(w, h, ciz) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  ciz(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function yildiz(c, x, y, r, kol = 5) {
  c.beginPath();
  for (let i = 0; i < kol * 2; i++) {
    const a = (i / (kol * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fill();
}

// --- dokular
const duvarDoku = () => {
  const t = tuval(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a0f22'); g.addColorStop(1, '#3a0a1b');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(214,160,70,0.5)'; c.lineWidth = 3;
    // Osmanlı çini benzeri sekiz köşeli yıldız ve lale motifi
    for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) {
      c.save(); c.translate(x, y);
      for (let k = 0; k < 2; k++) { c.rotate(Math.PI / 4); c.strokeRect(-46, -46, 92, 92); }
      c.restore();
    }
    c.fillStyle = 'rgba(214,160,70,0.45)';
    for (const [x, y] of [[128, 0], [0, 128], [256, 128], [128, 256]]) {
      c.beginPath(); c.moveTo(x, y - 22); c.bezierCurveTo(x + 16, y - 6, x + 10, y + 16, x, y + 20);
      c.bezierCurveTo(x - 10, y + 16, x - 16, y - 6, x, y - 22); c.fill();
    }
    c.fillStyle = 'rgba(214,160,70,0.6)'; yildiz(c, 128, 128, 14, 8);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3);
  return t;
};
const haliDoku = () => tuval(512, 512, (c, w, h) => {
  c.fillStyle = '#7a1220'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#1d2a5c'; c.fillRect(24, 24, w - 48, h - 48);
  c.fillStyle = '#8f1a26'; c.fillRect(54, 54, w - 108, h - 108);
  c.strokeStyle = '#e2b35a'; c.lineWidth = 6; c.strokeRect(40, 40, w - 80, h - 80); c.strokeRect(60, 60, w - 120, h - 120);
  // orta madalyon
  c.save(); c.translate(w / 2, h / 2);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#1d2a5c', '#e2b35a', '#b8323e'][i];
    c.beginPath();
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const r = (150 - i * 45) * (k % 2 ? 0.78 : 1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fill();
  }
  c.restore();
  c.fillStyle = '#e2b35a';
  for (let i = 0; i < 18; i++) { yildiz(c, 30 + i * 26.5, 34, 6); yildiz(c, 30 + i * 26.5, h - 34, 6); }
});
const ortuDoku = () => {
  const t = tuval(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c0d48'); g.addColorStop(1, '#1b0730');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8bb58';
    for (let i = 0; i < 26; i++) yildiz(c, (i * 97) % w, 40 + ((i * 53) % (h - 90)), 4 + (i % 3) * 2);
    // hilaller
    for (let i = 0; i < 4; i++) {
      const x = 64 + i * 128, y = 110;
      c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#250a3e'; c.beginPath(); c.arc(x + 7, y - 4, 14, 0, Math.PI * 2); c.fill(); c.fillStyle = '#e8bb58';
    }
    // alt bordür
    c.fillRect(0, h - 26, w, 6); c.fillRect(0, h - 12, w, 12);
    for (let x = 0; x < w; x += 16) { c.beginPath(); c.moveTo(x, h - 20); c.lineTo(x + 8, h - 32); c.lineTo(x + 16, h - 20); c.fill(); }
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return t;
};
const kartArkaDoku = () => tuval(128, 200, (c, w, h) => {
  c.fillStyle = '#1b1240'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#e2b35a'; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12);
  c.fillStyle = '#e2b35a'; yildiz(c, w / 2, h / 2, 26, 8);
  c.beginPath(); c.arc(w / 2, 40, 12, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1b1240'; c.beginPath(); c.arc(w / 2 + 6, 36, 10, 0, Math.PI * 2); c.fill();
});
const kartOnDoku = (simge, ad, renk) => tuval(128, 200, (c, w, h) => {
  c.fillStyle = '#f1e2c2'; c.fillRect(0, 0, w, h);
  c.strokeStyle = renk; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12);
  c.font = '64px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(simge, w / 2, h / 2 - 10);
  c.fillStyle = '#3a1a10'; c.font = 'bold 16px Georgia, serif'; c.fillText(ad, w / 2, h - 26);
});
const fenerDoku = (renkler) => tuval(256, 128, (c, w, h) => {
  c.fillStyle = '#1a0d05'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) {
    c.fillStyle = renkler[Math.floor(Math.random() * renkler.length)];
    c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + 15, y + 8); c.lineTo(x + 8, y + 15); c.lineTo(x + 1, y + 8); c.fill();
  }
});
const yumusakNokta = (ic, dis = 'rgba(0,0,0,0)') => tuval(128, 128, (c, w) => {
  const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, ic); g.addColorStop(1, dis);
  c.fillStyle = g; c.fillRect(0, 0, w, w);
});
const alevDoku = () => tuval(64, 128, (c, w, h) => {
  const g = c.createRadialGradient(w / 2, h * 0.68, 2, w / 2, h * 0.6, h * 0.5);
  g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.25, 'rgba(255,210,90,0.95)');
  g.addColorStop(0.6, 'rgba(255,120,20,0.5)'); g.addColorStop(1, 'rgba(255,60,0,0)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(w / 2, 4); c.bezierCurveTo(w * 0.95, h * 0.5, w * 0.85, h * 0.95, w / 2, h * 0.97);
  c.bezierCurveTo(w * 0.15, h * 0.95, w * 0.05, h * 0.5, w / 2, 4); c.fill();
});

export function odaOlustur(sahne, altinEnv, kalite) {
  const guncelleyiciler = [];
  const altinMat = new THREE.MeshStandardMaterial({ color: '#e0ad48', metalness: 1, roughness: 0.3, envMap: altinEnv, envMapIntensity: 0.7 });
  const pirincMat = new THREE.MeshStandardMaterial({ color: '#c08a3e', metalness: 1, roughness: 0.38, envMap: altinEnv, envMapIntensity: 0.6 });
  const ahsapMat = new THREE.MeshStandardMaterial({ color: '#3a1c0e', roughness: 0.55 });

  // --- zemin ve halı
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: '#2a140b', roughness: 0.8 }));
  zemin.rotation.x = -Math.PI / 2; sahne.add(zemin);
  const hali = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshStandardMaterial({ map: haliDoku(), roughness: 0.95 }));
  hali.rotation.x = -Math.PI / 2; hali.position.set(0, 0.003, -0.2); sahne.add(hali);

  // --- duvarlar
  const duvarMat = new THREE.MeshStandardMaterial({ map: duvarDoku(), roughness: 0.9 });
  const arkaDuvar = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), duvarMat);
  arkaDuvar.position.set(0, 2.5, -2.4); sahne.add(arkaDuvar);
  for (const sx of [-1, 1]) {
    const yan = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), duvarMat);
    yan.position.set(sx * 2.6, 2.5, 0.2); yan.rotation.y = -sx * Math.PI / 2; sahne.add(yan);
  }
  // kemerli niş (arka duvarda, falcının arkasında)
  const kemerSekli = new THREE.Shape();
  kemerSekli.moveTo(-0.75, 0); kemerSekli.lineTo(-0.75, 1.5);
  kemerSekli.quadraticCurveTo(-0.75, 2.3, 0, 2.6); kemerSekli.quadraticCurveTo(0.75, 2.3, 0.75, 1.5);
  kemerSekli.lineTo(0.75, 0); kemerSekli.closePath();
  const nis = new THREE.Mesh(new THREE.ShapeGeometry(kemerSekli, 24), new THREE.MeshStandardMaterial({ color: '#1a0718', roughness: 1 }));
  nis.position.set(0, 0.2, -2.39); sahne.add(nis);
  const kemerCizgi = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
    kemerSekli.getPoints(40).map((p) => new THREE.Vector3(p.x * 1.04, p.y * 1.03 + 0.2, -2.37)),
  ), 120, 0.03, 8), new THREE.MeshStandardMaterial({ color: '#9a6a28', metalness: 0.6, roughness: 0.45 }));
  sahne.add(kemerCizgi);
  // nişin içinde yıldızlı gökyüzü
  const yildizGeo = new THREE.BufferGeometry();
  const yp = [];
  for (let i = 0; i < 160; i++) {
    const x = (Math.random() - 0.5) * 1.4, y = 0.4 + Math.random() * 2.3;
    if (y > 1.7 && Math.abs(x) > 0.75 * Math.sqrt(Math.max(0, 1 - ((y - 1.7) / 1.1) ** 2))) continue;
    yp.push(x, y, -2.385);
  }
  yildizGeo.setAttribute('position', new THREE.Float32BufferAttribute(yp, 3));
  const yildizMat = new THREE.PointsMaterial({ color: '#ffe9b0', size: 0.025, map: yumusakNokta('rgba(255,255,255,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  sahne.add(new THREE.Points(yildizGeo, yildizMat));
  guncelleyiciler.push((t) => { yildizMat.opacity = 0.7 + Math.sin(t * 2) * 0.3; });
  // hilal
  const hilal = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.16, 32, 1, 0.6, Math.PI * 1.3), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }));
  hilal.position.set(0.35, 2.35, -2.38); sahne.add(hilal);

  // --- kadife perdeler (iki yanda, dalgalı)
  const perdeMat = new THREE.MeshPhysicalMaterial({ color: '#5a0e2a', roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#ff6a8a'), sheenRoughness: 0.4, side: THREE.DoubleSide });
  const perdeler = [];
  for (const sx of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(1.4, 4.2, 60, 20);
    const p = geo.attributes.position;
    const taban = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) taban[i] = p.getX(i);
    const perde = new THREE.Mesh(geo, perdeMat);
    perde.position.set(sx * 1.55, 2.15, -1.6); perde.rotation.y = -sx * 0.5;
    perde.userData = { taban };
    sahne.add(perde); perdeler.push(perde);
    // perde bağı
    const bag = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24), altinMat);
    bag.position.set(sx * 1.5, 1.3, -1.45); bag.rotation.set(Math.PI / 2, 0, 0); bag.scale.set(1, 0.55, 1);
    sahne.add(bag);
  }
  guncelleyiciler.push((t) => {
    for (const perde of perdeler) {
      const p = perde.geometry.attributes.position, taban = perde.userData.taban;
      for (let i = 0; i < p.count; i++) {
        const x = taban[i], y = p.getY(i);
        const toplan = 1 - Math.max(0, Math.min(1, (1.0 - Math.abs(y + 0.85)) * 0.9)) * 0.55; // ortada bağlı gibi
        p.setX(i, x * toplan);
        p.setZ(i, Math.sin(x * 22) * 0.06 * (1.4 - toplan) + Math.sin(t * 0.8 + y * 1.5 + x * 3) * 0.012);
      }
      p.needsUpdate = true;
      perde.geometry.computeVertexNormals();
    }
  });

  // --- tavandan sarkan mozaik lambalar
  const lambaRenkleri = [['#d8262f', '#f2b134', '#2a8a4a', '#1f5fb0'], ['#6b2fb0', '#e0368a', '#f2b134'], ['#1f8fa0', '#f2b134', '#d8262f']];
  const lambalar = [];
  const lambaKonum = [[-1.05, 2.55, -1.3, 0], [1.1, 2.4, -1.1, 1], [-0.55, 2.95, -1.9, 2], [0.65, 2.95, -2.0, 0], [0, 3.1, -1.5, 1]];
  lambaKonum.forEach(([x, y, z, ri], i) => {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const zincir = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.6, 6), pirincMat);
    zincir.position.y = 0.8 + 0.14; g.add(zincir);
    const cam = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshStandardMaterial({
      map: fenerDoku(lambaRenkleri[ri]), emissiveMap: fenerDoku(lambaRenkleri[ri]), emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.4,
    }));
    cam.scale.y = 1.15; g.add(cam);
    const ust = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.1, 16), pirincMat); ust.position.y = 0.16; g.add(ust);
    const alt = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 16), pirincMat); alt.position.y = -0.18; alt.rotation.x = Math.PI; g.add(alt);
    const hale = new THREE.Sprite(new THREE.SpriteMaterial({ map: yumusakNokta('rgba(255,190,110,0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    hale.scale.setScalar(0.9); g.add(hale);
    if (i < 2) {
      const isik = new THREE.PointLight(lambaRenkleri[ri][1], 1.0, 4, 1.6);
      g.add(isik); g.userData.isik = isik;
    }
    sahne.add(g); lambalar.push(g);
  });
  guncelleyiciler.push((t) => lambalar.forEach((g, i) => {
    g.rotation.z = Math.sin(t * 0.6 + i) * 0.03;
    if (g.userData.isik) g.userData.isik.intensity = 0.9 + Math.sin(t * 5 + i * 3) * 0.15 + Math.random() * 0.1;
  }));

  // --- falcının sandalyesi (yüksek, oymalı arkalık)
  const arkalikSekli = new THREE.Shape();
  arkalikSekli.moveTo(-0.32, 0); arkalikSekli.lineTo(-0.32, 0.9);
  arkalikSekli.quadraticCurveTo(-0.3, 1.25, 0, 1.32); arkalikSekli.quadraticCurveTo(0.3, 1.25, 0.32, 0.9);
  arkalikSekli.lineTo(0.32, 0); arkalikSekli.closePath();
  const arkalik = new THREE.Mesh(new THREE.ExtrudeGeometry(arkalikSekli, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }),
    new THREE.MeshPhysicalMaterial({ color: '#4a0b28', roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#ff7aa0') }));
  arkalik.position.set(0, 0.55, -0.82); sahne.add(arkalik);
  const arkalikCerceve = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
    arkalikSekli.getPoints(30).map((p) => new THREE.Vector3(p.x * 1.05, p.y * 1.02 + 0.55, -0.74))), 100, 0.022, 8), altinMat);
  sahne.add(arkalikCerceve);

  // --- fal masası
  const masa = new THREE.Group(); sahne.add(masa);
  const ust = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.04, 64), new THREE.MeshStandardMaterial({ map: ortuDoku(), roughness: 0.85 }));
  ust.position.y = 0.75; masa.add(ust);
  // örtü: masadan yere dökülen dalgalı kumaş
  const ortuGeo = new THREE.CylinderGeometry(0.73, 0.86, 0.76, 96, 6, true);
  const op = ortuGeo.attributes.position;
  for (let i = 0; i < op.count; i++) {
    const x = op.getX(i), z = op.getZ(i), y = op.getY(i);
    const a = Math.atan2(z, x);
    const k = (0.38 - y) / 0.76; // aşağı indikçe dalga artar
    const dalga = 1 + Math.sin(a * 18) * 0.035 * k;
    op.setX(i, x * dalga); op.setZ(i, z * dalga);
  }
  ortuGeo.computeVertexNormals();
  const ortuMat = new THREE.MeshPhysicalMaterial({ map: ortuDoku(), roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#a070ff'), side: THREE.DoubleSide });
  const ortu = new THREE.Mesh(ortuGeo, ortuMat); ortu.position.y = 0.37; masa.add(ortu);
  const saçak = new THREE.Mesh(new THREE.TorusGeometry(0.725, 0.012, 6, 96), altinMat);
  saçak.rotation.x = Math.PI / 2; saçak.position.y = 0.735; masa.add(saçak);

  // kristal küre ve altın ayağı
  const kure = new THREE.Group(); kure.position.set(0, 0.77, 0.02); masa.add(kure);
  const ayak = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.06, 32), altinMat); ayak.position.y = 0.03; kure.add(ayak);
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 16, Math.PI), altinMat);
    p.position.set(Math.cos(i * 2.1) * 0.06, 0.08, Math.sin(i * 2.1) * 0.06); p.rotation.y = -i * 2.1; kure.add(p);
  }
  const R = 0.12;
  const kureMat = new THREE.MeshPhysicalMaterial({
    color: '#b8a8ff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.42,
    clearcoat: 1, clearcoatRoughness: 0.02, envMap: altinEnv, envMapIntensity: 0.6, emissive: '#3a1a7a', emissiveIntensity: 0.6, depthWrite: false,
  });
  const cam = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), kureMat); cam.position.y = 0.06 + R; kure.add(cam);
  // kürenin içindeki dönen sis
  const sisDoku = tuval(256, 256, (c, w) => {
    for (let i = 0; i < 40; i++) {
      const x = w / 2 + (Math.random() - 0.5) * 120, y = w / 2 + (Math.random() - 0.5) * 120, r = 20 + Math.random() * 50;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const renk = ['160,110,255', '90,190,255', '255,120,220'][i % 3];
      g.addColorStop(0, `rgba(${renk},0.35)`); g.addColorStop(1, `rgba(${renk},0)`);
      c.fillStyle = g; c.fillRect(0, 0, w, w);
    }
  });
  const sisler = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sisDoku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
    s.scale.setScalar(R * 1.7); s.position.y = 0.06 + R; kure.add(s); sisler.push(s);
  }
  // kürede beliren simge (fincandaki şekil)
  const simgeTuval = document.createElement('canvas'); simgeTuval.width = simgeTuval.height = 256;
  const simgeDoku = new THREE.CanvasTexture(simgeTuval); simgeDoku.colorSpace = THREE.SRGBColorSpace;
  const simge = new THREE.Sprite(new THREE.SpriteMaterial({ map: simgeDoku, transparent: true, depthWrite: false, opacity: 0 }));
  simge.scale.setScalar(R * 1.25); simge.position.y = 0.06 + R; kure.add(simge);
  let simgeHedef = 0;
  function simgeGoster(emoji) {
    const c = simgeTuval.getContext('2d');
    c.clearRect(0, 0, 256, 256);
    if (emoji) {
      c.font = '170px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = 'rgba(200,160,255,0.9)'; c.shadowBlur = 30;
      c.fillText(emoji, 128, 140);
    }
    simgeDoku.needsUpdate = true;
    simgeHedef = emoji ? 1 : 0;
  }
  const kureHale = new THREE.Sprite(new THREE.SpriteMaterial({ map: yumusakNokta('rgba(170,120,255,0.4)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  kureHale.scale.setScalar(0.62); kureHale.position.y = 0.06 + R; kure.add(kureHale);
  const kureIsik = new THREE.PointLight('#9a6bff', 1.5, 2.2, 1.5); kureIsik.position.y = 0.06 + R; kure.add(kureIsik);

  // Türk kahvesi fincanları (tabaklı) ve cezve
  const fincanMat = new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.25 });
  const fincanSusMat = new THREE.MeshStandardMaterial({ color: '#b3263b', roughness: 0.3 });
  function fincan(x, z, ters) {
    const g = new THREE.Group(); g.position.set(x, 0.77, z);
    const tabak = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.012, 32), fincanMat); g.add(tabak);
    const tabakSus = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.004, 6, 32), altinMat); tabakSus.rotation.x = Math.PI / 2; tabakSus.position.y = 0.006; g.add(tabakSus);
    const profil = [[0.0, 0], [0.022, 0], [0.026, 0.006], [0.034, 0.03], [0.036, 0.055], [0.033, 0.055]].map(([r, y]) => new THREE.Vector2(r, y));
    const f = new THREE.Mesh(new THREE.LatheGeometry(profil, 32), fincanMat);
    const desen = new THREE.Mesh(new THREE.CylinderGeometry(0.0352, 0.031, 0.014, 32, 1, true), fincanSusMat);
    desen.position.y = 0.035;
    const kulp = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 16), fincanMat);
    kulp.position.set(0.038, 0.032, 0);
    const ic = new THREE.Group(); ic.add(f, desen, kulp);
    if (ters) { ic.rotation.x = Math.PI; ic.position.y = 0.062; } else ic.position.y = 0.006;
    g.add(ic);
    masa.add(g); return g;
  }
  fincan(0.32, 0.3, true);
  fincan(-0.38, 0.22, false).rotation.y = 1.2;
  const cezve = new THREE.Group(); cezve.position.set(0.48, 0.77, -0.05);
  const cezveGovde = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.045, 0], [0.05, 0.03], [0.04, 0.07], [0.042, 0.085], [0.05, 0.095]].map(([r, y]) => new THREE.Vector2(r, y)), 32), pirincMat);
  const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.2, 8), pirincMat);
  sap.rotation.z = Math.PI / 2 - 0.35; sap.position.set(0.13, 0.11, 0);
  cezve.add(cezveGovde, sap); cezve.rotation.y = -2.2; masa.add(cezve);

  // tarot kartları (yelpaze)
  const arka = kartArkaDoku();
  const kartGeo = new THREE.BoxGeometry(0.07, 0.002, 0.11);
  const acikKartlar = [['🌙', 'AY', '#3a3aa0'], ['☀️', 'GÜNEŞ', '#c07a10'], ['⭐', 'YILDIZ', '#2a8a6a']];
  for (let i = 0; i < 7; i++) {
    const acik = i % 3 === 1 && i < 6 ? acikKartlar[(i - 1) / 3 | 0] : null;
    const ustMat = acik ? new THREE.MeshStandardMaterial({ map: kartOnDoku(...acik), roughness: 0.5 }) : new THREE.MeshStandardMaterial({ map: arka, roughness: 0.5 });
    const kenar = new THREE.MeshStandardMaterial({ color: '#e8d9b8' });
    const k = new THREE.Mesh(kartGeo, [kenar, kenar, ustMat, kenar, kenar, kenar]);
    const a = -0.5 + i * 0.16;
    k.position.set(-0.3 + Math.sin(a) * 0.06, 0.772 + i * 0.0008, 0.38 - Math.cos(a) * 0.02);
    k.rotation.y = a + 0.4;
    masa.add(k);
  }

  // mumlar (pirinç şamdanlarda) + titreyen alev ışığı
  const alev = alevDoku();
  const mumlar = [];
  [[-0.5, -0.12, 0.2], [0.42, -0.32, 0.26], [-0.18, -0.45, 0.14]].forEach(([x, z, h], i) => {
    const g = new THREE.Group(); g.position.set(x, 0.77, z);
    const samdan = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.03, 24), pirincMat); g.add(samdan);
    const tabla = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 24), pirincMat); tabla.position.y = 0.03; g.add(tabla);
    const mum = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, h, 20), new THREE.MeshStandardMaterial({ color: '#f1e3c4', roughness: 0.6, emissive: '#3a1a00', emissiveIntensity: 0.4 }));
    mum.position.y = 0.035 + h / 2; g.add(mum);
    const fitil = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.012, 4), new THREE.MeshBasicMaterial({ color: '#111' }));
    fitil.position.y = 0.035 + h + 0.006; g.add(fitil);
    const al = new THREE.Sprite(new THREE.SpriteMaterial({ map: alev, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    al.scale.set(0.032, 0.07, 1); al.position.y = 0.035 + h + 0.032; g.add(al);
    const hale = new THREE.Sprite(new THREE.SpriteMaterial({ map: yumusakNokta('rgba(255,170,70,0.5)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    hale.scale.setScalar(0.3); hale.position.y = al.position.y; g.add(hale);
    let isik = null;
    if (i < 2) { isik = new THREE.PointLight('#ffa040', 0.9, 2.6, 1.5); isik.position.y = al.position.y + 0.04; g.add(isik); }
    masa.add(g); mumlar.push({ al, hale, isik, faz: i * 2.3 });
  });
  guncelleyiciler.push((t) => mumlar.forEach((m) => {
    const tit = Math.sin(t * 17 + m.faz) * 0.5 + Math.sin(t * 31 + m.faz * 2) * 0.3 + Math.random() * 0.2;
    m.al.scale.set(0.03 + tit * 0.003, 0.068 + tit * 0.01, 1);
    m.al.material.rotation = Math.sin(t * 3 + m.faz) * 0.08;
    m.hale.material.opacity = 0.75 + tit * 0.15;
    if (m.isik) m.isik.intensity = 0.85 + tit * 0.2;
  }));

  // tütsü dumanı (masanın arka solundaki buhurdandan)
  const buhurdan = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.04, 0], [0.05, 0.03], [0.035, 0.05], [0.04, 0.06]].map(([r, y]) => new THREE.Vector2(r, y)), 24), pirincMat);
  buhurdan.position.set(-0.48, 0.77, 0.12); masa.add(buhurdan);
  const dumanDoku = yumusakNokta('rgba(230,220,255,0.35)');
  const dumanlar = [];
  const DUMAN = kalite.yuksek ? 26 : 12;
  for (let i = 0; i < DUMAN; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dumanDoku, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.yas = Math.random() * 4; masa.add(s); dumanlar.push(s);
  }
  guncelleyiciler.push((t, dt) => dumanlar.forEach((s, i) => {
    s.userData.yas += dt;
    const yas = s.userData.yas % 4, k = yas / 4;
    s.position.set(-0.48 + Math.sin(t * 0.9 + i + k * 6) * 0.05 * k, 0.84 + k * 0.9, 0.12 + Math.cos(t * 0.7 + i) * 0.03 * k);
    s.scale.setScalar(0.04 + k * 0.32);
    s.material.opacity = Math.sin(k * Math.PI) * 0.35;
    s.material.rotation = k * 2 + i;
  }));

  // havada süzülen toz/ışık zerreleri
  const zerreGeo = new THREE.BufferGeometry();
  const ZERRE = kalite.yuksek ? 220 : 90;
  const zp = new Float32Array(ZERRE * 3);
  for (let i = 0; i < ZERRE; i++) { zp[i * 3] = (Math.random() - 0.5) * 3.4; zp[i * 3 + 1] = Math.random() * 3; zp[i * 3 + 2] = -2 + Math.random() * 3; }
  zerreGeo.setAttribute('position', new THREE.BufferAttribute(zp, 3));
  const zerreMat = new THREE.PointsMaterial({ color: '#ffd59a', size: 0.018, map: yumusakNokta('rgba(255,255,255,1)'), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  sahne.add(new THREE.Points(zerreGeo, zerreMat));
  guncelleyiciler.push((t, dt) => {
    for (let i = 0; i < ZERRE; i++) {
      zp[i * 3 + 1] += dt * 0.05; zp[i * 3] += Math.sin(t * 0.5 + i) * dt * 0.02;
      if (zp[i * 3 + 1] > 3) zp[i * 3 + 1] = 0;
    }
    zerreGeo.attributes.position.needsUpdate = true;
  });

  // --- kürenin canlanması
  const kureDunya = new THREE.Vector3();
  let parlaklik = 0;
  function guncelle(t, dt, d) {
    for (const f of guncelleyiciler) f(t, dt);
    parlaklik += ((d.okuyor ? 1 : 0) - parlaklik) * Math.min(1, dt * 1.5);
    sisler.forEach((s, i) => {
      s.material.rotation = t * (0.3 + i * 0.25) * (i % 2 ? -1 : 1);
      s.material.opacity = 0.35 + parlaklik * 0.5;
      s.scale.setScalar(R * (1.5 + Math.sin(t * 1.3 + i) * 0.15));
    });
    kureMat.emissiveIntensity = 0.25 + parlaklik * (0.6 + Math.sin(t * 3) * 0.3);
    kureIsik.intensity = 0.5 + parlaklik * (1.4 + Math.sin(t * 4) * 0.4);
    kureHale.scale.setScalar(0.5 + parlaklik * 0.35 + Math.sin(t * 2) * 0.03);
    simge.material.opacity += (simgeHedef * 0.95 - simge.material.opacity) * Math.min(1, dt * 2);
    simge.position.y = 0.06 + R + Math.sin(t * 1.5) * 0.008;
  }
  kure.updateMatrixWorld(true);
  cam.getWorldPosition(kureDunya);

  return { guncelle, simgeGoster, kureDunya };
}
