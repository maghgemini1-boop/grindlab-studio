// Mover, borrar y restaurar trucos
import { saveCustomPoses } from '../estado/estado-patin.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { TRICKS } from '../datos/trucos.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { getCategoryLabel, guardado, isCategoryConfigCustom, saveCustomTricksAndMeta, saveTrickLayout } from '../estado/guardado.js';
import {
  esCategoriaDeVersion, esVersion, getTrickById, getTrickIds, getTrickVersion, guardarOrden, idsEnOrden, isTrickOrderCustom,
  quitadosDe, quitarVersion, restaurarDe, versionDisponible
} from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { collectTricksFor, renderTrickPickerList } from './selector.js';
import { populateCopyPoseSelect } from './calibrador.js';
import { syncUI } from './sincronizar.js';
import { pruneSwitchUpQueue, refreshSwitchUpPanel } from './switchup-cola.js';
import { createBackup } from './respaldos.js';

// Lo que se le cambia a una versión Topside o Negative queda solo en ella; el grupo es del truco original
function cambiarVersion(id, variacion, updates) {
  const original = getTrickById(id), clave = `${id}:${variacion}`, ficha = { ...guardado.trickMeta[clave] };
  ['name', 'difficulty', 'note', 'description'].forEach(k => {
    if (updates[k] === undefined) return;
    if (updates[k] === original[k]) delete ficha[k]; // igual al original: lo vuelve a seguir
    else ficha[k] = updates[k];
  });
  if (Object.keys(ficha).length) guardado.trickMeta[clave] = ficha;
  else delete guardado.trickMeta[clave];
}
export function updateTrickMetaFields(id, updates, variacion = 'normal') {
  if (IS_READ_ONLY || !id || id === 'custom') return false;
  if (esVersion(getTrickById(id), variacion)) {
    cambiarVersion(id, variacion, updates);
  } else if (guardado.customTricks[id]) {
    if (updates.name !== undefined) guardado.customTricks[id].name = updates.name;
    if (updates.family !== undefined) guardado.customTricks[id].family = updates.family;
    if (updates.difficulty !== undefined) guardado.customTricks[id].difficulty = updates.difficulty;
    if (updates.note !== undefined) guardado.customTricks[id].note = updates.note;
    if (updates.description !== undefined) guardado.customTricks[id].description = updates.description;
  } else if (TRICKS[id]) {
    const prev = guardado.trickMeta[id] || {};
    guardado.trickMeta[id] = { ...prev, ...updates };
  } else {
    return false;
  }
  if (id === state.activeTrickId && updates.family !== undefined) {
    if (!trickSupportsVariation(getTrickById(id))) state.variation = 'normal';
  }
  saveCustomTricksAndMeta();
  populateCopyPoseSelect();
  return true;
}
export const editorLista = {
  confirmDeleteTimer: null,
  focusNameOnce: false,
  scrollRowOnce: false
};

export function clearDeleteConfirm(reRender = false) {
  clearTimeout(editorLista.confirmDeleteTimer);
  editorLista.confirmDeleteTimer = null;
  if (state.pickerConfirmDeleteId !== null) {
    state.pickerConfirmDeleteId = null;
    if (reRender && state.pickerOpen) renderTrickPickerList();
  }
}

function ponerOrden(categoria, ids) {
  guardarOrden(categoria, ids);
  saveTrickLayout();
  populateCopyPoseSelect();
  syncUI();
  return true;
}
// En Topside y Negative el orden es propio: no mueve los trucos de Soul
export function moveTrickStep(id, delta, filteredIds) {
  if (IS_READ_ONLY || !id) return false;
  const curIdx = filteredIds.indexOf(id), vecino = filteredIds[curIdx + delta];
  if (curIdx === -1 || !vecino) return false;
  const categoria = state.pickerFilter, ids = idsEnOrden(categoria), a = ids.indexOf(id), b = ids.indexOf(vecino);
  if (a === -1 || b === -1) return false;
  ids[a] = vecino;
  ids[b] = id;
  return ponerOrden(categoria, ids);
}

export function moveTrickRelative(dragId, targetId, placeAfter) {
  if (IS_READ_ONLY || !dragId || !targetId || dragId === targetId) return false;
  const categoria = state.pickerFilter, todos = idsEnOrden(categoria), ids = todos.filter(id => id !== dragId), a = ids.indexOf(targetId);
  if (a === -1 || ids.length === todos.length) return false;
  ids.splice(placeAfter ? a + 1 : a, 0, dragId);
  return ponerOrden(categoria, ids);
}

// ¿En qué otras categorías sigue ese truco?
const sigueEn = (id, menos) => ['normal', 'topside', 'negative'].filter(v => v !== menos && versionDisponible(id, v)).map(v => getCategoryLabel(v === 'normal' ? 'soul' : v));
// Un truco de Soul se quita solo de esa categoría y se puede restaurar; los demás creados por ti se eliminan de verdad
export const seElimina = t => t.isCustom && t.family !== 'soul';
export function deleteTrickById(id, variacion = 'normal') {
  if (IS_READ_ONLY || !id) return false;
  const base = getTrickById(id);
  if (!base) return false;
  const version = esVersion(base, variacion), target = getTrickVersion(id, variacion);
  if (!version) variacion = 'normal';
  const visibleIds = getTrickIds();
  if (!version && visibleIds.length <= 1) {
    showToast('Debe quedar al menos un truco visible', true);
    clearDeleteConfirm(true);
    return false;
  }
  const deVerdad = seElimina(base), nombre = target.name, categoria = version ? variacion : base.family;
  const enPantalla = state.activeTrickId === id && (base.family !== 'soul' || state.variation === variacion);
  const lugar = Math.max(0, collectTricksFor(categoria, 'all').findIndex(it => it.t.id === id));

  createBackup(`Antes de ${deVerdad ? 'eliminar' : 'quitar'} ${nombre}${base.family === 'soul' ? ` de ${getCategoryLabel(categoria)}` : ''}`);
  if (deVerdad) {
    const suyo = k => k === id || k.startsWith(id + ':');
    delete guardado.customTricks[id];
    [guardado.trickMeta, guardado.customPoses].forEach(donde => Object.keys(donde).filter(suyo).forEach(k => delete donde[k]));
    guardado.trickOrder = guardado.trickOrder.filter(k => !suyo(k));
    guardado.hiddenTricks = guardado.hiddenTricks.filter(k => !suyo(k));
    saveCustomTricksAndMeta();
    saveCustomPoses();
  } else quitarVersion(id, variacion);
  saveTrickLayout();
  clearDeleteConfirm(false);

  if (state.pickerEditingKey === `${id}:${variacion}`) state.pickerEditingKey = null;
  if (enPantalla) {
    // Queda a la vista el que ocupa su lugar en la misma categoría
    const quedan = collectTricksFor(categoria, 'all'), otro = quedan[Math.min(lugar, quedan.length - 1)];
    state.activeTrickId = otro ? otro.t.id : getTrickIds()[0];
    state.variation = otro && trickSupportsVariation(getTrickById(otro.t.id)) ? otro.targetVar : 'normal';
    loadPoseForCurrentTrick();
  }

  pruneSwitchUpQueue();
  if (state.sheet === 'switchup') refreshSwitchUpPanel();
  populateCopyPoseSelect();
  syncUI();
  const quedaEn = base.family === 'soul' ? sigueEn(id, variacion) : [];
  if (deVerdad) showToast(`"${nombre}" eliminado`);
  else if (base.family !== 'soul') showToast(`"${nombre}" quitado del menú`);
  else showToast(`"${nombre}" quitado de ${getCategoryLabel(categoria)}${quedaEn.length ? `. Sigue en ${quedaEn.join(' y ')}` : ''}`);
  return true;
}

export function requestOrConfirmDelete(id, variacion = 'normal') {
  if (IS_READ_ONLY || !id) return;
  const clave = `${id}:${variacion}`;
  if (variacion === 'normal' && getTrickIds().length <= 1) {
    showToast('Debe quedar al menos un truco visible', true);
    return;
  }
  if (state.pickerConfirmDeleteId === clave) {
    deleteTrickById(id, variacion);
    return;
  }
  state.pickerConfirmDeleteId = clave;
  clearTimeout(editorLista.confirmDeleteTimer);
  editorLista.confirmDeleteTimer = setTimeout(() => {
    state.pickerConfirmDeleteId = null;
    if (state.pickerOpen) renderTrickPickerList();
  }, 4000);
  renderTrickPickerList();
}

export function restoreHiddenTricks() {
  if (IS_READ_ONLY) return;
  const categoria = state.pickerFilter, count = restaurarDe(categoria);
  if (!count) return;
  saveTrickLayout();
  populateCopyPoseSelect();
  syncUI();
  showToast(`${count} truco${count === 1 ? '' : 's'} restaurado${count === 1 ? '' : 's'}${categoria === 'all' ? '' : ` en ${getCategoryLabel(categoria)}`}`);
}

export function resetTrickOrder() {
  if (IS_READ_ONLY) return;
  createBackup('Antes de restablecer el orden');
  guardado.trickOrder = [];
  saveTrickLayout();
  populateCopyPoseSelect();
  syncUI();
  showToast('Orden restablecido');
}

export function syncPickerFooter() {
  const footer = document.getElementById('trick-picker-footer');
  if (!footer) return;
  if (IS_READ_ONLY) {
    footer.classList.add('hidden');
    return;
  }
  footer.classList.remove('hidden');
  const btnCats = document.getElementById('btn-reset-categories');
  const btnOrder = document.getElementById('btn-reset-trick-order');
  const btnRestore = document.getElementById('btn-restore-hidden-tricks');
  if (btnCats) btnCats.classList.toggle('hidden', !isCategoryConfigCustom());
  if (btnOrder) btnOrder.classList.toggle('hidden', !isTrickOrderCustom());
  if (btnRestore) {
    const n = new Set(quitadosDe(state.pickerFilter).map(q => q.id)).size;
    btnRestore.title = esCategoriaDeVersion(state.pickerFilter) || state.pickerFilter === 'soul' ? `Trae de vuelta lo que quitaste de ${getCategoryLabel(state.pickerFilter)}` : 'Trae de vuelta los trucos que quitaste';
    btnRestore.classList.toggle('hidden', n === 0);
    btnRestore.textContent = `Restaurar (${n})`;
  }
}
