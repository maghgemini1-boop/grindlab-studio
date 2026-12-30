// Cuadro a cuadro: avanza la vuelta y dibuja
import * as THREE from 'three';
import { pasoRostro } from '../../../comun/avatar/rostro-vivo.js';
import { calmarVida } from '../../../comun/avatar/vida.js';
import { medirCuadro } from '../../../comun/base/calidad.js';
import { deporte } from '../../../comun/base/deporte.js';
import { pasoCine } from '../../../comun/camara/cine.js';
import { activeCamKeys, sceneFocus, seguirParque, updateCamera, updateCameraFreeMove } from '../../../comun/camara/camara.js';
import { vueltaDelDuelo } from '../../../comun/duelo/index.js';
import { updateSparks } from '../../../comun/efectos/chispas.js';
import { updateDust } from '../../../comun/efectos/clima.js';
import { state } from '../../../comun/estado/estado.js';
import { camera, renderer, scene } from '../../../comun/parque/escena.js';
import { animarParque } from '../../../comun/parque/parques.js';
import { calmaAlCaer } from '../cuerpo/caida.js';
import { roce } from '../cuerpo/efectos.js';
import { elScrubber } from '../interfaz/ficha.js';
import { sorpresaAlDarLaVuelta } from '../interfaz/sorprendeme.js';
import { trucoActivo } from '../motor/dibujar.js';
import { ritmoEn, VUELTAS_POR_SEGUNDO } from '../motor/fases.js';

// Segundos que toma ir de un momento a otro de la vuelta. ritmo(p): cuánto más lento se quiere en cada parte (1 = normal)
export function segundosEntre(desde, hasta, ritmo = () => 1) {
  const TRAMOS = 80, tramo = (hasta - desde) / TRAMOS, truco = trucoActivo();
  let total = 0;
  for (let i = 0; i < TRAMOS; i++) { const p = desde + (i + 0.5) * tramo; total += tramo / (VUELTAS_POR_SEGUNDO * ritmoEn(p, truco, state.obstacle) * ritmo(p)); }
  return total;
}
// El ritmo sigue al que corresponde con un retardo corto, para que no haya tirones entre una fase y otra
const RETARDO = 0.07;
let actual = 0, ultimoP = -1;
function avanceDelCuadro(p, dt) {
  const meta = ritmoEn(p, trucoActivo(), state.obstacle) * calmaAlCaer(), corrido = Math.abs(p - ultimoP); // al dar la vuelta pasa de 1 a 0 y no cuenta como salto
  const salto = Math.min(corrido, Math.abs(corrido - 1)) > 0.0005;                          // el punto lo movió otro: la barra, o un truco nuevo
  actual = salto || !actual ? meta : actual + (meta - actual) * (1 - Math.exp(-dt / RETARDO));
  const paso = dt * VUELTAS_POR_SEGUNDO * state.speed * actual;
  ultimoP = p + paso;
  return paso;
}

/* La vuelta termina con la misma postura con que empieza, en otro punto del parque. La cámara cambia de lugar junto con él: cambia el
   fondo, pero él no salta en la pantalla. */
const _antes = new THREE.Vector3(), _corrido = new THREE.Vector3(), _avance = new THREE.Vector3(), _mueve = new THREE.Matrix4();
function seguirVuelta(otraVuelta, dt) {
  _corrido.subVectors(sceneFocus, _antes);
  if (!otraVuelta) { if (dt) _avance.copy(_corrido).divideScalar(dt); return; }
  _corrido.addScaledVector(_avance, -dt); // sin contar lo que avanzó rodando en este cuadro
  if (!state.camFixed) seguirParque(_mueve.makeTranslation(_corrido.x, _corrido.y, _corrido.z), 0);
}

// En Estudio: salta a otro momento de la vuelta y la cámara salta con él, para que no salga persiguiéndolo
export function irAlMomento(p) {
  _antes.copy(sceneFocus);
  state.progress = p;
  elScrubber.value = Math.round(p * 1000);
  deporte.dibujar(p);
  _corrido.subVectors(sceneFocus, _antes);
  if (!state.camFixed) seguirParque(_mueve.makeTranslation(_corrido.x, _corrido.y, _corrido.z), 0);
}

/* Avanza la escena dt segundos, sin dibujarla. segundos: la hora, para lo que se mueve solo (neones, parque).
   ritmo: menos de 1 si se graba en cámara lenta, para que las chispas y la lluvia también vayan lentas. */
export function pasoEscena(dt, segundos, ritmo = 1) {
  if (state.playing) {
    state.progress += avanceDelCuadro(state.progress, dt);
    const otraVuelta = state.progress > 1;
    if (otraVuelta) state.progress -= 1;
    if (otraVuelta) vueltaDelDuelo(); // en el modo SKATE, ahora le toca mostrarlo al otro rider
    _antes.copy(sceneFocus);
    const cambio = otraVuelta && sorpresaAlDarLaVuelta();
    elScrubber.value = Math.round(state.progress * 1000);
    deporte.dibujar(state.progress, dt * state.speed); // en cámara lenta el cuerpo también se mueve lento
    seguirVuelta(otraVuelta && !cambio, dt);
    pasoCine(); // después de seguir la vuelta: si corta, manda la toma nueva
  } else if (calmarVida(dt)) deporte.dibujar(state.progress); // recién pausado

  pasoRostro(dt * ritmo);
  updateSparks(dt * ritmo, roce.activo, roce.origen, roce.color);
  updateDust(dt * ritmo, segundos);
  animarParque(segundos);
  updateCameraFreeMove(dt);
  updateCamera(dt);
}

// En pausa se dibuja a 30 cuadros por segundo; al tocar algo se vuelve a la frecuencia completa
const EN_PAUSA = 1000 / 30, GRACIA = 1000;
let ultimo = performance.now(), ultimoToque = performance.now(), detenido = false;
const tocar = () => { ultimoToque = performance.now(); };

function animar(ahora) {
  requestAnimationFrame(animar);
  if (document.hidden || detenido) { ultimo = ahora; return; }
  const tocando = activeCamKeys.size > 0 || ahora - ultimoToque < GRACIA;
  if (!state.playing && !tocando && ahora - ultimo < EN_PAUSA - 2) return; // 2 ms por la variación del reloj de la pantalla
  const dt = Math.min(0.05, Math.max(0, (ahora - ultimo) / 1000));
  ultimo = ahora;
  pasoEscena(dt, ahora * 0.001);
  medirCuadro(dt, state.playing); // justo antes de dibujar: cambiar la nitidez borra el lienzo
  renderer.render(scene, camera);
}
// Mientras se graba un video la escena no avanza sola. Devuelve cómo seguir
export function detenerBucle() {
  detenido = true;
  return () => { ultimo = performance.now(); detenido = false; };
}
export function arrancarBucle() {
  document.addEventListener('visibilitychange', () => { ultimo = performance.now(); }); // al volver a la pestaña no hay saltos
  ['pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup', 'input', 'click', 'resize'].forEach(t => window.addEventListener(t, tocar, { capture: true, passive: true }));
  window.addEventListener('pointermove', e => { if (e.buttons) tocar(); }, { capture: true, passive: true });
  ultimo = performance.now();
  animar(ultimo);
}
