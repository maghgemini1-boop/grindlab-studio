// Truco anterior y siguiente
import { getTrickById, getTrickIds, todosLosIds, versionDisponible } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { updatePickerOpenState } from './selector.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

// Selector de trucos personalizado
function stepTrick(delta) {
  if (state.switchUpActive) { state.switchUpActive = false; fichaSU.clave = ''; fichaSU.filaActiva = -1; }
  // Parte del que está a la vista aunque lo hayas quitado de Soul (puede seguir en Topside)
  const ids = getTrickIds(), todos = todosLosIds();
  let idx = Math.max(0, todos.indexOf(state.activeTrickId));
  do idx = (idx + delta + todos.length) % todos.length; while (!ids.includes(todos[idx]));
  state.activeTrickId = todos[idx];
  const t = getTrickById(state.activeTrickId);
  if (!trickSupportsVariation(t) || !versionDisponible(t.id, state.variation)) state.variation = 'normal';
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
