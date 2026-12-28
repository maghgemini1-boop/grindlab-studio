// Desvío automático para que patines y piernas no choquen
import * as THREE from 'three';
import { getSideSign } from '../../../comun/parque/medidas.js';
import { state } from '../../../comun/estado/estado.js';
import { smoothAt, smoothstep } from '../../../comun/util/matematica.js';
import { pelvisGroup, talla } from '../../../comun/avatar/esqueleto.js';
import { _upAxis } from '../equipo/patines.js';
import { _segC1, _segC2, closestPointsBetweenSegments } from './rodillas.js';
import {
  _animAnkleL, _animAnkleR, _animHipL, _animHipR, _animKneeL, _animKneeR, _animPoleL, _animPoleR,
  _animQuatL, _animQuatR
} from './comunes.js';
import { getResolvedSwitchUpItems } from './switchup-giros.js';
import {
  evaluateSwitchUpFrame, getSwitchUpCutCenters, getSwitchUpTrickCenterProgress, SU_GRIND_END, SU_GRIND_START
} from './switchup.js';
import { updateSceneForProgress } from './mover.js';

/* Desvío automático de pies: antes de cada salto prueba el recorrido completo y, si los patines
   o las piernas chocan, separa los pies en el aire con el menor desvío que lo evite.
   El desvío vale 0 al inicio y al final, así que las poses no cambian. */
const DODGE_SKATE_MIN = 0.14, DODGE_LEG_MIN = 0.115, DODGE_SAMPLES = 16, DODGE_GOOD = 0.08, DODGE_MAX_PLANS = 14;
const dodgeCache = new Map();
export let dodgeTrial = null;            // desvío en prueba; distinto de null = solo calcular, no dibujar
export const NO_DODGE = { move: [0, 0, 0], track: null };
const DODGE_CANDIDATES = (() => {
  const out = [];
  for (const x of [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36])
    for (const y of [0, 0.12, -0.12, 0.24, -0.24])
      for (const z of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) out.push([x, y, z]);
  return out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
})();
export const _dodgeVec = new THREE.Vector3();
const _skSegL = [0, 1, 2, 3].map(() => new THREE.Vector3()), _skSegR = [0, 1, 2, 3].map(() => new THREE.Vector3());
// Ejes del chasis y de la bota, en el espacio del patín
const SKATE_AXES = [[-0.17, -0.10], [-0.17, 0.15], [-0.05, -0.09], [-0.05, 0.16]];
const legGap = { skates: 9, legs: 9, pole: 9, kneeL: new THREE.Vector3(), kneeR: new THREE.Vector3() };
const _poleA = new THREE.Vector3(), _poleB = new THREE.Vector3();
const DODGE_POLE_MIN = 0.16;
// Distancia del punto guía de la rodilla a la línea cadera-tobillo: cerca de 0 la rodilla se voltea.
function poleGap(hip, ankle, pole) {
  _poleA.subVectors(ankle, hip).normalize();
  _poleB.subVectors(pole, hip);
  return _poleB.addScaledVector(_poleA, -_poleB.dot(_poleA)).length();
}
function segGap(a, b, c, d) {
  closestPointsBetweenSegments(a, b, c, d, _segC1, _segC2);
  return _segC1.distanceTo(_segC2);
}
export function measureLegGap() {
  SKATE_AXES.forEach(([y, z], i) => {
    _skSegL[i].set(0, y, z).applyQuaternion(_animQuatL).add(_animAnkleL);
    _skSegR[i].set(0, y, z).applyQuaternion(_animQuatR).add(_animAnkleR);
  });
  legGap.skates = 9;
  for (const i of [0, 2]) for (const j of [0, 2]) {
    legGap.skates = Math.min(legGap.skates, segGap(_skSegL[i], _skSegL[i + 1], _skSegR[j], _skSegR[j + 1]));
  }
  legGap.legs = Math.min(
    segGap(_animKneeL, _animAnkleL, _animKneeR, _animAnkleR),
    segGap(_animHipL, _animKneeL, _animKneeR, _animAnkleR),
    segGap(_animKneeL, _animAnkleL, _animHipR, _animKneeR)
  );
  legGap.pole = Math.min(poleGap(_animHipL, _animAnkleL, _animPoleL), poleGap(_animHipR, _animAnkleR, _animPoleR));
  const yaw = -pelvisGroup.rotation.y;
  legGap.kneeL.subVectors(dodgeTrial && !dodgeTrial.track ? _rawKneeL : _animKneeL, _animHipL).applyAxisAngle(_upAxis, yaw);
  legGap.kneeR.subVectors(dodgeTrial && !dodgeTrial.track ? _rawKneeR : _animKneeR, _animHipR).applyAxisAngle(_upAxis, yaw);
  return legGap;
}
export function probeLegGap(p, dodge = NO_DODGE) {
  const prev = dodgeTrial;
  dodgeTrial = dodge;
  try { updateSceneForProgress(p); } finally { dodgeTrial = prev; }
  return legGap;
}
// Tramo en el aire que contiene a p: [nombre, inicio, fin]
export function getDodgeSegment(p) {
  if (p > 0.32 && p < 0.44) return ['entrada', 0.32, 0.44];
  const items = state.switchUpActive ? getResolvedSwitchUpItems() : [];
  if (p > 0.80) {
    const spin = items.length ? state.switchUpExitSpin : state.exitSpin;
    const pLand = 0.89 + (spin / 630) * 0.045;
    return p < pLand ? ['salida', 0.80, pLand] : null;
  }
  if (items.length < 2 || p <= SU_GRIND_START || p >= SU_GRIND_END) return null;
  const fr = evaluateSwitchUpFrame(p, 0, getSideSign(), 0, items);
  if (!fr.isTransitioning) return null;
  return [fr.isSwing ? 'rodeo' : 'cambio', // el rodeo de un pie ya resuelve su propio cruce
    fr.pStart, fr.pEnd];
}
/* Curva de rodillas: cada rodilla solo puede rotar alrededor de la línea cadera-tobillo.
   Se busca, para todo el salto, el giro suave que mantiene separadas las piernas. */
export const _rawKneeL = new THREE.Vector3(), _rawKneeR = new THREE.Vector3(), _swAxis = new THREE.Vector3(), _swVec = new THREE.Vector3();
const KNEE_KNOTS = 5, KNEE_FRAMES = 28, KNEE_MAX_TURN = 2, KNEE_MAX_ACCEL = 0.05;
const _accL = new THREE.Vector3(), _accR = new THREE.Vector3();
export function swivelKnee(hip, ankle, knee, angle) {
  if (Math.abs(angle) < 1e-5) return;
  _swAxis.subVectors(ankle, hip).normalize();
  knee.sub(hip).applyAxisAngle(_swAxis, angle).add(hip);
}
function swivelAngle(hip, ankle, from, to) {
  const axis = new THREE.Vector3().subVectors(ankle, hip).normalize();
  const a = new THREE.Vector3().subVectors(from, hip).projectOnPlane(axis), b = new THREE.Vector3().subVectors(to, hip).projectOnPlane(axis);
  return Math.atan2(_swVec.crossVectors(a, b).dot(axis), a.dot(b));
}
// Interpolación suave entre nudos, con pendiente cero en los extremos
export function kneeTrackAt(knots, u) {
  const x = THREE.MathUtils.clamp(u, 0, 1) * KNEE_KNOTS;
  const i = Math.min(KNEE_KNOTS - 1, Math.floor(x)), t = x - i;
  const slope = k => (k <= 0 || k >= KNEE_KNOTS ? 0 : (knots[k + 1] - knots[k - 1]) / 2);
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * knots[i] + (t3 - 2 * t2 + t) * slope(i) + (3 * t2 - 2 * t3) * knots[i + 1] + (t3 - t2) * slope(i + 1);
}
const KNEE_SEEDS = [[0, 0], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7], [-0.7, -0.7]];
// Partidas extra para la búsqueda fina: una sola rodilla o giros más amplios
const KNEE_SEEDS_FINE = [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [1.4, -1.4], [-1.4, 1.4], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]];
function planKneeTrack(dodge, pStart, pEnd, legMin, seeds = KNEE_SEEDS) {
  const frames = [];
  for (let i = 0; i <= KNEE_FRAMES; i++) {
    probeLegGap(pStart + (pEnd - pStart) * i / KNEE_FRAMES, dodge);
    const f = { hL: _animHipL.clone(), aL: _animAnkleL.clone(), kL: _rawKneeL.clone(), hR: _animHipR.clone(), aR: _animAnkleR.clone(), kR: _rawKneeR.clone(), endL: 0, endR: 0 };
    if (i === 0 || i === KNEE_FRAMES) {
      f.endL = swivelAngle(f.hL, f.aL, f.kL, _animKneeL);
      f.endR = swivelAngle(f.hR, f.aR, f.kR, _animKneeR);
    }
    frames.push(f);
  }
  const last = frames[KNEE_FRAMES], goal = legMin + 0.004;
  const line = (a, b, bump) => Array.from({ length: KNEE_KNOTS + 1 }, (_, k) =>
    THREE.MathUtils.lerp(a, b, smoothstep(0, KNEE_KNOTS, k)) + (k > 0 && k < KNEE_KNOTS ? bump : 0));
  const kL = new THREE.Vector3(), kR = new THREE.Vector3(), pL1 = new THREE.Vector3(), pL2 = new THREE.Vector3(), pR1 = new THREE.Vector3(), pR2 = new THREE.Vector3();
  const evaluate = (l, r) => {
    let hit = 0, bend = 0;
    for (let i = 1; i < KNEE_FRAMES; i++) {
      const f = frames[i], u = i / KNEE_FRAMES;
      swivelKnee(f.hL, f.aL, kL.copy(f.kL), kneeTrackAt(l, u));
      swivelKnee(f.hR, f.aR, kR.copy(f.kR), kneeTrackAt(r, u));
      const gap = Math.min(segGap(kL, f.aL, kR, f.aR), segGap(f.hL, kL, kR, f.aR), segGap(kL, f.aL, f.hR, kR));
      hit += Math.max(0, goal - gap) + 6 * Math.max(0, 0.072 - gap); // atravesarse pesa mucho más que rozarse
      // Cambios bruscos de velocidad de cada rodilla respecto de su cadera
      kL.sub(f.hL); kR.sub(f.hR);
      if (i > 2) hit += 0.5 * (Math.max(0, _accL.copy(kL).sub(pL1).sub(_accR.copy(pL1).sub(pL2)).length() - KNEE_MAX_ACCEL)
        + Math.max(0, _accL.copy(kR).sub(pR1).sub(_accR.copy(pR1).sub(pR2)).length() - KNEE_MAX_ACCEL));
      pL2.copy(pL1); pL1.copy(kL); pR2.copy(pR1); pR1.copy(kR);
    }
    for (const c of [l, r]) for (let k = 0; k <= KNEE_KNOTS; k++) {
      const d = (c[Math.min(KNEE_KNOTS, k + 1)] - c[k]) - (c[k] - c[Math.max(0, k - 1)]);
      bend += d * d;
    }
    return { hit, cost: hit + bend * 0.004 };
  };
  let best = null;
  for (const [bl, br] of seeds) {
    const l = line(frames[0].endL, last.endL, bl), r = line(frames[0].endR, last.endR, br);
    let score = evaluate(l, r);
    if (score.hit > 1e-4 || best) {
      for (const step of [0.4, 0.2, 0.1]) for (let pass = 0; pass < 2; pass++) for (let k = 1; k < KNEE_KNOTS; k++) {
        for (const [dl, dr] of [[step, 0], [-step, 0], [0, step], [0, -step], [step, -step], [-step, step]]) {
          const ol = l[k], or = r[k];
          l[k] = THREE.MathUtils.clamp(ol + dl, -KNEE_MAX_TURN, KNEE_MAX_TURN);
          r[k] = THREE.MathUtils.clamp(or + dr, -KNEE_MAX_TURN, KNEE_MAX_TURN);
          const next = evaluate(l, r);
          if (next.cost < score.cost) score = next; else { l[k] = ol; r[k] = or; }
        }
      }
    }
    if (!best || score.cost < best.score.cost) best = { l, r, score };
    if (best.score.hit < 1e-4) break;
  }
  return { l: best.l, r: best.r, hit: best.score.hit };
}
function dodgeKey(segment, pStart, pEnd) {
  const su = state.switchUpActive;
  return JSON.stringify([segment, pStart, pEnd, state.obstacle, state.ledgeSide, state.legCollision, su, su
    ? [getResolvedSwitchUpItems().map(i => [i.key, i.spinOut, i.dirOut, i.ladoDelTruco, i.pose]), state.switchUpStyle, state.switchUpStartMode, state.switchUpEntryMode, state.switchUpEntrySpin, state.switchUpExitSpin, state.switchUpExitSpinDir]
    : [state.activeTrickId, state.activePose, state.startMode, state.entryMode, state.entrySpin, state.exitSpin, state.exitSpinDir]]);
}
export function findDodge(segment, pStart, pEnd) {
  const key = dodgeKey(segment, pStart, pEnd);
  if (dodgeCache.has(key)) return dodgeCache.get(key);
  // Si ya se venía calculando de a poco, termina ese mismo cálculo.
  const job = dodgeJob && dodgeJob.key === key ? dodgeJob.steps : searchDodge(key, segment, pStart, pEnd);
  if (dodgeJob && dodgeJob.key === key) dodgeJob = null;
  let r = job.next();
  while (!r.done) r = job.next();
  return r.value;
}
// Igual que findDodge, pero por partes: quien lo usa decide cuánto avanza en cada cuadro
export function* planDodge(segment, pStart, pEnd) {
  const key = dodgeKey(segment, pStart, pEnd);
  return dodgeCache.get(key) || (yield* searchDodge(key, segment, pStart, pEnd));
}
/* Sobre el spot las rodillas se separan una sola vez, en la pose calibrada, y ese giro se mantiene mientras dura
   el truco. Resolver el choque en cada cuadro las hacía saltar de un lado a otro con cualquier vaivén.
   Si la pose deja las piernas casi rozándose (Unity), al hundirse la cadera se juntarían más: ahí se mide el truco
   en varios momentos y a ese giro se le suma lo justo, con una curva suave, para que no lleguen a tocarse. */
const MARGEN = 2e-4, PIERNAS_JUNTAS = 0.09, MEDIDAS = 8; // metros entre piernas, y momentos que se miden a cada lado de la pose
const PASO_GIRO = 0.05, PASOS_GIRO = 6;
let midiendo = false;
function medirPiernas(p) {
  midiendo = true;
  try { return probeLegGap(p).legs; } finally { midiendo = false; }
}
/* Menor giro extra [izquierda, derecha] que deja las piernas separadas en p. cerca = el del momento vecino, para no
   cambiar de lado; lejos = 0 en la pose, 1 en la orilla del truco: ahí se pide más, porque desde ahí parte el salto */
function giroExtra(p, pose, cerca, lejos) {
  medirPiernas(p);
  const kL = new THREE.Vector3(), kR = new THREE.Vector3(), meta = Math.min(pose.legs, FINE_LIMITS.legs) + 0.006 * lejos * lejos;
  const separa = (l, r) => {
    swivelKnee(_animHipL, _animAnkleL, kL.copy(_rawKneeL), pose.l + l);
    swivelKnee(_animHipR, _animAnkleR, kR.copy(_rawKneeR), pose.r + r);
    return Math.min(segGap(kL, _animAnkleL, kR, _animAnkleR), segGap(_animHipL, kL, kR, _animAnkleR), segGap(kL, _animAnkleL, _animHipR, kR));
  };
  if (separa(0, 0) >= meta) return [0, 0];
  let mejor = cerca, costo = Infinity;
  for (let i = -PASOS_GIRO; i <= PASOS_GIRO; i++) for (let j = -PASOS_GIRO; j <= PASOS_GIRO; j++) {
    const l = i * PASO_GIRO, r = j * PASO_GIRO, c = Math.hypot(l, r) + Math.hypot(l - cerca[0], r - cerca[1]) + 40 * Math.max(0, meta - separa(l, r));
    if (c < costo) { costo = c; mejor = [l, r]; }
  }
  return mejor;
}
export function giroRodillasEnTruco(p) {
  if (midiendo || !state.legCollision || p < SU_GRIND_START - MARGEN || p > SU_GRIND_END + MARGEN) return null;
  const items = state.switchUpActive ? getResolvedSwitchUpItems() : [];
  let enPose = 0.60, desde = SU_GRIND_START, hasta = SU_GRIND_END;
  if (items.length > 1) {
    const su = evaluateSwitchUpFrame(p, 0, getSideSign(), 0, items);
    if (su.isTransitioning && su.su > 0.02 && su.su < 0.98) return null;
    const i = su.activeIdx, cortes = getSwitchUpCutCenters(items.length);
    enPose = getSwitchUpTrickCenterProgress(items.length, i);
    if (i > 0) desde = evaluateSwitchUpFrame(cortes[i], 0, getSideSign(), 0, items).pEnd;
    if (i < items.length - 1) hasta = evaluateSwitchUpFrame(cortes[i + 1], 0, getSideSign(), 0, items).pStart;
  }
  // La pose misma se resuelve al vuelo. Con otra talla usa el giro medido, como los momentos vecinos: así no salta al pausar ahí
  if (Math.abs(p - enPose) < 1e-6 && (dodgeTrial || talla.pierna === 1)) return null;
  const key = dodgeKey('truco', enPose, enPose);
  if (!dodgeCache.has(key)) {
    const legs = medirPiernas(enPose);
    const pose = { legs, l: swivelAngle(_animHipL, _animAnkleL, _rawKneeL, _animKneeL), r: swivelAngle(_animHipR, _animAnkleR, _rawKneeR, _animKneeR) };
    if (legs < PIERNAS_JUNTAS) {
      const medidas = [[enPose, [0, 0]]];
      for (let i = 1; i <= MEDIDAS; i++) {
        const antes = THREE.MathUtils.lerp(enPose, desde, i / MEDIDAS), luego = THREE.MathUtils.lerp(enPose, hasta, i / MEDIDAS);
        medidas.unshift([antes, giroExtra(antes, pose, medidas[0][1], i / MEDIDAS)]);
        medidas.push([luego, giroExtra(luego, pose, medidas[medidas.length - 1][1], i / MEDIDAS)]);
      }
      pose.extra = [0, 1].map(lado => medidas.map(([q, giro]) => [q, giro[lado]]));
    }
    dodgeCache.set(key, pose);
  }
  const { l, r, extra } = dodgeCache.get(key);
  return extra ? { l: l + smoothAt(extra[0], p), r: r + smoothAt(extra[1], p) } : { l, r };
}
// Adelanta el cálculo de los próximos saltos mientras se reproduce, unos milisegundos por cuadro.
let dodgeJob = null;
export function prepareDodges(budgetMs) {
  const until = performance.now() + budgetMs;
  const items = state.switchUpActive ? getResolvedSwitchUpItems() : [];
  const points = [0.38, 0.85];
  if (items.length > 1) points.push(...getSwitchUpCutCenters(items.length).slice(1, items.length));
  const ahead = p => (p - state.progress + 1) % 1;
  points.sort((a, b) => ahead(a) - ahead(b));
  for (const p of points) {
    const seg = getDodgeSegment(p);
    if (!seg) continue;
    const key = dodgeKey(seg[0], seg[1], seg[2]);
    if (dodgeCache.has(key)) continue;
    if (!dodgeJob || dodgeJob.key !== key) dodgeJob = { key, steps: searchDodge(key, seg[0], seg[1], seg[2]) };
    while (performance.now() < until) {
      if (dodgeJob.steps.next().done) { dodgeJob = null; break; }
    }
    if (dodgeJob) return;
  }
}
// Límites de la revisión de animaciones, y los que se pide a sí misma la búsqueda fina (con margen)
export const MOTION_LIMITS = { skates: 0.09, legs: 0.06, knee: 0.15 };
const FINE_LIMITS = { skates: 0.095, legs: 0.064, knee: 0.14 };
// Nota de un desvío ya planificado: 0 = limpio según esos límites.
const _prevL = new THREE.Vector3(), _prevR = new THREE.Vector3(), _velL = new THREE.Vector3(), _velR = new THREE.Vector3(), _step = new THREE.Vector3();
export function rateDodge(dodge, pStart, pEnd, limits) {
  let skates = 9, legs = 9, jerk = 0, n = 0;
  for (let p = pStart + 1e-4; p < pEnd; p += 0.004, n++) {
    const g = probeLegGap(p, dodge);
    skates = Math.min(skates, g.skates);
    legs = Math.min(legs, g.legs);
    for (const [knee, prev, vel] of [[g.kneeL, _prevL, _velL], [g.kneeR, _prevR, _velR]]) {
      _step.subVectors(knee, prev);
      if (n > 1) jerk = Math.max(jerk, _step.distanceTo(vel));
      vel.copy(_step);
      prev.copy(knee);
    }
  }
  return 4 * Math.max(0, limits.skates - skates) + 6 * Math.max(0, limits.legs - legs) + Math.max(0, jerk - limits.knee);
}
const FINE_MAX_MOVES = 22;
function* searchDodge(key, segment, pStart, pEnd) {
  // Si la propia pose ya deja las piernas juntas, no se le exige más que eso al recorrido.
  const e = 1e-4;
  const legsStart = probeLegGap(pStart + e).legs, legsEnd = probeLegGap(pEnd - e).legs;
  const legMin = Math.min(DODGE_LEG_MIN, legsStart - 0.006, legsEnd - 0.006);
  const moves = segment === 'rodeo' ? [NO_DODGE.move] : DODGE_CANDIDATES;
  let best = null, bestCost = Infinity, plans = 0;
  const tried = [];
  let spare = null, spareCost = Infinity; // el menos malo de los que no libran los patines
  const withKnees = (move, feetCost) => {
    const cand = { move, track: null };
    let cost = feetCost;
    if (state.legCollision) {
      cand.track = planKneeTrack(cand, pStart + e, pEnd - e, legMin);
      cost += cand.track.hit;
    }
    plans++;
    if (cost < bestCost - 1e-6) { bestCost = cost; best = cand; }
  };
  for (const move of moves) {
    const cand = { move, track: null }, limit = best ? 1e-3 : Math.max(1e-3, spareCost);
    let cost = 0;
    for (let i = 0; i <= DODGE_SAMPLES && cost < limit; i++) {
      const gap = probeLegGap(THREE.MathUtils.clamp(pStart + (pEnd - pStart) * i / DODGE_SAMPLES, pStart + e, pEnd - e), cand);
      cost += 2 * Math.max(0, DODGE_SKATE_MIN - gap.skates) + 0.4 * Math.max(0, DODGE_POLE_MIN - gap.pole);
    }
    if (cost >= 1e-3) {
      if (cost < spareCost) { spareCost = cost; spare = move; }
      yield;
      continue;
    }
    // Evita gastar intentos en desvíos casi iguales a otro que ya no sirvió.
    if (tried.some(m => Math.hypot(m[0] - move[0], m[1] - move[1], m[2] - move[2]) < 0.2)) continue;
    tried.push(move);
    // Pies resueltos: planifica las rodillas y, si no quedan limpias, prueba otro desvío.
    yield;
    withKnees(move, cost);
    yield;
    if (bestCost < DODGE_GOOD || plans >= DODGE_MAX_PLANS) break;
  }
  if (!best) withKnees(spare || NO_DODGE.move, spareCost);
  if (!best) best = NO_DODGE; // con una pose dañada ningún costo es un número: sin esto se buscaría para siempre
  // Segunda vuelta, solo si el elegido todavía choca o da un tirón: más desvíos y más partidas de rodilla.
  if (state.legCollision) {
    yield;
    const fails = rateDodge(best, pStart, pEnd, MOTION_LIMITS) > 0;
    let note = fails ? rateDodge(best, pStart, pEnd, FINE_LIMITS) : 0;
    let moves2 = 0;
    for (const move of fails ? DODGE_CANDIDATES : []) {
      const cand = { move, track: null };
      let clear = true;
      for (let i = 0; i <= DODGE_SAMPLES && clear; i++) {
        clear = probeLegGap(THREE.MathUtils.clamp(pStart + (pEnd - pStart) * i / DODGE_SAMPLES, pStart + e, pEnd - e), cand).skates > 0.10;
      }
      if (!clear) continue;
      for (const seeds of [KNEE_SEEDS, KNEE_SEEDS_FINE]) {
        yield;
        cand.track = planKneeTrack(cand, pStart + e, pEnd - e, legMin + 0.008, seeds);
        const next = rateDodge(cand, pStart, pEnd, FINE_LIMITS);
        if (next < note - 1e-6) { note = next; best = { move, track: cand.track }; }
        if (note === 0) break;
      }
      if (note < 0.03 || ++moves2 >= FINE_MAX_MOVES) break;
    }
    // Lo que quede se retoca en las rodillas del mejor, midiendo el movimiento completo
    for (const paso of note > 0 && best.track ? [0.4, 0.2, 0.1] : []) for (let k = 1; k < KNEE_KNOTS && note > 0; k++) {
      for (const [dl, dr] of [[paso, 0], [-paso, 0], [0, paso], [0, -paso], [paso, -paso], [-paso, paso]]) {
        yield;
        const track = { l: best.track.l.slice(), r: best.track.r.slice() };
        track.l[k] += dl;
        track.r[k] += dr;
        const next = rateDodge({ move: best.move, track }, pStart, pEnd, FINE_LIMITS);
        if (next < note - 1e-6) { note = next; best = { move: best.move, track }; }
      }
    }
  }
  if (dodgeCache.size > 400) dodgeCache.clear();
  dodgeCache.set(key, best);
  return best;
}
