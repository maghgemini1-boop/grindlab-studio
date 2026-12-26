// Mueve toda la escena a un punto de la animación
import * as THREE from 'three';
import { deporte } from '../../../comun/base/deporte.js';
import { sceneFocus } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { LEDGE_TOP_Y } from '../../../comun/parque/medidas.js';
import { ubicarParque } from '../../../comun/parque/parques.js';
import { pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { dodgeTrial, findDodge, getDodgeSegment, measureLegGap, NO_DODGE } from './esquive.js';
import { computeFrame, fr } from './cuadro.js';
import { dibujarDescanso } from './descanso.js';
import {
  applyDodge, blendSkatingArms, computeGrindArms, finishArms, placePelvis, placeSkates, placeSpotGuides,
  poseApproach, poseEntryJump, poseExit, poseGrind, poseTorso, rollBeforeTrick, solveLegs, syncGrindEffects,
  syncTimePercent, updateLowerBody
} from './pasos.js';

// La interfaz se inscribe aquí para enterarse de cada cuadro de Switch-Up
export const alMover = { switchUp() {} };

// Punto que siguen la cámara y las chispas
function updateSceneFocus() {
  // Guardar punto focal dinámico para la cámara y chispas (relativo al piso activo)
  const relPelvisY = pelvisGroup.position.y - fr.activeGroundY;
  sceneFocus.set(
    fr.copingX * 0.45 + pelvisGroup.position.x * 0.55,
    fr.activeGroundY + THREE.MathUtils.clamp(relPelvisY * 0.78, 0.55, 1.55),
    fr.travelZ
  );
  sparkOrigin.set(fr.copingX, fr.copingYNow + 0.01, fr.travelZ);
  isCurrentlyGrinding = fr.isGrinding && !state.studyPose && state.playing;
}

// Dibuja el momento p. Con dodgeTrial activo solo calcula piernas y mide distancias.
export function updateSceneForProgress(p) {
  if (state.descanso && !dodgeTrial) { isCurrentlyGrinding = false; dibujarDescanso(); return; }
  // El desvío se busca primero: la búsqueda llama a esta misma función y reutiliza los mismos datos.
  let dodge = dodgeTrial;
  if (!dodge) {
    const seg = getDodgeSegment(p);
    dodge = seg ? findDodge(seg[0], seg[1], seg[2]) : NO_DODGE;
  }
  if (!dodgeTrial) ubicarParque(state.obstacle);
  computeFrame(p, dodge);
  placeSpotGuides();
  if (!dodgeTrial) {
    syncTimePercent();
    if (fr.suFrame) alMover.switchUp(fr.suItems, fr.suFrame);
  }

  fr.turnedYaw = 0;
  if (p < 0.44) {
    rollBeforeTrick();
    if (p < 0.32) poseApproach();
    else poseEntryJump();
  } else if (p <= 0.80) poseGrind();
  else poseExit();

  applyDodge();
  placePelvis();
  poseTorso();
  placeSkates();
  solveLegs();
  if (dodgeTrial) { measureLegGap(); return; }

  updateLowerBody();
  computeGrindArms();
  blendSkatingArms();
  finishArms();
  syncGrindEffects();
  updateSceneFocus();
}

export const sparkOrigin = new THREE.Vector3(0.35, LEDGE_TOP_Y, 0);
export let isCurrentlyGrinding = false;

deporte.dibujar = updateSceneForProgress;
