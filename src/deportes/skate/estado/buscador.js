/* El buscador de trucos: entiende otros nombres ("tre flip", "crooks"), sin tildes ni guiones, y Frontside o Backside.
   También cuenta cuántos hay de cada tipo en un nivel. */
import { TEXTOS } from '../datos/textos.js';
import { FAMILIAS, NIVELES, tieneCaras } from './lista.js';

const simple = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const palabrasDe = s => simple(s).split(/[^a-z0-9]+/).filter(Boolean), junto = s => palabrasDe(s).join('');
const CARA = { fs: 'fs', front: 'fs', frontside: 'fs', bs: 'bs', back: 'bs', backside: 'bs' };

const fichas = new Map();
function fichaDe(t) {
  if (!fichas.has(t)) {
    const { frase, tambien } = TEXTOS[t.id], nombres = `${t.nombre} ${tambien}`;
    fichas.set(t, { nombre: junto(t.nombre), nombres: junto(nombres), todo: palabrasDe(`${nombres} ${FAMILIAS[t.familia]} ${NIVELES[t.nivel]} ${frase} ${tieneCaras(t) ? 'fs frontside bs backside' : ''}`) });
  }
  return fichas.get(t);
}
// Los que calzan, con los que se llaman así primero. cara: si se escribió Frontside o Backside
export function buscar(trucos, texto) {
  const palabras = palabrasDe(texto), todo = palabras.join(''), cara = palabras.map(p => CARA[p]).find(Boolean), sinCara = palabras.filter(p => !CARA[p]).join('');
  const puntaje = t => {
    const f = fichaDe(t);
    if (f.nombre === todo) return 4;
    if (sinCara && f.nombre.startsWith(sinCara)) return 3;
    if (f.nombre.includes(todo)) return 2;
    return f.nombres.includes(todo) || palabras.every(p => f.todo.some(o => o.startsWith(p))) ? 1 : 0;
  };
  return { cara, trucos: trucos.map(t => [t, puntaje(t)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([t]) => t) };
}
export const deNivel = (trucos, nivel) => trucos.filter(t => nivel === 'todos' || t.nivel === nivel);
export const cuantos = (trucos, tipo) => trucos.filter(t => tipo === 'todos' || t.familia === tipo).length;
