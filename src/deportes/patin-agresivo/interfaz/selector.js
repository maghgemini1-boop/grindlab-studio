// Lista de trucos y su editor
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { DIFFICULTY_META } from '../datos/trucos.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { getCategoryLabel, getCategoryOrder, guardado } from '../estado/guardado.js';
import { esCategoriaDeVersion, esVersion, getAllTricksList, getTrickById, getTrickIds, getTrickVersion, idsEnOrden, versionDisponible } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { getGrooveStance } from '../estado/nombres.js';
import { DIFF_ORDER, DIFF_SHORT_LABELS } from './elementos.js';
import {
  clearDeleteConfirm, editorLista, moveTrickRelative, moveTrickStep, requestOrConfirmDelete, seElimina,
  syncPickerFooter, updateTrickMetaFields
} from './acciones-truco.js';
import { commitActiveCategoryEditIfAny } from './categorias.js';
import { syncFamFilterButtons } from './posturas.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

// Trucos que corresponden a una categoría. Lo usan el selector de Estudio y el de Switch-Up.
export function collectTricksFor(category, grooveStance) {
  const items = [];
  const saved = key => Boolean(guardado.customPoses[key]);
  if (esCategoriaDeVersion(category)) {
    // Un truco Soul aparece aquí con esa variación, con su propia ficha; uno creado en la categoría, tal cual.
    idsEnOrden(category).forEach(id => {
      const targetVar = getTrickById(id).family === 'soul' ? category : 'normal', rowKey = `${id}:${targetVar}`;
      if (!versionDisponible(id, targetVar)) return;
      const t = getTrickVersion(id, targetVar);
      items.push({
        t, displayName: t.name, rowKey, targetVar, famTag: getCategoryLabel(category), hasSaved: saved(rowKey),
        active: id === state.activeTrickId && (targetVar === 'normal' || state.variation === category)
      });
    });
    return items;
  }
  getAllTricksList().forEach(t => {
    const base = { t, displayName: t.name };
    if ((category === 'soul' || category === 'groove') && t.family !== category) return;
    if (category === 'groove' && grooveStance !== 'all' && getGrooveStance(t) !== grooveStance) return;
    if (category === 'custom' && !t.isCustom && t.family !== 'custom') return;
    items.push({
      ...base, rowKey: `${t.id}:normal`, targetVar: 'normal',
      famTag: getCategoryLabel(t.family || (t.isCustom ? 'custom' : 'soul')),
      hasSaved: (t.family === 'soul' ? ['normal'] : ['normal', 'topside', 'negative']).some(v => saved(`${t.id}:${v}`)),
      active: t.id === state.activeTrickId && (category !== 'soul' || state.variation === 'normal')
    });
  });
  return items;
}
export function getDifficultyMeta(trick) {
  return DIFFICULTY_META[trick.difficulty] || DIFFICULTY_META.intermedio;
}

// Marcas al arrastrar filas: línea arriba o abajo según dónde va a caer
export function isLowerHalf(row, e) {
  const rect = row.getBoundingClientRect();
  return e.clientY > rect.top + rect.height * 0.5;
}
export function markDropEdge(row, after) {
  row.classList.toggle('border-t-2', !after);
  row.classList.toggle('border-t-amber-400', !after);
  row.classList.toggle('border-b-2', after);
  row.classList.toggle('border-b-amber-400', after);
}
export function clearDropEdge(row) {
  row.classList.remove('border-t-2', 'border-t-amber-400', 'border-b-2', 'border-b-amber-400');
}
export const GRIP_CIRCLES = '<circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/>';

export function renderTrickPickerList() {
  const list = document.getElementById('trick-picker-list');
  if (!list) return;
  syncPickerFooter();
  syncFamFilterButtons();
  const prevScrollTop = list.scrollTop;
  const items = collectTricksFor(state.pickerFilter, state.grooveFilter);
  if (state.pickerEditingKey && !items.some(it => it.rowKey === state.pickerEditingKey)) state.pickerEditingKey = null;

  list.innerHTML = '';
  if (items.length === 0) {
    const stance = state.pickerFilter === 'groove' && state.grooveFilter !== 'all' ? state.grooveFilter.toUpperCase() : '';
    const emptyMsg = stance ? `Sin trucos ${stance} aún (crea o renombra uno con "${stance} ")` : 'Sin coincidencias';
    list.innerHTML = `<div class="py-4 px-2 text-center text-[11px] text-slate-500">${emptyMsg}</div>`;
    return;
  }

  const ids = items.map(it => it.t.id);
  const canDelete = getTrickIds().length > 1;
  let inputToFocus = null;
  items.forEach((item, index) => {
    const row = {
      index, ids, canDelete: canDelete || esVersion(item.t, item.targetVar), item,
      isEditing: !IS_READ_ONLY && state.pickerEditingKey === item.rowKey,
      isConfirmDel: !IS_READ_ONLY && state.pickerConfirmDeleteId === item.rowKey
    };
    const { el, nameInput } = buildTrickRow(item, row, list);
    if (nameInput) inputToFocus = nameInput;
    list.appendChild(el);
  });

  list.scrollTop = prevScrollTop;
  if (editorLista.scrollRowOnce) {
    const activeRowEl = list.querySelector('[data-row-active="true"]');
    if (activeRowEl && typeof activeRowEl.scrollIntoView === 'function') {
      activeRowEl.scrollIntoView({ block: 'nearest' });
    }
    editorLista.scrollRowOnce = false;
  }
  if (editorLista.focusNameOnce && inputToFocus) {
    inputToFocus.focus();
    inputToFocus.setSelectionRange(inputToFocus.value.length, inputToFocus.value.length);
  }
  editorLista.focusNameOnce = false;
}

function buildTrickRow(item, row, list) {
  const { isEditing, isConfirmDel } = row;
  const el = document.createElement('div');
  el.dataset.trickId = item.t.id;
  if (item.active) el.dataset.rowActive = 'true';
  el.className = 'rounded-lg border transition ' +
    (isConfirmDel
      ? 'bg-rose-500/10 border-rose-500/50'
      : (isEditing
        ? 'bg-[#121722] border-amber-500/45'
        : (item.active ? 'bg-amber-500/20 border-amber-500/35' : 'border-transparent hover:bg-white/5')));
  if (!IS_READ_ONLY && !isEditing) attachTrickRowDrag(el, item.t, list);

  const rowHead = document.createElement('div');
  rowHead.className = 'flex items-center gap-0.5 pr-1';
  if (!IS_READ_ONLY) addTrickGrip(rowHead, isEditing);
  addTrickSelectButton(rowHead, item, isEditing);
  if (!isConfirmDel) addTrickBadges(rowHead, item);
  if (!IS_READ_ONLY) addTrickRowActions(rowHead, item, row);
  el.appendChild(rowHead);
  if (!isEditing) return { el, nameInput: null };

  const editor = buildTrickEditor(item.t, row);
  el.appendChild(editor.el);
  return { el, nameInput: editor.nameInput };
}

// Arrastrar una fila para cambiar el orden del menú
function attachTrickRowDrag(row, t, list) {
  row.draggable = true;
  row.addEventListener('dragstart', e => {
    state.pickerDragId = t.id;
    clearDeleteConfirm(false);
    row.classList.add('opacity-50');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', t.id);
    }
  });
  row.addEventListener('dragover', e => {
    const dragId = state.pickerDragId;
    if (!dragId || dragId === t.id) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    const after = isLowerHalf(row, e);
    markDropEdge(row, after);
  });
  row.addEventListener('dragleave', () => {
    clearDropEdge(row);
  });
  row.addEventListener('drop', e => {
    e.preventDefault();
    const rawDrop = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
    const dragId = state.pickerDragId || (rawDrop && !rawDrop.startsWith('cat:') ? rawDrop : null);
    const after = isLowerHalf(row, e);
    clearDropEdge(row);
    state.pickerDragId = null;
    if (dragId && dragId !== t.id) {
      moveTrickRelative(dragId, t.id, after);
    }
  });
  row.addEventListener('dragend', () => {
    state.pickerDragId = null;
    list.querySelectorAll('[data-trick-id]').forEach(el => {
      el.classList.remove('opacity-50', 'border-t-2', 'border-t-amber-400', 'border-b-2', 'border-b-amber-400');
    });
  });
}

function addTrickGrip(rowHead, isEditing) {
  const grip = document.createElement('span');
  grip.title = isEditing ? 'Cierra la edición para arrastrar' : 'Arrastra para cambiar posición';
  grip.className = 'pl-1 shrink-0 flex items-center ' + (isEditing ? 'text-slate-700 cursor-default' : 'text-slate-600 hover:text-slate-300 cursor-grab active:cursor-grabbing');
  grip.innerHTML = '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">' + GRIP_CIRCLES + '</svg>';
  rowHead.appendChild(grip);
}

function addTrickSelectButton(rowHead, item, isEditing) {
  const t = item.t;
  const selectBtn = document.createElement('button');
  selectBtn.type = 'button';
  selectBtn.className = 'flex-1 min-w-0 px-1.5 py-1.5 text-left flex items-center gap-1.5 ' +
    (item.active || isEditing ? 'text-white' : 'text-slate-300');
  selectBtn.innerHTML = `
          <span class="w-1.5 h-1.5 rounded-full ${item.hasSaved ? 'bg-amber-400' : 'bg-white/20'} shrink-0"></span>
          <span class="text-xs font-semibold truncate"></span>
        `;
  selectBtn.querySelector('.truncate').textContent = item.displayName;
  selectBtn.addEventListener('click', () => {
    if (state.switchUpActive) { state.switchUpActive = false; fichaSU.clave = ''; fichaSU.filaActiva = -1; }
    state.activeTrickId = t.id;
    state.variation = trickSupportsVariation(t) ? item.targetVar : 'normal';
    state.pickerOpen = false;
    state.pickerEditingKey = null;
    updatePickerOpenState();
    loadPoseForCurrentTrick();
    syncUI();
  });
  rowHead.appendChild(selectBtn);
}

// Dificultad (en Estudio, un clic pasa al nivel siguiente) y etiqueta de categoría
function addTrickBadges(rowHead, item) {
  const t = item.t;
  const dMeta = getDifficultyMeta(t);
  const diffEl = document.createElement(IS_READ_ONLY ? 'span' : 'button');
  if (!IS_READ_ONLY) {
    diffEl.type = 'button';
    diffEl.title = 'Clic para cambiar dificultad';
    diffEl.addEventListener('click', e => {
      e.stopPropagation();
      const curIdx = DIFF_ORDER.indexOf(t.difficulty);
      const nextDiff = DIFF_ORDER[(curIdx + 1) % DIFF_ORDER.length];
      updateTrickMetaFields(t.id, { difficulty: nextDiff }, item.targetVar);
      syncUI();
      showToast(`${t.name}: ${DIFFICULTY_META[nextDiff].label}`);
    });
  }
  diffEl.className = `text-[8.5px] font-mono-tech uppercase px-1 py-0.5 rounded border shrink-0 transition ${dMeta.badgeCls}` +
    (IS_READ_ONLY ? '' : ' hover:brightness-125 cursor-pointer');
  diffEl.textContent = dMeta.short;
  rowHead.appendChild(diffEl);

  // Etiqueta de familia / grupo
  const famSpan = document.createElement('span');
  famSpan.className = 'text-[8.5px] font-mono-tech uppercase text-slate-500 shrink-0 px-0.5';
  famSpan.dataset.rowFam = '1';
  famSpan.textContent = item.famTag;
  rowHead.appendChild(famSpan);
}

// Qué hace el basurero en esa fila
function textoQuitar({ t, targetVar }) {
  if (t.family === 'soul') return `Quitar solo de ${getCategoryLabel(targetVar === 'normal' ? 'soul' : targetVar)}`;
  return seElimina(t) ? 'Eliminar truco' : 'Quitar truco del menú';
}
// Editar y eliminar, con confirmación en dos pasos
function addTrickRowActions(rowHead, item, { isEditing, isConfirmDel, canDelete }) {
  const t = item.t;
  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.title = isEditing ? 'Cerrar edición' : (esVersion(t, item.targetVar) ? 'Editar esta versión: nombre, dificultad o posición' : 'Editar nombre, grupo, dificultad o posición');
  editBtn.className = 'w-[22px] h-6 rounded-md flex items-center justify-center shrink-0 transition ' +
    (isEditing ? 'bg-amber-500 text-slate-950' : 'text-slate-500 hover:text-amber-300 hover:bg-white/10');
  editBtn.innerHTML = '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  editBtn.addEventListener('click', e => {
    e.stopPropagation();
    clearDeleteConfirm(false);
    state.pickerEditingKey = isEditing ? null : item.rowKey;
    editorLista.focusNameOnce = !isEditing;
    renderTrickPickerList();
  });
  rowHead.appendChild(editBtn);

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.disabled = !canDelete;
  if (isConfirmDel) {
    delBtn.title = `Clic para confirmar: ${textoQuitar(item).toLowerCase()}`;
    delBtn.className = 'h-6 px-1.5 rounded-md bg-rose-500 hover:bg-rose-400 text-white text-[9.5px] font-bold shrink-0 transition';
    delBtn.textContent = seElimina(t) ? '¿Borrar?' : '¿Quitar?';
  } else {
    delBtn.title = canDelete ? textoQuitar(item) : 'Debe quedar al menos un truco';
    delBtn.className = 'w-[22px] h-6 rounded-md flex items-center justify-center shrink-0 transition ' +
      (canDelete ? 'text-slate-500 hover:text-rose-400 hover:bg-rose-500/15' : 'text-slate-700 opacity-40 cursor-not-allowed');
    delBtn.innerHTML = '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>';
  }
  delBtn.addEventListener('click', e => {
    e.stopPropagation();
    requestOrConfirmDelete(t.id, item.targetVar);
  });
  rowHead.appendChild(delBtn);
}

// Editor que se despliega bajo la fila: nombre, grupo, dificultad y posición
function buildTrickEditor(t, row) {
  const el = document.createElement('div');
  el.className = 'px-2.5 pb-2.5 pt-2 border-t border-white/10 space-y-2';
  el.addEventListener('click', e => e.stopPropagation());
  const { targetVar } = row.item, name = buildTrickNameField(t, targetVar);
  el.append(name.block, buildTrickFamilyField(t, name.input, targetVar), buildTrickDifficultyField(t, name.input, targetVar), buildTrickPositionField(t, row));
  return { el, nameInput: name.input };
}
function buildEditorLabel(html, extraClass = '') {
  const label = document.createElement('div');
  label.className = extraClass + 'text-[9px] font-bold uppercase tracking-wider text-slate-400';
  label.innerHTML = html;
  return label;
}
// Si hay un nombre escrito sin confirmar, se guarda junto con el otro cambio.
function withPendingName(patch, t, nameInput) {
  const pendingName = nameInput.value.trim();
  if (pendingName && pendingName !== t.name) patch.name = pendingName;
  return patch;
}

function buildTrickNameField(t, targetVar) {
  const nameRow = document.createElement('div');
  nameRow.className = 'space-y-1';
  nameRow.appendChild(buildEditorLabel('<span>Nombre</span>', 'flex items-center justify-between '));

  const nameWrap = document.createElement('div');
  nameWrap.className = 'flex items-center gap-1';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.maxLength = 48;
  nameInput.value = t.name;
  nameInput.placeholder = 'Nombre del truco...';
  nameInput.className = 'flex-1 h-7 px-2 rounded-lg bg-black/60 border border-white/15 text-[11px] font-semibold text-white focus:outline-none focus:border-amber-500/70';

  const commitRename = (closeAfter = false) => {
    const newName = nameInput.value.trim();
    if (!newName) {
      showToast('Escribe un nombre válido', true);
      nameInput.value = t.name;
      return false;
    }
    if (newName !== t.name) {
      updateTrickMetaFields(t.id, { name: newName }, targetVar);
      showToast(`Renombrado a "${newName}"`);
    }
    if (closeAfter) state.pickerEditingKey = null;
    syncUI();
    return true;
  };

  nameInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      commitRename(false);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      state.pickerEditingKey = null;
      renderTrickPickerList();
    }
  });

  const okBtn = document.createElement('button');
  okBtn.type = 'button';
  okBtn.title = 'Guardar nombre';
  okBtn.className = 'h-7 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold shrink-0 transition';
  okBtn.textContent = 'OK';
  okBtn.addEventListener('click', () => commitRename(false));

  nameWrap.appendChild(nameInput);
  nameWrap.appendChild(okBtn);
  nameRow.appendChild(nameWrap);
  return { block: nameRow, input: nameInput };
}

const nota = texto => { const p = document.createElement('p'); p.className = 'text-[10px] text-slate-400'; p.textContent = texto; return p; };
function buildTrickFamilyField(t, nameInput, targetVar) {
  const famBlock = document.createElement('div');
  famBlock.className = 'space-y-1';
  if (esVersion(t, targetVar)) { // el grupo es del truco original: aquí se cambia solo esta versión
    famBlock.append(nota(`Versión ${getCategoryLabel(targetVar)} de ${getTrickById(t.id).name}. Lo que cambies aquí no toca el truco de ${getCategoryLabel('soul')}.`));
    return famBlock;
  }
  famBlock.appendChild(buildEditorLabel('Grupo / Familia'));

  const famGrid = document.createElement('div');
  famGrid.className = 'grid grid-cols-5 gap-1 bg-black/40 p-0.5 rounded-lg border border-white/5';
  getCategoryOrder().filter(id => id !== 'all').forEach(catId => {
    const catLabel = getCategoryLabel(catId);
    const act = t.family === catId;
    const fBtn = document.createElement('button');
    fBtn.type = 'button';
    fBtn.textContent = catLabel;
    fBtn.title = catLabel;
    fBtn.setAttribute('aria-pressed', String(act)); // se ve cuál tiene ahora
    fBtn.className = 'h-6 rounded-md text-[9px] truncate px-0.5 transition ' +
      (act ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white font-semibold');
    fBtn.addEventListener('click', () => {
      const patch = withPendingName({ family: catId }, t, nameInput);
      updateTrickMetaFields(t.id, patch);
      syncUI();
      showToast(`"${patch.name || t.name}" → ${catLabel}`);
    });
    famGrid.appendChild(fBtn);
  });
  famBlock.appendChild(famGrid);
  if (t.family === 'soul') famBlock.append(nota(`Si lo cambias de grupo, sale de ${getCategoryLabel('soul')} y también sus versiones ${getCategoryLabel('topside')} y ${getCategoryLabel('negative')}.`));
  return famBlock;
}

function buildTrickDifficultyField(t, nameInput, targetVar) {
  const diffBlock = document.createElement('div');
  diffBlock.className = 'space-y-1';
  diffBlock.appendChild(buildEditorLabel('Dificultad'));

  const diffGrid = document.createElement('div');
  diffGrid.className = 'grid grid-cols-4 gap-1 bg-black/40 p-0.5 rounded-lg border border-white/5';
  DIFF_ORDER.forEach(dk => {
    const dm = DIFFICULTY_META[dk];
    const act = t.difficulty === dk;
    const dBtn = document.createElement('button');
    dBtn.type = 'button';
    dBtn.textContent = DIFF_SHORT_LABELS[dk];
    dBtn.setAttribute('aria-pressed', String(act));
    dBtn.className = 'h-6 rounded-md text-[9.5px] transition ' +
      (act ? dm.pillCls : 'text-slate-400 hover:text-white font-semibold');
    dBtn.addEventListener('click', () => {
      const patch = withPendingName({ difficulty: dk }, t, nameInput);
      updateTrickMetaFields(t.id, patch, targetVar);
      syncUI();
      showToast(`Dificultad: ${dm.label}`);
    });
    diffGrid.appendChild(dBtn);
  });
  diffBlock.appendChild(diffGrid);
  return diffBlock;
}

function buildTrickPositionField(t, { index, ids, canDelete, isConfirmDel, item }) {
  const posBlock = document.createElement('div');
  posBlock.className = 'pt-1.5 border-t border-white/10 flex items-center justify-between gap-1.5';

  const posGroup = document.createElement('div');
  posGroup.className = 'flex items-center gap-1';

  const addStep = (label, title, delta, disabled) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.disabled = disabled;
    b.title = title;
    b.className = 'h-6 px-2 rounded-md text-[9.5px] font-semibold border border-white/10 inline-flex items-center gap-0.5 transition ' +
      (disabled ? 'bg-white/5 text-slate-600 opacity-40 cursor-not-allowed' : 'bg-white/5 hover:bg-white/15 text-slate-200');
    b.textContent = label;
    b.addEventListener('click', () => moveTrickStep(t.id, delta, ids));
    posGroup.appendChild(b);
  };
  addStep('↑ Subir', 'Subir una posición', -1, index === 0);
  addStep('↓ Bajar', 'Bajar una posición', 1, index === ids.length - 1);

  const posIdxLbl = document.createElement('span');
  posIdxLbl.className = 'text-[9px] font-mono-tech text-slate-500 pl-0.5';
  posIdxLbl.textContent = `#${index + 1}/${ids.length}`;

  posGroup.appendChild(posIdxLbl);
  posBlock.appendChild(posGroup);

  const delInlineBtn = document.createElement('button');
  delInlineBtn.type = 'button';
  delInlineBtn.disabled = !canDelete;
  delInlineBtn.className = 'h-6 px-2 rounded-md text-[9.5px] font-semibold border transition shrink-0 ' +
    (!canDelete
      ? 'bg-white/5 border-white/10 text-slate-600 opacity-40 cursor-not-allowed'
      : (isConfirmDel
        ? 'bg-rose-500 hover:bg-rose-400 border-rose-400 text-white font-bold'
        : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/35 text-rose-300'));
  delInlineBtn.title = textoQuitar(item);
  delInlineBtn.textContent = isConfirmDel ? '¿Confirmar?' : (seElimina(t) ? 'Eliminar' : 'Quitar');
  delInlineBtn.addEventListener('click', () => requestOrConfirmDelete(t.id, item.targetVar));
  posBlock.appendChild(delInlineBtn);

  return posBlock;
}

export function updatePickerOpenState() {
  if (!state.pickerOpen) {
    commitActiveCategoryEditIfAny();
    state.pickerEditingKey = null;
    state.pickerDragId = null;
    clearDeleteConfirm(false);
  }
  document.getElementById('trick-picker-popover').classList.toggle('hidden', !state.pickerOpen);
  document.getElementById('picker-chevron').style.transform = state.pickerOpen ? 'rotate(180deg)' : 'rotate(0deg)';
  if (state.pickerOpen) {
    renderTrickPickerList();
  }
}
