// Vectores compartidos y apoyo del pie en el obstáculo
import * as THREE from 'three';
import { state } from '../../../comun/estado/estado.js';
import {
  getActiveGroundY, getObstacleInfo, getObstacleSlopeAngle, KINK_Z1, KINK_Z2, KINK_Z3, KINK_Z4, LEDGE_TOP_Y, SLOPE_Z_END,
  SLOPE_Z_START
} from '../../../comun/parque/medidas.js';
import { getLocalContactOffset } from '../equipo/patines.js';

// Buffers reutilizables del motor de animación para minimizar GC en móviles
export const _animEuler = new THREE.Euler(0, 0, 0, 'YXZ');
export const _animSpinQuat = new THREE.Quaternion();
export const _animQuatInvRoll = new THREE.Quaternion();
export const _animQuatInvGrind = new THREE.Quaternion();
export const _animQuatLocalFrom = new THREE.Quaternion();
export const _animQuatLocalTo = new THREE.Quaternion();
const _animSlopeQuat = new THREE.Quaternion();
const _rightAxis = new THREE.Vector3(1, 0, 0);
const _animLocalContact = new THREE.Vector3();
export const ultimoGiro = {
  entrada: 0
};
export const _grindTargets = {
  left:  { anklePos: new THREE.Vector3(), quat: new THREE.Quaternion(), unspunQuat: new THREE.Quaternion(), contactPos: new THREE.Vector3(), surface: 'soul' },
  right: { anklePos: new THREE.Vector3(), quat: new THREE.Quaternion(), unspunQuat: new THREE.Quaternion(), contactPos: new THREE.Vector3(), surface: 'hblock' },
  pelvisPos: new THREE.Vector3(),
  pelvisYaw: 0, pelvisPitch: 0, pelvisRoll: 0, effSide: 1, spinOffset: 0, body: null
};
export const _rollPose = {
  ankleL: new THREE.Vector3(), ankleR: new THREE.Vector3(),
  quatL: new THREE.Quaternion(), quatR: new THREE.Quaternion(),
  pelvisPos: new THREE.Vector3(),
  pelvisYaw: 0, pelvisPitch: 0, pelvisRoll: 0,
  torsoLeanDeg: 26, chestTwistDeg: 0, armSwing: 0
};
export const _animAnkleL = new THREE.Vector3(), _animAnkleR = new THREE.Vector3();
export const _animQuatL = new THREE.Quaternion(), _animQuatR = new THREE.Quaternion();
export const _animPelvisPos = new THREE.Vector3();
export const _animExitFrom = new THREE.Vector3(), _animExitTo = new THREE.Vector3();
export const _animHipL = new THREE.Vector3(), _animHipR = new THREE.Vector3(), _animReachDiff = new THREE.Vector3();
export const _animFwdL = new THREE.Vector3(), _animFwdR = new THREE.Vector3();
export const _animBodyRight = new THREE.Vector3(), _animKneeOff = new THREE.Vector3();
export const _animPoleL = new THREE.Vector3(), _animPoleR = new THREE.Vector3();
export const _animKneeL = new THREE.Vector3(), _animKneeR = new THREE.Vector3();
export const _animShL = new THREE.Vector3(), _animShR = new THREE.Vector3();
export const _animChestQuat = new THREE.Quaternion(), _animYawQuat = new THREE.Quaternion();
export const _animGrindHandL = new THREE.Vector3(), _animGrindHandR = new THREE.Vector3();
export const _animGrindPoleL = new THREE.Vector3(), _animGrindPoleR = new THREE.Vector3();
export const _animSkHandL = new THREE.Vector3(), _animSkHandR = new THREE.Vector3();
export const _animSkPoleL = new THREE.Vector3(), _animSkPoleR = new THREE.Vector3();
export const _animHandPosL = new THREE.Vector3(), _animHandPosR = new THREE.Vector3();
export const _animEPolePosL = new THREE.Vector3(), _animEPolePosR = new THREE.Vector3();
export const _animElbowL = new THREE.Vector3(), _animElbowR = new THREE.Vector3();
export const _animChestRight = new THREE.Vector3();

export const elHudTimePct = document.getElementById('hud-time-pct');
export const ultimaFicha = {
  porcentaje: -1
};

/* Altura del piso pasando redondeados los quiebres de una bajada: el promedio de lo que hay hasta `radio` metros
   antes y después (en plano y en pendiente pareja da lo mismo). La cadera redondea harto; los patines, lo que
   miden sus ruedas: menos de 1 cm en la esquina. */
const QUIEBRES = { plano: [], bajada: [SLOPE_Z_START, SLOPE_Z_END], kink: [KINK_Z1, KINK_Z2, KINK_Z3, KINK_Z4] };
function alturaRedondeada(z, radio) {
  let y = getActiveGroundY(z);
  const { isKink, isDown } = getObstacleInfo();
  for (const q of QUIEBRES[isKink ? 'kink' : isDown ? 'bajada' : 'plano']) {
    const falta = radio - Math.abs(z - q);
    if (falta <= 0) continue;
    const cambio = (getActiveGroundY(q + 0.1) + getActiveGroundY(q - 0.1) - 2 * getActiveGroundY(q)) / 0.1; // de pendiente
    y += cambio * falta * falta / (4 * radio);
  }
  return y;
}
export const pisoSuave = z => alturaRedondeada(z, 0.26);
export const alturaSpot = z => alturaRedondeada(z, 0.07) + LEDGE_TOP_Y;

export function solveGrindFootInto(fp, isLedgeFoot, footSign, travelZ, sideSign, copingX, legSpread, effSide, zDir, isAlleyOrTrue, out) {
  const zSpreadSign = fp.z >= 0 ? 1 : -1;
  const worldZ = travelZ + zDir * (fp.z + zSpreadSign * legSpread * 0.35);
  const xExtraSpread = isLedgeFoot ? 0 : (-sideSign * legSpread * 0.25);
  const worldX = copingX + sideSign * fp.x + xExtraSpread;
  const worldY = alturaSpot(worldZ) + fp.y;
  const localSlope = getObstacleSlopeAngle(state.obstacle, worldZ);

  _animEuler.set(
    THREE.MathUtils.degToRad(fp.pitch || 0),
    -effSide * THREE.MathUtils.degToRad(fp.yaw || 0),
    -effSide * THREE.MathUtils.degToRad(fp.roll || 0),
    'YXZ'
  );
  out.unspunQuat.setFromEuler(_animEuler);
  out.quat.copy(out.unspunQuat);
  if (isAlleyOrTrue) out.quat.premultiply(_animSpinQuat);
  // Alinea cada patín a la pendiente exacta bajo ese pie (soporta bajada simple y tramos con kink)
  if (Math.abs(localSlope) > 1e-4) {
    _animSlopeQuat.setFromAxisAngle(_rightAxis, localSlope);
    out.quat.premultiply(_animSlopeQuat);
  }
  getLocalContactOffset(fp.surface, footSign, _animLocalContact).applyQuaternion(out.quat);
  out.contactPos.set(worldX, worldY, worldZ);
  out.anklePos.copy(out.contactPos).sub(_animLocalContact);
  out.surface = fp.surface;
}

function makeGrindTargetSlot() {
  return {
    left:  { anklePos: new THREE.Vector3(), quat: new THREE.Quaternion(), unspunQuat: new THREE.Quaternion(), contactPos: new THREE.Vector3(), surface: 'soul' },
    right: { anklePos: new THREE.Vector3(), quat: new THREE.Quaternion(), unspunQuat: new THREE.Quaternion(), contactPos: new THREE.Vector3(), surface: 'hblock' },
    pelvisPos: new THREE.Vector3(),
    pelvisYaw: 0, pelvisPitch: 0, pelvisRoll: 0, effSide: 1, spinOffset: 0, body: null
  };
}
export const _suTargetsA = makeGrindTargetSlot();
export const _suTargetsB = makeGrindTargetSlot();
export const _suTargetsBlend = makeGrindTargetSlot();
export const _suBodyBlend = {};
export const _suBodyNums = [
  'pelvisY', 'pelvisX', 'pelvisZ', 'pelvisPitch', 'pelvisRoll',
  'torsoYaw', 'torsoLean', 'torsoSideLean', 'chestTwist', 'spineCurve',
  'torsoOffsetY', 'torsoOffsetX', 'torsoOffsetZ',
  'headYaw', 'headPitch', 'armHeight', 'legSpread', 'kneeSpread'
];
export const _suSidedProps = ['torsoSideLean', 'chestTwist', 'headYaw', 'torsoOffsetX'];
export const _suKneeA = new THREE.Vector3(), _suKneeB = new THREE.Vector3();
export const _suKneeOff = { 1: new THREE.Vector3(), '-1': new THREE.Vector3() };
export const _suLegKneeProps = ['Ext', 'X', 'Z', 'Y'];
export const _suFromVec = new THREE.Vector3(), _suToVec = new THREE.Vector3();
export const _suQuatInvA = new THREE.Quaternion(), _suQuatInvB = new THREE.Quaternion();
export const _suLocalQA = new THREE.Quaternion(), _suLocalQB = new THREE.Quaternion();
export const _suYawQuat = new THREE.Quaternion();
export const _suHandLA = new THREE.Vector3(), _suHandRA = new THREE.Vector3();
export const _suPoleLA = new THREE.Vector3(), _suPoleRA = new THREE.Vector3();
export const _suHandLB = new THREE.Vector3(), _suHandRB = new THREE.Vector3();
export const _suPoleLB = new THREE.Vector3(), _suPoleRB = new THREE.Vector3();
export const _suResult = {
  grind: _grindTargets,
  entryCtx: null,
  activeIdx: 0, nextIdx: 0,
  swAir: 0, swLockCushion: 0, swWindup: 0,
  swCargaGiro: 0, swSpinDir: 0, swSpinPower: 0, swSpinDeg: 0, swSpinAbs: 0,
  switchDetached: false, isTransitioning: false, su: 0,
  armStyleA: 'balance', armStyleB: 'balance', armBlend: 0,
  kneeTurnOffset: 0,
  endFlip: 0
};
