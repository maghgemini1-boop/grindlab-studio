// Avatares guardados con nombre, y generador al azar
import { BAKED_CONFIG, IS_READ_ONLY } from '../base/arranque.js';
import { AVATAR_VALID, normalizeAvatarConfig, SKATE_COLOR_PARTS } from './opciones.js';

const CLAVE = 'grindlab_avatares_v1';
export const MAX_AVATARES = 40, MAX_NOMBRE = 24;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// Acepta solo elementos con forma correcta; ignora el resto
export function limpiarLista(raw) {
  const vistos = new Set();
  return (Array.isArray(raw) ? raw : []).filter(a => a && typeof a === 'object' && typeof a.id === 'string' && a.id && a.avatar && typeof a.avatar === 'object')
    .filter(a => !vistos.has(a.id) && vistos.add(a.id))
    .slice(0, MAX_AVATARES)
    .map(a => ({ id: a.id, nombre: (typeof a.nombre === 'string' && a.nombre.trim().slice(0, MAX_NOMBRE)) || 'Sin nombre', avatar: normalizeAvatarConfig(a.avatar) }));
}
function leer() {
  try {
    const raw = window.localStorage.getItem(CLAVE);
    return raw === null ? null : limpiarLista(JSON.parse(raw));
  } catch (_) { return null; }
}
const publicados = limpiarLista(BAKED_CONFIG && BAKED_CONFIG.avatares);
// En la página pública, los publicados siempre están y no se pueden borrar; en Estudio son solo el punto de partida
const esFijo = id => IS_READ_ONLY && publicados.some(a => a.id === id);
let propios = leer() || (IS_READ_ONLY ? [] : publicados);

export function listaAvatares() {
  const base = IS_READ_ONLY ? publicados : [];
  return [...base.map(a => ({ ...a, fijo: true })), ...propios.filter(a => !esFijo(a.id))];
}
function guardar() {
  try { window.localStorage.setItem(CLAVE, JSON.stringify(propios)); return true; } catch (_) { return false; }
}
export function nombreLibre() {
  const usados = new Set(listaAvatares().map(a => a.nombre));
  let n = 1;
  while (usados.has(`Avatar ${n}`)) n++;
  return `Avatar ${n}`;
}
// Devuelve el id nuevo; null si la lista está llena o no se pudo guardar
export function agregarAvatar(nombre, avatar) {
  if (propios.length >= MAX_AVATARES) return null;
  const nuevo = limpiarLista([{ id: `av_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, nombre: nombre.trim() || nombreLibre(), avatar }])[0];
  const previos = propios;
  propios = [...propios, nuevo];
  if (guardar()) return nuevo.id;
  propios = previos;
  return null;
}
export function cambiarAvatar(id, cambios) {
  propios = limpiarLista(propios.map(a => (a.id === id ? { ...a, ...cambios } : a)));
  return guardar();
}
export function borrarAvatar(id) {
  propios = propios.filter(a => a.id !== id);
  return guardar();
}
// Importar suma los que falten y actualiza los que ya estaban; no borra ninguno
export function sumarAvatares(raw) {
  const nuevos = limpiarLista(raw), ids = new Set(nuevos.map(a => a.id));
  propios = limpiarLista([...propios.filter(a => !ids.has(a.id)), ...nuevos]);
  return guardar();
}
export const exportarAvatares = () => listaAvatares().map(({ id, nombre, avatar }) => ({ id, nombre, avatar }));

export const mismoAvatar = (a, b) => Object.keys(normalizeAvatarConfig(a)).every(k => a[k] === b[k]);

export function avatarAlAzar(gender = pick(AVATAR_VALID.gender)) {
  const av = { gender };
  Object.keys(AVATAR_VALID).forEach(k => {
    if (k === 'gender') return;
    av[k] = pick(AVATAR_VALID[k]);
    // Accesorios: que no salgan todos a la vez y se alcance a ver la cara
    if (['mask', 'glasses', 'headwear', 'faceDetail'].includes(k) && Math.random() < 0.55) av[k] = 'none';
  });
  SKATE_COLOR_PARTS.forEach(part => { av[part.prop] = pick(part.presets); });
  if (gender === 'female') av.facialHair = 'none';
  av.hoodUp = ['parka', 'hoodie'].includes(av.outerTop) && Math.random() < 0.35;
  return av;
}
