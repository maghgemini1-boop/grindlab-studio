// Lo que se está viendo en un deporte de patines, y lo que recuerda este navegador: lado, lugar y colores
import { state } from '../../estado/estado.js';
import { escribir, readStorageRecord } from '../../estado/almacen.js';
import { infoDe } from '../../parque/medidas.js';

Object.assign(state, { activeTrickId: '', obstacle: 'rail', ledgeSide: 'left', sorpresa: false, freeRide: false, descanso: false, seguir: false, recorrido: false, studyPose: false, switchUpActive: false, switchUpQueue: [] });

// Lo propio del deporte abierto; lo llena prepararPatines()
export const suyo = { id: '', nombre: '', partes: [], opciones: () => [], fabrica: {}, pintar() {}, muestras: [], clases: ['obstaculo', 'piso'], campos: null, palabras: [], tipos: [], niveles: [['basico', 'Básico'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado'], ['pro', 'Pro']] };

// Los trucos que se pueden mostrar: la muestra y los de Estudio. id -> como lo lee ../cuadro.js
export const trucos = new Map();
export const trucoActivo = () => trucos.get(state.activeTrickId);
export const sePuedeEn = (truco, spot) => truco.spots.includes(spot);

const clave = que => `grindlab_${suyo.id}_${que}_v1`;
export const guardarLugar = () => escribir(clave('lugar'), { lado: state.ledgeSide, lugar: state.obstacle }, 'tu lugar', true);
export function recuperarLugar() {
  const d = readStorageRecord(clave('lugar'), 'tu lugar');
  if (d.lado === 'left' || d.lado === 'right') state.ledgeSide = d.lado;
  if (typeof d.lugar === 'string' && Object.hasOwn({ ledge: 1, rail: 1, down_ledge: 1, down_rail: 1, kink_ledge: 1, kink_rail: 1, suelo: 1 }, d.lugar) && infoDe(d.lugar)) state.obstacle = d.lugar;
}
export const leerColores = () => readStorageRecord(clave('colores'), 'los colores de tus patines');
export const guardarColores = c => escribir(clave('colores'), c, 'los colores de tus patines');
