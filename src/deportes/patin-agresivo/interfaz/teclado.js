// Atajos de teclado
import { state } from '../../../comun/estado/estado.js';
import { activeCamKeys, applyCameraPreset, resetCameraPan, setCameraFixed } from '../../../comun/camara/camara.js';
import { activePointers, gesto } from '../../../comun/camara/gestos.js';
import { clearDeleteConfirm } from './acciones-truco.js';
import { cancelCategoryRename } from './categorias.js';
import { renderTrickPickerList, updatePickerOpenState } from './selector.js';
import { controlesOcultos, mostrarControles, setSheet } from './paneles.js';
import { siguienteParque } from '../../../comun/interfaz/selector-parque.js';
import { pararFreeRide } from './free-ride.js';
import { pararDescanso } from './descanso.js';
import { elTrickModal } from './modal-truco.js';
import { elImportModal } from './importar.js';

export function isAnyModalOpen() {
  return Boolean(
    (elTrickModal && !elTrickModal.classList.contains('hidden')) ||
    (elImportModal && !elImportModal.classList.contains('hidden'))
  );
}

export function conectarTeclado() {
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const trickModalEl = document.getElementById('trick-modal');
    const importModalEl = document.getElementById('import-modal');
    if (trickModalEl && !trickModalEl.classList.contains('hidden')) { trickModalEl.classList.add('hidden'); return; }
    if (importModalEl && !importModalEl.classList.contains('hidden')) { importModalEl.classList.add('hidden'); return; }
    if (state.pickerConfirmDeleteId) { clearDeleteConfirm(true); return; }
    if (state.pickerEditingKey) { state.pickerEditingKey = null; renderTrickPickerList(); return; }
    if (state.pickerCatEditingId) { cancelCategoryRename(); return; }
    if (state.pickerOpen) { state.pickerOpen = false; updatePickerOpenState(); return; }
    if (state.sheet) { setSheet(state.sheet); return; }
    if (controlesOcultos()) { mostrarControles(true); return; }
    pararDescanso();
    pararFreeRide();
  });

  // Atajos de teclado + movimiento libre de cámara (WASD / Flechas / Q-E / R)
  window.addEventListener('keydown', e => {
    if (isAnyModalOpen()) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'pageup', 'pagedown'].includes(k)) {
      if (k.startsWith('arrow') || k.startsWith('page')) e.preventDefault();
      activeCamKeys.add(k);
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); document.getElementById('btn-play-pause').click(); }
    else if (k === 'm') document.getElementById('btn-sheet-studio').click();
    else if (k === 'v') document.getElementById('btn-sheet-avatar').click();
    else if (k === 'u') document.getElementById('btn-sheet-switchup').click();
    else if (k === 'f') document.getElementById('btn-free-ride').click();
    else if (k === 'b') document.getElementById('btn-descanso').click();
    else if (k === 'p') siguienteParque();
    else if (k === 'h') mostrarControles(controlesOcultos());
    else if (k === 'r') resetCameraPan(true);
    else if (k === 'c') setCameraFixed(!state.camFixed);
    else if (e.key === '1') applyCameraPreset('34');
    else if (e.key === '2') applyCameraPreset('feet');
    else if (e.key === '3') applyCameraPreset('front');
    else if (e.key === '4') applyCameraPreset('top');
    else if (e.key === '5') applyCameraPreset('ciudad');
  });
  window.addEventListener('keyup', e => {
    activeCamKeys.delete(e.key.toLowerCase());
  });

  window.addEventListener('blur', () => {
    activeCamKeys.clear();
   
    activePointers.clear();
    state.switchUpDragCutIdx = null;
    gesto.pinchDist = 0;
  });
}
