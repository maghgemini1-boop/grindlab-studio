/* Lo que cada persona guarda de sí misma: su apodo, qué patina y en qué lista tiene cada truco. Vive en su navegador, sin cuentas.
   Un truco está en una sola lista a la vez. Junto a cada marca va el nombre del truco: así, estando en el patín, se pueden contar
   también los del skate, que no está cargado. */
import { IS_READ_ONLY } from '../base/arranque.js';
import { hayNovedad } from '../base/novedades.js';
import { escribir, FORBIDDEN_KEYS, isPlainRecord, readStorageRecord } from '../estado/almacen.js';

export const DEPORTES_RIDER = [['patin', 'Patín'], ['skate', 'Skate']];
export const ESQUEMA_RIDER = 'grindlab-rider-v1', MAX_APODO = 24;
const CLAVE = 'grindlab_rider_v1', IDS = ['sale', 'proceso', 'dia'], TOPE = 500;
const esDeporte = d => DEPORTES_RIDER.some(([id]) => id === d);
export const hayRider = () => IS_READ_ONLY && hayNovedad('rider'); // en Estudio no va: ahí se trabaja

const corto = (x, largo) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, largo) : '');
// Acepta solo lo que tenga la forma correcta; ignora el resto
export function limpiarRider(raw) {
  const d = isPlainRecord(raw) ? raw : {}, marcas = {}, totales = {};
  for (const [dep] of DEPORTES_RIDER) {
    const suyas = isPlainRecord(d.marcas) && isPlainRecord(d.marcas[dep]) ? d.marcas[dep] : {};
    marcas[dep] = Object.fromEntries(Object.entries(suyas)
      .filter(([k, m]) => k.length <= 80 && !FORBIDDEN_KEYS.has(k) && isPlainRecord(m) && IDS.includes(m.lista)).slice(0, TOPE)
      .map(([k, m]) => [k, { lista: m.lista, nombre: corto(m.nombre, 60) }]));
    const n = isPlainRecord(d.totales) ? d.totales[dep] : 0;
    totales[dep] = Number.isInteger(n) && n > 0 && n < 10000 ? n : 0;
  }
  const deportes = Array.isArray(d.deportes) ? DEPORTES_RIDER.map(([id]) => id).filter(id => d.deportes.includes(id)) : [];
  return { apodo: corto(d.apodo, MAX_APODO), deportes, marcas, totales, pose: d.pose === 'banca' ? 'banca' : 'pie' }; // pose: cómo se ve en su perfil y en la imagen
}
let rider = limpiarRider(hayRider() ? readStorageRecord(CLAVE, 'tu rider') : {});
const guardar = () => escribir(CLAVE, rider, 'tu rider');

export const elRider = () => rider;
export const hayPerfil = () => rider.deportes.length > 0;
export function guardarPerfil({ apodo, deportes }) {
  const nuevo = limpiarRider({ ...rider, apodo, deportes });
  if (!nuevo.deportes.length) return false;
  rider = nuevo;
  return guardar();
}
export function guardarPose(pose) {
  rider = limpiarRider({ ...rider, pose });
  return guardar();
}
export const marcaDe = (dep, clave) => rider.marcas[dep]?.[clave]?.lista || '';
// Sin lista, el truco queda sin marcar
export function marcar(dep, { clave, nombre }, lista) {
  if (!esDeporte(dep)) return false;
  const suyas = { ...rider.marcas[dep] };
  if (IDS.includes(lista)) suyas[clave] = { lista, nombre: corto(nombre, 60) }; else delete suyas[clave];
  rider = { ...rider, marcas: { ...rider.marcas, [dep]: suyas } };
  return guardar();
}
// Tocar varias veces va pasando por las listas, y al final la quita
export const siguiente = lista => [...IDS, ''][(['', ...IDS].indexOf(lista))];

/* Los trucos de una lista. filas: los que hoy existen en ese deporte, [{ clave, nombre }]. Sin filas (el otro deporte), con los
   nombres guardados. Un truco que ya no existe no se cuenta, pero su marca queda, por si vuelve */
export function deLista(dep, lista, filas = null) {
  const suyas = rider.marcas[dep];
  return filas ? filas.filter(f => suyas[f.clave]?.lista === lista).map(f => f.nombre) : Object.values(suyas).filter(m => m.lista === lista).map(m => m.nombre).filter(Boolean);
}
// Al abrir un deporte se anota cuántos trucos tiene, y los nombres se ponen al día
export function ponerAlDia(dep, filas) {
  const suyas = { ...rider.marcas[dep] };
  let cambio = rider.totales[dep] !== filas.length;
  for (const { clave, nombre } of filas) if (suyas[clave] && suyas[clave].nombre !== nombre) { suyas[clave] = { ...suyas[clave], nombre }; cambio = true; }
  if (!cambio) return;
  rider = limpiarRider({ ...rider, marcas: { ...rider.marcas, [dep]: suyas }, totales: { ...rider.totales, [dep]: filas.length } });
  if (hayPerfil() || DEPORTES_RIDER.some(([d]) => Object.keys(rider.marcas[d]).length)) escribir(CLAVE, rider, 'tu rider', true); // sin nada marcado no se guarda nada
}

// --- La copia: un archivo que la persona guarda por si cambia de teléfono o borra el navegador
export const hacerCopia = avatar => JSON.stringify({ schema: ESQUEMA_RIDER, ...rider, avatar }, null, 1);
// Lo del archivo se suma a lo que ya hay, y si un truco está en los dos, manda el archivo. Devuelve su personaje, o null si no era una copia
export function recuperarCopia(texto) {
  let d = null;
  try { d = JSON.parse(texto); } catch (_) { return null; }
  if (!isPlainRecord(d) || d.schema !== ESQUEMA_RIDER) return null;
  const suyo = limpiarRider(d), antes = rider;
  rider = {
    ...rider, apodo: suyo.apodo || rider.apodo, deportes: DEPORTES_RIDER.map(([id]) => id).filter(id => suyo.deportes.includes(id) || rider.deportes.includes(id)),
    marcas: Object.fromEntries(DEPORTES_RIDER.map(([id]) => [id, { ...rider.marcas[id], ...suyo.marcas[id] }])),
    totales: Object.fromEntries(DEPORTES_RIDER.map(([id]) => [id, rider.totales[id] || suyo.totales[id]]))
  };
  if (!guardar()) { rider = antes; return null; }
  return { avatar: isPlainRecord(d.avatar) ? d.avatar : null };
}
