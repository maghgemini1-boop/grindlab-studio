// Lo que deja un derrape: una raya en el piso por cada rueda arrastrada, y polvo. Se arma recién la primera vez que se usa
import * as THREE from 'three';
import { scene } from '../parque/escena.js';
import { createGlowTexture } from '../parque/texturas.js';

const ALTO = 0.012, ANCHO = 0.011, RAYAS = 8, MOTAS = 46;
let rayas = null, polvo = null;
const _v = new THREE.Vector3();
function armarRayas() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAYAS * 12), 3));
  geo.setIndex(Array.from({ length: RAYAS }, (_, i) => [0, 2, 1, 1, 2, 3].map(v => v + i * 4)).flat());
  rayas = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe9e2ff, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  rayas.frustumCulled = false;
  rayas.renderOrder = 1;
  scene.add(rayas);
}
/* fuerza: cuánto se ven. largo: metros deslizados. pies: los que tocan el piso (o null), { pos, quat }. huellas: [adelante, a un lado] de cada
   rueda, a `suelo` del tobillo. */
export function dejarMarcas(fuerza, largo, pies, huellas, suelo) {
  if (!rayas) { if (!fuerza) return; armarRayas(); }
  rayas.visible = fuerza > 0 && largo > 0.02;
  if (!rayas.visible) return;
  rayas.material.opacity = fuerza;
  const { array } = rayas.geometry.attributes.position;
  let n = 0;
  for (const pie of pies) for (const [z, x] of huellas) {
    if (!pie || n >= RAYAS) continue;
    _v.set(x, -suelo, z).applyQuaternion(pie.quat).add(pie.pos);
    [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([lado, atras], k) => array.set([_v.x + lado * ANCHO / 2, ALTO, _v.z - atras * largo], (n * 4 + k) * 3));
    n++;
  }
  for (; n < RAYAS; n++) array.fill(0, n * 12, n * 12 + 12);
  rayas.geometry.attributes.position.needsUpdate = true;
}

const motas = [];
let sopla = 0, desdeDonde = [];
export function soplar(fuerza, pies) { sopla = fuerza; desdeDonde = pies; }
export function pasoPolvo(dt) {
  if (!polvo) {
    if (!sopla) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTAS * 3).fill(-50), 3));
    polvo = new THREE.Points(geo, new THREE.PointsMaterial({ map: createGlowTexture('rgba(255,255,255,0.55)', 'rgba(225,215,255,0.16)'), color: 0xd9d0f2, size: 0.42, transparent: true, opacity: 0.55, depthWrite: false }));
    polvo.frustumCulled = false;
    scene.add(polvo);
    for (let i = 0; i < MOTAS; i++) motas.push({ vida: 0, v: new THREE.Vector3() });
  }
  if (!dt) return;
  const { array } = polvo.geometry.attributes.position;
  motas.forEach((m, i) => {
    m.vida -= dt;
    if (m.vida <= 0) {
      const pie = sopla > 0.05 && Math.random() < sopla * 0.5 && desdeDonde[i % (desdeDonde.length || 1)];
      if (!pie) { array[i * 3 + 1] = -50; return; }
      m.vida = 0.35 + Math.random() * 0.55;
      m.v.set((Math.random() - 0.5) * 0.5, 0.10 + Math.random() * 0.35, 0.6 * sopla + Math.random() * 1.4 * sopla); // sigue un poco al patín y se queda atrás
      array.set([pie.pos.x + (Math.random() - 0.5) * 0.22, 0.05, pie.pos.z + (Math.random() - 0.5) * 0.12], i * 3);
      return;
    }
    m.v.multiplyScalar(Math.max(0, 1 - 2.2 * dt));
    array[i * 3] += m.v.x * dt; array[i * 3 + 1] += m.v.y * dt; array[i * 3 + 2] += m.v.z * dt;
  });
  polvo.geometry.attributes.position.needsUpdate = true;
}
