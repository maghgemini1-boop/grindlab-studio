// Reproducir, línea de tiempo y velocidad
import { deporte } from '../../../comun/base/deporte.js';
import { syncCameraModeUI } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { elScrubber } from './ficha.js';
import { despertar } from './mirando.js';

const $ = id => document.getElementById(id);
// El número también se toca: 1x, 0.5x, 0.25x y de vuelta. Desde cualquier otra, a 1x
const queSigue = v => ({ 1: 0.5, 0.5: 0.25 }[v] || 1);
export function pintarReproduccion() {
  $('svg-icon-pause').classList.toggle('hidden', !state.playing);
  $('svg-icon-play').classList.toggle('hidden', state.playing);
  $('label-play-pause').textContent = state.playing ? 'Pausar' : 'Reproducir';
  document.body.classList.toggle('en-pausa', !state.playing);
  if (!state.playing) despertar(); // en pausa los controles se quedan
}
export function ponerVelocidad(v) {
  const velocidad = $('sl-velocidad'), numero = $('btn-velocidad');
  state.speed = v;
  velocidad.value = v;
  numero.textContent = `${v}x`;
  numero.setAttribute('aria-label', `Velocidad ${v}x. Toca para pasar a ${queSigue(v)}x`);
  numero.classList.toggle('cambiada', v !== 1);
  velocidad.setAttribute('aria-valuetext', `${v}x`);
}
export function conectarReproduccion() {
  $('btn-play-pause').addEventListener('click', () => { state.playing = !state.playing; pintarReproduccion(); });
  elScrubber.addEventListener('input', () => {
    state.playing = false;
    state.progress = Number(elScrubber.value) / 1000;
    pintarReproduccion();
    deporte.dibujar(state.progress);
  });
  const velocidad = $('sl-velocidad'), numero = $('btn-velocidad');
  velocidad.addEventListener('input', () => ponerVelocidad(parseFloat(velocidad.value)));
  numero.title = 'Cámara lenta: 1x, 0.5x o 0.25x';
  numero.addEventListener('click', () => ponerVelocidad(queSigue(state.speed)));
  ponerVelocidad(state.speed);
  [velocidad, elScrubber].forEach(b => b.addEventListener('pointerup', () => b.blur())); // así las flechas vuelven a mover la cámara
  syncCameraModeUI();
}
