// Pestaña "Patines" del Patinador: los colores de cada parte. Van en su propia clave, nunca dentro del personaje
import { guardarColores, leerColores, suyo } from './estado.js';

let puestos = {};
const alguno = lista => lista[Math.floor(Math.random() * lista.length)].val, claves = () => suyo.partes.map(([p]) => p);
const completar = c => Object.fromEntries(claves().map(p => [p, typeof c[p] === 'string' && /^#[0-9a-f]{6}$/i.test(c[p]) ? c[p].toLowerCase() : suyo.fabrica[p]]));
function usar(nuevos) { puestos = completar(nuevos); suyo.pintar(puestos); guardarColores(puestos); }
export function crearEquipo() {
  puestos = completar(leerColores());
  suyo.pintar(puestos);
  return {
    pestana: 'Patines', partes: suyo.partes, opciones: suyo.opciones, leer: p => puestos[p],
    poner: (p, val) => usar({ ...puestos, [p]: val }), vista: (p, val) => suyo.pintar(val ? { ...puestos, [p]: val } : puestos),
    azar: () => usar(Object.fromEntries(claves().map(p => [p, alguno(suyo.opciones(p))]))), fabrica: () => usar(suyo.fabrica), copiar: () => ({ ...puestos }), volver: usar
  };
}
