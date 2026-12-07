// Kodla kurulmuş 3D fal odası (çizgi film tarzı). Adres sonuna ?mod=3d ile açılır.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { falciOlustur } from './falci.js';
import { odaOlustur } from './oda.js';

export async function sahne3dKur(kap, PARAM) {
  const W = 1080, H = 1920;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const gl = renderer.getContext();
  let gpuAdi = '';
  try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpuAdi = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; } catch {}
  const yazilimla = /swiftshader|llvmpipe|software|basic render/i.test(gpuAdi);
  const kalite = { yuksek: PARAM.get('kalite') === 'yuksek' || (PARAM.get('kalite') !== 'dusuk' && !yazilimla) };
  const COZ = kalite.yuksek ? 1 : 0.5;

  renderer.setPixelRatio(1);
  renderer.setSize(W * COZ, H * COZ, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  kap.prepend(renderer.domElement);

  const sahne = new THREE.Scene();
  sahne.background = new THREE.Color('#12040f');
  sahne.fog = new THREE.FogExp2('#1a0716', 0.16);

  const kamera = new THREE.PerspectiveCamera(42, W / H, 0.05, 30);
  const KAMERA_YER = new THREE.Vector3(0, 1.5, 2.55);
  const KAMERA_HEDEF = new THREE.Vector3(0, 1.15, -0.4);
  if (PARAM.get('yakin')) {
    const yan = PARAM.get('yakin') === '2';
    KAMERA_YER.set(yan ? 0.45 : 0, 1.58, yan ? -0.2 : 0.05); KAMERA_HEDEF.set(0, 1.55, -0.55);
  }
  kamera.position.copy(KAMERA_YER); kamera.lookAt(KAMERA_HEDEF);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const altinEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  sahne.add(new THREE.HemisphereLight('#6a3a7a', '#2a0f08', 0.4));
  const anahtar = new THREE.SpotLight('#ffd7a8', 9, 7, 0.45, 0.7, 1.6);
  anahtar.position.set(0.6, 3.2, 1.6); anahtar.target.position.set(0, 1.25, -0.5);
  sahne.add(anahtar, anahtar.target);
  const yuzIsigi = new THREE.PointLight('#ffc89a', 0.9, 2.2, 1.4); yuzIsigi.position.set(-0.25, 1.55, 0.6); sahne.add(yuzIsigi);
  const arkaIsik = new THREE.PointLight('#b05cff', 1.6, 3.5, 1.5); arkaIsik.position.set(0, 2.0, -1.4); sahne.add(arkaIsik);

  const oda = odaOlustur(sahne, altinEnv, kalite);
  const falci = falciOlustur(altinEnv);
  falci.grup.position.set(0, 0, -0.55);
  sahne.add(falci.grup);
  falci.grup.updateMatrixWorld(true);
  falci.kureAyarla(oda.kureDunya);

  let composer = null;
  if (kalite.yuksek) {
    composer = new EffectComposer(renderer);
    composer.setPixelRatio(1);
    composer.setSize(W * COZ, H * COZ);
    composer.addPass(new RenderPass(sahne, kamera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * COZ / 2, H * COZ / 2), 0.38, 0.45, 0.9));
    composer.addPass(new OutputPass());
  }

  function kare(t, dt, d) {
    falci.guncelle(t, dt, d);
    oda.guncelle(t, dt, d);
    kamera.position.set(KAMERA_YER.x + Math.sin(t * 0.21) * 0.04, KAMERA_YER.y + Math.sin(t * 0.17) * 0.015, KAMERA_YER.z - Math.sin(t * 0.13) * 0.03);
    kamera.lookAt(KAMERA_HEDEF);
    if (composer) composer.render(); else renderer.render(sahne, kamera);
  }
  return { kare, simgeGoster: oda.simgeGoster, fps: kalite.yuksek ? 60 : 30, bilgi: gpuAdi };
}
