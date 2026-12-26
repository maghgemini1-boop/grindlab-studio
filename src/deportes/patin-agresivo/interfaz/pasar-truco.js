// Truco anterior y siguiente
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { getTrickById, getTrickIds, sePuedeElegir, todosLosIds, versionDisponible } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { vecinoFiltrado } from '../estado/tipos.js';
import { updatePickerOpenState } from './selector.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

// Selector de trucos personalizado
function stepTrick(delta) {
  const enCombo = state.switchUpActive;
  if (enCombo) { state.switchUpActive = false; fichaSU.clave = ''; fichaSU.filaActiva = -1; }
  const vecino = vecinoFiltrado(delta); // con un filtro puesto en la lista, se pasa solo por esos
  if (vecino && !enCombo && vecino.t.id === state.activeTrickId && vecino.variacion === state.variation) showToast('Es el único truco con ese filtro');
  if (vecino) Object.assign(state, { activeTrickId: vecino.t.id, variation: vecino.variacion });
  else {
    // Parte del que está a la vista aunque lo hayas quitado de Soul (puede seguir en Topside)
    const ids = getTrickIds(), todos = todosLosIds();
    let idx = Math.max(0, todos.indexOf(state.activeTrickId));
    do idx = (idx + delta + todos.length) % todos.length; while (!ids.includes(todos[idx]));
    state.activeTrickId = todos[idx];
    const t = getTrickById(state.activeTrickId);
    // Sigue en Topside o Negative si ese truco también está ahí. Al público, solo las versiones que muestra la lista
    const sigue = trickSupportsVariation(t) && (IS_READ_ONLY ? sePuedeElegir : versionDisponible)(t.id, state.variation);
    if (!sigue) state.variation = 'normal';
  }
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
