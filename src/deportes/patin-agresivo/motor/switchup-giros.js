// Giros y cruces entre trucos de un Switch-Up
import * as THREE from 'three';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { TRANS_SPINS_CROSS, TRANS_SPINS_CROSS_90, TRANS_SPINS_SAME, VALID_SU_TRANS_SPINS } from '../datos/constantes.js';
import { guardado } from '../estado/guardado.js';
import { extractPoseFromEntry, getAllTricksList, getTrickById, getTrickVersion } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { getValidEntrySpinsForTrick, getValidExitSpinsForTrick } from '../estado/giros.js';
import { buildDefaultPoseFor, trickSupportsVariation } from '../estado/pose-activa.js';

export const ultimoGiroSU = {
  transicion: 0
};

function isSwitchUpCrossGroup(trickA, trickB) {
  return Boolean(trickA && trickB && ((trickA.family === 'groove') !== (trickB.family === 'groove')));
}
export function getValidTransitionSpins(trickA, trickB) {
  if (!isSwitchUpCrossGroup(trickA, trickB)) return TRANS_SPINS_SAME;
  return hayNovedad('giro90') ? TRANS_SPINS_CROSS_90 : TRANS_SPINS_CROSS;
}
/* Entre dos trucos de Frame: si los dos son Frontside, o los dos Backside, el cuerpo termina mirando al mismo lado (sin giro
   o 360°). De Frontside a Backside, o al revés, da media vuelta (180° o 540°). `null` = no son dos de Frame. */
const haciaDonde = item => Math.sign(item.pose.body.torsoYaw || -1);
export function girosEntreFrames(a, b) {
  if (!hayNovedad('giro90') || a.trick.family !== 'groove' || b.trick.family !== 'groove') return null;
  return haciaDonde(a) === haciaDonde(b) ? [0, 360] : [180, 540];
}
// FS Royale <-> BS Royale: el mismo truco de Frame mirando al otro lado; `null` si la lista no lo tiene
export function otraVersion(item) {
  const partes = /^(FS|BS) (.+)$/i.exec(item.trick.name.trim());
  if (!partes || item.trick.family !== 'groove') return null;
  const nombre = `${partes[1].toUpperCase() === 'FS' ? 'BS' : 'FS'} ${partes[2]}`.toLowerCase();
  const otro = getAllTricksList().find(t => t.family === 'groove' && t.name.trim().toLowerCase() === nombre);
  return otro && haciaDonde(resolveSwitchUpItem({ trickId: otro.id })) !== haciaDonde(item) ? otro : null;
}
// Los cambios marcados con `ladoDelTruco` solo usan giros que calzan; sin la marca quedan como se guardaron
function ajustarGiro(item, sigue) {
  const calzan = sigue && item.ladoDelTruco && item.spinOut ? girosEntreFrames(item, sigue) : null;
  if (calzan && !calzan.includes(item.spinOut)) item.spinOut = item.spinOut === 540 ? 360 : calzan[0];
}
// El giro propio de pasar de un truco al otro: se mueve como un cambio simple, sin el salto de los giros grandes
export const esGiroPropio = (a, b, grados) => grados === 90 || (grados === 180 && a.ladoDelTruco && Boolean(girosEntreFrames(a, b)));

export function normalizeTransitionSpin(trickA, trickB, rawDeg) {
  const valid = getValidTransitionSpins(trickA, trickB);
  if (valid.includes(rawDeg)) return rawDeg;
  if (rawDeg === 0) return 0;
  const mapToCross = { 180: 270, 360: 450, 540: 630 };
  const mapToSame  = { 270: 180, 450: 360, 630: 540 };
  const mapped = isSwitchUpCrossGroup(trickA, trickB) ? mapToCross[rawDeg] : mapToSame[rawDeg];
  return valid.includes(mapped) ? mapped : 0;
}
export function getSwitchUpTransHalfFrac(spinDeg) {
  if (spinDeg >= 360) return 0.27;
  if (spinDeg > 0) return 0.23;
  return 0.19;
}
export function normalizeSwitchUpSpins() {
  const resolved = getResolvedSwitchUpItems();
  if (resolved.length === 0) return;
  const firstValid = getValidEntrySpinsForTrick(resolved[0].trick);
  if (!firstValid.includes(state.switchUpEntrySpin)) {
    const mapToG = { 180: 270, 360: 450, 540: 630, 720: 630 };
    const mapToS = { 270: 180, 450: 360, 630: 540 };
    const m = resolved[0].trick.family === 'groove' ? mapToG[state.switchUpEntrySpin] : mapToS[state.switchUpEntrySpin];
    state.switchUpEntrySpin = firstValid.includes(m) ? m : firstValid[0];
  }
  const lastValid = getValidExitSpinsForTrick(resolved[resolved.length - 1].trick);
  if (!lastValid.includes(state.switchUpExitSpin)) {
    const mapToG = { 180: 270, 360: 450, 540: 630 };
    const mapToS = { 270: 180, 450: 360, 630: 540 };
    const m = resolved[resolved.length - 1].trick.family === 'groove' ? mapToG[state.switchUpExitSpin] : mapToS[state.switchUpExitSpin];
    state.switchUpExitSpin = lastValid.includes(m) ? m : 0;
  }
  for (let i = 0; i < state.switchUpQueue.length - 1; i++) {
    const a = getTrickById(state.switchUpQueue[i].trickId);
    const b = getTrickById(state.switchUpQueue[i + 1].trickId);
    if (a && b) {
      state.switchUpQueue[i].spinOut = normalizeTransitionSpin(a, b, state.switchUpQueue[i].spinOut || 0);
      state.switchUpQueue[i].dirOut = state.switchUpQueue[i].dirOut === -1 ? -1 : 1;
    }
  }
}

export function resolveSwitchUpItem(item) {
  if (!item) return null;
  const t = getTrickById(item.trickId);
  if (!t) return null;
  const effVar = trickSupportsVariation(t) ? (item.variation || 'normal') : 'normal';
  const key = `${t.id}:${effVar}`;
  const savedPose = extractPoseFromEntry(guardado.customPoses[key]);
  return {
    trick: getTrickVersion(t.id, effVar),
    variation: effVar,
    key,
    spinOut: VALID_SU_TRANS_SPINS.has(item.spinOut) ? item.spinOut : 0,
    dirOut: item.dirOut === -1 ? -1 : 1,
    ladoDelTruco: Boolean(item.ladoDelTruco) && hayNovedad('giro90'),
    pose: savedPose || buildDefaultPoseFor(t.id, effVar)
  };
}

export function getResolvedSwitchUpItems() {
  const out = [];
  for (let i = 0; i < state.switchUpQueue.length; i++) {
    const r = resolveSwitchUpItem(state.switchUpQueue[i]);
    if (r) out.push(r);
  }
  out.forEach((r, i) => ajustarGiro(r, out[i + 1]));
  return out;
}

export function isSwitchUpModeRunning() {
  return Boolean(state.switchUpActive && getResolvedSwitchUpItems().length >= 1);
}

export function makeCtxForFlip(trick, sideSign, flipBool, spinDirHint, baseEntryCtx = null) {
  const isGroove = Boolean(trick && trick.family === 'groove');
  const dir = spinDirHint === -1 ? -1 : 1;
  return {
    isAlleyOrTrue: baseEntryCtx ? baseEntryCtx.isAlleyOrTrue : false,
    isGrooveRigid: isGroove,
    spinDeg: baseEntryCtx ? baseEntryCtx.spinDeg : 0,
    aoDir: baseEntryCtx ? baseEntryCtx.aoDir : 0,
    effSide: (!isGroove && flipBool) ? -sideSign : sideSign,
    zDir: flipBool ? -1 : 1,
    spinOffset: flipBool ? (dir * Math.PI) : 0,
    flipPose180: Boolean(flipBool),
    startMode: baseEntryCtx ? baseEntryCtx.startMode : state.switchUpStartMode,
    entryMode: baseEntryCtx ? baseEntryCtx.entryMode : state.switchUpEntryMode
  };
}

// Planifica la orientación (flip 0/1) y el giro exacto de cada paso de la secuencia Switch-Up
// ¿La pose deja las piernas cruzadas, vista desde el cuerpo?
export function isPoseCrossed(pose) {
  return (pose.ledgeFoot.z - pose.outerFoot.z) * Math.sin(THREE.MathUtils.degToRad(pose.body.torsoYaw || 0)) < -0.05;
}
