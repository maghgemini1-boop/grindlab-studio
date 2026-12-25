/* Modo descanso: el personaje sentado en la banca. No usa ni toca las poses de los trucos.
   La postura base está en SENTADO; el movimiento suma respiración y miradas con tiempos al azar.
   Para agregar otra acción: una función que cambie los valores de `pose` antes de armar el cuerpo. */
import * as THREE from 'three';
import { sceneFocus } from '../../../comun/camara/camara.js';
import { chispas } from '../../../comun/efectos/chispas.js';
import { grindTrailMesh, haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { BANCA } from '../../../comun/parque/banca.js';
import { contactLight, fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { armL, armR, legL, legR, radioBrazo, radioPierna, updateArm, updateLeg } from '../../../comun/avatar/extremidades.js';
import {
  chestPivot, FARM_LEN, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, SHIN_LEN,
  THIGH_LEN, UARM_LEN, waistPivot
} from '../../../comun/avatar/esqueleto.js';
import { updateOutfit } from '../../../comun/avatar/torso.js';
import { highlightSkateSurface, skateL, skateR, updateSkateCuff } from '../equipo/patines.js';
import { solveTwoBoneIK } from './rodillas.js';

const rad = THREE.MathUtils.degToRad;
const entre = (a, b) => a + (b - a) * Math.random();

// Medidas en metros desde el centro de la banca; ángulos en grados
const SENTADO = {
  cadera: [0, BANCA.alto + 0.125, 0.02], inclinaCadera: 12, inclinaTorso: 38, cabeza: -34,
  pies: [
    { lado: 1, x: 0.215, z: 0.50, abre: 13 },
    { lado: -1, x: 0.205, z: 0.40, abre: 17 }
  ],
  manos: [[0.030, 0.60, 0.66], [-0.045, 0.56, 0.62]] // hacia dónde apuntan los antebrazos
};
const TOBILLO = 0.22; // altura del tobillo con las ruedas en el piso

// --- Miradas: cada cierto rato elige una y el cuello la sigue con suavidad
const MIRADAS = [
  { peso: 4, gira: [-9, 9], sube: [-2, 5], dura: [3.5, 8] },    // al frente
  { peso: 2, gira: [30, 52], sube: [-6, 3], dura: [2, 4.5] },   // hacia un lado
  { peso: 2, gira: [-52, -30], sube: [-6, 3], dura: [2, 4.5] }, // hacia el otro
  { peso: 1, gira: [-8, 8], sube: [12, 20], dura: [2, 4] }      // a los patines
];
function resorte(valor = 0) { return { valor, meta: valor, vel: 0 }; }
function seguir(r, dt, fuerza) {
  r.vel += ((r.meta - r.valor) * fuerza - r.vel * 2 * Math.sqrt(fuerza)) * dt;
  r.valor += r.vel * dt;
}
const gira = resorte(), sube = resorte();
let mirada = MIRADAS[0], falta = 0, reloj = 0, aire = 0, ritmo = 0.23;

function elegirMirada() {
  const otras = MIRADAS.filter(m => m !== mirada);
  let n = Math.random() * otras.reduce((s, m) => s + m.peso, 0);
  mirada = otras.find(m => (n -= m.peso) < 0) || otras[0];
  gira.meta = entre(...mirada.gira);
  sube.meta = entre(...mirada.sube);
  falta = entre(...mirada.dura);
}
export function empezarDescanso() {
  mirada = MIRADAS[0];
  [gira, sube].forEach(r => { r.valor = r.meta = r.vel = 0; });
  falta = entre(2.5, 4);
}
// Avanza el tiempo; lo llama el bucle en cada cuadro
export function pasoDescanso(dt) {
  reloj += dt;
  const antes = aire;
  aire += dt * Math.PI * 2 * ritmo;
  if (Math.floor(aire / (Math.PI * 2)) !== Math.floor(antes / (Math.PI * 2))) ritmo = entre(0.19, 0.27); // cada respiro dura distinto
  if ((falta -= dt) <= 0) elegirMirada();
  seguir(gira, dt, 4.5);
  seguir(sube, dt, 4.5);
  dibujarDescanso();
}

const _v = () => new THREE.Vector3();
// De medidas de la banca (x: a su izquierda, z: hacia adelante) a posiciones del parque
const _arriba = new THREE.Vector3(0, 1, 0);
const girar = v => v.applyAxisAngle(_arriba, BANCA.mira);
const enParque = v => { girar(v); v.x += BANCA.x; v.z += BANCA.z; return v; };
const cuerpo = [
  { pie: SENTADO.pies[0], mano: SENTADO.manos[0], patin: skateL, pierna: legL, brazo: armL, anclaCadera: hipAnchorL, anclaHombro: shAnchorL },
  { pie: SENTADO.pies[1], mano: SENTADO.manos[1], patin: skateR, pierna: legR, brazo: armR, anclaCadera: hipAnchorR, anclaHombro: shAnchorR }
].map(l => ({ ...l, cadera: _v(), rodilla: _v(), tobillo: _v(), hombro: _v(), codo: _v(), muneca: _v() }));
const _polo = _v(), _derecha = girar(new THREE.Vector3(1, 0, 0)), _pecho = _v(), _dir = _v(), _alza = _v(), _a = _v();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

/* El codo descansa sobre el muslo: es el punto del muslo que queda justo al largo del brazo desde el hombro.
   Así se mantiene apoyado aunque el torso suba y baje al respirar. */
function apoyarCodo(l) {
  _dir.subVectors(l.rodilla, l.cadera).normalize();
  _alza.set(0, 1, 0).addScaledVector(_dir, -_dir.y).normalize()
    .multiplyScalar(radioPierna(0.36) + radioBrazo(0.5) * 0.85);
  _a.copy(l.cadera).add(_alza).sub(l.hombro);
  const b = _a.dot(_dir), c = _a.lengthSq() - UARM_LEN * UARM_LEN, disc = b * b - c;
  const t = THREE.MathUtils.clamp(-b + Math.sqrt(Math.max(0, disc)), 0.12, THIGH_LEN - 0.02);
  l.codo.copy(_a).addScaledVector(_dir, t).setLength(UARM_LEN).add(l.hombro);
}

// Mano suelta: cae un poco más que el antebrazo, con la palma hacia adentro y el pulgar arriba
const _dedos = _v(), _palma = _v(), _ejeX = _v(), _ejeY = _v(), _ejeZ = _v(), _base = new THREE.Matrix4();
function soltarMano(l) {
  _dedos.subVectors(l.muneca, l.codo).normalize();
  _dedos.y -= 0.55; _dedos.normalize();
  girar(_palma.set(-l.pie.lado, -0.35, -0.25));
  _palma.addScaledVector(_dedos, -_palma.dot(_dedos)).normalize();
  _ejeX.copy(_palma).multiplyScalar(-l.pie.lado);
  _ejeY.copy(_dedos).negate();
  _ejeZ.crossVectors(_ejeX, _ejeY);
  l.brazo.hand.quaternion.setFromRotationMatrix(_base.makeBasis(_ejeX, _ejeY, _ejeZ));
}

export function dibujarDescanso() {
  const { x, z } = BANCA;
  const aliento = Math.sin(aire) * 0.8 + Math.sin(aire * 2 - 0.6) * 0.12; // sube más lento de lo que baja
  const vaiven = Math.sin(reloj * 0.31) + Math.sin(reloj * 0.47 + 1.3) * 0.6;
  const giro = rad(gira.valor);

  const [cx, cy, cz] = SENTADO.cadera;
  enParque(pelvisGroup.position.set(cx + vaiven * 0.003, cy, cz));
  pelvisGroup.rotation.set(rad(SENTADO.inclinaCadera), BANCA.mira, rad(vaiven * 0.35));
  const torso = rad(SENTADO.inclinaTorso - aliento * 1.5 + vaiven * 0.4);
  waistPivot.position.set(0, 0.09, 0);
  waistPivot.rotation.set(torso * 0.45, giro * 0.05, 0);
  chestPivot.position.set(0, 0.22, 0);
  chestPivot.rotation.set(torso * 0.55, giro * 0.10, rad(-vaiven * 0.3));
  headPivot.rotation.set(rad(SENTADO.cabeza + sube.valor + aliento * 0.9), giro * 0.85, rad(vaiven * 0.7) - giro * 0.06);
  pelvisGroup.updateMatrixWorld(true);

  updateOutfit();
  _pecho.set(1, 0, 0).transformDirection(chestPivot.matrixWorld);
  cuerpo.forEach((l, i) => {
    const { lado } = l.pie;
    l.anclaCadera.getWorldPosition(l.cadera);
    enParque(l.tobillo.set(lado * l.pie.x, TOBILLO, l.pie.z));
    _polo.lerpVectors(l.cadera, l.tobillo, 0.5).add(girar(_a.set(lado * 0.10, 0.45, 0.40)));
    solveTwoBoneIK(l.cadera, l.tobillo, _polo, THIGH_LEN, SHIN_LEN, l.rodilla);
    l.patin.root.position.copy(l.tobillo);
    l.patin.root.quaternion.setFromEuler(_euler.set(0, BANCA.mira + lado * rad(l.pie.abre), 0));
    updateLeg(l.pierna, l.cadera, l.rodilla, l.tobillo, _derecha);
    updateSkateCuff(l.patin, l.tobillo, l.rodilla);
    highlightSkateSurface(l.patin, 'air', false);

    l.anclaHombro.getWorldPosition(l.hombro);
    l.hombro.y += aliento * 0.004;
    apoyarCodo(l);
    const [mx, my, mz] = l.mano;
    enParque(l.muneca.set(mx + vaiven * 0.004, my + Math.sin(reloj * 0.6 + i * 2) * 0.006, mz)).sub(l.codo).setLength(FARM_LEN).add(l.codo);
    updateArm(l.brazo, l.hombro, l.codo, l.muneca, _pecho);
    soltarMano(l);
  });

  // Nada de efectos de grindeo; las luces y la sombra se van con él
  haloLeft.visible = haloRight.visible = grindTrailMesh.visible = false;
  contactLight.intensity = 0;
  chispas.color = 0xf59e0b;
  keyLight.position.set(x - 4.6, 9.0, z + 4.4);
  keyLight.target.position.set(x, 0, z);
  keyLight.target.updateMatrixWorld();
  neonMagentaLight.position.set(x + 4.5, 3.6, z + 2.6);
  fillLight.position.set(x - 4.5, 2.8, z + 3.4);
  enParque(sceneFocus.set(0, 0.80, 0.15));
}
