// Reproducir, velocidad y modo de cámara
import { state } from '../../../comun/estado/estado.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { resetCameraPan, setCameraFixed, syncCameraModeUI } from '../../../comun/camara/camara.js';
import { elScrubber } from './elementos.js';
import { syncExitSpinControls, syncSpeedSliders, updatePlayUI } from './calibrador.js';



export function conectarReproduccion() {
  // Dock de reproducción y cámara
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
  // Velocidad: de 0.25x a 2x; el número vuelve a 1x
  const velocidad = document.getElementById('sl-velocidad'), numero = document.getElementById('btn-velocidad');
  const ponerVelocidad = v => {
    state.speed = v;
    velocidad.value = v;
    numero.textContent = `${v}x`;
    velocidad.setAttribute('aria-valuetext', `${v}x`);
  };
  velocidad.addEventListener('input', () => ponerVelocidad(parseFloat(velocidad.value)));
  numero.addEventListener('click', () => { ponerVelocidad(1); numero.blur(); });
  // Suelta el foco al terminar, para que las flechas vuelvan a mover la cámara
  velocidad.addEventListener('pointerup', () => velocidad.blur());
  document.querySelectorAll('.cam-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const fixed = btn.dataset.camMode === 'fixed';
      if (!fixed && !state.camFixed) resetCameraPan(true); // ya seguía: recentra
      else setCameraFixed(fixed);
    });
  });
  syncCameraModeUI();

  // Giro de salida y velocidades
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
