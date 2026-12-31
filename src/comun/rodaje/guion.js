/* Un guion es un objeto simple que dice qué pasa en una toma (ver METRAJE.md). Aquí va lo que sirve para cualquier deporte: revisar lo escrito y
   avisar con lo que sí se puede poner. Lo que no se dice queda como de fábrica. */
import { ELENCO } from '../avatar/elenco.js';
import { listaAvatares } from '../avatar/guardados.js';
import { DEFAULT_AVATAR, normalizeAvatarConfig } from '../avatar/opciones.js';
import { hayNovedad } from '../base/novedades.js';
import { isPlainRecord } from '../estado/almacen.js';
import { PARQUES, parque } from '../parque/parques.js';
import { FORMATOS } from '../video/rotulo.js';

export const elegir = (que, v, ids, normal) => {
  if (v === undefined || v === null) return normal;
  if (!ids.includes(v)) throw new Error(`Guion: "${v}" no sirve en ${que}. Puede ser: ${ids.join(', ')}`);
  return v;
};
export const numero = (que, v, min, max, normal) => {
  if (v === undefined || v === null) return normal;
  if (typeof v !== 'number' || !(v >= min && v <= max)) throw new Error(`Guion: ${que} va de ${min} a ${max}`);
  return v;
};
// Un nombre como lo escribiría cualquiera: sin tildes, mayúsculas ni signos
export const apodo = nombre => String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function porNombre(que, lista, nombre) {
  const a = apodo(nombre), hay = lista.find(x => x.clave === nombre) || lista.find(x => apodo(x.nombre) === a);
  if (!hay) throw new Error(`Guion: no hay ${que} "${nombre}". ${lista.length ? `Están: ${lista.map(x => x.nombre).join(', ')}` : 'Todavía no hay ninguno'}`);
  return hay;
}

export const personajes = () => [...listaAvatares(), ...ELENCO];
// Un nombre del elenco o de los guardados, o el personaje completo escrito en el guion
export function personaje(p) {
  if (isPlainRecord(p)) return { id: 'guion', nombre: 'Guion', avatar: normalizeAvatarConfig({ ...DEFAULT_AVATAR, ...p }) };
  const hay = personajes(), a = hay.find(x => x.id === p || x.nombre.toLowerCase() === String(p).toLowerCase());
  if (!a) throw new Error(`Guion: no hay un personaje "${p}". Están: ${hay.map(x => x.nombre).join(', ')}`);
  return a;
}
export const luces = () => [...document.querySelectorAll('#opciones-luces button')].map(b => b.dataset.luces);

// Las cámaras de un truco: cómo se escriben, cómo se leen y cuál es en la app
export const CAMARAS = [
  ['tres-cuartos', 'Tres cuartos', '34'], ['cine', 'Cine: cambia sola', 'cine'], ...(hayNovedad('dron') ? [['dron', 'Dron: vuela alrededor', 'dron']] : []), ['frente', 'De frente', 'front'], ['ciudad', 'Desde abajo, con la ciudad', 'ciudad'],
  ['pies', 'Los pies', 'feet'], ['rostro', 'La cara', 'face'], ['arriba', 'Desde arriba', 'top'], ['quieta', 'Quieta, lo ve pasar', 'fija']
];
export function leerCamara(c) {
  const corre = c.corre === undefined ? undefined : [0, 1, 2].map(i => numero('camara.corre', Array.isArray(c.corre) ? c.corre[i] : NaN, -40, 40));
  return { angulo: numero('camara.angulo', c.angulo, -180, 180, undefined), altura: numero('camara.altura', c.altura, -45, 85, undefined), zoom: numero('camara.zoom', c.zoom, 0.2, 6, undefined), corre };
}
// Lo que tiene cualquier guion de un truco. Lo propio de cada deporte lo lee el deporte
export function leerBase(g) {
  if (!isPlainRecord(g)) throw new Error('El guion tiene que ser un objeto');
  const c = isPlainRecord(g.camara) ? g.camara : {}, primero = Array.isArray(g.riders) && isPlainRecord(g.riders[0]) ? g.riders[0].personaje : undefined, quien = g.personaje ?? primero;
  return {
    parque: elegir('parque', g.parque, Object.keys(PARQUES), parque.id), luces: elegir('luces', g.luces, luces(), null), lluvia: typeof g.lluvia === 'boolean' ? g.lluvia : null,
    personaje: quien === undefined || quien === null ? null : personaje(quien), lenta: g.lenta === true, cae: g.cae === true,
    camara: { toma: elegir('camara.toma', c.toma, CAMARAS.map(([id]) => id), 'tres-cuartos'), ...leerCamara(c) }, formato: elegir('formato', g.formato, Object.keys(FORMATOS), 'vertical')
  };
}
