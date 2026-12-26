// Bucle de animación
import * as THREE from 'three';
import { state } from '../../../comun/estado/estado.js';
import { getObstacleInfo } from '../../../comun/parque/medidas.js';
import { camera, renderer, scene } from '../../../comun/parque/escena.js';
import { haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { chispas, updateSparks } from '../../../comun/efectos/chispas.js';
import { updateDust } from '../../../comun/efectos/clima.js';
import { animarParque } from '../../../comun/parque/parques.js';
import { ultimoGiro } from '../motor/comunes.js';
import { getResolvedSwitchUpItems, normalizeTransitionSpin, ultimoGiroSU } from '../motor/switchup-giros.js';
import { prepareDodges } from '../motor/esquive.js';
import { isCurrentlyGrinding, sparkOrigin, updateSceneForProgress } from '../motor/mover.js';
import { pasoDescanso } from '../motor/descanso.js';
import { activeCamKeys, updateCamera, updateCameraFreeMove } from '../../../comun/camara/camara.js';
import { elScrubber } from '../interfaz/elementos.js';
import { pasoFreeRide } from '../interfaz/free-ride.js';
import { updatePoseWarning } from '../interfaz/aviso-choque.js';

export const reloj = {
  ultimo: performance.now()
};

// En pausa se dibuja a 30 FPS; al interactuar se vuelve a la frecuencia completa.
const IDLE_FRAME_MS = 1000 / 30;
const INPUT_GRACE_MS = 1000;
let lastInputAt = performance.now();
const markInput = () => { lastInputAt = performance.now(); };

export function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden) {
    reloj.ultimo = now;
    return;
  }
  // El descanso es lento: también se dibuja a 30 FPS, para no gastar batería
  const isPaused = !state.playing || state.studyPose || state.descanso;
  const isInteracting = activeCamKeys.size > 0 || now - lastInputAt < INPUT_GRACE_MS;
  // Margen de 2 ms para absorber la variación del reloj de la pantalla.
  if (isPaused && !isInteracting && now - reloj.ultimo < IDLE_FRAME_MS - 2) return;
  const dt = Math.min(0.05, (now - reloj.ultimo) / 1000);
  reloj.ultimo = now;
  if (state.descanso) pasoDescanso(dt);
  else if (state.playing && !state.studyPose) {
    // Velocidad modulada según fase (impulso vs deslizamiento en grind)
    let phaseSpeedMult = 1.0;
    if (state.progress < 0.32) {
      phaseSpeedMult = state.approachSpeed;
    } else if (state.progress < 0.44) {
      const u = (state.progress - 0.32) / 0.12;
      const entrySlow = ultimoGiro.entrada > 2.6
        ? THREE.MathUtils.lerp(1.0, 0.42, THREE.MathUtils.clamp((ultimoGiro.entrada - 2.6) / 9.9, 0, 1))
        : 1.0;
      phaseSpeedMult = THREE.MathUtils.lerp(state.approachSpeed, state.grindSpeed, u) * entrySlow;
    } else if (state.progress <= 0.80) {
      const suList = state.switchUpActive ? getResolvedSwitchUpItems() : [];
      const suCount = suList.length;
      let suSpinExtra = 0;
      for (let i = 0; i < suCount - 1; i++) {
        suSpinExtra += normalizeTransitionSpin(suList[i].trick, suList[i + 1].trick, suList[i].spinOut || 0);
      }
      const suPace = suCount >= 2 ? (1 / (1 + (suCount - 1) * 0.45 + (suSpinExtra / 360) * 0.25)) : 1.0;
      const swSlow = (suCount >= 2 && ultimoGiroSU.transicion > 2.6)
        ? THREE.MathUtils.lerp(1.0, 0.52, THREE.MathUtils.clamp((ultimoGiroSU.transicion - 2.6) / 6.8, 0, 1))
        : 1.0;
      phaseSpeedMult = state.grindSpeed * (getObstacleInfo().isKink ? 0.78 : 1.0) * suPace * swSlow;
    } else {
      // Al salir con giro grande, mantiene ritmo legible para apreciar la rotación completa
      const effExitSpin = (state.switchUpActive && getResolvedSwitchUpItems().length > 0) ? state.switchUpExitSpin : state.exitSpin;
      phaseSpeedMult = effExitSpin >= 270 ? Math.min(1.05, Math.max(0.75, state.grindSpeed * 0.85)) : state.grindSpeed;
    }

    prepareDodges(3);
    state.progress += dt * 0.175 * state.speed * phaseSpeedMult;
    pasoFreeRide();
    if (state.progress > 1) state.progress -= 1;
    elScrubber.value = Math.round(state.progress * 1000);
    updateSceneForProgress(state.progress);
  }

  updatePoseWarning();
  const nowSec = now * 0.001;
  // Pulso suave de los halos de contacto
  const pulse = 0.92 + Math.sin(nowSec * 9.0) * 0.12;
  if (haloLeft.visible) haloLeft.scale.set(pulse, pulse, 1);
  if (haloRight.visible) haloRight.scale.set(pulse, pulse, 1);

  updateSparks(dt, isCurrentlyGrinding, sparkOrigin, chispas.color);
  updateDust(dt, nowSec);
  animarParque(nowSec);
  updateCameraFreeMove(dt);
  updateCamera(dt);
  renderer.render(scene, camera);
}

export function conectarBucle() {
  // No consumir CPU/GPU mientras la pestaña está en segundo plano.
  // Al volver, reinicia el reloj para evitar saltos grandes en la simulación.
  document.addEventListener('visibilitychange', () => {
    reloj.ultimo = performance.now();
  });
  ['pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup', 'input', 'click', 'resize'].forEach(type => {
    window.addEventListener(type, markInput, { capture: true, passive: true });
  });
  window.addEventListener('pointermove', e => { if (e.buttons) markInput(); }, { capture: true, passive: true });
}
