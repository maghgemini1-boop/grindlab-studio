// Leer y escribir en el navegador (sirve para cualquier deporte)
import { IS_READ_ONLY } from '../base/arranque.js';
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
  showToast(`No se pudo guardar ${label}. Exporta una copia JSON.`, true);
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
