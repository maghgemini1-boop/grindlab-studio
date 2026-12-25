// Banca de concreto y metal, apoyada en el muro de la plataforma: ahí se sienta el personaje en el modo descanso
import * as THREE from 'three';
import { DECK_EDGE_X } from './medidas.js';
import { scene } from './escena.js';
import { darkSteelMat, parkSteelMat } from './entorno.js';
import { createGlowTexture } from './texturas.js';

// Centro, altura del asiento y hacia dónde mira (radianes; 0 = +Z). El muro queda de respaldo y al frente están el cajón y la baranda.
export const BANCA = { x: DECK_EDGE_X - 0.28, z: -7.45, mira: -Math.PI / 2, alto: 0.46, fondo: 0.46 };
const LARGO = 2.1, NEON = 0xffb238;

// Concreto gastado: poros, manchas y vetas
function texturaConcreto() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#8b8f9a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const a = (i * 97) % 256, b = (i * 61) % 256, r = 18 + (i * 23) % 44, g = x.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, i % 3 ? 'rgba(20,24,34,0.26)' : 'rgba(225,230,240,0.13)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2);
  }
  for (let i = 0; i < 900; i++) {
    x.fillStyle = i % 4 ? 'rgba(12,14,22,0.30)' : 'rgba(235,240,250,0.16)';
    x.fillRect((i * 73.7) % 256, (i * 151.3) % 256, 1 + (i % 9 === 0), 1 + (i % 7 === 0));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

(function armarBanca() {
  const g = new THREE.Group();
  const concreto = new THREE.MeshStandardMaterial({ map: texturaConcreto(), color: 0x59606e, roughness: 0.9, metalness: 0.04, envMapIntensity: 0.6 });
  const caja = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const { alto, fondo } = BANCA;
  const asiento = caja(LARGO, 0.10, fondo, concreto, 0, alto - 0.05, 0);
  const uv = asiento.geometry.attributes.uv; // la textura no se estira a lo largo
  for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * (i < 8 ? 0.7 : 3)); uv.setY(i, uv.getY(i) * (i >= 8 && i < 16 ? 0.7 : 0.16)); }
  // Marco de metal: cantos de adelante y atrás, y puntas
  [-1, 1].forEach(l => {
    caja(LARGO + 0.03, 0.035, 0.018, parkSteelMat, 0, alto - 0.0185, l * (fondo / 2 + 0.004));
    caja(0.018, 0.035, fondo, parkSteelMat, l * (LARGO / 2 + 0.006), alto - 0.0185, 0);
    // Patas macizas, metidas hacia adentro, sobre una placa de metal
    caja(0.20, alto - 0.10, fondo - 0.12, concreto, l * (LARGO / 2 - 0.32), (alto - 0.10) / 2, 0);
    caja(0.26, 0.012, fondo - 0.05, darkSteelMat, l * (LARGO / 2 - 0.32), 0.006, 0);
  });
  // Línea de neón escondida bajo el asiento, y su reflejo en el piso
  const tubo = new THREE.Mesh(new THREE.BoxGeometry(LARGO - 0.12, 0.016, 0.016), new THREE.MeshBasicMaterial({ color: NEON }));
  tubo.position.set(0, alto - 0.112, fondo / 2 - 0.03);
  g.add(tubo);
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(LARGO * 1.5, 1.5), new THREE.MeshBasicMaterial({
    map: createGlowTexture('rgba(255,178,56,0.42)', 'rgba(255,140,40,0.12)'),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  brillo.rotation.x = -Math.PI / 2;
  brillo.position.set(0, 0.014, 0.22);
  g.add(brillo);
  g.position.set(BANCA.x, 0, BANCA.z);
  g.rotation.y = BANCA.mira;
  scene.add(g);
})();
