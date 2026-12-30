/* El cuerpo sobre dos patines: cadera, torso, cabeza, brazos y piernas. Solo lee el cuadro. Con dt = 0 sale la pose exacta; dt > 0 suma la
   vida (comun/avatar/vida.js). Se piensa igual que el cuadro, con el obstáculo a la izquierda, y al final se pone en espejo si hace falta. */
import * as THREE from 'three';
import { acercarCadera } from '../avatar/alcance.js';
import { cuerpoActivo } from '../avatar/cuerpos.js';
import { alturaCadera, chestPivot, FARM_LEN, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, SHIN_LEN, talla, THIGH_LEN, UARM_LEN, waistPivot } from '../avatar/esqueleto.js';
import { armL, armR, legL, legR, updateArm, updateLeg } from '../avatar/extremidades.js';
import { resolveLegCollisionsInPlace, solveTwoBoneIK } from '../avatar/rodillas.js';
import { apartarDelTorso, updateOutfit } from '../avatar/torso.js';
import { empezarVida, terminarVida, vidaMano, vidaTorso } from '../avatar/vida.js';
import { sceneFocus } from '../camara/camara.js';
import { toque } from '../estudio/toques.js';
import { getActiveCopingX, getActiveGroundY, getObstacleCopingY, infoDe } from '../parque/medidas.js';
import { columnaEn, lerpN, parabola, porPendientes, sobrante, smoothstep as S, topeSuave } from '../util/matematica.js';
import { giroDeApoyo, RAD } from './cuadro.js';
import { modelo } from './modelo.js';
import { avanceDe, tiemposDe } from './tiempos.js';

/* Alturas de la cadera sobre el piso, en metros, contando desde un tobillo a `modelo.suelo`: rodando, cargado, al soltarse y al caer. En el
   aire, sobre los patines en lo más alto. */
const ALTO = { rueda: 0.785, carga: 0.555, pop: 0.865, cae: 0.74, aire: 0.64 }, SUBE = [0.52, 0.325], PASO = 0.002, QUIEBRE = 0.35;
const plan = { truco: null, spot: '', suelo: 0 };
const piso = (z, spot) => (getActiveGroundY(z - QUIEBRE, spot) + getActiveGroundY(z + QUIEBRE, spot)) / 2, borde = (z, spot) => (getObstacleCopingY(spot, z - QUIEBRE) + getObstacleCopingY(spot, z + QUIEBRE)) / 2;

/* Se arma una vez por truco y lugar; en cada cuadro solo se lee. La altura sale de curvas con velocidad: en el aire es una parábola de
   verdad, y las rodillas frenan la caída. Lo demás son tablas de claves [momento, valor, ...]. */
function armar(truco, spot) {
  const t = tiemposDe(truco, spot), { salto, cae, sale, baja } = t, arriba = t.clase !== 'piso', desliza = t.clase === 'derrape', H = modelo.suelo, hondo = truco.agacha;
  const rueda = H + ALTO.rueda, carga = rueda - (ALTO.rueda - ALTO.carga) * hondo, k = truco.cadera, en = altura => p => altura(avanceDe(p, truco, spot), spot), abajo = en(piso), encima = en(borde);
  const vel = (f, p, d) => (f(p + d * PASO) - f(p)) / (d * PASO);
  const saltar = (a, b, fa, fb, ya, yb, alza) => {
    const A = fa(a) + ya, B = fb(b) + yb, dura = b - a, sube = alza + ALTO.aire - (ya + yb) / 2 + H; // alza: lo que suben los patines
    return { a, b, A, B, sube, v0: (B - A + 4 * sube) / dura - vel(fa, a, -1), v1: (B - A - 4 * sube) / dura - vel(fb, b, 1) };
  };
  const frenar = (p, y, v, cede) => [[p, y, v], [p + Math.min(0.028, 3 * cede / Math.max(1, -v)), y - cede, 0]];
  const entra = saltar(salto, cae, abajo, arriba ? encima : abajo, H + ALTO.pop, arriba ? k.alto : H + ALTO.cae, SUBE[0] * truco.sube + (arriba ? 0 : truco.recoge * 0.35));
  const pasos = t.empuja.flatMap(([x, y]) => [[lerpN(x, y, 0.35), rueda - 0.055, 0], [lerpN(x, y, 0.85), rueda - 0.010, 0]]);
  const antes = [[0, rueda, 0], ...pasos, [salto - 0.075, rueda - 0.005, 0], [salto - 0.030, carga, 0], [salto, H + ALTO.pop, entra.v0]];
  let sobre = null, vuela = entra, toca = cae;
  if (arriba) {
    const cede = Math.min(0.13, Math.max(0.03, (k.alto - 0.62) * 0.34)), alSalir = k.alto + 0.05;
    vuela = saltar(sale, baja, encima, abajo, alSalir, H + ALTO.cae, SUBE[1]);
    toca = baja;
    sobre = [...frenar(cae, k.alto, entra.v1, cede), [cae + 0.07, k.alto + 0.012, 0], [cae + 0.14, k.alto - 0.008, 0], [sale - 0.09, k.alto + 0.005, 0], [sale - 0.028, k.alto - cede * 0.8, 0], [sale, alSalir, vuela.v0]];
  }
  const despues = [...frenar(toca, H + ALTO.cae, vuela.v1, 0.17), [Math.min(0.985, toca + 0.095), rueda + 0.006, 0], [1, rueda, 0]];

  if (desliza) { // sin salto: baja a la postura, aguanta el freno con las piernas y se para
    Object.assign(entra, { a: salto, b: cae });
    plan.suave = [[0, rueda, 0], ...pasos, [salto - 0.03, rueda + 0.008, 0], [salto + 0.035, (rueda + k.alto) / 2 - 0.05 * hondo, 0], [cae, k.alto, 0], [cae + 0.05, k.alto - 0.022, 0], [cae + 0.13, k.alto + 0.006, 0], [sale - 0.10, k.alto - 0.010, 0], [sale - 0.03, k.alto + 0.012, 0], [baja - 0.01, rueda - 0.02, 0], [baja + 0.05, rueda + 0.006, 0], [1, rueda, 0]];
  }
  // Hacia dónde se corre respecto del camino: a lo ancho (hacia el borde) y a lo largo del avance
  const afuera = arriba && !desliza ? -0.72 : 0;
  const lugar = arriba ? [[0, afuera, -0.01], [salto - 0.05, afuera, -0.02], [cae + 0.05, k.x, k.z], [sale - 0.05, k.x, k.z], [baja + 0.05, afuera, -0.03], [1, afuera, -0.01]] : [[0, 0, -0.01], [1, 0, -0.01]];
  /* [momento, cadera: se inclina, atrás; torso: se inclina, gira, ladea; vista: gira, baja]. Grados y metros. atrás: hacia la espalda */
  const RUEDA = [16, 0.05, 12, 0, 0, 0, 6], CARGA = [30, 0.13, 24, 0, 0, 0, 14], POP = [8, 0.01, 6, 0, 0, 0, 10], AIRE = [20, 0.05, 16, 0, 0, 0, 22], CAE = [18, 0.06, 14, 0, 0, 0, 24], AGUANTA = [34, 0.15, 24, 0, 0, 0, 14];
  const { torso, cabeza } = truco, ARRIBA = [k.inclina, 0, torso.inclina, torso.gira, torso.ladea, cabeza.gira, cabeza.baja], mas = (f, a, b) => f.map((v, i) => (i === 0 ? v + a : i === 2 ? v + b : v));
  const pose = [[0, ...RUEDA], ...t.empuja.flatMap(([x, y]) => [[lerpN(x, y, 0.4), ...mas(RUEDA, 8, 7)], [lerpN(x, y, 0.9), ...RUEDA]]), [salto - 0.08, ...RUEDA], [salto - 0.030, ...CARGA], [salto + 0.004, ...POP], [salto + 0.055, ...AIRE]];
  if (desliza) {
    pose.splice(-4, 4, [salto - 0.02, ...mas(RUEDA, -2, -2)], [salto + 0.03, ...mas(ARRIBA, 6, 6)], [cae + 0.02, ...ARRIBA], [cae + 0.08, ...mas(ARRIBA, 4, 4)], [sale - 0.08, ...ARRIBA], [sale - 0.01, ...mas(ARRIBA, 5, 6)], [baja, ...mas(RUEDA, 2, 2)]);
  } else if (arriba) pose.push([cae, ...mas(ARRIBA, 0, -2)], [cae + 0.03, ...mas(ARRIBA, 6, 8)], [cae + 0.09, ...ARRIBA], [sale - 0.08, ...ARRIBA], [sale - 0.026, ...mas(ARRIBA, 7, 8)], [sale + 0.012, ...mas(ARRIBA, -4, -6)], [sale + 0.05, ...AIRE]);
  if (desliza) pose.push([1, ...RUEDA]); else pose.push([toca, ...CAE], [toca + 0.030, ...AGUANTA], [Math.min(0.988, toca + 0.10), ...mas(RUEDA, -2, -2)], [1, ...RUEDA]);

  // Manos desde el hombro: [momento, izquierda afuera, arriba, adelante, derecha afuera, arriba, adelante]
  const [mi, md] = truco.manos, M = { rueda: [0.24, -0.42, 0.12], carga: [0.30, -0.36, -0.22], salta: [0.36, 0.06, 0.26], aire: [0.46, 0.04, 0.12], cae: [0.46, -0.02, 0.14], aguanta: [0.40, -0.22, 0.22] };
  const las = (a, b = a) => [...a, ...b], viva = (f, d) => f.map((v, i) => v + (i === 1 ? d : i === 4 ? -d : 0)), SOBRE = las(mi, md);
  const manos = [[0, ...las(M.rueda)], ...t.empuja.map(([x, y], n) => { const A = [0.22, -0.30, 0.32], B = [0.34, -0.34, -0.20]; return [lerpN(x, y, 0.5), ...(n % 2 ? las(B, A) : las(A, B))]; }), [salto - 0.085, ...las(M.rueda)], [salto - 0.032, ...las(M.carga)], [salto + 0.018, ...las(M.salta)], [salto + 0.065, ...las(M.aire)]];
  if (desliza) manos.splice(-4, 4, [salto - 0.03, ...las(M.rueda)], [salto + 0.03, ...las([0.44, -0.10, 0.10])], [cae + 0.01, ...viva(SOBRE, 0.03)], [cae + 0.09, ...viva(SOBRE, -0.04)], [cae + 0.18, ...viva(SOBRE, 0.03)], [sale - 0.05, ...SOBRE], [sale + 0.05, ...las([0.36, -0.26, 0.20])]);
  else if (arriba) manos.push([cae + 0.012, ...viva(SOBRE, 0.02)], [cae + 0.08, ...viva(SOBRE, -0.03)], [cae + 0.16, ...viva(SOBRE, 0.03)], [sale - 0.10, ...SOBRE], [sale - 0.026, ...las(M.aguanta)], [sale + 0.016, ...las(M.salta)], [sale + 0.05, ...las(M.aire)]);
  if (desliza) manos.push([1, ...las(M.rueda)]); else manos.push([toca + 0.002, ...las(M.cae)], [toca + 0.034, ...las(M.aguanta)], [1, ...las(M.rueda)]);
  Object.assign(plan, { truco, spot, suelo: H, t, antes, sobre, despues, entra, vuela, lugar, pose, manos, toca, abajo, encima });
}

export const cadera = { x: 0, z: 0, giro: 0, inclina: 0 };
const _corre = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0);
const MENOS = 0.34; // lo más corta que puede quedar la pierna
function altura(p, fase) {
  if (plan.t.clase === 'derrape') return plan.abajo(p) + porPendientes(plan.suave, p);
  const { a, b, A, B, sube } = fase === 'vuelo' ? plan.entra : plan.vuela;
  if (fase === 'vuelo' || fase === 'salir') { const u = (p - a) / (b - a); return lerpN(A, B, u) + sube * parabola(u); }
  return fase === 'apoyo' ? plan.encima(p) + porPendientes(plan.sobre, p) : plan.abajo(p) + porPendientes(p < plan.toca ? plan.antes : plan.despues, p);
}
export function ponerCadera(c) {
  const { p, truco, lado, spot, fase, pies: [L, R] } = c, { position, rotation } = pelvisGroup;
  if (plan.truco !== truco || plan.spot !== spot || plan.suelo !== modelo.suelo) armar(truco, spot);
  const T = k => toque(truco, k, p), col = n => columnaEn(plan.pose, n, p), giro = c.giro + T('cGira');
  cadera.giro = lado * giro * RAD;
  cadera.inclina = (col(1) + T('cInclina')) * RAD;
  // El peso va sobre el pie que se queda en el piso mientras el otro empuja
  const cargado = (L.pisa - R.pisa) * 0.055 * (fase === 'rodar' ? 1 : 0), atras = col(2) - T('cZ');
  _corre.set(cargado + lado * T('cX'), 0, -atras).applyAxisAngle(ARRIBA, cadera.giro);
  const base = plan.t.clase !== 'piso' ? getActiveCopingX(spot, lado) : infoDe(spot).libre ? getActiveCopingX(spot, lado) : getActiveCopingX(spot, lado) - lado * 0.72;
  pelvisGroup.scale.setScalar(talla.tronco);
  position.set(base + lado * columnaEn(plan.lugar, 1, p) + _corre.x, alturaCadera(altura(p, fase) + T('cAlto'), Math.min(L.pos.y, R.pos.y)), c.avance + columnaEn(plan.lugar, 2, p) + _corre.z);
  rotation.set(cadera.inclina, cadera.giro, lado * (fase === 'apoyo' ? truco.cadera.ladea : 0) * RAD * S(plan.t.cae, plan.t.cae + 0.06, p) * (1 - S((plan.t.sale || 1) - 0.06, plan.t.sale || 1, p)));
  pelvisGroup.updateMatrixWorld(true);
  const largo = Math.min(...[[hipAnchorL, L], [hipAnchorR, R]].map(([a, q]) => _v.setFromMatrixPosition(a.matrixWorld).distanceTo(q.pos))) / talla.pierna;
  position.y += sobrante(MENOS - largo, 0.03) * talla.pierna;
  acercarCadera(position, cadera.inclina, cadera.giro, rotation.z, L.pos, R.pos, 0.05, talla);
  pelvisGroup.updateMatrixWorld(true);
}

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
// Cuánto hay que girar la vista para ver hacia dónde se avanza. No salta nunca, ni dando varias vueltas
const alAvance = giro => { const a = giro * RAD; return -66 * Math.sin(a) / (1 + 0.22 * Math.cos(a)); };
/* Los hombros van en contra al cargar un giro, y después lo adelantan */
const LLEVA = [[-0.12, 0], [-0.026, -22], [0.040, 24], [0.10, 4], [0.14, 0]];
function hombros(p, truco, { salto, sale, clase }) {
  const lleva = (cuanto, desde) => Math.sign(cuanto) * Math.min(1, Math.abs(cuanto) / 150) * columnaEn(LLEVA, 1, p - desde);
  if (clase === 'piso') return lleva(truco.giroAire, salto);
  const Y = giroDeApoyo(truco), N = 360 * Math.round(Y / 360 - Math.sign(Y) * 1e-6) + truco.sale;
  return lleva(Y, salto) + lleva(N - Y, sale);
}
export function ponerTorso(c) {
  const { p, truco, lado } = c, T = k => toque(truco, k, p), col = n => columnaEn(plan.pose, n, p), mira = alAvance(c.giro);
  const inclina = (col(3) + T('tInclina')) * RAD, gira = lado * (mira * 0.30 + col(4) + T('tGira') + hombros(p, truco, plan.t)) * RAD, ladea = -lado * (col(5) + T('tLadea')) * RAD;
  waistPivot.rotation.set(inclina * 0.45, gira * 0.45, ladea * 0.45);
  chestPivot.rotation.set(inclina * 0.55, gira * 0.55, ladea * 0.55);
  // La cabeza se calcula en el mundo: queda derecha aunque el torso esté torcido
  const cuello = topeSuave(lado * (mira * 0.70 + col(6) + T('kGira')) * RAD, 1.25);
  _e.set((col(7) + T('kBaja')) * RAD, cadera.giro + gira + cuello, 0);
  _q.copy(pelvisGroup.quaternion).multiply(waistPivot.quaternion).multiply(chestPivot.quaternion).invert();
  headPivot.quaternion.setFromEuler(_e).premultiply(_q);
}

const CODO = [0.30, -0.28, -0.20], CODO_ALTO = -0.04, _hombro = _v.clone(), _polo = _v.clone(), _derecha = _v.clone(), _pos = _v.clone(), _esc = _v.clone(), _pecho = _q.clone();
export const manos = { L: _v.clone(), R: _v.clone(), codoL: _v.clone(), codoR: _v.clone() };
const TOQUES_MANO = [['miX', 'miY', 'miZ'], ['mdX', 'mdY', 'mdZ']];
export function llevarManos(c) {
  chestPivot.matrixWorld.decompose(_pos, _pecho, _esc);
  for (const [cual, s, ancla] of [['L', 1, shAnchorL], ['R', -1, shAnchorR]]) {
    const i = (s === c.lado) ? 0 : 1, mano = manos[cual], [x, y, z] = [0, 1, 2].map(n => columnaEn(plan.manos, 1 + i * 3 + n, c.p) + toque(c.truco, TOQUES_MANO[i][n], c.p));
    _hombro.setFromMatrixPosition(ancla.matrixWorld);
    _polo.set(CODO[0] * s, lerpN(CODO[1], CODO_ALTO, S(-0.05, 0.22, y)), CODO[2]).multiplyScalar(talla.brazo).applyQuaternion(_pecho).add(_hombro);
    mano.set(s * x, y, z).applyQuaternion(_pecho);
    vidaMano(s, mano);
    mano.multiplyScalar(talla.brazo);
    const largo = mano.length(), sobra = sobrante(largo - (UARM_LEN + FARM_LEN) * talla.brazo * 0.985, 0.02);
    if (sobra > 0) mano.multiplyScalar((largo - sobra) / largo);
    mano.add(_hombro);
    apartarDelTorso(mano, cuerpoActivo.spec);
    solveTwoBoneIK(_hombro, mano, _polo, UARM_LEN * talla.brazo, FARM_LEN * talla.brazo, manos[`codo${cual}`]);
  }
  return manos;
}
function ponerBrazos(c) {
  llevarManos(c);
  _derecha.set(1, 0, 0).applyQuaternion(_pecho);
  updateArm(armL, _hombro.setFromMatrixPosition(shAnchorL.matrixWorld), manos.codoL, manos.L, _derecha);
  updateArm(armR, _hombro.setFromMatrixPosition(shAnchorR.matrixWorld), manos.codoR, manos.R, _derecha);
}

export const rodillas = { L: _v.clone(), R: _v.clone() };
const caderas = { L: _v.clone(), R: _v.clone() }, _frente = _v.clone(), _pelvis = _v.clone();
// La rodilla apunta entre hacia donde mira el patín y hacia donde mira el cuerpo. abre: grados hacia afuera, solo sobre el obstáculo
export function doblarPiernas(c) {
  const enTruco = plan.t.sale ? S(plan.t.salto + 0.05, plan.t.cae, c.p) * (1 - S(plan.t.sale, plan.t.baja - 0.02, c.p)) : 0;
  _pelvis.set(0, 0, 1).applyAxisAngle(ARRIBA, cadera.giro);
  for (const [cual, s, ancla, pie] of [['L', 1, hipAnchorL, c.pies[0]], ['R', -1, hipAnchorR, c.pies[1]]]) {
    const i = s === c.lado ? 0 : 1;
    caderas[cual].setFromMatrixPosition(ancla.matrixWorld);
    _frente.set(0, 0, 1).applyQuaternion(pie.quat).setY(0).normalize().multiplyScalar(0.62).addScaledVector(_pelvis, 0.38).normalize().applyAxisAngle(ARRIBA, s * (6 + truco(c).rodillas[i] * enTruco + toque(c.truco, i ? 'dRodilla' : 'iRodilla', c.p)) * RAD);
    _polo.addVectors(caderas[cual], pie.pos).multiplyScalar(0.5).addScaledVector(_frente, 0.45);
    solveTwoBoneIK(caderas[cual], pie.pos, _polo, THIGH_LEN * talla.pierna, SHIN_LEN * talla.pierna, rodillas[cual]);
  }
  resolveLegCollisionsInPlace(caderas.L, rodillas.L, c.pies[0].pos, caderas.R, rodillas.R, c.pies[1].pos, talla.pierna);
  return rodillas;
}
const truco = c => c.truco;

export function ponerCuerpo(c, dt) {
  empezarVida(dt, c.p, `${c.truco.id}${c.lado}`);
  ponerCadera(c);
  ponerTorso(c);
  vidaTorso(c.fase === 'apoyo' ? 1 : 0);
  pelvisGroup.updateMatrixWorld(true);
  ponerBrazos(c);
  updateOutfit();
  doblarPiernas(c);
  updateLeg(legL, caderas.L, rodillas.L, c.pies[0].pos);
  updateLeg(legR, caderas.R, rodillas.R, c.pies[1].pos);
  terminarVida();
  // Hacia dónde mira la cámara: sigue a los patines, sin subir ni bajar tanto como la cadera
  const { x, y } = pelvisGroup.position;
  sceneFocus.set(x, c.piso + THREE.MathUtils.clamp((y - c.piso) * 0.78, 0.55, 1.55), c.avance);
}
