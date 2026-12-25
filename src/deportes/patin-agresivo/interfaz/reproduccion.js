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
  document.querySelectorAll('.speed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.speed = parseFloat(btn.dataset.speed);
      document.querySelectorAll('.speed-btn').forEach(b => {
        const act = parseFloat(b.dataset.speed) === state.speed;
        b.className = 'speed-btn h-7 px-2 rounded-md text-[10.5px] transition ' +
          (act ? 'font-bold bg-white/15 text-white' : 'font-medium text-slate-400 hover:text-white');
      });
    });
  });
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
