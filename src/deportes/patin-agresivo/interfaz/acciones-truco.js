// Mover, borrar y restaurar trucos
import { saveCustomPoses } from '../estado/estado-patin.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { TRICKS } from '../datos/trucos.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { guardado, isCategoryConfigCustom, saveCustomTricksAndMeta, saveTrickLayout } from '../estado/guardado.js';
import { ensureFullTrickOrder, getTrickById, getTrickIds, isTrickOrderCustom } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { renderTrickPickerList } from './selector.js';
import { populateCopyPoseSelect } from './calibrador.js';
import { syncUI } from './sincronizar.js';
import { pruneSwitchUpQueue, refreshSwitchUpPanel } from './switchup-cola.js';
import { createBackup } from './respaldos.js';

export function updateTrickMetaFields(id, updates) {
  if (IS_READ_ONLY || !id || id === 'custom') return false;
  if (guardado.customTricks[id]) {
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

export function moveTrickStep(id, delta, filteredIds) {
  if (IS_READ_ONLY || !id) return false;
  const curIdx = filteredIds.indexOf(id);
  const targetIdx = curIdx + delta;
  if (curIdx === -1 || targetIdx < 0 || targetIdx >= filteredIds.length) return false;
  const neighborId = filteredIds[targetIdx];
  const full = ensureFullTrickOrder();
  const posA = full.indexOf(id);
  const posB = full.indexOf(neighborId);
  if (posA === -1 || posB === -1) return false;
  full[posA] = neighborId;
  full[posB] = id;
  guardado.trickOrder = full;
  saveTrickLayout();
  populateCopyPoseSelect();
  syncUI();
  return true;
}

export function moveTrickRelative(dragId, targetId, placeAfter) {
  if (IS_READ_ONLY || !dragId || !targetId || dragId === targetId) return false;
  const full = ensureFullTrickOrder();
  const fromIdx = full.indexOf(dragId);
  const toIdxOrig = full.indexOf(targetId);
  if (fromIdx === -1 || toIdxOrig === -1) return false;
  full.splice(fromIdx, 1);
  const toIdx = full.indexOf(targetId);
  full.splice(placeAfter ? toIdx + 1 : toIdx, 0, dragId);
  guardado.trickOrder = full;
  saveTrickLayout();
  populateCopyPoseSelect();
  syncUI();
  return true;
}

export function deleteTrickById(id) {
  if (IS_READ_ONLY || !id) return false;
  const visibleIds = getTrickIds();
  if (visibleIds.length <= 1) {
    showToast('Debe quedar al menos un truco visible', true);
    clearDeleteConfirm(true);
    return false;
  }
  const target = getTrickById(id);
  if (!target) return false;
  const wasCustom = Boolean(guardado.customTricks[id]);
  const removedName = target.name;
  const curIdx = visibleIds.indexOf(id);

  createBackup(`Antes de ${wasCustom ? 'eliminar' : 'quitar'} ${removedName}`);
  if (wasCustom) {
    delete guardado.customTricks[id];
    delete guardado.trickMeta[id];
    Object.keys(guardado.customPoses).forEach(k => { if (k.startsWith(id + ':')) delete guardado.customPoses[k]; });
    guardado.trickOrder = guardado.trickOrder.filter(x => x !== id);
    saveCustomTricksAndMeta();
    saveCustomPoses();
  } else if (TRICKS[id]) {
    if (!guardado.hiddenTricks.includes(id)) guardado.hiddenTricks.push(id);
  } else {
    return false;
  }
  saveTrickLayout();
  clearDeleteConfirm(false);

  if (state.pickerEditingKey && state.pickerEditingKey.startsWith(id + ':')) {
    state.pickerEditingKey = null;
  }
  if (state.activeTrickId === id) {
    const remaining = getTrickIds();
    const fallbackIdx = Math.min(Math.max(0, curIdx), remaining.length - 1);
    state.activeTrickId = remaining[fallbackIdx];
    const nextTrick = getTrickById(state.activeTrickId);
    if (!trickSupportsVariation(nextTrick)) state.variation = 'normal';
    loadPoseForCurrentTrick();
  }

  pruneSwitchUpQueue();
  if (state.sheet === 'switchup') refreshSwitchUpPanel();
  populateCopyPoseSelect();
  syncUI();
  showToast(wasCustom ? `"${removedName}" eliminado` : `"${removedName}" quitado del menú`);
  return true;
}

export function requestOrConfirmDelete(id) {
  if (IS_READ_ONLY || !id) return;
  if (getTrickIds().length <= 1) {
    showToast('Debe quedar al menos un truco visible', true);
    return;
  }
  if (state.pickerConfirmDeleteId === id) {
    deleteTrickById(id);
    return;
  }
  state.pickerConfirmDeleteId = id;
  clearTimeout(editorLista.confirmDeleteTimer);
  editorLista.confirmDeleteTimer = setTimeout(() => {
    state.pickerConfirmDeleteId = null;
    if (state.pickerOpen) renderTrickPickerList();
  }, 4000);
  renderTrickPickerList();
}

export function restoreHiddenTricks() {
  if (IS_READ_ONLY || guardado.hiddenTricks.length === 0) return;
  const count = guardado.hiddenTricks.length;
  guardado.hiddenTricks = [];
  saveTrickLayout();
  populateCopyPoseSelect();
  syncUI();
  showToast(`${count} truco${count === 1 ? '' : 's'} restaurado${count === 1 ? '' : 's'}`);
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
    const n = guardado.hiddenTricks.filter(id => Boolean(TRICKS[id])).length;
    btnRestore.classList.toggle('hidden', n === 0);
    btnRestore.textContent = `Restaurar (${n})`;
  }
}
