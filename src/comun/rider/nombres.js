/* Cómo se llaman las listas y la sección. Las palabras están en textos/rider.txt, para cambiarlas sin tocar código.
   Si ahí falta una, va la de siempre: un nombre mal escrito nunca bota la página. Los ids (sale, proceso, dia) no cambian
   nunca: están en lo que cada persona ya guardó. */
import fuente from '../../../textos/rider.txt';

const DE_SIEMPRE = { seccion: 'Mi rider', 'lista.sale': 'Me sale', 'lista.proceso': 'En eso estoy', 'lista.dia': 'Algún día' };
const LARGO = 22;
export function leerNombres(texto) {
  const hay = {};
  let clave = null;
  for (const linea of String(texto).replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const marca = linea.match(/^\s*\[([^\]]+)\]\s*$/);
    if (marca) clave = marca[1];
    else if (clave && linea.trim() && !linea.startsWith('#') && !hay[clave]) hay[clave] = linea.trim().slice(0, LARGO);
  }
  return Object.fromEntries(Object.entries(DE_SIEMPRE).map(([k, v]) => [k, hay[k] || v]));
}
const nombres = leerNombres(fuente);
export const SECCION = nombres.seccion;
export const LISTAS = ['sale', 'proceso', 'dia'].map(id => [id, nombres[`lista.${id}`]]);
export const nombreDeLista = id => (LISTAS.find(([l]) => l === id) || [])[1] || '';
