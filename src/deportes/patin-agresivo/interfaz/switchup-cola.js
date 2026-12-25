// Switch-Up: lista de la secuencia
import * as THREE from 'three';
import { saveSwitchUpConfig } from '../estado/estado-patin.js';
import { TRICKS } from '../datos/trucos.js';
import { SWITCHUP_MAX_ITEMS } from '../datos/constantes.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { guardado } from '../estado/guardado.js';
import { getTrickById } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { trickSupportsVariation } from '../estado/pose-activa.js';
import {
  getResolvedSwitchUpItems, getValidTransitionSpins, normalizeSwitchUpSpins, normalizeTransitionSpin
} from '../motor/switchup-giros.js';
import {
  getSwitchUpCutCenters, getSwitchUpTrickCenterProgress, normalizeSwitchUpCuts, SU_GRIND_END,
  SU_GRIND_START
} from '../motor/switchup.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { elScrubber } from './elementos.js';
import { categoryButtonClass, renderCategoryFilterButtons } from './categorias.js';
import {
  clearDropEdge, collectTricksFor, getDifficultyMeta, GRIP_CIRCLES, isLowerHalf, markDropEdge
} from './selector.js';
import { updatePlayUI } from './calibrador.js';
import { syncUI } from './sincronizar.js';
import {
  fichaSU, getSwitchUpItemTag, resetSwitchUpCuts, syncSwitchUpHeaderAndBtn, syncSwitchUpScrubberTicks
} from './switchup-ficha.js';

export function pruneSwitchUpQueue() {
  const prevLen = state.switchUpQueue.length;
  state.switchUpQueue = state.switchUpQueue.filter(it => Boolean(TRICKS[it.trickId] || guardado.customTricks[it.trickId]));
  normalizeSwitchUpSpins();
  if (state.switchUpQueue.length !== prevLen) saveSwitchUpConfig();
  if (state.switchUpQueue.length === 0) { state.switchUpActive = false; state.switchUpCuts = []; }
  else normalizeSwitchUpCuts(state.switchUpQueue.length);
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
}

function moveSwitchUpItem(fromIdx, toIdx) {
  const q = state.switchUpQueue;
  if (fromIdx < 0 || fromIdx >= q.length || toIdx < 0 || toIdx >= q.length || fromIdx === toIdx) return;
  const [moved] = q.splice(fromIdx, 1);
  q.splice(toIdx, 0, moved);
  normalizeSwitchUpSpins();
  saveSwitchUpConfig();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  renderSwitchUpQueue();
  syncSwitchUpScrubberTicks();
  updateSceneForProgress(state.progress);
}

export function addTrickToSwitchUp(trickId, variation = 'normal') {
  if (state.switchUpQueue.length >= SWITCHUP_MAX_ITEMS) {
    showToast(`Máximo ${SWITCHUP_MAX_ITEMS} trucos en la secuencia`, true);
    return;
  }
  const t = getTrickById(trickId);
  if (!t) return;
  const effVar = trickSupportsVariation(t) ? variation : 'normal';
  state.switchUpQueue.push({ trickId: t.id, variation: effVar, spinOut: 0, dirOut: 1 });
  state.switchUpActive = true;
  normalizeSwitchUpSpins();
  saveSwitchUpConfig();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  renderSwitchUpQueue();
  syncSwitchUpHeaderAndBtn();
  syncSwitchUpScrubberTicks();
  normalizeSwitchUpCuts(state.switchUpQueue.length);
  if (!state.playing || state.studyPose) {
    const N = state.switchUpQueue.length;
    state.progress = getSwitchUpTrickCenterProgress(N, N - 1);
    elScrubber.value = Math.round(state.progress * 1000);
  }
  updateSceneForProgress(state.progress);
  showToast(`+ ${t.name} (${state.switchUpQueue.length} en secuencia)`);
}

function removeSwitchUpItem(idx) {
  if (idx < 0 || idx >= state.switchUpQueue.length) return;
  state.switchUpQueue.splice(idx, 1);
  if (state.switchUpQueue.length === 0) state.switchUpActive = false;
  else normalizeSwitchUpSpins();
  saveSwitchUpConfig();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  renderSwitchUpQueue();
  syncSwitchUpHeaderAndBtn();
  syncSwitchUpScrubberTicks();
  if (!state.switchUpActive) syncUI();
  else updateSceneForProgress(state.progress);
}

export function renderSwitchUpQueue() {
  const list = document.getElementById('switchup-queue-list');
  if (!list) return;
  syncSwitchUpHeaderAndBtn();
  list.innerHTML = '';

  const resolved = getResolvedSwitchUpItems();
  if (resolved.length === 0) {
    list.innerHTML = '<div class="py-4 px-2 text-center text-[10.5px] text-slate-500">Agrega 2 o más trucos abajo para encadenarlos en una sola grindeada.</div>';
    return;
  }
  resolved.forEach((item, idx) => {
    list.appendChild(buildSwitchUpRow(item, idx, resolved.length, list));
    if (idx < resolved.length - 1) list.appendChild(buildSwitchUpConnector(item, resolved[idx + 1], idx, resolved.length));
  });
}

// Fila de un truco de la secuencia: arrastrar, ver, subir, bajar y quitar
function buildSwitchUpRow(item, idx, count, list) {
  const row = document.createElement('div');
  row.dataset.suIdx = String(idx);
  row.draggable = true;
  row.className = 'flex items-center gap-1 rounded-lg border border-white/5 bg-black/35 px-1.5 py-1 transition cursor-pointer hover:bg-white/5';
  attachSwitchUpRowDrag(row, idx, list);
  row.addEventListener('click', () => {
    state.switchUpActive = true;
    state.studyPose = false;
    state.playing = false;
    state.progress = getSwitchUpTrickCenterProgress(count, idx);
    elScrubber.value = Math.round(state.progress * 1000);
    fichaSU.clave = '';
    fichaSU.filaActiva = -1;
    updatePlayUI();
    syncSwitchUpHeaderAndBtn();
    syncSwitchUpScrubberTicks();
    updateSceneForProgress(state.progress);
  });

  const grip = document.createElement('span');
  grip.className = 'text-slate-600 hover:text-slate-300 shrink-0 cursor-grab';
  grip.innerHTML = '<svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">' + GRIP_CIRCLES + '</svg>';
  row.appendChild(grip);

  const num = document.createElement('span');
  num.dataset.suNum = '1';
  num.className = 'w-4 h-4 rounded-full text-[9px] font-mono-tech font-bold flex items-center justify-center shrink-0 bg-white/10 text-slate-400';
  num.textContent = String(idx + 1);
  row.appendChild(num);

  const info = document.createElement('div');
  info.className = 'flex-1 min-w-0';
  const nameEl = document.createElement('div');
  nameEl.className = 'text-[11px] font-semibold text-white truncate';
  nameEl.textContent = item.trick.name;
  info.appendChild(nameEl);
  const tag = getSwitchUpItemTag(item);
  const dMeta = getDifficultyMeta(item.trick);
  const subEl = document.createElement('div');
  subEl.className = 'text-[8.5px] font-mono-tech text-slate-400 uppercase truncate';
  subEl.textContent = `${tag} · ${dMeta.short}`;
  info.appendChild(subEl);
  row.appendChild(info);

  const addStep = (label, title, toIdx, disabled) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.disabled = disabled;
    b.title = title;
    b.className = 'w-5 h-5 rounded text-[9px] font-bold border border-white/10 flex items-center justify-center shrink-0 transition ' +
      (disabled ? 'bg-white/5 text-slate-600 opacity-35 cursor-not-allowed' : 'bg-white/5 hover:bg-white/15 text-slate-200');
    b.textContent = label;
    b.addEventListener('click', e => { e.stopPropagation(); moveSwitchUpItem(idx, toIdx); });
    row.appendChild(b);
  };
  addStep('↑', 'Subir', idx - 1, idx === 0);
  addStep('↓', 'Bajar', idx + 1, idx === count - 1);

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.title = 'Quitar de la secuencia';
  delBtn.className = 'w-5 h-5 rounded bg-white/5 hover:bg-rose-500/25 border border-white/10 hover:border-rose-500/40 text-[10px] font-bold text-slate-400 hover:text-rose-200 flex items-center justify-center shrink-0 transition';
  delBtn.textContent = '×';
  delBtn.addEventListener('click', e => { e.stopPropagation(); removeSwitchUpItem(idx); });
  row.appendChild(delBtn);
  return row;
}

function attachSwitchUpRowDrag(row, idx, list) {
  const clearSuDragStyles = () => {
    list.querySelectorAll('[data-su-idx]').forEach(el => {
      el.classList.remove('opacity-45');
      clearDropEdge(el);
    });
  };
  row.addEventListener('dragstart', e => {
    state.switchUpDragIdx = idx;
    row.classList.add('opacity-45');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', 'su:' + idx);
    }
  });
  row.addEventListener('dragover', e => {
    if (state.switchUpDragIdx === null || state.switchUpDragIdx === idx) return;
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
    const fromIdx = state.switchUpDragIdx;
    const after = isLowerHalf(row, e);
    state.switchUpDragIdx = null;
    clearSuDragStyles();
    if (fromIdx === null || fromIdx === idx) return;
    let toIdx = idx + (after ? 1 : 0);
    if (fromIdx < toIdx) toIdx -= 1;
    moveSwitchUpItem(fromIdx, toIdx);
  });
  row.addEventListener('dragend', () => {
    state.switchUpDragIdx = null;
    clearSuDragStyles();
  });
}

function commitSwitchUpQueueEdit() {
  state.switchUpActive = true;
  saveSwitchUpConfig();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  renderSwitchUpQueue();
}
// Reproduce desde un poco antes del cambio, para ver de inmediato lo elegido.
function previewSwitchUpChange(idx, count, lead) {
  const centers = getSwitchUpCutCenters(count);
  const ck = centers[idx + 1];
  state.studyPose = false;
  state.playing = true;
  state.progress = THREE.MathUtils.clamp(ck - (ck - centers[idx]) * lead, SU_GRIND_START, SU_GRIND_END - 0.01);
  elScrubber.value = Math.round(state.progress * 1000);
  updatePlayUI();
  updateSceneForProgress(state.progress);
}

// Giro entre un truco y el siguiente
function buildSwitchUpConnector(item, nextItem, idx, count) {
  const validTrans = getValidTransitionSpins(item.trick, nextItem.trick);
  const curSpin = normalizeTransitionSpin(item.trick, nextItem.trick, item.spinOut || 0);
  const curDir = item.dirOut === -1 ? -1 : 1;

  const conn = document.createElement('div');
  conn.className = 'ml-3 mr-0.5 flex items-center gap-1 rounded-md bg-white/[0.03] border border-white/5 px-1.5 py-0.5';
  conn.addEventListener('click', e => e.stopPropagation());

  const lbl = document.createElement('span');
  lbl.className = 'text-[8px] font-mono-tech uppercase text-slate-500 shrink-0';
  lbl.textContent = 'Giro';
  conn.appendChild(lbl);

  const grp = document.createElement('div');
  grp.className = 'flex-1 grid grid-cols-4 gap-0.5';
  validTrans.forEach(deg => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = deg === 0 ? 'Directo' : `${deg}°`;
    const act = curSpin === deg;
    b.className = 'h-4 rounded text-[8.5px] leading-none transition ' +
      (act ? 'font-bold bg-amber-500 text-slate-950' : 'font-semibold text-slate-400 hover:text-white hover:bg-white/10');
    b.addEventListener('click', e => {
      e.stopPropagation();
      state.switchUpQueue[idx].spinOut = deg;
      commitSwitchUpQueueEdit();
      syncSwitchUpScrubberTicks();
      previewSwitchUpChange(idx, count, deg > 0 ? 0.28 : 0.16);
    });
    grp.appendChild(b);
  });
  conn.appendChild(grp);

  const dirBtn = document.createElement('button');
  dirBtn.type = 'button';
  dirBtn.disabled = curSpin === 0;
  dirBtn.title = curSpin === 0 ? 'Elige un ángulo para cambiar el sentido' : 'Cambiar sentido del giro entre trucos';
  dirBtn.textContent = curDir === 1 ? '↻' : '↺';
  dirBtn.className = 'w-5 h-4 rounded text-[9.5px] font-bold border leading-none flex items-center justify-center shrink-0 transition ' +
    (curSpin === 0
      ? 'bg-white/5 border-white/5 text-slate-600 opacity-40 cursor-not-allowed'
      : 'bg-white/10 hover:bg-white/20 border-white/15 text-amber-300');
  dirBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (curSpin === 0) return;
    state.switchUpQueue[idx].dirOut = curDir * -1;
    commitSwitchUpQueueEdit();
    previewSwitchUpChange(idx, count, 0.28);
  });
  conn.appendChild(dirBtn);
  return conn;
}

export function syncSwitchUpCategoryButtons() {
  document.querySelectorAll('#switchup-cat-grid [data-fam-filter]').forEach(b => {
    b.className = categoryButtonClass(b.dataset.famFilter === state.switchUpFilter);
  });
  const grRow = document.getElementById('switchup-groove-filter-row');
  if (grRow) grRow.classList.toggle('hidden', state.switchUpFilter !== 'groove');
  document.querySelectorAll('.su-groove-filter-btn').forEach(b => {
    const act = b.dataset.suGrooveFilter === state.switchUpGrooveFilter;
    b.className = 'su-groove-filter-btn h-5 rounded-md transition ' + (act ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-white font-semibold');
  });
}

export function renderSwitchUpPickerList() {
  const list = document.getElementById('switchup-picker-list');
  if (!list) return;
  const items = collectTricksFor(state.switchUpFilter, state.switchUpGrooveFilter);
  list.innerHTML = '';
  if (items.length === 0) {
    list.innerHTML = '<div class="py-3 text-center text-[10.5px] text-slate-500">Sin trucos en esta categoría</div>';
    return;
  }

  items.forEach(item => {
    const dMeta = getDifficultyMeta(item.t);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-transparent hover:border-amber-500/35 hover:bg-white/5 text-left transition';
    btn.innerHTML = `
            <span class="w-1.5 h-1.5 rounded-full ${item.hasSaved ? 'bg-amber-400' : 'bg-white/20'} shrink-0"></span>
            <span data-su-pick-name class="text-xs font-semibold text-slate-200 truncate flex-1"></span>
            <span class="text-[8.5px] font-mono-tech uppercase px-1 py-0.5 rounded border shrink-0 ${dMeta.badgeCls}">${dMeta.short}</span>
            <span data-su-fam-tag class="text-[8.5px] font-mono-tech uppercase text-slate-500 shrink-0 max-w-[52px] truncate"></span>
            <span class="w-5 h-5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-center shrink-0">+</span>
          `;
    btn.querySelector('[data-su-pick-name]').textContent = item.displayName;
    btn.querySelector('[data-su-fam-tag]').textContent = item.famTag;
    btn.addEventListener('click', () => addTrickToSwitchUp(item.t.id, item.targetVar));
    list.appendChild(btn);
  });
}
export function refreshSwitchUpPanel() {
  normalizeSwitchUpSpins();
  renderSwitchUpQueue();
  renderCategoryFilterButtons();
  renderSwitchUpPickerList();
  syncSwitchUpScrubberTicks();
}

export function conectarSwitchupCola() {
  window.__grindlabResetSuCuts = resetSwitchUpCuts;
}
