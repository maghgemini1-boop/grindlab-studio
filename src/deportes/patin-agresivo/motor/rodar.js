// Postura al rodar hacia el truco y al salir
import * as THREE from 'three';
import { COPING_X_ABS } from '../../../comun/parque/medidas.js';
import { loma, smoothstep } from '../../../comun/util/matematica.js';
import { _upAxis } from '../equipo/patines.js';
import { _animEuler, _animSpinQuat } from './comunes.js';

const TIJERA = 0.085; // con las piernas quietas, un patín va algo más adelante que el otro
// De 0 a 1, y parte sin tirón: el pie no cambia de velocidad de golpe al empezar a empujar
const empuje = x => (x <= 0 ? 0 : x * x * (2 - x));

/* Empalme de la vuelta: la salida termina con el pie, el carril y la velocidad con que parte la entrada.
   La zancada va de 0 a 1.35 ciclos en la entrada; en la salida lleva el mismo ritmo y cierra en un ciclo justo. */
export const CARRIL_INICIO = 1.26;
const RITMO_ZANCADA = 1.35 / 0.32;
export const zancadaEntrada = p => p * RITMO_ZANCADA;
export const zancadaSalida = p => 1 + (p - 1) * RITMO_ZANCADA;

/* Si cae mirando al revés de como parte la vuelta siguiente, se da vuelta rodando con un saltito: empieza al final
   de la salida y termina al comienzo de la entrada. Devuelve cuánto lleva, de 0 a 1. */
const FIN_VUELTA = 0.052;
export function mediaVuelta(p, pLand) {
  const inicio = Math.max(0.948, pLand + 0.022), q = p < 0.5 ? p + 1 : p;
  return THREE.MathUtils.clamp((q - inicio) / (1 + FIN_VUELTA - inicio), 0, 1);
}
export const zancadaTrasVuelta = p => smoothstep(FIN_VUELTA - 0.01, FIN_VUELTA + 0.06, p);
// Gira la postura completa alrededor de la cadera. u: parte de la media vuelta; giro: radianes
export function girarRodada(roll, u, giro) {
  const salto = loma(u);
  _animSpinQuat.setFromAxisAngle(_upAxis, giro);
  for (const [pie, quat] of [[roll.ankleL, roll.quatL], [roll.ankleR, roll.quatR]]) {
    pie.sub(roll.pelvisPos).applyAxisAngle(_upAxis, giro).add(roll.pelvisPos);
    pie.y += salto * 0.085;
    quat.premultiply(_animSpinQuat);
  }
  roll.pelvisPos.y += salto * 0.075 - (loma(u * 1.9) + loma((1 - u) * 1.9)) * 0.035; // se agacha antes y después
  roll.pelvisYaw += giro;
}

// Entrada a trucos cruzados: avance del pie antes del cruce y separación durante el salto.
export const ENTRY_DEPTH_END = 0.5, ENTRY_SIDE_START = 0.4, ENTRY_DEPTH_GAP = 0.18, ENTRY_HEIGHT_GAP = 0.1;
export const EXIT_SIDE_END = 0.6, EXIT_DEPTH_START = 0.45, EXIT_DEPTH_GAP = 0.18, EXIT_HEIGHT_GAP = 0.1;
const _TANH_145 = Math.tanh(1.45);
export function computeRollPoseInto(travelZ, sideSign, copingX, groundY, stridePhase, facingDir, strideAmp, crouch, laneOffset, out) {
  const groundX = copingX - sideSign * (COPING_X_ABS + laneOffset);

  // Onda suavizada tipo patinaje real: sostiene el deslizamiento en cada apoyo y transfiere el peso con fluidez
  const rad = stridePhase * Math.PI * 2;
  const s = Math.tanh(Math.sin(rad) * 1.45) / _TANH_145;
  const c = Math.cos(rad);
  const pushL = s * facingDir;
  const pushR = -s * facingDir;

  // Zancadas largas, pausadas y atléticas en V (pie de apoyo desliza recto; pie de empuje abre en diagonal y recupera)
  const strideZ = 0.36 * strideAmp;
  const tijera = TIJERA * facingDir * (1 - strideAmp);
  const backL = empuje(-pushL);
  const backR = empuje(-pushR);
  const outPushL = backL * 0.22 * strideAmp;
  const outPushR = backR * 0.22 * strideAmp;

  // El patín se mantiene apoyado al empujar y se eleva ligeramente durante la fase de recuperación hacia adelante
  const liftL = Math.pow(Math.max(0, -Math.sin(rad - 0.38) * facingDir), 1.65) * 0.11 * strideAmp;
  const liftR = Math.pow(Math.max(0, Math.sin(rad - 0.38) * facingDir), 1.65) * 0.11 * strideAmp;

  const baseYaw = facingDir === 1 ? 0 : Math.PI;
  const skateYawL = baseYaw + (0.06 + backL * 0.32) * strideAmp;
  const skateYawR = baseYaw - (0.06 + backR * 0.32) * strideAmp;
  const skatePitchL = liftL * 1.65;
  const skatePitchR = liftR * 1.65;
  const skateRollL = -(0.04 + backL * 0.26) * strideAmp;
  const skateRollR = (0.04 + backR * 0.26) * strideAmp;

  _animEuler.set(skatePitchL, skateYawL, skateRollL, 'YXZ');
  out.quatL.setFromEuler(_animEuler);
  _animEuler.set(skatePitchR, skateYawR, skateRollR, 'YXZ');
  out.quatR.setFromEuler(_animEuler);

  // Transferencia lateral marcada del centro de masa sobre el patín que desliza
  const hipShiftX = s * 0.14 * strideAmp * facingDir;
  const hipBobY = c * c * 0.042 * strideAmp;
  const pelvisY = groundY + 0.89 - crouch * 0.16 + hipBobY;

  out.ankleL.set(groundX + (0.12 + outPushL) * facingDir, groundY + 0.22 + liftL, travelZ + pushL * strideZ + tijera);
  out.ankleR.set(groundX - (0.12 + outPushR) * facingDir, groundY + 0.22 + liftR, travelZ + pushR * strideZ - tijera);
  out.pelvisPos.set(groundX + hipShiftX, pelvisY, travelZ);
  out.pelvisYaw = baseYaw - s * 0.07 * strideAmp;
  out.pelvisPitch = 0.19 + crouch * 0.14;
  out.pelvisRoll = -s * 0.12 * strideAmp;
  out.torsoLeanDeg = 26 + crouch * 16;
  out.chestTwistDeg = s * 12 * strideAmp;
  out.armSwing = s * strideAmp;
  return out;
}
