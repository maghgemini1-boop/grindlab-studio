// Respaldos automáticos
import { comboPropio, saveCustomPoses, saveSwitchUpConfig } from '../estado/estado-patin.js';
import { isPlainRecord, normalizeIdArray } from '../../../comun/estado/almacen.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { aereos, paraExportar } from '../aereos/coleccion.js';
import { normalizarQuitados } from '../estado/paquete.js';
import { normalizeCategoryConfig } from '../datos/constantes.js';
import { normalizeAvatarConfig } from '../../../comun/avatar/opciones.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import {
  guardado, normalizeSwitchUpConfig, saveCategoryConfig, saveCustomTricksAndMeta, saveTrickLayout
} from '../estado/guardado.js';
import { clonePose, getTrickById, getTrickIds, versionDisponible } from '../estado/lista-trucos.js';
import { saveAvatarConfig, state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { populateTrickFamilySelect, renderCategoryFilterButtons } from './categorias.js';
import { populateCopyPoseSelect } from './calibrador.js';
import { syncUI } from './sincronizar.js';
import { pruneSwitchUpQueue, refreshSwitchUpPanel } from './switchup-cola.js';
import { syncAvatarUI } from '../../../comun/interfaz/panel-avatar.js';

// --- Respaldos: copia completa antes de cada acción que puede perder trabajo
const BACKUP_KEY = 'grindlab_backups_v1';
const BACKUP_MAX = 8;
let backups = [];

function collectBackupData() {
  return JSON.parse(JSON.stringify({
    customPoses: guardado.customPoses, customTricks: guardado.customTricks, trickMeta: guardado.trickMeta, trickOrder: guardado.trickOrder, hiddenTricks: guardado.hiddenTricks,
    categories: guardado.categoryConfig, avatar: state.avatar, switchUp: comboPropio(), ...paraExportar(),
    draft: state.poseDirty ? { trickId: state.activeTrickId, variation: state.variation, pose: clonePose(state.activePose) } : null
  }));
}
function persistBackups() {
  // Si no cabe, descarta los más antiguos hasta que quepa.
  for (;;) {
    try {
      window.localStorage.setItem(BACKUP_KEY, JSON.stringify(backups));
      return true;
    } catch (error) {
      if (backups.length <= 1) {
        console.warn('[GrindLab] No se pudo guardar el respaldo:', error);
        return false;
      }
      backups.pop();
    }
  }
}
export function createBackup(reason) {
  if (IS_READ_ONLY) return true;
  const data = collectBackupData();
  if (backups.length && JSON.stringify(backups[0].data) === JSON.stringify(data)) backups.shift();
  backups.unshift({ at: new Date().toISOString(), reason, data });
  backups = backups.slice(0, BACKUP_MAX);
  const ok = persistBackups();
  renderBackupList();
  if (!ok) showToast('El respaldo solo dura esta sesión: exporta una copia .json', true);
  return ok;
}
function restoreBackup(backup) {
  const d = JSON.parse(JSON.stringify(backup.data));
  createBackup('Antes de restaurar un respaldo');
  guardado.customPoses = d.customPoses;
  guardado.customTricks = isPlainRecord(d.customTricks) ? d.customTricks : {};
  guardado.trickMeta = isPlainRecord(d.trickMeta) ? d.trickMeta : {};
  guardado.trickOrder = normalizeIdArray(d.trickOrder);
  guardado.hiddenTricks = normalizarQuitados(d.hiddenTricks);
  guardado.categoryConfig = normalizeCategoryConfig(d.categories);
  state.avatar = normalizeAvatarConfig(d.avatar);
  const su = normalizeSwitchUpConfig(d.switchUp);
  Object.assign(state, {
    switchUpStyle: su.style, switchUpStartMode: su.startMode, switchUpEntryMode: su.entryMode, switchUpEntrySpin: su.entrySpin,
    switchUpExitSpin: su.exitSpin, switchUpExitSpinDir: su.exitSpinDir, switchUpQueue: su.queue,
    switchUpCuts: Array.isArray(su.cuts) ? su.cuts.slice() : []
  });
  if (Array.isArray(d.aereos)) aereos.sumar(d.aereos); // vuelven los borrados; los de ahora se quedan
  saveCustomPoses();
  saveCustomTricksAndMeta();
  saveTrickLayout();
  saveCategoryConfig();
  saveAvatarConfig();
  saveSwitchUpConfig();

  const ids = getTrickIds();
  const draft = d.draft && versionDisponible(d.draft.trickId, d.draft.variation) ? d.draft : null;
  if (draft) { state.activeTrickId = draft.trickId; state.variation = draft.variation; }
  else if (state.activeTrickId !== 'custom' && !versionDisponible(state.activeTrickId, state.variation)) { state.activeTrickId = ids[0]; state.variation = 'normal'; }
  if (!trickSupportsVariation(getTrickById(state.activeTrickId))) state.variation = 'normal';
  loadPoseForCurrentTrick();
  if (draft) { state.activePose = clonePose(draft.pose); state.poseDirty = true; }
  pruneSwitchUpQueue();
  renderCategoryFilterButtons();
  populateTrickFamilySelect();
  populateCopyPoseSelect();
  rebuildAvatar();
  syncAvatarUI();
  if (state.sheet === 'switchup') refreshSwitchUpPanel();
  syncUI();
  updateSceneForProgress(state.progress);
  showToast('Respaldo restaurado');
}
function renderBackupList() {
  const list = document.getElementById('backup-list');
  list.textContent = '';
  if (!backups.length) {
    const empty = document.createElement('div');
    empty.className = 'text-[11px] text-slate-500';
    empty.textContent = 'Todavía no hay respaldos.';
    list.appendChild(empty);
  }
  backups.forEach(b => {
    const row = document.createElement('div');
    row.className = 'flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/5';
    const text = document.createElement('div');
    text.className = 'flex-1 min-w-0';
    const title = document.createElement('div');
    title.className = 'text-[11px] font-semibold text-slate-200 truncate';
    title.textContent = title.title = String(b.reason || 'Respaldo');
    const when = document.createElement('div');
    when.className = 'text-[10px] text-slate-400';
    const date = new Date(b.at);
    const count = Object.keys(b.data.customPoses).length;
    when.textContent = `${Number.isNaN(date.getTime()) ? '' : date.toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' · '}${count} ${count === 1 ? 'pose' : 'poses'}`;
    text.append(title, when);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'h-7 px-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] font-semibold text-slate-200 shrink-0 transition';
    btn.textContent = 'Restaurar';
    btn.title = 'Vuelve a este punto. Antes respalda lo que tienes ahora';
    btn.addEventListener('click', () => restoreBackup(b));
    row.append(text, btn);
    list.appendChild(row);
  });
}

export function conectarRespaldos() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(BACKUP_KEY) || '[]');
    if (Array.isArray(stored)) backups = stored.filter(b => isPlainRecord(b) && isPlainRecord(b.data) && isPlainRecord(b.data.customPoses)).slice(0, BACKUP_MAX);
  } catch (error) {
    console.warn('[GrindLab] No se pudieron leer los respaldos:', error);
  }
  document.getElementById('btn-backup-now').addEventListener('click', () => {
    if (createBackup('Respaldo manual')) showToast('Respaldo creado');
  });
  renderBackupList();
}
