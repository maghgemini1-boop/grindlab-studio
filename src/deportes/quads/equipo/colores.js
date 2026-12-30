// Las partes del patín quad que se pueden pintar, sus colores y los de fábrica
import { TONOS } from '../../../comun/avatar/tonos.js';

const VIVOS = Object.entries(TONOS).map(([nombre, color]) => [color, nombre[0].toUpperCase() + nombre.slice(1)]);
const HUESO = ['#f1ede2', 'Hueso'], MADERA = ['#c99a63', 'Cuero'], GRIS = ['#5a6275', 'Gris'], NEGRO = ['#20242f', 'Negro'], ACERO = ['#9ba7b8', 'Acero'];
const FICHAS = { bota: [HUESO, MADERA, GRIS, NEGRO, ...VIVOS], cordones: [...VIVOS, HUESO, NEGRO], placa: [ACERO, NEGRO, ['#d9b45a', 'Dorado'], ...VIVOS], ruedas: [HUESO, ...VIVOS, NEGRO], freno: [...VIVOS, HUESO, NEGRO] };
export const PARTES = [['bota', 'Bota'], ['cordones', 'Cordones'], ['placa', 'Placa'], ['ruedas', 'Ruedas'], ['freno', 'Freno']];
export const DE_FABRICA = { bota: '#18cdbd', cordones: '#f1ede2', placa: '#20242f', ruedas: '#ff3d7f', freno: '#ffc83d' };
export const opciones = parte => FICHAS[parte].map(([val, nombre]) => ({ val, nombre, color: val }));
