// Las partes del patín de derrapes que se pueden pintar, sus colores y los de fábrica
import { TONOS } from '../../../comun/avatar/tonos.js';

const VIVOS = Object.entries(TONOS).map(([nombre, color]) => [color, nombre[0].toUpperCase() + nombre.slice(1)]);
const HUESO = ['#f1ede2', 'Hueso'], GRIS = ['#5a6275', 'Gris'], NEGRO = ['#20242f', 'Negro'], ACERO = ['#9ba7b8', 'Acero'];
const FICHAS = { bota: [NEGRO, HUESO, GRIS, ...VIVOS], detalles: [...VIVOS, HUESO, NEGRO], chasis: [ACERO, NEGRO, ['#d9b45a', 'Dorado'], ...VIVOS], ruedas: [HUESO, ...VIVOS, NEGRO], nucleos: [HUESO, NEGRO, ...VIVOS] };
export const PARTES = [['bota', 'Bota'], ['detalles', 'Detalles'], ['chasis', 'Chasis'], ['ruedas', 'Ruedas'], ['nucleos', 'Núcleos']];
export const DE_FABRICA = { bota: '#20242f', detalles: '#ff7a30', chasis: '#9ba7b8', ruedas: '#ffc83d', nucleos: '#f1ede2' };
export const opciones = parte => FICHAS[parte].map(([val, nombre]) => ({ val, nombre, color: val }));
