// Importar y validar un respaldo
import { sumarAvatares } from '../../../comun/avatar/guardados.js';
import { saveCustomPoses, saveSwitchUpConfig } from '../estado/estado-patin.js';
import { FORBIDDEN_KEYS, isPlainRecord, normalizeIdArray } from '../../../comun/estado/almacen.js';
import { DIFFICULTY_META } from '../datos/trucos.js';
import { normalizeCategoryConfig } from '../datos/constantes.js';
import { normalizeAvatarConfig } from '../../../comun/avatar/opciones.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import {
  guardado, guardarSuerte, normalizeSwitchUpConfig, saveCategoryConfig, saveCustomTricksAndMeta, saveTrickLayout
} from '../estado/guardado.js';
import { aereos } from '../aereos/coleccion.js';
import { leerPaquete, normalizarQuitados } from '../estado/paquete.js';
import { clonePose, getTrickById, getTrickIds, versionDisponible } from '../estado/lista-trucos.js';
import { saveAvatarConfig, state } from '../../../comun/estado/estado.js';
import { commitCurrentPoseToStorage, loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { normalizeSwitchUpCuts } from '../motor/switchup.js';
import { activeCamKeys } from '../../../comun/camara/camara.js';
import { populateTrickFamilySelect, renderCategoryFilterButtons } from './categorias.js';
import { populateCopyPoseSelect } from './calibrador.js';
import { syncUI } from './sincronizar.js';
import { pruneSwitchUpQueue, refreshSwitchUpPanel } from './switchup-cola.js';
import { syncAvatarUI } from '../../../comun/interfaz/panel-avatar.js';
import { createBackup } from './respaldos.js';
import { syncMalaSuerte } from './mala-suerte.js';

export const elImportModal = document.getElementById('import-modal');
const elImportInput = document.getElementById('import-json-input');
const elImportFile = document.getElementById('import-file-input');
const elImportFileName = document.getElementById('import-file-name');
const VALID_IMPORT_SURFACES = new Set(['soul', 'grove_ext', 'hblock', 'grove_int', 'negative', 'air']);
const VALID_IMPORT_FAMILIES = new Set(['soul', 'groove', 'topside', 'negative', 'custom']);
const VALID_IMPORT_START_MODES = new Set(['regular', 'fakie']);
const VALID_IMPORT_ENTRY_MODES = new Set(['direct', 'alleyoop', 'truespin']);
const VALID_IMPORT_ENTRY_SPINS = new Set([180, 270, 360, 450, 540, 630, 720]);

function validateImportedIdList(arr, kind) {
  if (!Array.isArray(arr)) throw new Error(`${kind}: se esperaba un arreglo JSON.`);
  if (arr.length > 500) throw new Error(`${kind}: demasiados elementos.`);
  for (const id of arr) {
    if (typeof id !== 'string' || !id.trim() || FORBIDDEN_KEYS.has(id)) {
      throw new Error(`${kind}: ID inválido.`);
    }
  }
  return true;
}

function validateImportedPose(pose) {
  if (!isPlainRecord(pose) || !isPlainRecord(pose.ledgeFoot) || !isPlainRecord(pose.outerFoot) || !isPlainRecord(pose.body)) return false;
  const footNumeric = ['z', 'x', 'y', 'yaw', 'pitch', 'roll'];
  for (const foot of [pose.ledgeFoot, pose.outerFoot]) {
    if (typeof foot.surface !== 'string' || !VALID_IMPORT_SURFACES.has(foot.surface)) return false;
    if (footNumeric.some(key => foot[key] !== undefined && !Number.isFinite(foot[key]))) return false;
  }
  for (const [key, value] of Object.entries(pose.body)) {
    if (FORBIDDEN_KEYS.has(key)) return false;
    if (typeof value === 'number' && !Number.isFinite(value)) return false;
    if (typeof value === 'object' && value !== null) return false;
  }
  return true;
}
function validateImportedMap(map, kind) {
  if (!isPlainRecord(map)) throw new Error(`${kind}: se esperaba un objeto JSON.`);
  const keys = Object.keys(map);
  if (keys.length > 500) throw new Error(`${kind}: demasiados elementos.`);
  for (const key of keys) {
    if (!key.trim() || FORBIDDEN_KEYS.has(key)) throw new Error(`${kind}: clave no permitida.`);
    const entry = map[key];
    if (!isPlainRecord(entry)) throw new Error(`${kind}: elemento inválido (${key}).`);
    if (kind === 'customPoses') {
      const pose = entry.pose !== undefined ? entry.pose : entry;
      if (!validateImportedPose(pose)) throw new Error(`Pose inválida o incompleta (${key}).`);
      if (entry.params !== undefined) {
        if (!isPlainRecord(entry.params)) throw new Error(`Parámetros inválidos (${key}).`);
        if (entry.params.startMode !== undefined && !VALID_IMPORT_START_MODES.has(entry.params.startMode)) {
          throw new Error(`startMode inválido (${key}).`);
        }
        if (entry.params.entryMode !== undefined && !VALID_IMPORT_ENTRY_MODES.has(entry.params.entryMode)) {
          throw new Error(`entryMode inválido (${key}).`);
        }
        if (entry.params.entrySpin !== undefined && !VALID_IMPORT_ENTRY_SPINS.has(entry.params.entrySpin)) {
          throw new Error(`entrySpin inválido (${key}).`);
        }
      }
    }
    if (kind === 'customTricks') {
      if (key === 'custom') throw new Error(`ID de truco reservado (${key}).`);
      if (entry.id !== undefined && (typeof entry.id !== 'string' || !entry.id.trim())) {
        throw new Error(`ID de truco inválido (${key}).`);
      }
      if (typeof entry.name !== 'string' || !entry.name.trim()) throw new Error(`Truco sin nombre válido (${key}).`);
      if (!validateImportedPose(entry.pose)) throw new Error(`Truco sin pose válida (${key}).`);
      if (entry.family !== undefined && !VALID_IMPORT_FAMILIES.has(entry.family)) {
        throw new Error(`Familia inválida en truco (${key}).`);
      }
      if (entry.difficulty !== undefined && !DIFFICULTY_META[entry.difficulty]) {
        throw new Error(`Dificultad inválida en truco (${key}).`);
      }
    }
    if (kind === 'trickMeta') {
      if (entry.name !== undefined && typeof entry.name !== 'string') throw new Error(`Nombre inválido en metadatos (${key}).`);
      if (entry.family !== undefined && !VALID_IMPORT_FAMILIES.has(entry.family)) throw new Error(`Familia inválida en metadatos (${key}).`);
      if (entry.note !== undefined && typeof entry.note !== 'string') throw new Error(`Nota inválida en metadatos (${key}).`);
      if (entry.description !== undefined && typeof entry.description !== 'string') throw new Error(`Descripción inválida en metadatos (${key}).`);
      if (entry.difficulty !== undefined && !DIFFICULTY_META[entry.difficulty]) throw new Error(`Dificultad inválida en metadatos (${key}).`);
    }
  }
  return true;
}

export function conectarImportar() {
  document.getElementById('btn-open-import').addEventListener('click', () => {
    activeCamKeys.clear();
    elImportInput.value = ''; elImportFile.value = ''; elImportFileName.textContent = 'Ningún archivo';
    elImportModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-import').addEventListener('click', () => elImportModal.classList.add('hidden'));
  document.getElementById('btn-cancel-import').addEventListener('click', () => elImportModal.classList.add('hidden'));
  elImportFile.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    elImportFileName.textContent = file.name;
    const reader = new FileReader();
    reader.onload = () => { elImportInput.value = String(reader.result || ''); };
    reader.readAsText(file);
  });

  document.getElementById('btn-confirm-import').addEventListener('click', () => {
    try {
      const raw = elImportInput.value.trim();
      if (!raw) throw new Error('El contenido está vacío.');
      if (raw.length > 5 * 1024 * 1024) throw new Error('El JSON supera el límite de 5 MB.');
      const parsed = leerPaquete(raw);
      if (!isPlainRecord(parsed) || !(parsed.customPoses || parsed.customTricks || parsed.trickMeta || parsed.activePose || parsed.ledgeFoot || parsed.avatar || parsed.avatares || parsed.trickOrder || parsed.hiddenTricks || parsed.categories || parsed.switchUp || parsed.malaSuerte || parsed.aereos)) throw new Error('No se reconocieron datos de GrindLab.');

      // Validar todo antes de modificar el estado: una importación fallida no aplica cambios parciales.
      if (parsed.customPoses !== undefined) validateImportedMap(parsed.customPoses, 'customPoses');
      if (parsed.customTricks !== undefined) validateImportedMap(parsed.customTricks, 'customTricks');
      if (parsed.trickMeta !== undefined) validateImportedMap(parsed.trickMeta, 'trickMeta');
      if (parsed.trickOrder !== undefined) validateImportedIdList(parsed.trickOrder, 'trickOrder');
      if (parsed.hiddenTricks !== undefined) validateImportedIdList(parsed.hiddenTricks, 'hiddenTricks');
      if (parsed.categories !== undefined) {
        if (!isPlainRecord(parsed.categories)) throw new Error('categories: se esperaba un objeto JSON.');
        if (parsed.categories.order !== undefined) validateImportedIdList(parsed.categories.order, 'categories.order');
        if (parsed.categories.labels !== undefined) {
          if (!isPlainRecord(parsed.categories.labels)) throw new Error('categories.labels: se esperaba un objeto JSON.');
          for (const [ck, cv] of Object.entries(parsed.categories.labels)) {
            if (FORBIDDEN_KEYS.has(ck) || typeof cv !== 'string' || cv.length > 40) {
              throw new Error(`categories.labels: valor inválido (${ck}).`);
            }
          }
        }
      }
      const singlePose = parsed.activePose || (parsed.ledgeFoot && parsed.outerFoot && parsed.body ? parsed : null);
      if (singlePose && !validateImportedPose(singlePose)) throw new Error('La pose principal no tiene una estructura válida.');

      createBackup('Antes de importar');
      if (parsed.customTricks) {
        const normalizedTricks = {};
        for (const [k, entry] of Object.entries(parsed.customTricks)) {
          normalizedTricks[k] = {
            ...entry,
            id: k,
            name: entry.name.trim(),
            family: entry.family || 'custom',
            difficulty: entry.difficulty || 'intermedio',
            pose: clonePose(entry.pose)
          };
        }
        guardado.customTricks = { ...guardado.customTricks, ...normalizedTricks };
      }
      if (parsed.trickMeta) guardado.trickMeta = { ...guardado.trickMeta, ...parsed.trickMeta };
      if (parsed.customPoses) guardado.customPoses = { ...guardado.customPoses, ...parsed.customPoses };
      if (parsed.trickOrder !== undefined) guardado.trickOrder = normalizeIdArray(parsed.trickOrder);
      if (parsed.hiddenTricks !== undefined) guardado.hiddenTricks = normalizarQuitados(parsed.hiddenTricks);
      let savedCategories = true;
      if (parsed.categories !== undefined) {
        guardado.categoryConfig = normalizeCategoryConfig(parsed.categories);
        savedCategories = saveCategoryConfig();
        renderCategoryFilterButtons();
        populateTrickFamilySelect();
      }
      if (parsed.malaSuerte !== undefined) { guardarSuerte(parsed.malaSuerte); syncMalaSuerte(); }
      if (parsed.switchUp !== undefined) {
        if (!isPlainRecord(parsed.switchUp)) throw new Error('switchUp: se esperaba un objeto JSON.');
        const normSu = normalizeSwitchUpConfig(parsed.switchUp);
        state.switchUpStyle = normSu.style;
        state.switchUpStartMode = normSu.startMode;
        state.switchUpEntryMode = normSu.entryMode;
        state.switchUpEntrySpin = normSu.entrySpin;
        state.switchUpExitSpin = normSu.exitSpin;
        state.switchUpExitSpinDir = normSu.exitSpinDir;
        state.switchUpQueue = normSu.queue;
        state.switchUpCuts = Array.isArray(normSu.cuts) ? normSu.cuts.slice() : [];
        normalizeSwitchUpCuts(state.switchUpQueue.length);
        saveSwitchUpConfig();
      }
      if (parsed.aereos) aereos.sumar(parsed.aereos); // se suman: los que ya había siguen igual
      if (parsed.avatares) sumarAvatares(parsed.avatares);
      if (parsed.avatar && isPlainRecord(parsed.avatar)) {
        state.avatar = normalizeAvatarConfig(parsed.avatar);
        saveAvatarConfig();
        rebuildAvatar();
      }
      syncAvatarUI();
      // Una exportación completa trae su truco activo: se abre ese truco. Su pose no se guarda
      // encima del que estaba abierto; solo una pose suelta se aplica al truco actual.
      let importedActive = null;
      if (singlePose && typeof parsed.activeTrick === 'string') {
        const cut = parsed.activeTrick.lastIndexOf(':');
        const id = cut > 0 ? parsed.activeTrick.slice(0, cut) : parsed.activeTrick;
        const variation = cut > 0 ? parsed.activeTrick.slice(cut + 1) : 'normal';
        const t = versionDisponible(id, variation) ? getTrickById(id) : null;
        if (t) {
          state.activeTrickId = id;
          state.variation = trickSupportsVariation(t) && ['normal', 'topside', 'negative'].includes(variation) ? variation : 'normal';
          importedActive = clonePose(singlePose);
        }
      }
      if (singlePose && !importedActive && !parsed.customPoses) {
        state.activePose = clonePose(singlePose);
        if (state.activeTrickId === 'custom') {
          state.manualBasePose = clonePose(singlePose);
        } else {
          commitCurrentPoseToStorage();
        }
      }
      const savedTricks = saveCustomTricksAndMeta();
      const savedPoses = saveCustomPoses();
      const savedLayout = saveTrickLayout();
      const validIdsAfterImport = getTrickIds();
      if (state.activeTrickId !== 'custom' && !versionDisponible(state.activeTrickId, state.variation)) {
        state.activeTrickId = validIdsAfterImport[0];
        state.variation = 'normal';
      }
      pruneSwitchUpQueue();
      if (state.sheet === 'switchup') refreshSwitchUpPanel();
      loadPoseForCurrentTrick(); populateCopyPoseSelect();
      if (importedActive && JSON.stringify(clonePose(state.activePose)) !== JSON.stringify(importedActive)) {
        state.activePose = importedActive; // cambios que no estaban guardados al exportar
        state.poseDirty = true;
      }
      elImportModal.classList.add('hidden'); syncUI();
      const allSaved = savedTricks && savedPoses && savedLayout && savedCategories;
      showToast(allSaved ? 'Base JSON importada' : 'Importada en esta sesión; revisa el almacenamiento', !allSaved);
    } catch (error) {
      console.warn('[GrindLab] Importación JSON rechazada:', error);
      showToast(error && error.message ? error.message : 'JSON inválido', true);
    }
  });
}
