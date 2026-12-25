// Datos del cuadro actual
import * as THREE from 'three';
import { state } from '../../../comun/estado/estado.js';
import { computeEntryTargetYaw, getEntrySpinContext } from '../estado/giros.js';
import {
  DECK_H, getActiveCopingX, getActiveGroundY, getObstacleInfo, getSideSign
} from '../../../comun/parque/medidas.js';
import { cushion, smoothstep } from '../../../comun/util/matematica.js';
import { ultimoGiro } from './comunes.js';
import { getResolvedSwitchUpItems, ultimoGiroSU } from './switchup-giros.js';
import { buildGrindWorldTargets, evaluateSwitchUpFrame } from './switchup.js';

/* Cuadro actual: todo lo que las funciones de abajo comparten para una posición p.
   Es un solo objeto reutilizado, para no generar basura en cada cuadro. */
export const fr = {
  dodgeU: 0, body: null, effSide: 0, finalHandOffsetL: 0, finalHandOffsetR: 0, finalPoleOffsetL: 0,
  finalPoleOffsetR: 0, isGrinding: 0, copingYNow: 0, sideSign: 0, obsInfo: null, copingX: 0,
  approachGroundY: 0, activeExitSpin: 0, startFacing: 0, suFrame: null, grind: null, entryCtx: null,
  swLockCushion: 0, swWindup: 0, swSpinDir: 0, swSpinPower: 0, swAirNow: 0, switchDetached: 0,
  swKneeTurn: 0, grindYaw: 0, spinDir: 0, spinPower: 0, pLand: 0, windup: 0,
  lockAbsorb: 0, exitAbsorb: 0, landFacing: 0, landImpact: 0, entrySpinDir: 0, entrySpinPower: 0,
  entryWindup: 0, travelZ: 0, activeGroundY: 0, endYaw: 0, pelvisYaw: 0, pelvisPitch: 0,
  pelvisRoll: 0, grindBlend: 0, jumpAirFactor: 0, turnedYaw: 0, air: 0, p: 0,
  dodge: null, roll: null, suItems: null,
};

// Avance del patinador a lo largo del parque según el progreso (0 a 1)
function getTravelZ(p, isKink) {
  // Recorrido adaptado: en spots con kink entra al tramo plano superior (-4.95) y recorre los 4 tramos hasta +2.95
  if (isKink) {
    if (p < 0.32) {
      const u = p / 0.32;
      return -14.80 + 8.00 * (0.74 * u + 0.26 * u * u); // -14.80 -> -6.80 en plataforma superior
    } else if (p < 0.44) {
      const u = (p - 0.32) / 0.12;
      return THREE.MathUtils.lerp(-6.80, -4.95, u); // Salto hacia el inicio plano superior
    } else if (p <= 0.80) {
      const u = (p - 0.44) / 0.36;
      return THREE.MathUtils.lerp(-4.95, 2.95, u); // Plano -> Bajada 1 -> Descanso -> Bajada 2
    } else {
      const u = (p - 0.80) / 0.20;
      return THREE.MathUtils.lerp(2.95, 8.20, u); // Salida al piso plano inferior
    }
  } else if (p < 0.32) {
    const u = p / 0.32;
    return -13.20 + 9.20 * (0.74 * u + 0.26 * u * u); // -13.20 -> -4.00 (aceleración progresiva)
  } else if (p < 0.44) {
    const u = (p - 0.32) / 0.12;
    return THREE.MathUtils.lerp(-4.00, -2.15, u); // Salto impulsado hacia el coping/baranda
  } else if (p <= 0.80) {
    const u = (p - 0.44) / 0.36;
    return THREE.MathUtils.lerp(-2.15, 2.45, u); // Grind completo (Study Pose 0.60 centrado cerca de z = -0.10)
  } else {
    const u = (p - 0.80) / 0.20;
    return THREE.MathUtils.lerp(2.45, 7.80, u); // Salida amplia y rodada limpia
  }
}

// Datos generales del cuadro: spot, truco o Switch-Up activo, giros de entrada y salida
export function computeFrame(p, dodge) {
  fr.p = p;
  fr.dodge = dodge;
  fr.sideSign = getSideSign();
  fr.obsInfo = getObstacleInfo();
  fr.copingX = getActiveCopingX(state.obstacle, fr.sideSign);
  fr.approachGroundY = fr.obsInfo.isDown ? DECK_H : 0;

  fr.travelZ = getTravelZ(p, fr.obsInfo.isKink);
  fr.activeGroundY = getActiveGroundY(fr.travelZ);
  const suItems = fr.suItems = state.switchUpActive ? getResolvedSwitchUpItems() : null;
  const suActiveNow = Boolean(suItems && suItems.length >= 1);
  if (!suActiveNow) ultimoGiroSU.transicion = 0;
  const activeStartMode = suActiveNow ? state.switchUpStartMode : state.startMode;
  fr.activeExitSpin = suActiveNow ? state.switchUpExitSpin : state.exitSpin;
  const activeExitSpinDir = suActiveNow ? state.switchUpExitSpinDir : state.exitSpinDir;
  fr.startFacing = activeStartMode === 'fakie' ? -1 : 1;
  fr.suFrame = suActiveNow ? evaluateSwitchUpFrame(fr.p, fr.travelZ, fr.sideSign, fr.p * 4, suItems) : null;
  fr.grind = fr.suFrame ? fr.suFrame.grind : buildGrindWorldTargets(fr.travelZ, fr.sideSign, fr.p * 4);
  fr.entryCtx = fr.suFrame ? fr.suFrame.entryCtx : getEntrySpinContext();
  fr.swLockCushion = fr.suFrame ? fr.suFrame.swLockCushion : 0;
  fr.swWindup = fr.suFrame ? fr.suFrame.swWindup : 0;
  fr.swSpinDir = fr.suFrame ? fr.suFrame.swSpinDir : 0;
  fr.swSpinPower = fr.suFrame ? fr.suFrame.swSpinPower : 0;
  fr.swAirNow = fr.suFrame ? fr.suFrame.swAir : 0;
  fr.switchDetached = fr.suFrame ? fr.suFrame.switchDetached : false;
  fr.swKneeTurn = fr.suFrame ? fr.suFrame.kneeTurnOffset : 0;

  // Orientación al aterrizar según el giro de salida (de frente o fakie)
  fr.grindYaw = fr.grind.pelvisYaw;
  const spinRad = THREE.MathUtils.degToRad(fr.activeExitSpin) * activeExitSpinDir;
  const endedFlipped = fr.suFrame ? (fr.suFrame.endFlip === 1) : fr.entryCtx.flipPose180;
  if (fr.activeExitSpin) {
    fr.endYaw = Math.round((fr.grindYaw + spinRad) / Math.PI) * Math.PI;
  } else if (endedFlipped && Math.cos(fr.grindYaw) < -0.15) {
    fr.endYaw = (Math.round((fr.grindYaw - Math.PI) / (Math.PI * 2)) * 2 + 1) * Math.PI;
  } else {
    fr.endYaw = Math.round(fr.grindYaw / (Math.PI * 2)) * Math.PI * 2;
  }
  fr.spinDir = fr.activeExitSpin ? Math.sign(fr.endYaw - fr.grindYaw) : 0;
  fr.spinPower = fr.activeExitSpin / 630;            // 0 = salida directa, 1 = giro máximo
  fr.pLand = 0.89 + fr.spinPower * 0.045;            // más giro = más tiempo en el aire
  fr.windup = smoothstep(0.745, 0.80, fr.p) * (1 - smoothstep(0.80, 0.825, fr.p));
  fr.lockAbsorb = cushion(fr.p, 0.428, 0.11);        // caída sobre el coping
  fr.exitAbsorb = cushion(fr.p, fr.pLand - 0.012, 0.075); // caída a la salida
  fr.landFacing = Math.abs(Math.round(fr.endYaw / Math.PI)) % 2 === 1 ? -1 : 1;
  fr.landImpact = fr.exitAbsorb;

  // Cálculo de giro de entrada para ritmo, carga de hombros y salto en Alley-Oop / Truespin
  const baseApproachYaw = fr.startFacing === 1 ? 0 : Math.PI;
  const refEntryTargetYaw = computeEntryTargetYaw(baseApproachYaw, fr.grind.pelvisYaw, fr.entryCtx);
  const refEntryDeltaYaw = refEntryTargetYaw - baseApproachYaw;
  ultimoGiro.entrada = Math.abs(refEntryDeltaYaw);
  fr.entrySpinDir = ultimoGiro.entrada > 0.35 ? Math.sign(refEntryDeltaYaw) : 0;
  fr.entrySpinPower = THREE.MathUtils.clamp((ultimoGiro.entrada - 0.85) / (Math.PI * 3.5), 0, 1);
  fr.entryWindup = fr.entrySpinPower * smoothstep(0.23, 0.32, fr.p) * (1 - smoothstep(0.32, 0.355, fr.p));
}
