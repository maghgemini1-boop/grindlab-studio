// Leer y escribir en el navegador (sirve para cualquier deporte)
import { BAKED_CONFIG, IS_READ_ONLY } from '../base/arranque.js';
import { showToast } from '../interfaz/avisos.js';

export const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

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

export function isPlainRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
export function readStorageRecord(key, label) {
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
  showToast(IS_READ_ONLY ? `No se pudo guardar ${label}: tu navegador no tiene espacio` : `No se pudo guardar ${label}. Exporta una copia JSON.`, true);
}
// En la página pública los trucos no se editan: nada de lo suyo se escribe
export function writeStorageRecord(key, value, label) {
  return IS_READ_ONLY ? true : escribir(key, value, label);
}
/* Lo que sí es de cada visitante (su avatar, su Switch-Up). La página pública y Estudio comparten navegador,
   así que cada una usa su propia clave: ninguna pisa a la otra. Las páginas exportadas que se abren con doble clic
   comparten todas el mismo espacio: cada archivo recuerda lo suyo, para que muestre lo que se exportó en él. */
const DE_ARCHIVO = window.location && window.location.protocol === 'file:' && BAKED_CONFIG && BAKED_CONFIG.exportedAt ? `:${BAKED_CONFIG.exportedAt}` : '';
export const clavePropia = (estudio, publica) => (IS_READ_ONLY ? publica + DE_ARCHIVO : estudio);
// enSilencio: para lo que es solo una comodidad. Si no se puede guardar queda en la consola, sin aviso en la pantalla
export function escribir(key, value, label, enSilencio = false) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    if (enSilencio) console.warn(`[GrindLab] No se pudo guardar ${label}:`, error);
    else reportStorageFailure(label, error);
    return false;
  }
}

export function readStorageArray(key, label) {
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
