// Lo que se guarda en el navegador: leer, validar y escribir
import { BAKED_CONFIG, IS_READ_ONLY } from '../base/arranque.js';
import { TRICKS } from '../datos/trucos.js';
import {
  AVATAR_STORAGE_KEY, CATEGORY_CONFIG_KEY, cloneDefaultCategoryConfig, CUSTOM_TRICKS_KEY,
  DEFAULT_CATEGORY_LABELS, DEFAULT_CATEGORY_ORDER, DEFAULT_HUD_FAMILY_LABELS, DEFAULT_MODAL_FAMILY_LABELS,
  FORBIDDEN_KEYS, HIDDEN_TRICKS_KEY, normalizeCategoryConfig, STORAGE_KEY, SWITCHUP_MAX_ITEMS,
  SWITCHUP_STORAGE_KEY, TRICK_META_KEY, TRICK_ORDER_KEY, VALID_SU_ENTRY_SET, VALID_SU_ENTRY_SPINS,
  VALID_SU_EXIT_SPINS, VALID_SU_START_SET, VALID_SU_TRANS_SPINS, VALID_VARIATIONS_SET
} from '../datos/constantes.js';
import { DEFAULT_AVATAR, normalizeAvatarConfig } from '../datos/opciones-avatar.js';
import { showToast } from '../interfaz/avisos.js';

export const guardado = {
  customPoses: {},
  customTricks: {},
  trickMeta: {},
  trickOrder: [],
  hiddenTricks: [],
  categoryConfig: cloneDefaultCategoryConfig(),
  avatar: { ...DEFAULT_AVATAR },
  switchUp: {
  style: 'pop',
  startMode: 'regular',
  entryMode: 'direct',
  entrySpin: 180,
  exitSpin: 0,
  exitSpinDir: 1,
  queue: []
}
};

export function normalizeSwitchUpConfig(raw) {
  const out = {
    style: 'pop',
    startMode: 'regular',
    entryMode: 'direct',
    entrySpin: 180,
    exitSpin: 0,
    exitSpinDir: 1,
    queue: [],
    cuts: []
  };
  if (!raw || typeof raw !== 'object') return out;
  if (raw.style === 'smooth' || raw.style === 'pop') out.style = raw.style;
  if (typeof raw.startMode === 'string' && VALID_SU_START_SET.has(raw.startMode)) out.startMode = raw.startMode;
  if (typeof raw.entryMode === 'string' && VALID_SU_ENTRY_SET.has(raw.entryMode)) out.entryMode = raw.entryMode;
  if (Number.isFinite(raw.entrySpin) && VALID_SU_ENTRY_SPINS.has(raw.entrySpin)) out.entrySpin = raw.entrySpin;
  if (Number.isFinite(raw.exitSpin) && VALID_SU_EXIT_SPINS.has(raw.exitSpin)) out.exitSpin = raw.exitSpin;
  if (raw.exitSpinDir === -1 || raw.exitSpinDir === 1) out.exitSpinDir = raw.exitSpinDir;
  if (Array.isArray(raw.queue)) {
    for (const entry of raw.queue) {
      if (out.queue.length >= SWITCHUP_MAX_ITEMS) break;
      if (!entry || typeof entry !== 'object') continue;
      const id = typeof entry.trickId === 'string' ? entry.trickId.trim() : '';
      if (!id || FORBIDDEN_KEYS.has(id)) continue;
      const v = (typeof entry.variation === 'string' && VALID_VARIATIONS_SET.has(entry.variation)) ? entry.variation : 'normal';
      const sp = (Number.isFinite(entry.spinOut) && VALID_SU_TRANS_SPINS.has(entry.spinOut)) ? entry.spinOut : 0;
      const dr = entry.dirOut === -1 ? -1 : 1;
      out.queue.push({ trickId: id, variation: v, spinOut: sp, dirOut: dr });
    }
  }
  if (Array.isArray(raw.cuts)) {
    out.cuts = raw.cuts.map(v => Number.isFinite(v) ? v : null);
  }
  return out;
}

export function normalizeIdArray(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const id = item.trim();
    if (!id || FORBIDDEN_KEYS.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

if (BAKED_CONFIG && typeof BAKED_CONFIG === 'object') {
  if (BAKED_CONFIG.customPoses) guardado.customPoses = JSON.parse(JSON.stringify(BAKED_CONFIG.customPoses));
  if (BAKED_CONFIG.customTricks) guardado.customTricks = JSON.parse(JSON.stringify(BAKED_CONFIG.customTricks));
  if (BAKED_CONFIG.trickMeta) guardado.trickMeta = JSON.parse(JSON.stringify(BAKED_CONFIG.trickMeta));
  if (Array.isArray(BAKED_CONFIG.trickOrder)) guardado.trickOrder = normalizeIdArray(BAKED_CONFIG.trickOrder);
  if (Array.isArray(BAKED_CONFIG.hiddenTricks)) guardado.hiddenTricks = normalizeIdArray(BAKED_CONFIG.hiddenTricks).filter(id => Boolean(TRICKS[id]));
  if (BAKED_CONFIG.categories) guardado.categoryConfig = normalizeCategoryConfig(BAKED_CONFIG.categories);
  if (BAKED_CONFIG.avatar) guardado.avatar = normalizeAvatarConfig(BAKED_CONFIG.avatar);
  if (BAKED_CONFIG.switchUp) guardado.switchUp = normalizeSwitchUpConfig(BAKED_CONFIG.switchUp);
}

export function isPlainRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function readStorageRecord(key, label) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!isPlainRecord(parsed)) throw new Error('El contenido guardado no es un objeto válido.');
    return parsed;
  } catch (error) {
    console.warn(`[GrindLab] No se pudo leer ${label} del almacenamiento local:`, error);
    return {};
  }
}
function reportStorageFailure(label, error) {
  console.warn(`[GrindLab] No se pudo guardar ${label}:`, error);
  if (typeof showToast === 'function') showToast(`No se pudo guardar ${label}. Exporta una copia JSON.`, true);
}
export function writeStorageRecord(key, value, label) {
  if (IS_READ_ONLY) return true;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    reportStorageFailure(label, error);
    return false;
  }
}

function readStorageArray(key, label) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('El contenido guardado no es una lista válida.');
    return normalizeIdArray(parsed);
  } catch (error) {
    console.warn(`[GrindLab] No se pudo leer ${label} del almacenamiento local:`, error);
    return [];
  }
}

if (!IS_READ_ONLY) {
  guardado.customPoses = { ...guardado.customPoses, ...readStorageRecord(STORAGE_KEY, 'poses') };
  guardado.customTricks = { ...guardado.customTricks, ...readStorageRecord(CUSTOM_TRICKS_KEY, 'trucos personalizados') };
  guardado.trickMeta = { ...guardado.trickMeta, ...readStorageRecord(TRICK_META_KEY, 'metadatos de trucos') };
  const storedOrder = readStorageArray(TRICK_ORDER_KEY, 'orden de trucos');
  if (storedOrder.length > 0) guardado.trickOrder = storedOrder;
  const storedHidden = readStorageArray(HIDDEN_TRICKS_KEY, 'trucos ocultos');
  if (storedHidden.length > 0) guardado.hiddenTricks = storedHidden.filter(id => Boolean(TRICKS[id]));
  const storedCats = readStorageRecord(CATEGORY_CONFIG_KEY, 'categorías');
  if (Object.keys(storedCats).length > 0) {
    guardado.categoryConfig = normalizeCategoryConfig({
      order: Array.isArray(storedCats.order) ? storedCats.order : guardado.categoryConfig.order,
      labels: isPlainRecord(storedCats.labels) ? { ...guardado.categoryConfig.labels, ...storedCats.labels } : guardado.categoryConfig.labels
    });
  }
  const storedAv = readStorageRecord(AVATAR_STORAGE_KEY, 'avatar');
  if (Object.keys(storedAv).length > 0) guardado.avatar = normalizeAvatarConfig({ ...guardado.avatar, ...storedAv });
  const storedSu = readStorageRecord(SWITCHUP_STORAGE_KEY, 'switch-up');
  if (Object.keys(storedSu).length > 0) guardado.switchUp = normalizeSwitchUpConfig(storedSu);
}
export function saveCustomTricksAndMeta() {
  const tricksSaved = writeStorageRecord(CUSTOM_TRICKS_KEY, guardado.customTricks, 'los trucos personalizados');
  const metaSaved = writeStorageRecord(TRICK_META_KEY, guardado.trickMeta, 'los metadatos');
  return tricksSaved && metaSaved;
}
export function saveTrickLayout() {
  const orderSaved = writeStorageRecord(TRICK_ORDER_KEY, guardado.trickOrder, 'el orden de trucos');
  const hiddenSaved = writeStorageRecord(HIDDEN_TRICKS_KEY, guardado.hiddenTricks, 'los trucos ocultos');
  return orderSaved && hiddenSaved;
}
export function saveCategoryConfig() {
  return writeStorageRecord(CATEGORY_CONFIG_KEY, guardado.categoryConfig, 'las categorías');
}
export function getCategoryOrder() {
  return Array.isArray(guardado.categoryConfig.order) ? guardado.categoryConfig.order : DEFAULT_CATEGORY_ORDER;
}
export function getCategoryLabel(id) {
  const lbl = guardado.categoryConfig.labels && guardado.categoryConfig.labels[id];
  return (typeof lbl === 'string' && lbl.trim()) ? lbl.trim() : (DEFAULT_CATEGORY_LABELS[id] || id);
}
function isCategoryLabelCustom(id) {
  return getCategoryLabel(id) !== DEFAULT_CATEGORY_LABELS[id];
}
export function getHudFamilyLabel(id) {
  return isCategoryLabelCustom(id) ? getCategoryLabel(id) : (DEFAULT_HUD_FAMILY_LABELS[id] || getCategoryLabel(id));
}
export function getModalFamilyLabel(id) {
  return isCategoryLabelCustom(id) ? getCategoryLabel(id) : (DEFAULT_MODAL_FAMILY_LABELS[id] || getCategoryLabel(id));
}
export function isCategoryConfigCustom() {
  const order = getCategoryOrder();
  if (order.length !== DEFAULT_CATEGORY_ORDER.length) return true;
  for (let i = 0; i < DEFAULT_CATEGORY_ORDER.length; i++) {
    const defId = DEFAULT_CATEGORY_ORDER[i];
    if (order[i] !== defId) return true;
    if (getCategoryLabel(defId) !== DEFAULT_CATEGORY_LABELS[defId]) return true;
  }
  return false;
}
