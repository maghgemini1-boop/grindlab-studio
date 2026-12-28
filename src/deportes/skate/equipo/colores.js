// Las partes de la tabla y las zapatillas, sus fichas y lo que traen de fábrica. Todo son colores, menos el dibujo de abajo (dibujos.js)
import { DIBUJOS, fichaDibujo, NOMBRES } from './dibujos.js';
import { TONOS } from '../../../comun/avatar/tonos.js';

export const PARTES = [['tabla', 'Tabla'], ['dibujo', 'Dibujo'], ['lija', 'Lija'], ['ruedas', 'Ruedas'], ['ejes', 'Ejes'], ['zapatillas', 'Zapatillas'], ['cordones', 'Cordones']];
export const DE_FABRICA = { tabla: '#ffc83d', dibujo: 'rayo', lija: '#20242f', ruedas: '#f4efe2', ejes: '#9ba7b8', zapatillas: '#ff3d7f', cordones: '#f1ede2' };

const VIVOS = Object.entries(TONOS).map(([nombre, color]) => [color, nombre[0].toUpperCase() + nombre.slice(1)]);
const NEUTROS = [['#f1ede2', 'Hueso'], ['#c99a63', 'Madera'], ['#5a6275', 'Gris'], ['#20242f', 'Negro']];
const FICHAS = {
  tabla: [...VIVOS, ...NEUTROS], lija: [NEUTROS[3], NEUTROS[2], VIVOS[1], VIVOS[0], VIVOS[5], VIVOS[2]],
  ruedas: [['#f4efe2', 'Hueso'], ...VIVOS, NEUTROS[3]], ejes: [['#9ba7b8', 'Acero'], ['#d9b45a', 'Dorado'], NEUTROS[3], VIVOS[7], VIVOS[5]],
  zapatillas: [...NEUTROS, ...VIVOS], cordones: [...VIVOS, NEUTROS[0], NEUTROS[3]]
};
// `tabla`: el color puesto ahora, para mostrar cada dibujo tal como quedaría
export const opciones = (parte, tabla = DE_FABRICA.tabla) => (parte === 'dibujo'
  ? NOMBRES.map(val => ({ val, nombre: DIBUJOS[val][0], color: fichaDibujo(val, tabla) }))
  : FICHAS[parte].map(([val, nombre]) => ({ val, nombre, color: val })));

const esColor = v => /^#[0-9a-f]{6}$/i.test(v), sirve = (parte, v) => (parte === 'dibujo' ? NOMBRES.includes(v) : esColor(v));
// Lo guardado, o de donde venga: lo que falta o no sirve queda de fábrica
export const completar = c => Object.fromEntries(PARTES.map(([parte]) => [parte, c && sirve(parte, c[parte]) ? c[parte].toLowerCase() : DE_FABRICA[parte]]));
const alguno = lista => lista[Math.floor(Math.random() * lista.length)];
export const alAzar = () => Object.fromEntries(PARTES.map(([parte]) => [parte, parte === 'dibujo' ? alguno(NOMBRES) : alguno(FICHAS[parte])[0]]));
