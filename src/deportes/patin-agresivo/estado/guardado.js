// Lo que se guarda en el navegador: leer, validar y escribir
import {
  clavePropia, isPlainRecord, normalizeIdArray, readStorageArray, readStorageRecord, writeStorageRecord
} from '../../../comun/estado/almacen.js';
import { BAKED_CONFIG, IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { normalizarQuitados, normalizarSuerte, normalizeSwitchUpConfig } from './paquete.js';
import { normalizarFichas, normalizarPoses, normalizarTrucos } from './pose.js';
import {
  CATEGORY_CONFIG_KEY, cloneDefaultCategoryConfig, CUSTOM_TRICKS_KEY, DEFAULT_CATEGORY_LABELS,
  DEFAULT_CATEGORY_ORDER, DEFAULT_HUD_FAMILY_LABELS, DEFAULT_MODAL_FAMILY_LABELS, HIDDEN_TRICKS_KEY,
  normalizeCategoryConfig, STORAGE_KEY, SWITCHUP_PUBLICO_KEY, SWITCHUP_STORAGE_KEY, TRICK_META_KEY,
  SUERTE_DE_SIEMPRE, SUERTE_KEY, TRICK_ORDER_KEY
} from '../datos/constantes.js';

export { normalizeSwitchUpConfig };

export const guardado = {
  customPoses: {},
  customTricks: {},
  trickMeta: {},
  trickOrder: [],
  hiddenTricks: [],
  categoryConfig: cloneDefaultCategoryConfig(),
  malaSuerte: SUERTE_DE_SIEMPRE, // de cada 100 vueltas, en cuántas se cae (ver motor/caida.js)
  switchUp: { style: 'pop', startMode: 'regular', entryMode: 'direct', entrySpin: 180, exitSpin: 0, exitSpinDir: 1, queue: [] }
};

// Estudio trae tus trucos (datos/mis-trucos.json) para la primera visita; si este navegador ya tiene los suyos, mandan esos.
function hayTrucosGuardados() {
  try {
    return [STORAGE_KEY, CUSTOM_TRICKS_KEY, TRICK_META_KEY, TRICK_ORDER_KEY].some(k => window.localStorage.getItem(k) !== null);
  } catch (_) { return false; }
}
const primeraVisita = !IS_READ_ONLY && Boolean(BAKED_CONFIG) && !hayTrucosGuardados();

if (BAKED_CONFIG && (IS_READ_ONLY || primeraVisita)) {
  if (BAKED_CONFIG.customPoses) guardado.customPoses = normalizarPoses(BAKED_CONFIG.customPoses);
  if (BAKED_CONFIG.customTricks) guardado.customTricks = normalizarTrucos(BAKED_CONFIG.customTricks);
  if (BAKED_CONFIG.trickMeta) guardado.trickMeta = normalizarFichas(BAKED_CONFIG.trickMeta);
  if (Array.isArray(BAKED_CONFIG.trickOrder)) guardado.trickOrder = normalizeIdArray(BAKED_CONFIG.trickOrder);
  if (Array.isArray(BAKED_CONFIG.hiddenTricks)) guardado.hiddenTricks = normalizarQuitados(BAKED_CONFIG.hiddenTricks);
  if (BAKED_CONFIG.categories) guardado.categoryConfig = normalizeCategoryConfig(BAKED_CONFIG.categories);
  if (BAKED_CONFIG.malaSuerte !== undefined) guardado.malaSuerte = normalizarSuerte(BAKED_CONFIG.malaSuerte);
  if (BAKED_CONFIG.switchUp) guardado.switchUp = normalizeSwitchUpConfig(BAKED_CONFIG.switchUp);
}

if (!IS_READ_ONLY) {
  guardado.customPoses = { ...guardado.customPoses, ...normalizarPoses(readStorageRecord(STORAGE_KEY, 'poses')) };
  guardado.customTricks = { ...guardado.customTricks, ...normalizarTrucos(readStorageRecord(CUSTOM_TRICKS_KEY, 'trucos personalizados')) };
  guardado.trickMeta = { ...guardado.trickMeta, ...normalizarFichas(readStorageRecord(TRICK_META_KEY, 'metadatos de trucos')) };
  const storedOrder = readStorageArray(TRICK_ORDER_KEY, 'orden de trucos');
  if (storedOrder.length > 0) guardado.trickOrder = storedOrder;
  const storedHidden = readStorageArray(HIDDEN_TRICKS_KEY, 'trucos ocultos');
  if (storedHidden.length > 0) guardado.hiddenTricks = normalizarQuitados(storedHidden);
  const suerte = readStorageRecord(SUERTE_KEY, 'la mala suerte');
  if (suerte.valor !== undefined) guardado.malaSuerte = normalizarSuerte(suerte.valor);
  const storedCats = readStorageRecord(CATEGORY_CONFIG_KEY, 'categorías');
  if (Object.keys(storedCats).length > 0) {
    guardado.categoryConfig = normalizeCategoryConfig({
      order: Array.isArray(storedCats.order) ? storedCats.order : guardado.categoryConfig.order,
      labels: isPlainRecord(storedCats.labels) ? { ...guardado.categoryConfig.labels, ...storedCats.labels } : guardado.categoryConfig.labels
    });
  }
}
// El Switch-Up que armó cada quien, también en la página pública
const storedSu = readStorageRecord(clavePropia(SWITCHUP_STORAGE_KEY, SWITCHUP_PUBLICO_KEY), 'switch-up');
if (Object.keys(storedSu).length > 0) guardado.switchUp = normalizeSwitchUpConfig(storedSu);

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
export function guardarSuerte(valor) {
  guardado.malaSuerte = normalizarSuerte(valor);
  return writeStorageRecord(SUERTE_KEY, { valor: guardado.malaSuerte }, 'la mala suerte');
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
// Desde aquí lo de la primera visita es del navegador: lo que edites o borres se respeta al volver
if (primeraVisita) {
  writeStorageRecord(STORAGE_KEY, guardado.customPoses, 'las poses');
  saveCustomTricksAndMeta();
  saveTrickLayout();
  saveCategoryConfig();
}
