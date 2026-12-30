// Lo que el modo SKATE recuerda en este navegador, por deporte: la configuración y la partida a medias (si se bloquea el teléfono, sigue ahí)
import { escribir, readStorageRecord } from '../estado/almacen.js';

const LARGO = 14; // letras de un nombre
const clave = (id, que) => `grindlab_duelo_${id}_${que}`;
export const nombreLimpio = (texto, i) => String(texto || '').replace(/\s+/g, ' ').trim().slice(0, LARGO) || `Rider ${i + 1}`;
const lista = (x, deEstos) => (Array.isArray(x) ? x.filter(v => deEstos.includes(v)) : null);

// deporte: { id, palabras, niveles, familias, extras }, como en index.js
export function leerAjustes({ id, palabras, niveles, familias, extras }) {
  const d = readStorageRecord(clave(id, 'ajustes'), 'el modo SKATE'), ids = x => x.map(([k]) => k);
  const sus = lista(d.niveles, ids(niveles));
  return {
    palabra: palabras.includes(d.palabra) ? d.palabra : palabras[0],
    nombres: [0, 1].map(i => (Array.isArray(d.nombres) && typeof d.nombres[i] === 'string' ? d.nombres[i].slice(0, LARGO) : '')),
    avatares: [0, 1].map(i => (Array.isArray(d.avatares) && typeof d.avatares[i] === 'string' ? d.avatares[i] : null)), // ids; null: el que toque (avatares.js)
    niveles: sus && sus.length ? sus : ids(niveles).slice(0, 2), // parte con lo básico y lo intermedio
    sin: lista(d.sin, ids(familias)) || [],
    extras: lista(d.extras, ids(extras)) || [],
    ultima: d.ultima !== false
  };
}
export const guardarAjustes = (id, ajustes) => escribir(clave(id, 'ajustes'), ajustes, 'el modo SKATE', true);

const esPartida = p => p && typeof p.palabra === 'string' && [p.nombres, p.letras, p.hizo].every(x => Array.isArray(x) && x.length === 2) && p.letras.every(n => Number.isInteger(n) && n >= 0 && n <= p.palabra.length) && p.pierde === null;
export function leerJuego(id) {
  const j = readStorageRecord(clave(id, 'partida'), 'la partida');
  return esPartida(j.partida) && j.truco && Array.isArray(j.vistos) && Array.isArray(j.atras) ? j : null;
}
export const guardarJuego = (id, juego) => escribir(clave(id, 'partida'), juego || {}, 'la partida', true);
