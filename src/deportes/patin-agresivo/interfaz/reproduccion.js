// Reproducir, línea de tiempo y velocidad
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { state } from '../../../comun/estado/estado.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { syncCameraModeUI } from '../../../comun/camara/camara.js';
import { elScrubber } from './elementos.js';
import { syncExitSpinControls, syncSpeedSliders, updatePlayUI } from './calibrador.js';

// El botón pasa por estas, siempre más lento, y vuelve a 1x. En Estudio, además, 2x; ahí la barra permite las del medio
const VELOCIDADES = IS_READ_ONLY ? [1, 0.5, 0.25] : [1, 0.5, 0.25, 2];

export function conectarReproduccion() {
  document.getElementById('btn-play-pause').addEventListener('click', () => {
    if (state.studyPose) { state.studyPose = false; state.playing = true; }
    else state.playing = !state.playing;
    updatePlayUI();
  });
  elScrubber.addEventListener('input', e => {
    state.studyPose = false; state.playing = false;
    state.progress = parseInt(e.target.value, 10) / 1000;
    updatePlayUI();
    updateSceneForProgress(state.progress);
  });
  const velocidad = document.getElementById('sl-velocidad'), numero = document.getElementById('btn-velocidad');
  const ponerVelocidad = v => {
    state.speed = v;
    velocidad.value = v;
    numero.textContent = `${v}x`;
    numero.setAttribute('aria-label', `Velocidad ${v}x`);
    numero.classList.toggle('cambiada', v !== 1);
    velocidad.setAttribute('aria-valuetext', `${v}x`);
  };
  velocidad.addEventListener('input', () => ponerVelocidad(parseFloat(velocidad.value)));
  numero.addEventListener('click', () => ponerVelocidad(VELOCIDADES[(VELOCIDADES.indexOf(state.speed) + 1) % VELOCIDADES.length]));
  // Suelta el foco al terminar, para que las flechas vuelvan a mover la cámara
  [velocidad, elScrubber].forEach(b => b.addEventListener('pointerup', () => b.blur()));
  syncCameraModeUI();

  // Giro de salida y velocidades por tramo
  document.getElementById('btn-exit-spin-dir').addEventListener('click', () => {
    state.exitSpinDir *= -1;
    syncExitSpinControls();
    updateSceneForProgress(state.progress);
  });
  ['approach', 'grind'].forEach(k => {
    const sl = document.getElementById('sl-speed-' + k);
    sl.addEventListener('input', () => { state[k + 'Speed'] = parseFloat(sl.value); syncSpeedSliders(); });
    sl.addEventListener('dblclick', () => { state[k + 'Speed'] = 1; syncSpeedSliders(); });
  });
  document.getElementById('btn-reset-speeds').addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    state.approachSpeed = 1; state.grindSpeed = 1;
    syncSpeedSliders();
  });
}
