// Truco anterior y siguiente
import { getTrickById, getTrickIds } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { updatePickerOpenState } from './selector.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

// Selector de trucos personalizado
function stepTrick(delta) {
  if (state.switchUpActive) { state.switchUpActive = false; fichaSU.clave = ''; fichaSU.filaActiva = -1; }
  const ids = getTrickIds();
  let idx = ids.indexOf(state.activeTrickId);
  if (idx === -1) idx = 0;
  idx = (idx + delta + ids.length) % ids.length;
  state.activeTrickId = ids[idx];
  const t = getTrickById(state.activeTrickId);
  if (!trickSupportsVariation(t)) state.variation = 'normal';
  loadPoseForCurrentTrick();
  syncUI();
}

export function conectarPasarTruco() {
  document.getElementById('btn-step-prev').addEventListener('click', () => stepTrick(-1));
  document.getElementById('btn-step-next').addEventListener('click', () => stepTrick(1));
  document.getElementById('btn-open-trick-picker').addEventListener('click', () => {
    state.pickerOpen = !state.pickerOpen;
    updatePickerOpenState();
  });
}
