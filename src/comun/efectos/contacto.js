// Halos bajo los patines y estela del grind
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { getObstacleCopingY } from '../parque/medidas.js';
import { scene } from '../parque/escena.js';
import { createGlowTexture } from '../parque/texturas.js';

// 4.6 VFX: HALOS, CHISPAS, ESTELA, LLUVIA NOCTURNA Y VAPOR CALLEJERO
const haloGlowTex = createGlowTexture('rgba(255,255,255,0.95)', 'rgba(255,255,255,0.28)');
function createContactHalo() {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.32),
    new THREE.MeshBasicMaterial({
      map: haloGlowTex,
      color: 0xff2e4c,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}
export const haloLeft = createContactHalo();
export const haloRight = createContactHalo();

const GRIND_TRAIL_SEGS = 12;
const grindTrailGeo = new THREE.PlaneGeometry(0.085, 1.35, 1, GRIND_TRAIL_SEGS);
export const grindTrailMesh = new THREE.Mesh(
  grindTrailGeo,
  new THREE.MeshBasicMaterial({
    map: (function () {
      const c = document.createElement('canvas'); c.width = 64; c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
      g.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(10, 0, 44, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })(),
    color: 0xff2e4c,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  })
);
grindTrailMesh.frustumCulled = false;
grindTrailMesh.visible = false;
scene.add(grindTrailMesh);

// dobla(z, out): si el borde es curvo, dónde está a esa distancia y hacia dónde se ensancha: [x, z, nx, nz]
const _fila = [0, 0, 1, 0];
export function updateGrindTrailRibbon(copingX, frontZ, dobla = null) {
  const attr = grindTrailGeo.attributes.position;
  const arr = attr.array;
  const halfW = 0.0425;
  const trailLen = 1.35;
  for (let row = 0; row <= GRIND_TRAIL_SEGS; row++) {
    const frac = row / GRIND_TRAIL_SEGS; // 0 = punta (bajo el patinador), 1 = cola desvanecida
    const wz = frontZ - frac * trailLen;
    const wy = getObstacleCopingY(state.obstacle, wz) + 0.016;
    const i0 = (row * 2) * 3;
    const i1 = (row * 2 + 1) * 3;
    if (dobla) dobla(wz, _fila); else { _fila[0] = copingX; _fila[1] = wz; _fila[2] = 1; _fila[3] = 0; }
    arr[i0]     = _fila[0] - _fila[2] * halfW;
    arr[i0 + 1] = wy;
    arr[i0 + 2] = _fila[1] - _fila[3] * halfW;
    arr[i1]     = _fila[0] + _fila[2] * halfW;
    arr[i1 + 1] = wy;
    arr[i1 + 2] = _fila[1] + _fila[3] * halfW;
  }
  attr.needsUpdate = true;
}
