// Categorías: filtrar, renombrar y ordenar
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { cloneDefaultCategoryConfig, DEFAULT_CATEGORY_LABELS, VALID_CATEGORY_SET } from '../datos/constantes.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import {
  getCategoryLabel, getCategoryOrder, getModalFamilyLabel, guardado, isCategoryConfigCustom,
  saveCategoryConfig
} from '../estado/guardado.js';
import { state } from '../../../comun/estado/estado.js';
import { renderTrickPickerList } from './selector.js';
import { syncFamFilterButtons } from './posturas.js';
import { syncUI } from './sincronizar.js';
import { refreshSwitchUpPanel, renderSwitchUpPickerList, syncSwitchUpCategoryButtons } from './switchup-cola.js';
import { createBackup } from './respaldos.js';

export function populateTrickFamilySelect() {
  const sel = document.getElementById('trick-family-select');
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = '';
  getCategoryOrder().filter(id => id !== 'all').forEach(id => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = getModalFamilyLabel(id);
    sel.appendChild(opt);
  });
  if (prev && VALID_CATEGORY_SET.has(prev) && prev !== 'all') sel.value = prev;
}

function syncCategoryResetBtn() {
  ['btn-reset-categories', 'btn-su-reset-categories'].forEach(id => {
    document.getElementById(id).classList.toggle('hidden', IS_READ_ONLY || !isCategoryConfigCustom());
  });
}

let catSuppressClickUntil = 0;

function moveCategoryRelative(dragId, targetId, placeAfter) {
  if (IS_READ_ONLY || !dragId || !targetId || dragId === targetId) return false;
  if (!VALID_CATEGORY_SET.has(dragId) || !VALID_CATEGORY_SET.has(targetId)) return false;
  const order = [...getCategoryOrder()];
  const fromIdx = order.indexOf(dragId);
  const toOrig = order.indexOf(targetId);
  if (fromIdx === -1 || toOrig === -1) return false;
  order.splice(fromIdx, 1);
  const toIdx = order.indexOf(targetId);
  order.splice(placeAfter ? toIdx + 1 : toIdx, 0, dragId);
  guardado.categoryConfig.order = order;
  saveCategoryConfig();
  renderCategoryFilterButtons();
  populateTrickFamilySelect();
  syncCategoryResetBtn();
  if (state.pickerOpen) renderTrickPickerList();
  return true;
}

export function resetCategoriesToDefault() {
  if (IS_READ_ONLY) return;
  state.pickerCatEditingId = null;
  createBackup('Antes de restablecer categorías');
  guardado.categoryConfig = cloneDefaultCategoryConfig();
  saveCategoryConfig();
  renderCategoryFilterButtons();
  populateTrickFamilySelect();
  syncUI();
  showToast('Categorías restablecidas');
}

function commitCategoryRename(catId, rawVal, notify = false) {
  if (!VALID_CATEGORY_SET.has(catId)) return;
  const prev = getCategoryLabel(catId);
  const trimmed = String(rawVal || '').trim().slice(0, 24);
  const finalName = trimmed || DEFAULT_CATEGORY_LABELS[catId];
  const changed = finalName !== prev;
  guardado.categoryConfig.labels[catId] = finalName;
  state.pickerCatEditingId = null;
  saveCategoryConfig();
  renderCategoryFilterButtons();
  populateTrickFamilySelect();
  syncCategoryResetBtn();
  syncUI();
  if (state.sheet === 'switchup') refreshSwitchUpPanel();
  if (notify && changed) showToast(`Categoría: "${finalName}"`);
}

export function cancelCategoryRename() {
  if (!state.pickerCatEditingId) return;
  state.pickerCatEditingId = null;
  renderCategoryFilterButtons();
}

export function commitActiveCategoryEditIfAny() {
  if (!state.pickerCatEditingId) return;
  const catId = state.pickerCatEditingId;
  const activeInput = document.querySelector(`[data-cat-edit-input="${catId}"]`);
  if (activeInput) {
    activeInput.dataset.handled = '1';
    commitCategoryRename(catId, activeInput.value, false);
  } else {
    state.pickerCatEditingId = null;
    renderCategoryFilterButtons();
  }
}

function startCategoryRename(catId, gridId = 'trick-cat-grid') {
  if (IS_READ_ONLY || !VALID_CATEGORY_SET.has(catId)) return;
  if (state.pickerCatEditingId && state.pickerCatEditingId !== catId) {
    commitActiveCategoryEditIfAny();
  }
  state.pickerCatEditingId = catId;
  state.pickerCatEditingGrid = gridId;
  renderCategoryFilterButtons();
  const input = document.querySelector(`[data-cat-edit-input="${catId}"]`);
  if (input) {
    input.focus();
    input.select();
  }
}

// Las mismas categorías se muestran en el selector de Estudio y en Switch-Up:
// cada grilla tiene su propio filtro, pero comparten nombres y orden.
const CATEGORY_GRIDS = {
  'trick-cat-grid': {
    active: () => state.pickerFilter,
    pick: catId => {
      if (catId === 'groove' && state.pickerFilter !== 'groove') state.grooveFilter = 'all';
      state.pickerFilter = catId;
      syncFamFilterButtons();
      renderTrickPickerList();
    }
  },
  'switchup-cat-grid': {
    active: () => state.switchUpFilter,
    pick: catId => {
      if (catId === 'groove' && state.switchUpFilter !== 'groove') state.switchUpGrooveFilter = 'all';
      state.switchUpFilter = catId;
      syncSwitchUpCategoryButtons();
      renderSwitchUpPickerList();
    }
  }
};

export function renderCategoryFilterButtons() {
  Object.keys(CATEGORY_GRIDS).forEach(renderCategoryGrid);
  document.querySelectorAll('.cat-hint').forEach(el => el.classList.toggle('hidden', IS_READ_ONLY));
  const touch = window.matchMedia('(pointer: coarse)').matches;
  document.querySelectorAll('.cat-hint-text').forEach(el => {
    el.textContent = touch ? 'Arrastra para mover · Mantén presionado para renombrar' : 'Arrastra para mover · Doble clic para renombrar';
  });
  syncFamFilterButtons();
  syncSwitchUpCategoryButtons();
  syncCategoryResetBtn();
}

function buildCategoryRenameInput(catId) {
  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 24;
  input.dataset.catEditInput = catId;
  input.value = getCategoryLabel(catId);
  input.placeholder = DEFAULT_CATEGORY_LABELS[catId];
  input.setAttribute('aria-label', `Renombrar categoría ${DEFAULT_CATEGORY_LABELS[catId]}`);
  input.className = 'block w-full h-7 px-1.5 rounded-md bg-black/80 border border-amber-500/80 text-[11px] font-semibold text-white text-center placeholder-slate-500 focus:outline-none focus:border-amber-400';
  const finish = action => {
    if (input.dataset.handled === '1') return;
    input.dataset.handled = '1';
    action();
  };
  input.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); finish(() => commitCategoryRename(catId, input.value, true)); }
    else if (e.key === 'Escape') { e.preventDefault(); finish(cancelCategoryRename); }
  });
  input.addEventListener('blur', () => finish(() => commitCategoryRename(catId, input.value, true)));
  return input;
}

function renderCategoryGrid(gridId) {
  const grid = document.getElementById(gridId);
  const { active, pick } = CATEGORY_GRIDS[gridId];
  grid.textContent = '';
  getCategoryOrder().forEach(catId => {
    const cell = document.createElement('div');
    cell.dataset.catCell = catId;
    cell.className = 'group relative min-w-0 rounded-md transition';
    grid.appendChild(cell);
    if (!IS_READ_ONLY && state.pickerCatEditingId === catId && state.pickerCatEditingGrid === gridId) {
      cell.appendChild(buildCategoryRenameInput(catId));
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.famFilter = catId;
    btn.textContent = btn.title = getCategoryLabel(catId);
    btn.className = categoryButtonClass(catId === active());
    btn.addEventListener('click', () => {
      if (Date.now() < catSuppressClickUntil) return;
      pick(catId);
    });
    cell.appendChild(btn);
    if (IS_READ_ONLY) return;

    btn.addEventListener('dblclick', e => { e.preventDefault(); startCategoryRename(catId, gridId); });
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('keydown', e => {
      if (e.key === 'F2') { e.preventDefault(); startCategoryRename(catId, gridId); }
    });
    attachCategoryDrag(grid, cell, catId, gridId);

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.dataset.catPencil = catId;
    editBtn.title = `Renombrar "${getCategoryLabel(catId)}"`;
    editBtn.setAttribute('aria-label', `Renombrar ${getCategoryLabel(catId)}`);
    editBtn.className = 'opacity-0 group-hover:opacity-80 hover:!opacity-100 focus:opacity-100 absolute right-0.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded bg-[#0b0e15]/90 border border-white/10 text-slate-300 hover:text-amber-300 flex items-center justify-center transition z-10';
    editBtn.innerHTML = '<svg class="w-3 h-3 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    // En pantallas táctiles no hay "pasar por encima": se renombra manteniendo presionado.
    if (window.matchMedia('(hover: none)').matches) editBtn.classList.add('hidden');
    editBtn.addEventListener('click', () => startCategoryRename(catId, gridId));
    cell.appendChild(editBtn);
  });
}

export function categoryButtonClass(active) {
  return 'fam-filter-btn block w-full h-7 px-1.5 rounded-md truncate transition text-center select-none ' +
    (IS_READ_ONLY ? '' : 'cursor-grab ') +
    (active ? 'bg-white/15 text-white font-bold' : 'text-slate-400 hover:text-white font-semibold');
}

// Arrastre único para mouse, dedo y lápiz. Mantener presionado con el dedo renombra.
function attachCategoryDrag(grid, cell, catId, gridId) {
  cell.style.touchAction = 'none';
  let drag = null;
  const clearMarks = () => grid.querySelectorAll('[data-cat-cell]').forEach(el => {
    el.classList.remove('opacity-40');
    el.style.boxShadow = '';
  });
  const end = () => {
    if (!drag) return null;
    clearTimeout(drag.timer);
    clearMarks();
    const d = drag;
    drag = null;
    return d;
  };
  cell.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || e.target.closest('[data-cat-pencil]')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moving: false, target: null, after: false, timer: 0 };
    if (e.pointerType !== 'mouse') {
      drag.timer = setTimeout(() => {
        if (!drag || drag.moving) return;
        end();
        catSuppressClickUntil = Date.now() + 700;
        startCategoryRename(catId, gridId);
      }, 480);
    }
  });
  cell.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moving) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
      drag.moving = true;
      clearTimeout(drag.timer);
      try { cell.setPointerCapture(e.pointerId); } catch (_) {}
    }
    clearMarks();
    cell.classList.add('opacity-40');
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const over = hit ? hit.closest('[data-cat-cell]') : null;
    drag.target = null;
    if (over && grid.contains(over) && over !== cell) {
      const rect = over.getBoundingClientRect();
      drag.after = e.clientX > rect.left + rect.width / 2;
      drag.target = over.dataset.catCell;
      over.style.boxShadow = drag.after ? 'inset -3px 0 0 #fbbf24' : 'inset 3px 0 0 #fbbf24';
    }
  });
  cell.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = end();
    if (!d.moving) return;
    catSuppressClickUntil = Date.now() + 250;
    if (d.target) moveCategoryRelative(catId, d.target, d.after);
  });
  cell.addEventListener('pointercancel', end);
}
