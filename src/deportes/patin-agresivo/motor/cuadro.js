// Datos del cuadro actual
import * as THREE from 'three';
import { state } from '../../../comun/estado/estado.js';
import { computeEntryTargetYaw, getEntrySpinContext } from '../estado/giros.js';
import {
  DECK_H, getActiveCopingX, getActiveGroundY, getObstacleInfo, getSideSign
} from '../../../comun/parque/medidas.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { ultimoGiro } from './comunes.js';
import { getResolvedSwitchUpItems, ultimoGiroSU } from './switchup-giros.js';
import { buildGrindWorldTargets, caderaAlAlcance, evaluateSwitchUpFrame, prolongarTruco } from './switchup.js';
import { avanceDelTruco, tramoLargo } from './deslizamiento.js';
import { equilibrioEnTruco, quieto } from './equilibrio.js';
import { mediaVuelta } from './rodar.js';
import { golpeEntrada, golpeSalida, pesoEnMomento } from './peso.js';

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
  enPose: 0, switchVuela: false, vuelta: 0, dirVuelta: 0, hombro: 0, eq: quieto, dodge: null, rodillas: null, cierraRodillas: 0, roll: null, suItems: null, swCargaGiro: 0, peso: { mezcla: 0, extra: 0 },
};

/* Con "Seguir patinando" la vuelta no se repite: sale a recorrer el parque, o viene de recorrerlo. Entonces no se da
   vuelta rodando para calzar consigo misma; eso lo hace el recorrido (recorrido.js). */
export const empalme = { sale: false, llega: false };

// Datos generales del cuadro: spot, truco o Switch-Up activo, giros de entrada y salida
export function computeFrame(p, dodge) {
  fr.p = p;
  fr.cierraRodillas = 0; // solo al correr por la escalera (recorrido.js)
  fr.dodge = dodge;
  fr.sideSign = getSideSign();
  fr.obsInfo = getObstacleInfo();
  fr.copingX = getActiveCopingX(state.obstacle, fr.sideSign);
  fr.approachGroundY = fr.obsInfo.isDown ? DECK_H : 0;

  const tramo = tramoLargo();
  fr.travelZ = avanceDelTruco(p, tramo);
  fr.activeGroundY = getActiveGroundY(fr.travelZ);
  const suItems = fr.suItems = state.switchUpActive ? getResolvedSwitchUpItems() : null;
  const suActiveNow = Boolean(suItems && suItems.length >= 1);
  if (!suActiveNow) ultimoGiroSU.transicion = 0;
  const activeStartMode = suActiveNow ? state.switchUpStartMode : state.startMode;
  fr.activeExitSpin = suActiveNow ? state.switchUpExitSpin : state.exitSpin;
  const activeExitSpinDir = suActiveNow ? state.switchUpExitSpinDir : state.exitSpinDir;
  fr.startFacing = activeStartMode === 'fakie' ? -1 : 1;
  // En el aire el truco se prolonga derecho desde donde toca o suelta el spot, sin copiar los quiebres de más allá
  const zSpot = p < 0.44 || p > 0.80 ? avanceDelTruco(p < 0.44 ? 0.44 : 0.80, tramo) : fr.travelZ;
  fr.suFrame = suActiveNow ? evaluateSwitchUpFrame(fr.p, zSpot, fr.sideSign, fr.p * 4, suItems) : null;
  fr.grind = fr.suFrame ? fr.suFrame.grind : buildGrindWorldTargets(zSpot, fr.sideSign, fr.p * 4);
  prolongarTruco(fr.grind, fr.travelZ - zSpot);
  // En la pose calibrada (1) todo es exacto; lejos de ella, la cadera se guarda antes de quedar corta de piernas
  fr.enPose = suActiveNow && suItems.length > 1 ? fr.suFrame.enPose : smoothstep(0.50, 0.60, p) * (1 - smoothstep(0.60, 0.70, p));
  fr.switchVuela = fr.suFrame ? fr.suFrame.vuela : false;
  if (!fr.suFrame || !fr.suFrame.isTransitioning) caderaAlAlcance(fr.grind, 1 - fr.enPose);
  fr.entryCtx = fr.suFrame ? fr.suFrame.entryCtx : getEntrySpinContext();
  fr.swLockCushion = fr.suFrame ? fr.suFrame.swLockCushion : 0;
  fr.swWindup = fr.suFrame ? fr.suFrame.swWindup : 0;
  fr.swSpinDir = fr.suFrame ? fr.suFrame.swSpinDir : 0;
  fr.swSpinPower = fr.suFrame ? fr.suFrame.swSpinPower : 0;
  fr.swCargaGiro = fr.suFrame ? fr.suFrame.swCargaGiro : 0;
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
  fr.lockAbsorb = golpeEntrada(fr.p);                // caída sobre el coping
  fr.exitAbsorb = golpeSalida(fr.p, fr.pLand);       // caída a la salida
  fr.landFacing = Math.abs(Math.round(fr.endYaw / Math.PI)) % 2 === 1 ? -1 : 1;
  fr.landImpact = fr.exitAbsorb;
  // Media vuelta rodando, para empalmar con la vuelta siguiente. El hombro por el que mira va hacia ese mismo lado.
  const calza = fr.landFacing === fr.startFacing || (p < 0.5 ? empalme.llega : empalme.sale);
  fr.vuelta = calza ? 0 : mediaVuelta(fr.p, fr.pLand);
  fr.dirVuelta = calza ? 0 : fr.startFacing === -1 ? fr.sideSign : (fr.spinDir || -fr.sideSign);
  fr.hombro = fr.landFacing === 1 ? 0 : fr.dirVuelta || -fr.sideSign;

  // Cálculo de giro de entrada para ritmo, carga de hombros y salto en Alley-Oop / Truespin
  const baseApproachYaw = fr.startFacing === 1 ? 0 : Math.PI;
  const refEntryTargetYaw = computeEntryTargetYaw(baseApproachYaw, fr.grind.pelvisYaw, fr.entryCtx);
  const refEntryDeltaYaw = refEntryTargetYaw - baseApproachYaw;
  ultimoGiro.entrada = Math.abs(refEntryDeltaYaw);
  fr.entrySpinDir = ultimoGiro.entrada > 0.35 ? Math.sign(refEntryDeltaYaw) : 0;
  fr.entrySpinPower = THREE.MathUtils.clamp((ultimoGiro.entrada - 0.85) / (Math.PI * 3.5), 0, 1);
  fr.entryWindup = fr.entrySpinPower * smoothstep(0.23, 0.32, fr.p) * (1 - smoothstep(0.32, 0.355, fr.p));

  // Cuánto espacio dejan las piernas para hundirse al caer sobre el spot
  const largo = fr.grind.pelvisPos.y - (fr.grind.left.anklePos.y + fr.grind.right.anklePos.y) / 2;
  const holgura = smoothstep(0.34, 0.62, largo);
  pesoEnMomento(fr.p, holgura, fr.entrySpinPower, fr.spinPower, fr.pLand, fr.peso);
  fr.eq = state.studyPose ? quieto
    : equilibrioEnTruco(p, fr.suFrame ? suItems[fr.suFrame.activeIdx].trick.id : state.activeTrickId, fr.grindYaw, holgura, 1 - fr.swAirNow);
}
