// Mueve toda la escena a un punto de la animación
import * as THREE from 'three';
import { deporte } from '../../../comun/base/deporte.js';
import { sceneFocus } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { getObstacleInfo, LEDGE_TOP_Y } from '../../../comun/parque/medidas.js';
import { ubicarParque } from '../../../comun/parque/parques.js';
import { pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { apagarVida, empezarVida, terminarVida } from '../../../comun/avatar/vida.js';
import { dodgeTrial, findDodge, getDodgeSegment, giroRodillasEnTruco, measureLegGap, NO_DODGE } from './esquive.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { caidaMira, caidaSigue, dibujarCaida, levantar, seguirAlCaido, vueltaNueva } from './caida.js';
import { computeFrame, fr } from './cuadro.js';
import { dibujarDescanso } from './descanso.js';
import { buscarMirada } from './mirada.js';
import { enRampa, huellaEnRampa, llevarARampa, soltarDeRampa } from './por-rampa.js';
import { dibujarPaseo } from './recorrido.js';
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

const seCae = () => !getObstacleInfo().rampa || hayNovedad('caidaRampas');
// Si cambia algo de esto, el cuerpo parte de nuevo desde la pose, sin arrastrar el movimiento anterior
const queSeVe = () => `${state.activeTrickId}|${state.variation}|${state.obstacle}|${state.ledgeSide}|${state.switchUpActive}|${fr.suItems ? fr.suItems.map(i => i.key).join() : ''}`;

/* Dibuja el momento p. Con dodgeTrial activo solo calcula piernas y mide distancias.
   dt: segundos desde el cuadro anterior, solo al reproducir; suma la vida del cuerpo. Sin él sale la pose exacta,
   salvo que se redibuje el mismo momento recién pausado: ahí la vida termina de apagarse (ver bucle.js). */
export function updateSceneForProgress(p, dt = 0) {
  if (!dodgeTrial) soltarDeRampa();
  if (state.descanso && !dodgeTrial) { isCurrentlyGrinding = false; levantar(); dibujarDescanso(); return; }
  if (state.recorrido && !dodgeTrial && dibujarPaseo(dt)) { isCurrentlyGrinding = false; vueltaNueva(); return; }
  if (!dodgeTrial && seCae() && caidaSigue(p, dt)) {
    ubicarParque(state.obstacle);
    computeFrame(p, NO_DODGE);
    dibujarCaida(dt);
    placeSpotGuides();
    syncTimePercent();
    if (fr.suFrame) alMover.switchUp(fr.suItems, fr.suFrame);
    apagarVida();
    updateSceneFocus();
    if (enRampa()) seguirAlCaido();
    return;
  }
  // El desvío se busca primero: la búsqueda llama a esta misma función y reutiliza los mismos datos.
  let dodge = dodgeTrial;
  if (!dodge) {
    const seg = getDodgeSegment(p);
    dodge = seg ? findDodge(seg[0], seg[1], seg[2]) : NO_DODGE;
  }
  const rodillas = dodge.track ? null : giroRodillasEnTruco(p);
  if (!dodgeTrial) ubicarParque(state.obstacle);
  computeFrame(p, dodge);
  fr.rodillas = rodillas;
  placeSpotGuides();
  if (!dodgeTrial) {
    syncTimePercent();
    if (fr.suFrame) alMover.switchUp(fr.suItems, fr.suFrame);
  }

  if (!dodgeTrial) {
    if (state.studyPose) apagarVida();
    else empezarVida(dt, p, queSeVe());
  }
  fr.turnedYaw = 0;
  if (p < 0.44) {
    rollBeforeTrick();
    if (p < 0.32) poseApproach();
    else poseEntryJump();
  } else if (p <= 0.80) poseGrind();
  else poseExit();

  applyDodge();
  buscarMirada();
  placePelvis();
  poseTorso();
  placeSkates();
  solveLegs();
  if (dodgeTrial) { measureLegGap(); return; }

  updateLowerBody();
  computeGrindArms();
  blendSkatingArms();
  finishArms();
  terminarVida();
  syncGrindEffects();
  updateSceneFocus();
  llevarARampa(p, sparkOrigin);
  if (seCae()) caidaMira(p, dt);
}

export const sparkOrigin = new THREE.Vector3(0.35, LEDGE_TOP_Y, 0);
export let isCurrentlyGrinding = false;

deporte.dibujar = updateSceneForProgress;
deporte.huella = () => huellaEnRampa();
