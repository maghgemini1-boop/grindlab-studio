/* Pone al patinador donde dice la física. Las poses son las del visor (motor/): rodar y grindear se calculan con sus mismas piezas, en un lugar fijo, y
   después el cuerpo se lleva completo, como una sola pieza, a su sitio en el parque. Entre una pose y otra se pasa mezclando los pies y la cadera. */
import * as THREE from 'three';
import { armL, armR, legL, legR } from '../../../comun/avatar/extremidades.js';
import { pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { apagarVida } from '../../../comun/avatar/vida.js';
import { chispas, updateSparks } from '../../../comun/efectos/chispas.js';
import { grindTrailMesh, haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { state } from '../../../comun/estado/estado.js';
import { camera, contactLight, domo, fillLight, keyLight, neonMagentaLight, scene } from '../../../comun/parque/escena.js';
import { arrowGroup } from '../../../comun/parque/flechas.js';
import { getObstacleCopingY } from '../../../comun/parque/medidas.js';
import { loma, smoothstep } from '../../../comun/util/matematica.js';
import { _upAxis, skateL, skateR } from '../equipo/patines.js';
import { wrapAngleRad } from '../estado/giros.js';
import { getTrickById } from '../estado/lista-trucos.js';
import { loadPoseForCurrentTrick } from '../estado/pose-activa.js';
import { caerYa, dibujarCaida, noPedirCaida } from '../motor/caida.js';
import { _animAnkleL, _animAnkleR, _animPelvisPos, _animQuatL, _animQuatR, _rollPose } from '../motor/comunes.js';
import { computeFrame, fr } from '../motor/cuadro.js';
import { quieto } from '../motor/equilibrio.js';
import { NO_DODGE } from '../motor/esquive.js';
import { mirada, repartirMirada } from '../motor/mirada.js';
import { blendSkatingArms, computeGrindArms, finishArms, placePelvis, placeSkates, poseTorso, solveLegs, syncGrindEffects, updateLowerBody } from '../motor/pasos.js';
import { CARRIL_INICIO, computeRollPoseInto } from '../motor/rodar.js';
import { buildGrindWorldTargets } from '../motor/switchup.js';
import { partirClave } from './trucos.js';

const LUGAR = 'suelo'; // donde se calcula la pose de rodar: piso parejo y sin nada alrededor
const patinador = new THREE.Group();
patinador.matrixAutoUpdate = false;
export function prepararDibujo() {
  scene.add(patinador);
  const piezas = [pelvisGroup.parent, skateL.root, skateR.root, haloLeft, haloRight, grindTrailMesh, contactLight];
  [armL, armR, legL, legR].forEach(r => Object.values(r).forEach(o => { if (o && o.isObject3D && o.parent === scene) piezas.push(o); }));
  patinador.add(...piezas);
  arrowGroup.visible = false;
}

/* --- Una pose para mezclar: pies y patines medidos desde la cadera, y cuánto pesa el truco --- */
const v3 = () => new THREE.Vector3(), q4 = () => new THREE.Quaternion();
const nueva = () => ({ pieL: v3(), pieR: v3(), quatL: q4(), quatR: q4(), cadera: v3(), yaw: 0, pitch: 0, roll: 0, grind: 0 });
const meta = nueva(), vista = nueva(), desde = nueva(), base = v3(), _inv = q4(), _giro = q4();
const copiar = (a, b) => { ['pieL', 'pieR', 'quatL', 'quatR', 'cadera'].forEach(k => b[k].copy(a[k])); b.yaw = a.yaw; b.pitch = a.pitch; b.roll = a.roll; b.grind = a.grind; };
// de: { left, right } con anklePos y quat; cadera y base, en el lugar donde se calculó
function anotar(pieL, pieR, quatL, quatR, cadera, yaw, pitch, roll, grind) {
  _inv.setFromAxisAngle(_upAxis, -yaw);
  meta.pieL.subVectors(pieL, cadera).applyQuaternion(_inv); meta.pieR.subVectors(pieR, cadera).applyQuaternion(_inv);
  meta.quatL.copy(_inv).multiply(quatL); meta.quatR.copy(_inv).multiply(quatR);
  meta.cadera.subVectors(cadera, base);
  Object.assign(meta, { yaw, pitch, roll, grind });
}
let pasa = 1, dura = 0.2, brinco = 0, modo = '', golpe = 0, amplitud = 0, zancada = 0, corrido = v3(), puesto = null, cuerpo = null, brazosAntes = 'balance', brazos = 'balance';
const empezarMezcla = (segundos, salta = 0) => { copiar(vista, desde); pasa = 0; dura = segundos; brinco = salta; };
const acercar = (a, b, k) => a + (b - a) * k;

// El cuerpo del truco (inclinación, brazos, rodillas) cambia de a poco, número por número
function mezclarCuerpo(otro, k) {
  if (!cuerpo) cuerpo = { ...otro };
  Object.keys(otro).forEach(c => { cuerpo[c] = typeof otro[c] === 'number' ? acercar(Number.isFinite(cuerpo[c]) ? cuerpo[c] : otro[c], otro[c], k) : otro[c]; });
  return cuerpo;
}
function elegirPose(clave) {
  const { id, variacion } = partirClave(clave);
  if (state.activeTrickId === id && state.variation === variacion) return;
  Object.assign(state, { activeTrickId: id, variation: variacion });
  loadPoseForCurrentTrick();
  Object.assign(state, { startMode: 'regular', entryMode: 'direct' });
}
const eq = { ...quieto, izq: v3(), der: v3() };
let tiempo = 0;

const IDENTIDAD = new THREE.Matrix4(), ARRIBA = v3().set(0, 1, 0), EJE_Z = v3().set(0, 0, 1), UNO = v3().set(1, 1, 1);
const _n = v3(), _q = q4(), _q2 = q4(), _m = new THREE.Matrix4(), lugar = v3();
const soltarPieza = () => { patinador.matrix.copy(IDENTIDAD); patinador.updateMatrixWorld(true); };
function llevar(s) {
  _n.set(s.normal.x, s.normal.y, s.normal.z).normalize();
  _q.setFromUnitVectors(ARRIBA, _n).multiply(_q2.setFromAxisAngle(ARRIBA, s.rumbo)).multiply(_q2.setFromAxisAngle(EJE_Z, s.inclina));
  patinador.matrix.compose(lugar, _q, UNO).multiply(_m.makeTranslation(-base.x, -base.y, -base.z));
  patinador.matrixWorldNeedsUpdate = true;
}

// Lo que acaba de pasar, para que la pose pase de una a otra sin saltos
export const alDespegar = () => empezarMezcla(0.16);
export const alCambiar = () => empezarMezcla(0.26, 0.16);
export function alEnganchar(s) { empezarMezcla(0.2); desde.yaw += s.giroRumbo; }
export const alAterrizar = vy => { golpe = Math.min(1, 0.35 + Math.abs(vy) * 0.12); empezarMezcla(0.12); };

export function dibujar(s, { empuja, carga }, dt, terreno) {
  const g = s.grind;
  tiempo += dt;
  soltarPieza();
  // 1. La pose de rodar, o la del truco, en su lugar fijo
  let lado = 1, z = 0;
  if (g) {
    const [donde, zPose] = terreno.poseEn(g.spot, g.u);
    z = zPose;
    lado = g.dir * g.afuera < 0 ? 1 : -1;
    Object.assign(state, { obstacle: donde, ledgeSide: lado === 1 ? 'left' : 'right' });
    elegirPose(s.truco);
    // De espaldas se usa la misma postura que el visor arma para entrar con 180: el pie sigue en el borde. En Frame el cuerpo ya va de lado
    const espejo = g.atras && getTrickById(state.activeTrickId)?.family !== 'groove';
    Object.assign(state, espejo ? { entryMode: 'alleyoop', entrySpin: 180 } : { entryMode: 'direct' });
  } else Object.assign(state, { obstacle: LUGAR, ledgeSide: 'left', entryMode: 'direct' });
  computeFrame(g ? 0.60 : 0.10, NO_DODGE);
  fr.travelZ = z;
  fr.grind = buildGrindWorldTargets(z, lado, tiempo * 0.9);
  golpe *= Math.exp(-dt * 5);
  amplitud += ((empuja && !s.aire && !g ? 1 : 0) - amplitud) * (1 - Math.exp(-dt * 6));
  zancada += dt * (0.9 + s.v * 0.07);
  const agacha = Math.max(golpe, carga, s.aire ? 0.45 : 0.12);
  const roll = computeRollPoseInto(z, 1, fr.copingX, 0, zancada, 1, amplitud, agacha, CARRIL_INICIO, _rollPose);
  if (g) {
    base.set(fr.copingX, getObstacleCopingY(state.obstacle, z), z);
    fr.grind.pelvisPos.y -= golpe * 0.06;
    anotar(fr.grind.left.anklePos, fr.grind.right.anklePos, fr.grind.left.quat, fr.grind.right.quat, fr.grind.pelvisPos, fr.grind.pelvisYaw, fr.grind.pelvisPitch, fr.grind.pelvisRoll, 1);
  } else {
    base.set(roll.pelvisPos.x, 0, z);
    if (s.aire) { // en el aire recoge las piernas, y las estira para caer
      const u = Math.min(1, s.tiempoAire / Math.max(0.3, s.falta)), recoge = 0.2 * smoothstep(0, 0.35, u) * (1 - smoothstep(0.6, 0.95, u));
      roll.ankleL.y += recoge; roll.ankleR.y += recoge * 0.85;
    }
    anotar(roll.ankleL, roll.ankleR, roll.quatL, roll.quatR, roll.pelvisPos, roll.pelvisYaw, roll.pelvisPitch, roll.pelvisRoll, 0);
    meta.yaw += s.vuelta;
  }

  // 2. La mezcla desde la pose anterior. El giro va por el camino corto
  const ahora = g ? 'grind' : s.aire ? 'aire' : 'rodar';
  if (!modo) pasa = 1;
  modo = ahora;
  pasa = Math.min(1, pasa + dt / dura);
  const k = smoothstep(0, 1, pasa), yawFinal = meta.yaw;
  if (pasa < 1) {
    ['pieL', 'pieR', 'cadera'].forEach(c => vista[c].lerpVectors(desde[c], meta[c], k));
    ['quatL', 'quatR'].forEach(c => vista[c].slerpQuaternions(desde[c], meta[c], k));
    vista.yaw = yawFinal + wrapAngleRad(desde.yaw - yawFinal) * (1 - k);
    vista.pitch = acercar(desde.pitch, meta.pitch, k); vista.roll = acercar(desde.roll, meta.roll, k); vista.grind = acercar(desde.grind, meta.grind, k);
    vista.cadera.y += brinco * loma(pasa);
  } else copiar(meta, vista);

  // 3. De vuelta a las piezas del motor, que ponen el cuerpo encima
  fr.p = 0.9;
  fr.pelvisYaw = vista.yaw; fr.pelvisPitch = vista.pitch; fr.pelvisRoll = vista.roll;
  fr.grindBlend = fr.enPose = vista.grind;
  fr.roll = roll; fr.turnedYaw = 0; fr.swKneeTurn = 0; fr.vuelta = 0;
  fr.air = fr.jumpAirFactor = s.aire ? loma(Math.min(1, s.tiempoAire / Math.max(0.3, s.falta))) : 0;
  const girando = s.aire ? Math.min(1, Math.abs(s.girado) / 2) : 0;
  fr.spinPower = girando; fr.spinDir = girando ? Math.sign(s.girado) : 0;
  fr.landImpact = fr.exitAbsorb = g ? 0 : golpe * 0.8; fr.lockAbsorb = g ? golpe * 0.5 : 0;
  fr.windup = fr.entrySpinPower = fr.swAirNow = fr.swLockCushion = fr.swWindup = 0;
  const e = g ? g.eq : 0;
  eq.ladea += (-e * 0.42 - eq.ladea) * (1 - Math.exp(-dt * 10)); eq.gira = Math.sin(tiempo * 9) * Math.abs(eq.ladea) * 0.18;
  eq.izq.set(0, Math.sin(tiempo * 11) * Math.abs(e) * 0.1 - eq.ladea * 0.3, 0); eq.der.set(0, Math.cos(tiempo * 12) * Math.abs(e) * 0.1 + eq.ladea * 0.3, 0);
  fr.eq = eq;
  if (fr.grind.body.armStyle !== brazos) { brazosAntes = brazos; brazos = fr.grind.body.armStyle; }
  fr.suFrame = pasa < 1 && g ? { isTransitioning: true, armStyleA: brazosAntes || 'balance', armStyleB: brazos || 'balance', armBlend: k, swSpinDeg: 0 } : null;
  fr.grind.body = mezclarCuerpo(fr.grind.body, g ? 1 - Math.exp(-dt * 12) : 0);

  _giro.setFromAxisAngle(_upAxis, vista.yaw);
  _animPelvisPos.addVectors(base, vista.cadera);
  _animAnkleL.copy(vista.pieL).applyQuaternion(_giro).add(_animPelvisPos); _animAnkleR.copy(vista.pieR).applyQuaternion(_giro).add(_animPelvisPos);
  _animQuatL.copy(_giro).multiply(vista.quatL); _animQuatR.copy(_giro).multiply(vista.quatR);

  // Mira hacia donde va, también de espaldas
  mirada.cadera = mirada.pecho = mirada.atras = 0;
  mirada.peso = 1 - vista.grind;
  mirada.gira = wrapAngleRad(-vista.yaw); mirada.baja = s.aire ? 0.4 : 0.16;
  if (mirada.peso > 0) repartirMirada(1 - 0.75 * fr.air);
  apagarVida();
  placePelvis();
  fr.body = fr.grind.body;
  poseTorso();
  fr.travelZ = g ? z : s.rodado * (Math.cos(s.vuelta) > 0 ? 1 : -1); fr.startFacing = fr.landFacing = 1;
  placeSkates();
  fr.travelZ = z;
  solveLegs();
  updateLowerBody();
  computeGrindArms();
  if (carga > 0 && !g) fr.p = acercar(0.225, 0.302, Math.min(1, carga * 2));
  blendSkatingArms();
  fr.p = 0.9;
  finishArms();
  fr.p = g && pasa > 0.5 ? 0.6 : 0.9;
  fr.switchDetached = false;
  syncGrindEffects();
  fr.p = 0.9;

  // 4. A su sitio en el parque. Al enganchar, el cuerpo llega al borde en vez de aparecer en él
  lugar.set(s.x, s.y, s.z);
  if (puesto && g && !puesto.g) corrido.subVectors(puesto.lugar, lugar);
  corrido.multiplyScalar(Math.exp(-dt * 16));
  (puesto ??= { lugar: v3() }).g = Boolean(g);
  lugar.add(corrido);
  puesto.lugar.copy(lugar);
  llevar(s);
  chispa.set(s.x, s.y + 0.01, s.z);
  updateSparks(dt, Boolean(g), chispa, chispas.color, s.rumbo);
}
const chispa = v3();
export const empezarDeNuevo = () => { modo = ''; pasa = 1; golpe = amplitud = 0; puesto = null; corrido.set(0, 0, 0); };

/* --- La caída: el mismo muñeco del visor, soltado con la velocidad que llevaba. Mientras cae, el lugar queda fijo --- */
const DERECHO = { x: 0, y: 1, z: 0 }, quedo = { normal: DERECHO, rumbo: 0, inclina: 0 };
export function soltarse(s, { v, vy }, piso, dt) {
  soltarPieza();
  const enBorde = Boolean(s.grind), sube = enBorde ? 0 : Math.max(0, s.y - piso);
  caerYa(dt, { y: Math.max(-4, Math.min(3, vy)), z: v }, sube);
  if (enBorde) lugar.set(s.x, s.y, s.z); else { lugar.set(s.x, piso, s.z); base.y = 0; }
  quedo.rumbo = s.rumbo;
}
export function dibujarEnElSuelo(dt) { soltarPieza(); dibujarCaida(dt); updateSparks(dt, false); llevar(quedo); }
export const levantarse = () => { soltarPieza(); noPedirCaida(); empezarDeNuevo(); };

/* --- Cámara y luces: van detrás, sin girar mientras está en el aire. Quien juega la puede mover; si la suelta, vuelve sola de a poco --- */
const VUELVE = 1.6, ALTO = 1.1; // segundos quieta antes de volver; y cuánto más arriba que el patinador va
let gira = 0, alza = 0, quieta = 9, centrando = false;
export function moverCamara(dx, dy) { gira = wrapAngleRad(gira - dx); alza = Math.min(0.95, Math.max(-0.22, alza + dy)); quieta = 0; centrando = false; }
export const centrarCamara = () => { centrando = true; };
let rumboCam = Math.PI, costado = 0;
const mira = v3(), ojo = v3(), _c = v3();
// En qué punto de la pantalla (0 a 1) queda un lugar del parque, o null si no se ve
const _v = new THREE.Vector3();
export function enPantalla(x, y, z) {
  _v.set(x, y, z).project(camera);
  return _v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1 ? [(_v.x + 1) / 2, (1 - _v.y) / 2] : null;
}
// Hacia qué lado de lo que se ve queda un lugar: negativo a la izquierda, positivo a la derecha
export const aQueLado = (s, x, z) => -wrapAngleRad(Math.atan2(x - s.x, z - s.z) - rumboCam - gira);
export function seguirConCamara(s, terreno, dt, deUna = false) {
  const vertical = camera.aspect < 0.8, lejos = vertical ? 4.9 : 4.3, k = deUna ? 1 : 1 - Math.exp(-dt * (s.aire ? 0.6 : 3.4));
  costado += ((s.grind ? -s.grind.dir * s.grind.afuera * 0.42 : 0) - costado) * (deUna ? 1 : 1 - Math.exp(-dt * 3)); // en el borde se abre, para ver los patines
  rumboCam += wrapAngleRad(s.rumbo + costado - rumboCam) * k;
  quieta += dt;
  if (deUna) { gira = alza = 0; } else if (centrando || (quieta > VUELVE && s.v > 1)) { const q = Math.exp(-dt * (centrando ? 9 : 1.6)); gira *= q; alza *= q; if (Math.abs(gira) + Math.abs(alza) < 0.01) centrando = false; }
  const angulo = rumboCam + gira, sube = Math.atan2(ALTO, lejos) + alza, radio = Math.hypot(lejos, ALTO), atras = radio * Math.cos(sube);
  const [x0, x1, z0, z1] = terreno.vista, piso = terreno.base(s.x, s.z);
  _c.set(Math.min(x1 - 0.4, Math.max(x0 + 0.4, s.x - Math.sin(angulo) * atras)), 0, Math.min(z1 - 0.4, Math.max(z0 + 0.4, s.z - Math.cos(angulo) * atras)));
  _c.y = Math.max(terreno.base(_c.x, _c.z) + Math.max(0.4, 1.1 + Math.min(0, alza) * 4), piso + (s.y - piso) * 0.45 + 0.85 + radio * Math.sin(sube));
  ojo.lerp(_c, deUna ? 1 : 1 - Math.exp(-dt * 9));
  _c.set(s.x, piso + (s.y - piso) * 0.7 + 0.85, s.z);
  mira.lerp(_c, deUna ? 1 : 1 - Math.exp(-dt * 12));
  const fov = (vertical ? 58 : 50) + Math.max(0, s.v - 4) * 1.3;
  camera.fov += (fov - camera.fov) * (deUna ? 1 : 1 - Math.exp(-dt * 4));
  camera.updateProjectionMatrix();
  camera.position.copy(ojo);
  domo.position.set(ojo.x, 0, ojo.z); // el cielo va con uno: el parque es más grande que él
  camera.lookAt(mira);
  keyLight.position.set(s.x - 4.6, piso + 9, s.z + 4.4); keyLight.target.position.set(s.x, piso, s.z); keyLight.target.updateMatrixWorld();
  neonMagentaLight.position.set(s.x + 4.5, piso + 3.6, s.z + 2.6); fillLight.position.set(s.x - 4.5, piso + 2.8, s.z + 3.4);
}
