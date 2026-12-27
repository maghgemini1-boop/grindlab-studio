// Atajos de teclado
import { hayNovedad } from '../../../comun/base/novedades.js';
import { state } from '../../../comun/estado/estado.js';
import { activeCamKeys, resetCameraPan } from '../../../comun/camara/camara.js';
import { activePointers, gesto } from '../../../comun/camara/gestos.js';
import { clearDeleteConfirm } from './acciones-truco.js';
import { cancelCategoryRename } from './categorias.js';
import { renderTrickPickerList, updatePickerOpenState } from './selector.js';
import { cineSuelto, dejarQuieta } from './cine.js';
import { alternarQuieta, ponerToma } from './hoja-camara.js';
import { controlesOcultos, mostrarControles, setSheet } from './paneles.js';
import { siguienteParque } from '../../../comun/interfaz/selector-parque.js';
import { pararFreeRide } from './free-ride.js';
import { pararDescanso } from './descanso.js';
import { elTrickModal } from './modal-truco.js';
import { elImportModal } from './importar.js';

export function isAnyModalOpen() {
  return Boolean(
    (elTrickModal && !elTrickModal.classList.contains('hidden')) ||
    (elImportModal && !elImportModal.classList.contains('hidden')) ||
    document.getElementById('grabadora').open
  );
}

const TOMAS = { 1: '34', 2: 'feet', 3: 'front', 4: 'top', 5: 'ciudad', 6: 'cine', ...(hayNovedad('dron') ? { 7: 'dron' } : {}) };
export function conectarTeclado() {
  // Un botón tocado con mouse o dedo suelta el foco: así Espacio y las flechas vuelven a la escena
  document.addEventListener('click', e => { const b = e.detail > 0 && e.target.closest && e.target.closest('button'); if (b) b.blur(); });

  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || document.getElementById('grabadora').open) return; // el diálogo del video se ocupa solo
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
    if (state.sheet === 'avatar' && !['v', 'm', 'u', 'f', 'b', 'p'].includes(k)) return; // en el vestidor la escena está quieta
    if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'pageup', 'pagedown'].includes(k)) {
      if (k.startsWith('arrow') || k.startsWith('page')) e.preventDefault();
      activeCamKeys.add(k);
      cineSuelto();
      return;
    }
    if (e.code === 'Space') {
      if (e.target.closest && e.target.closest('button, a, summary, label')) return; // ahí Espacio es para ese botón
      e.preventDefault();
      document.getElementById('btn-play-pause').click();
    }
    else if (k === 'm') document.getElementById('btn-sheet-studio').click();
    else if (k === 'v') document.getElementById('btn-sheet-avatar').click();
    else if (k === 'u') { if (state.sheet === 'switchup') setSheet('switchup'); else document.getElementById('btn-sheet-switchup').click(); }
    else if (k === 'f') document.getElementById('btn-free-ride').click();
    else if (k === 'g') document.getElementById('btn-grabar').click();
    else if (k === 't') document.getElementById('btn-al-terminar').click();
    else if (k === 'b') document.getElementById('btn-descanso').click();
    else if (k === 'p') siguienteParque();
    else if (k === 'h') mostrarControles(controlesOcultos());
    else if (k === 'r') { if (state.camFixed) dejarQuieta(); else resetCameraPan(); }
    else if (k === 'c') alternarQuieta();
    else if (TOMAS[e.key]) ponerToma(TOMAS[e.key]);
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
