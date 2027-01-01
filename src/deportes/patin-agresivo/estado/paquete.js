/* El archivo que se exporta e importa: qué campos lleva y cómo se revisa cada uno.
   No toca la pantalla ni el navegador, así también lo usan construir.mjs y las pruebas. */
import { normalizeAvatarConfig } from '../../../comun/avatar/opciones.js';
import {
  normalizeCategoryConfig, SWITCHUP_MAX_ITEMS, VALID_SU_ENTRY_SET, VALID_SU_ENTRY_SPINS, VALID_SU_EXIT_SPINS,
  VALID_SU_START_SET, VALID_SU_TRANS_SPINS, VALID_VARIATIONS_SET
} from '../datos/constantes.js';
import { normalizarAereos } from '../aereos/campos.js';
import { TRICKS } from '../datos/trucos.js';
import { normalizarFichas, normalizarPose, normalizarPoses, normalizarTrucos, tienePose } from './pose.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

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
      out.queue.push({ trickId: id, variation: v, spinOut: sp, dirOut: dr, ...(entry.ladoDelTruco === true && { ladoDelTruco: true }) });
    }
  }
  if (Array.isArray(raw.cuts)) {
    out.cuts = raw.cuts.map(v => Number.isFinite(v) ? v : null);
  }
  return out;
}
const lista = raw => [...new Set((Array.isArray(raw) ? raw : []).filter(id => typeof id === 'string').map(id => id.trim()))].filter(id => id && !FORBIDDEN_KEYS.has(id));

// Trucos quitados del menú: un id de fábrica ("mizou") o una versión ("mizou:topside")
export const normalizarQuitados = raw => lista(raw).filter(id => Boolean(TRICKS[id]) || /.:(normal|topside|negative)$/.test(id));

// Mala suerte: de 0 a 5 caídas por cada 100 vueltas
export const normalizarSuerte = v => (Number.isFinite(Number(v)) ? Math.round(Math.min(5, Math.max(0, Number(v))) * 4) / 4 : 0);

// Lo que llega a la página pública. Un dato nuevo que deba publicarse se agrega aquí
const REVISAR = {
  avatar: normalizeAvatarConfig,
  avatares: raw => (Array.isArray(raw) ? raw : []),
  customPoses: normalizarPoses,
  customTricks: normalizarTrucos,
  trickMeta: normalizarFichas,
  trickOrder: lista,
  hiddenTricks: normalizarQuitados,
  categories: normalizeCategoryConfig,
  switchUp: normalizeSwitchUpConfig,
  malaSuerte: normalizarSuerte,
  aereos: normalizarAereos
};
export const CAMPOS_PUBLICOS = ['exportedAt', ...Object.keys(REVISAR)];

// Devuelve un paquete nuevo, completo y sano; los campos que no venían siguen sin venir
export function normalizarPaquete(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('No se reconocieron datos de GrindLab.');
  const out = {};
  ['schema', 'exportedAt', 'activeTrick'].forEach(k => { if (typeof raw[k] === 'string') out[k] = raw[k]; });
  if (tienePose(raw.activePose)) out.activePose = normalizarPose(raw.activePose);
  Object.keys(REVISAR).forEach(k => { if (raw[k] !== undefined && raw[k] !== null) out[k] = REVISAR[k](raw[k]); });
  return out;
}
/* Lee el texto de un archivo importado. Acepta también una pose suelta. Todo error que lanza se puede mostrar tal cual */
const NO_SIRVE = 'Ese archivo no es una copia de GrindLab o está dañado.';
export function leerPaquete(texto) {
  let raw;
  try { raw = JSON.parse(texto); } catch (_) { throw new Error(NO_SIRVE); }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(NO_SIRVE);
  const suelta = !raw.activePose && tienePose(raw), out = normalizarPaquete(suelta ? { ...raw, activePose: raw } : raw);
  if (!out.activePose && !Object.keys(REVISAR).some(k => out[k] !== undefined)) throw new Error(NO_SIRVE);
  return out;
}
