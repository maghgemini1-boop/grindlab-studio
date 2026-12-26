// Ventana para crear y editar trucos
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { getCategoryLabel, guardado, saveCustomTricksAndMeta, saveTrickLayout } from '../estado/guardado.js';
import {
  clonePose, ensureFullTrickOrder, esVersion, getTrickIds, getTrickVersion, inferFeetMetaFromPose
} from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { commitCurrentPoseToStorage, trickSupportsVariation } from '../estado/pose-activa.js';
import { activeCamKeys } from '../../../comun/camara/camara.js';
import { deleteTrickById, seElimina, updateTrickMetaFields } from './acciones-truco.js';
import { populateTrickFamilySelect } from './categorias.js';
import { populateCopyPoseSelect } from './calibrador.js';
import { syncUI } from './sincronizar.js';

// Modal Crear / Editar Truco
export const elTrickModal = document.getElementById('trick-modal');
const elTrickNameInput = document.getElementById('trick-name-input');
const elTrickFamilySelect = document.getElementById('trick-family-select');
const elTrickFamilyWrap = document.getElementById('trick-family-wrap');
const elTrickDiffSelect = document.getElementById('trick-difficulty-select');
const elTrickNoteInput = document.getElementById('trick-note-input');
const elTrickDescInput = document.getElementById('trick-desc-input');
const elBtnDeleteCustom = document.getElementById('btn-delete-custom-trick');
let trickModalMode = 'create';

export function openTrickModal(mode) {
  if (IS_READ_ONLY) return;
  trickModalMode = mode;
  const t = getTrickVersion(state.activeTrickId, state.variation), version = esVersion(t, state.variation);
  populateTrickFamilySelect();
  if (mode === 'create') {
    document.getElementById('trick-modal-title').textContent = 'Nuevo truco personalizado';
    elTrickNameInput.value = '';
    elTrickFamilyWrap.classList.remove('hidden');
    elTrickFamilySelect.value = 'custom';
    elTrickDiffSelect.value = 'intermedio';
    elTrickNoteInput.value = '';
    elTrickDescInput.value = '';
    elBtnDeleteCustom.classList.add('hidden');
  } else {
    document.getElementById('trick-modal-title').textContent = version ? `Editar solo esta versión ${getCategoryLabel(state.variation)}` : 'Editar nombre, familia, dificultad y notas';
    elTrickNameInput.value = t ? t.name : '';
    elTrickFamilyWrap.classList.toggle('hidden', version); // el grupo es del truco original
    if (t) elTrickFamilySelect.value = t.family || 'custom';
    elTrickDiffSelect.value = (t && t.difficulty) ? t.difficulty : 'intermedio';
    elTrickNoteInput.value = t ? (t.note || '') : '';
    elTrickDescInput.value = t ? (t.description || '') : '';
    const canDeleteInModal = Boolean(t && (version || getTrickIds().length > 1));
    elBtnDeleteCustom.classList.toggle('hidden', !canDeleteInModal);
    const delLabelSpan = elBtnDeleteCustom.querySelector('span');
    if (delLabelSpan) delLabelSpan.textContent = t && seElimina(t) ? 'Eliminar' : t && t.family === 'soul' ? `Quitar de ${getCategoryLabel(version ? state.variation : 'soul')}` : 'Quitar del menú';
  }
  activeCamKeys.clear();
  elTrickModal.classList.remove('hidden');
  elTrickNameInput.focus();
}
function closeTrickModal() { elTrickModal.classList.add('hidden'); }

export function conectarModalTruco() {
  document.getElementById('btn-new-custom-trick').addEventListener('click', () => openTrickModal('create'));
  document.getElementById('btn-edit-trick-info').addEventListener('click', () => openTrickModal(state.activeTrickId === 'custom' ? 'create' : 'edit'));
  document.getElementById('btn-close-trick-modal').addEventListener('click', closeTrickModal);
  document.getElementById('btn-cancel-trick-modal').addEventListener('click', closeTrickModal);

  document.getElementById('btn-save-trick-modal').addEventListener('click', () => {
    const name = elTrickNameInput.value.trim();
    if (!name) { showToast('Escribe un nombre para el truco', true); return; }
    const note = elTrickNoteInput.value.trim();
    const description = elTrickDescInput.value.trim();
    const family = elTrickFamilySelect.value;
    const difficulty = elTrickDiffSelect.value;

    if (trickModalMode === 'create') {
      const slug = 'custom_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' + Date.now().toString(36).slice(-4);
      guardado.customTricks[slug] = {
        id: slug, name, family, difficulty, facing: 'forward', note, description,
        ...inferFeetMetaFromPose(state.activePose),
        pose: clonePose(state.activePose)
      };
      const fullOrder = ensureFullTrickOrder();
      if (!fullOrder.includes(slug)) fullOrder.push(slug);
      guardado.trickOrder = fullOrder;
      saveCustomTricksAndMeta();
      saveTrickLayout();
      state.activeTrickId = slug;
      if (!trickSupportsVariation({ family })) state.variation = 'normal';
      commitCurrentPoseToStorage();
      populateCopyPoseSelect();
      closeTrickModal();
      syncUI();
      showToast(`Truco "${name}" creado`);
    } else {
      const id = state.activeTrickId;
      updateTrickMetaFields(id, { name, family, difficulty, note, description }, state.variation);
      closeTrickModal();
      syncUI();
      showToast(`"${name}" actualizado`);
    }
  });

  elBtnDeleteCustom.addEventListener('click', () => {
    const id = state.activeTrickId;
    if (deleteTrickById(id, state.variation)) closeTrickModal();
  });
}
