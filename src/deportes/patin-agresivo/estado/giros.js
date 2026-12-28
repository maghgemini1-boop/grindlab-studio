// Giros de entrada y salida, dirección y pies
import * as THREE from 'three';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { getTrickById } from './lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';

const ENTRY_SPINS_SOUL = [180, 360, 540, 720];
const ENTRY_SPINS_GROOVE = [270, 450, 630];
const EXIT_SPINS_SOUL = [0, 180, 360, 540];
const EXIT_SPINS_GROOVE = [0, 270, 450, 630];

export function getValidEntrySpinsForTrick(trick) {
  return (trick && trick.family === 'groove') ? ENTRY_SPINS_GROOVE : ENTRY_SPINS_SOUL;
}

/* Un truco de Frame al que se entra girando puede quedar mirando al otro lado: un FS Royale con 270° en alley-oop cae
   hacia afuera, y con los pies así ya no es Royale, es Farv. Con otros grados, o en su otra versión, sí calza. */
export const caeAlOtroLado = (trick, pose, entrada) => Boolean(trick && trick.family === 'groove' && hayNovedad('giro90') && getEntrySpinContext(trick, pose, entrada).flipPose180);
export const entradaVecina = grados => (grados === 270 ? 450 : grados - 180);

export function normalizeEntrySpinForCurrentTrick() {
  const t = getTrickById(state.activeTrickId);
  usarGradosDeSuFamilia(t);
  if (caeAlOtroLado(t, state.activePose)) state.entrySpin = entradaVecina(state.entrySpin);
}
export function usarGradosDeSuFamilia(t) {
  const valid = getValidEntrySpinsForTrick(t);
  if (valid.includes(state.entrySpin)) return;
  const mapToGroove = { 180: 270, 360: 450, 540: 630, 720: 630 };
  const mapToSoul = { 270: 180, 450: 360, 630: 540 };
  const mapped = (t && t.family === 'groove') ? mapToGroove[state.entrySpin] : mapToSoul[state.entrySpin];
  state.entrySpin = valid.includes(mapped) ? mapped : valid[0];
}

export function getValidExitSpinsForTrick(trick) {
  return (trick && trick.family === 'groove') ? EXIT_SPINS_GROOVE : EXIT_SPINS_SOUL;
}

export function normalizeExitSpinForCurrentTrick() {
  const t = getTrickById(state.activeTrickId);
  const valid = getValidExitSpinsForTrick(t);
  if (valid.includes(state.exitSpin)) return;
  // Conversión automática al cambiar entre familia Soul y Groove
  const mapToGroove = { 180: 270, 360: 450, 540: 630 };
  const mapToSoul = { 270: 180, 450: 360, 630: 540 };
  const mapped = (t && t.family === 'groove') ? mapToGroove[state.exitSpin] : mapToSoul[state.exitSpin];
  state.exitSpin = valid.includes(mapped) ? mapped : 0;
}

export function getEntrySpinContext(trick = getTrickById(state.activeTrickId), customPose = null, override = null) {
  const sideSign = state.ledgeSide === 'left' ? 1 : -1;
  const eMode = (override && override.entryMode) ? override.entryMode : state.entryMode;
  const sMode = (override && override.startMode) ? override.startMode : state.startMode;
  const eSpin = (override && Number.isFinite(override.entrySpin)) ? override.entrySpin : state.entrySpin;
  const isAlleyOrTrue = eMode === 'alleyoop' || eMode === 'truespin';
  if (!isAlleyOrTrue) {
    return {
      isAlleyOrTrue: false,
      isGrooveRigid: false,
      spinDeg: 0,
      aoDir: 0,
      effSide: sideSign,
      zDir: 1,
      spinOffset: 0,
      flipPose180: false,
      startMode: sMode,
      entryMode: eMode
    };
  }
  const isGroove = Boolean(trick && trick.family === 'groove');
  const valid = isGroove ? ENTRY_SPINS_GROOVE : ENTRY_SPINS_SOUL;
  const spinDeg = valid.includes(eSpin) ? eSpin : valid[0];
  const aoDir = eMode === 'alleyoop' ? sideSign : -sideSign;
  const baseApproachYaw = sMode === 'fakie' ? Math.PI : 0;

  if (isGroove) {
    // Para trucos de Frame/Groove (270°, 450°, 630°): rotación rígida 180° sin espejar
    // cuando la orientación girada 180° queda más cerca del ángulo pedido en sentido aoDir.
    const refPose = customPose || state.activePose;
    const torsoYawDeg = (refPose && refPose.body)
      ? (refPose.body.torsoYaw || 0)
      : ((trick && trick.pose && trick.pose.body) ? (trick.pose.body.torsoYaw || 0) : -90);
    const unspunYaw = -sideSign * THREE.MathUtils.degToRad(torsoYawDeg);
    const desiredYaw = baseApproachYaw + THREE.MathUtils.degToRad(spinDeg) * aoDir;
    const dist0 = Math.abs(wrapAngleRad(desiredYaw - unspunYaw));
    const dist1 = Math.abs(wrapAngleRad(desiredYaw - (unspunYaw + Math.PI)));
    const rot180 = dist1 < dist0;
    return {
      isAlleyOrTrue: true,
      isGrooveRigid: true,
      spinDeg,
      aoDir,
      effSide: sideSign,
      zDir: rot180 ? -1 : 1,
      spinOffset: rot180 ? aoDir * Math.PI : 0,
      flipPose180: rot180,
      startMode: sMode,
      entryMode: eMode
    };
  }

  // Soul / Topside / Negative / Custom (180°, 360°, 540°, 720°):
  // En giros impares (180°/540° desde De Frente; 360°/720° desde Fakie), entra de espaldas (-Z)
  // espejando effSide para mantener el pie Soul sobre el coping.
  const oddHalfTurns = Math.round(spinDeg / 180) % 2 === 1;
  const flipGrind = sMode === 'fakie' ? !oddHalfTurns : oddHalfTurns;
  return {
    isAlleyOrTrue: true,
    isGrooveRigid: false,
    spinDeg,
    aoDir,
    effSide: flipGrind ? -sideSign : sideSign,
    zDir: flipGrind ? -1 : 1,
    spinOffset: flipGrind ? aoDir * Math.PI : 0,
    flipPose180: flipGrind,
    startMode: sMode,
    entryMode: eMode
  };
}

export function computeEntryTargetYaw(startYaw, grindYaw, entryCtx) {
  if (!entryCtx.isAlleyOrTrue) {
    return startYaw + wrapAngleRad(grindYaw - startYaw);
  }
  const desiredYaw = startYaw + THREE.MathUtils.degToRad(entryCtx.spinDeg) * entryCtx.aoDir;
  const twoPi = Math.PI * 2;
  const k = Math.round((desiredYaw - grindYaw) / twoPi);
  return grindYaw + k * twoPi;
}

export function getEffectiveSideSign() {
  return getEntrySpinContext().effSide;
}
export function getPhysicalFootKey(side) {
  const effLeftIsLedge = getEffectiveSideSign() === 1;
  if (side === 'leftFoot' || side === 'left') return effLeftIsLedge ? 'ledgeFoot' : 'outerFoot';
  return effLeftIsLedge ? 'outerFoot' : 'ledgeFoot';
}
export function getPhysicalKneePrefix(side) {
  const effLeftIsLedge = getEffectiveSideSign() === 1;
  if (side === 'left') return effLeftIsLedge ? 'ledgeKnee' : 'outerKnee';
  return effLeftIsLedge ? 'outerKnee' : 'ledgeKnee';
}
export function wrapAngleRad(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

