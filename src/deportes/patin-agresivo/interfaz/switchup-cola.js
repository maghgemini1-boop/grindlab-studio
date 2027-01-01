// Switch-Up: lista de la secuencia
import * as THREE from 'three';
import { saveSwitchUpConfig } from '../estado/estado-patin.js';
import { TRICKS } from '../datos/trucos.js';
import { SWITCHUP_MAX_ITEMS } from '../datos/constantes.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { icono } from '../../../comun/interfaz/iconos.js';
import { guardado } from '../estado/guardado.js';
import { getTrickById } from '../estado/lista-trucos.js';
import { nombreConPostura } from '../estado/nombres.js';
import { state } from '../../../comun/estado/estado.js';
import { caeAlOtroLado, entradaVecina } from '../estado/giros.js';
import { trickSupportsVariation } from '../estado/pose-activa.js';
import {
  getResolvedSwitchUpItems, getValidTransitionSpins, girosEntreFrames, normalizeSwitchUpSpins, normalizeTransitionSpin,
  otraVersion
} from '../motor/switchup-giros.js';
import {
  dirOutDe90, getSwitchUpCutCenters, gradosPorElOtroLado, getSwitchUpTrickCenterProgress, normalizeSwitchUpCuts, sentidoDelCambio,
  SU_GRIND_END, SU_GRIND_START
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

const ladoDelCajon = () => (state.ledgeSide === 'left' ? 1 : -1);
const parejas = () => state.switchUpQueue.slice(1).map((it, i) => `${state.switchUpQueue[i].trickId}>${it.trickId}`);
/* Entrar o salir de Frame es un giro de 90°: las parejas que se acaban de formar parten con él, siguiendo de largo.
   Las que ya estaban (`antes`) quedan como las dejó la persona. */
export function ponerGirosDe90(antes) {
  parejas().forEach((pareja, i) => {
    const item = state.switchUpQueue[i];
    if (antes.includes(pareja)) return;
    if (item.spinOut > 90) { item.ladoDelTruco = true; return; }
    const [a, b] = [i, i + 1].map(k => getTrickById(state.switchUpQueue[k].trickId));
    if (a && b && getValidTransitionSpins(a, b).includes(90)) Object.assign(item, { spinOut: 90, dirOut: dirOutDe90(getResolvedSwitchUpItems(), i, ladoDelCajon()), ladoDelTruco: true });
  });
}

/* La entrada con giro del combo: si deja el primer truco de Frame mirando al otro lado, al elegir la entrada el truco pasa a
   su otra versión; al cambiar el truco, se acomodan los grados. */
const entradaDelCombo = grados => ({ startMode: state.switchUpStartMode, entryMode: state.switchUpEntryMode, entrySpin: grados });
export const sinEsaEntrada = (primero, grados) => caeAlOtroLado(primero.trick, primero.pose, entradaDelCombo(grados)) && !otraVersion(primero);
export function ajustarEntrada(cambiaTruco) {
  const [primero] = getResolvedSwitchUpItems();
  if (!primero || !caeAlOtroLado(primero.trick, primero.pose, entradaDelCombo(state.switchUpEntrySpin))) return;
  const otro = cambiaTruco && otraVersion(primero);
  if (!otro) { state.switchUpEntrySpin = entradaVecina(state.switchUpEntrySpin); return; }
  const antes = parejas();
  state.switchUpQueue[0].trickId = otro.id;
  ponerGirosDe90(antes);
  showToast(`${primero.trick.name} ahora es ${otro.name}`);
}
const quienParte = () => state.switchUpQueue[0]?.trickId;

function moveSwitchUpItem(fromIdx, toIdx) {
  const q = state.switchUpQueue;
  if (fromIdx < 0 || fromIdx >= q.length || toIdx < 0 || toIdx >= q.length || fromIdx === toIdx) return;
  const antes = parejas(), partia = quienParte(), [moved] = q.splice(fromIdx, 1);
  q.splice(toIdx, 0, moved);
  ponerGirosDe90(antes);
  normalizeSwitchUpSpins();
  if (partia !== quienParte()) ajustarEntrada(false);
  saveSwitchUpConfig();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  renderSwitchUpQueue();
  syncSwitchUpScrubberTicks();
  updateSceneForProgress(state.progress);
}

export function addTrickToSwitchUp(trickId, variation = 'normal') {
  if (state.switchUpQueue.length >= SWITCHUP_MAX_ITEMS) {
    showToast(`Caben hasta ${SWITCHUP_MAX_ITEMS} trucos`, true);
    return;
  }
  const t = getTrickById(trickId);
  if (!t) return;
  const effVar = trickSupportsVariation(t) ? variation : 'normal';
  const antes = parejas(), partia = quienParte();
  state.switchUpQueue.push({ trickId: t.id, variation: effVar, spinOut: 0, dirOut: 1 });
  ponerGirosDe90(antes);
  state.switchUpActive = true;
  normalizeSwitchUpSpins();
  if (partia !== quienParte()) ajustarEntrada(false);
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
  showToast(`${nombreConPostura(t, effVar)} sumado al combo`);
}

function removeSwitchUpItem(idx) {
  if (idx < 0 || idx >= state.switchUpQueue.length) return;
  const antes = parejas(), partia = quienParte();
  state.switchUpQueue.splice(idx, 1);
  ponerGirosDe90(antes);
  if (state.switchUpQueue.length === 0) state.switchUpActive = false;
  else normalizeSwitchUpSpins();
  if (partia !== quienParte()) ajustarEntrada(false);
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
    list.innerHTML = '<p class="vacio">Suma dos o más trucos de la lista de abajo.</p>';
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
  row.className = 'su-fila';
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
  grip.className = 'su-agarre';
  grip.innerHTML = '<svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">' + GRIP_CIRCLES + '</svg>';
  row.appendChild(grip);

  const num = document.createElement('span');
  num.dataset.suNum = '1';
  num.className = 'su-numero';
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
    b.className = `su-boton ${label}`;
    b.setAttribute('aria-label', `${title} ${item.trick.name}`);
    b.innerHTML = icono('abajo');
    b.addEventListener('click', e => { e.stopPropagation(); moveSwitchUpItem(idx, toIdx); });
    row.appendChild(b);
  };
  addStep('sube', 'Subir', idx - 1, idx === 0);
  addStep('baja', 'Bajar', idx + 1, idx === count - 1);

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.title = 'Quitar del combo';
  delBtn.className = 'su-boton';
  delBtn.setAttribute('aria-label', `Quitar ${item.trick.name}`);
  delBtn.innerHTML = icono('cerrar');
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
  const lado = ladoDelCajon(), todos = getResolvedSwitchUpItems(), opciones = getValidTransitionSpins(item.trick, nextItem.trick);
  const puesto = normalizeTransitionSpin(item.trick, nextItem.trick, item.spinOut || 0), con90 = opciones.includes(90);
  /* Al entrar o salir de Frame no hay "No": siempre son 90°. Tampoco de Frontside a Backside: es media vuelta. Un cambio
     guardado sin giro se muestra con el que de verdad hace, y se sigue moviendo igual mientras no lo toquen. */
  const entreFrames = girosEntreFrames(item, nextItem), calzan = entreFrames || opciones.filter(deg => deg || !con90);
  const curSpin = puesto || calzan[0] === 0 ? puesto : calzan[0];
  const sentido = curSpin ? sentidoDelCambio(todos, idx, lado) : item.dirOut; // 1 = hacia la izquierda del patinador
  /* Entre dos de Frame se ven todos los giros. Si el elegido deja el cuerpo mirando al otro lado, el truco que sigue pasa a
     su otra versión (FS Royale a BS Royale), para que el nombre siempre diga dónde cae. */
  const otro = entreFrames && otraVersion(nextItem);
  const validTrans = entreFrames ? opciones.filter(deg => deg || calzan.includes(0)) : calzan, entra = con90 && nextItem.trick.family === 'groove';
  const poner = (grados, hacia) => Object.assign(state.switchUpQueue[idx], { spinOut: grados, dirOut: hacia * (grados === 90 ? lado : 1), ladoDelTruco: true });

  const conn = document.createElement('div');
  conn.className = 'su-union';
  conn.addEventListener('click', e => e.stopPropagation());

  const lbl = document.createElement('span');
  lbl.textContent = 'Giro';
  conn.appendChild(lbl);

  const grp = document.createElement('div');
  grp.className = 'segmentos';
  validTrans.forEach(deg => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = deg === 0 ? 'No' : `${deg}°`;
    b.setAttribute('aria-pressed', String(curSpin === deg));
    const cambia = !calzan.includes(deg);
    if (cambia && !otro) {
      b.disabled = true;
      b.title = `${nextItem.trick.name} no tiene versión hacia el otro lado`;
    }
    b.addEventListener('click', e => {
      e.stopPropagation();
      if (b.disabled) return;
      const antes = parejas();
      if (cambia) {
        state.switchUpQueue[idx + 1].trickId = otro.id;
        showToast(`${nextItem.trick.name} ahora es ${otro.name}`);
      }
      poner(deg, deg === 90 && curSpin !== 90 ? dirOutDe90(todos, idx, lado) * lado : sentido);
      ponerGirosDe90(antes);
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
  dirBtn.title = curSpin === 0 ? 'Elige primero cuánto gira' : 'Cambiar hacia dónde gira';
  dirBtn.textContent = sentido === 1 ? 'Izq.' : 'Der.';
  dirBtn.className = 'su-sentido';
  dirBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (dirBtn.disabled) return;
    // Al entrar a Frame, por el otro lado se llega al mismo truco dando la vuelta larga
    poner(entra ? gradosPorElOtroLado(todos, idx, lado, curSpin, -sentido) : curSpin, -sentido);
    commitSwitchUpQueueEdit();
    syncSwitchUpScrubberTicks();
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
    b.setAttribute('aria-pressed', String(act));
  });
}

export function renderSwitchUpPickerList() {
  const list = document.getElementById('switchup-picker-list');
  if (!list) return;
  const items = collectTricksFor(state.switchUpFilter, state.switchUpGrooveFilter);
  list.innerHTML = '';
  if (items.length === 0) {
    list.innerHTML = '<div class="py-3 text-center text-[10.5px] text-slate-500">No hay trucos en este grupo</div>';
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
