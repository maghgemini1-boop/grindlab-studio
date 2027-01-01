// Bucle de animación
import * as THREE from 'three';
import { deporte } from '../../../comun/base/deporte.js';
import { vueltaDelDuelo } from '../../../comun/duelo/index.js';
import { state } from '../../../comun/estado/estado.js';
import { camera, renderer, scene } from '../../../comun/parque/escena.js';
import { haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { chispas, updateSparks } from '../../../comun/efectos/chispas.js';
import { updateDust } from '../../../comun/efectos/clima.js';
import { animarParque } from '../../../comun/parque/parques.js';
import { medirCuadro } from '../../../comun/base/calidad.js';
import { avanceDelCuadro } from '../motor/ritmo.js';
import { prepareDodges } from '../motor/esquive.js';
import { rumboEnRampa } from '../motor/por-rampa.js';
import { isCurrentlyGrinding, sparkOrigin, updateSceneForProgress } from '../motor/mover.js';
import { pasoDescanso } from '../motor/descanso.js';
import { activeCamKeys, sceneFocus, seguirParque, updateCamera, updateCameraFreeMove } from '../../../comun/camara/camara.js';
import { calmarVida } from '../../../comun/avatar/vida.js';
import { pasoRostro } from '../../../comun/avatar/rostro-vivo.js';
import { elScrubber } from '../interfaz/elementos.js';
import { pasoFreeRide } from '../interfaz/free-ride.js';
import { pasoPractica, practica } from '../interfaz/aereos.js';
import { pasoSeguir, seguir } from '../interfaz/seguir.js';
import { updatePoseWarning } from '../interfaz/aviso-choque.js';

export const reloj = {
  ultimo: performance.now()
};

// En pausa se dibuja a 30 FPS; al interactuar se vuelve a la frecuencia completa.
const IDLE_FRAME_MS = 1000 / 30;
const INPUT_GRACE_MS = 1000;
let lastInputAt = performance.now();
const markInput = () => { lastInputAt = performance.now(); };

/* La vuelta termina con la misma postura con que empieza, en otro punto del parque. La cámara que sigue al
   patinador cambia de lugar junto con él: cambia el fondo, pero él no salta en la pantalla. */
const _antes = new THREE.Vector3(), _corrido = new THREE.Vector3(), _avance = new THREE.Vector3(), _mueve = new THREE.Matrix4();
function seguirVuelta(otraVuelta, dt) {
  _corrido.subVectors(sceneFocus, _antes);
  if (!otraVuelta) { if (dt) _avance.copy(_corrido).divideScalar(dt); return; }
  _corrido.addScaledVector(_avance, -dt); // sin contar lo que avanzó rodando en este cuadro
  if (!state.camFixed) seguirParque(_mueve.makeTranslation(_corrido.x, _corrido.y, _corrido.z), 0);
}

/* Avanza la escena dt segundos, sin dibujarla. seg: la hora, para lo que se mueve solo (halos, neones, parque).
   ritmo: menos de 1 si se graba en cámara lenta, para que las chispas y la lluvia también vayan lentas. */
export function pasoEscena(dt, seg, ritmo = 1) {
  if (state.descanso) pasoDescanso(dt);
  else if (state.playing && !state.studyPose) {
    if (!state.recorrido) {
      prepareDodges(3);
      state.progress += avanceDelCuadro(state.progress, dt);
    }
    if (practica.activa) pasoPractica(dt);
    else if (!seguir.activo || !pasoSeguir(dt)) pasoFreeRide();
    const otraVuelta = state.progress > 1;
    if (otraVuelta) state.progress -= 1;
    if (otraVuelta) vueltaDelDuelo(); // en el modo SKATE, ahora le toca mostrarlo al otro rider
    if (!practica.activa) elScrubber.value = Math.round(state.progress * 1000);
    _antes.copy(sceneFocus);
    updateSceneForProgress(state.progress, dt * state.speed); // en cámara lenta el cuerpo también se mueve lento
    seguirVuelta(otraVuelta, dt);
  } else if (calmarVida(dt)) deporte.dibujar(state.progress); // recién pausado

  updatePoseWarning();
  // Pulso suave de los halos de contacto
  const pulse = 0.92 + Math.sin(seg * 9.0) * 0.12;
  if (haloLeft.visible) haloLeft.scale.set(pulse, pulse, 1);
  if (haloRight.visible) haloRight.scale.set(pulse, pulse, 1);

  pasoRostro(dt * ritmo);
  updateSparks(dt * ritmo, isCurrentlyGrinding, sparkOrigin, chispas.color, rumboEnRampa());
  updateDust(dt * ritmo, seg);
  animarParque(seg);
  updateCameraFreeMove(dt);
  updateCamera(dt);
}
export const dibujarEscena = () => renderer.render(scene, camera);

export const bucle = { detenido: false }; // true mientras se graba un video o se está viendo: ahí la escena no avanza sola

export function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden || bucle.detenido) {
    reloj.ultimo = now;
    return;
  }
  // El descanso es lento: también se dibuja a 30 FPS, para no gastar batería
  const isPaused = !state.playing || state.studyPose || state.descanso;
  const isInteracting = activeCamKeys.size > 0 || now - lastInputAt < INPUT_GRACE_MS;
  // Margen de 2 ms para absorber la variación del reloj de la pantalla.
  if (isPaused && !isInteracting && now - reloj.ultimo < IDLE_FRAME_MS - 2) return;
  // El reloj parte con performance.now(), que puede ir adelante de la hora que entrega el primer cuadro
  const dt = Math.min(0.05, Math.max(0, (now - reloj.ultimo) / 1000));
  reloj.ultimo = now;
  pasoEscena(dt, now * 0.001);
  medirCuadro(dt, state.playing && !state.studyPose && !state.descanso); // antes de dibujar: cambiar la nitidez borra el lienzo
  dibujarEscena();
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
