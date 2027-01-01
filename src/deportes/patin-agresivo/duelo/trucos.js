/* Los trucos del patín para el modo SKATE: salen de la lista de la persona (los suyos incluidos), y aquí solo se les suma cómo entra y
   cómo sale. Nunca se toca una pose. */
import { DIFFICULTY_META } from '../datos/trucos.js';
import { getCategoryLabel, guardado } from '../estado/guardado.js';
import { getValidExitSpinsForTrick } from '../estado/giros.js';
import { extractPoseFromEntry, sePuedeElegir } from '../estado/lista-trucos.js';
import { buildDefaultPoseFor } from '../estado/pose-activa.js';
import { nivelDe, trucosDe } from '../estado/tipos.js';
import { entradasQueCalzan, giro } from '../motor/free-ride.js';

export const NIVELES_DUELO = Object.entries(DIFFICULTY_META).map(([id, m]) => [id, m.label]);
export const EXTRAS_DUELO = [['switch', 'Switch'], ['fakie', 'Fakie'], ['entrada', 'Giro al entrar'], ['salida', 'Giro al salir'], ['cambio', 'Cambio de truco']];
const familiaDe = f => (f.variacion === 'normal' ? f.t.family : f.variacion);
export const familiasDuelo = () => ['soul', 'groove', 'topside', 'negative', 'custom'].map(id => [id, getCategoryLabel(id)]);
export const filasDuelo = () => trucosDe('all', 'todos').map(f => ({ ...f, nivel: nivelDe(f.t), familia: familiaDe(f) }));

const azar = lista => lista[Math.floor(Math.random() * lista.length)];
const NOMBRE_ENTRADA = { alleyoop: 'Alley-Oop', truespin: 'Truespin' };
/* Un truco listo para mostrar. lado: el natural de la persona; en Switch va por el otro. `valores` es lo que va al estado, sin la pose */
export function armarValores(fila, extras, filas, { spot, lado }) {
  const lleva = e => extras.includes(e), { t, variacion } = fila, startMode = lleva('fakie') ? 'fakie' : 'regular';
  let entryMode = lleva('entrada') ? azar(['alleyoop', 'truespin']) : 'direct';
  const grados = entryMode === 'direct' ? [] : entradasQueCalzan({ t, variacion }, startMode, entryMode);
  if (!grados.length) entryMode = 'direct';
  const entrySpin = grados.length ? giro(grados) : t.family === 'groove' ? 270 : 180;
  const otras = filas.filter(f => f.clave !== fila.clave), segundo = lleva('cambio') && otras.length ? azar(otras) : null;
  const exitSpin = lleva('salida') ? giro(getValidExitSpinsForTrick((segundo || fila).t).filter(Boolean)) : 0, exitSpinDir = azar([1, -1]);
  const cola = [fila, ...(segundo ? [segundo] : [])].map(f => ({ trickId: f.t.id, variation: f.variacion, spinOut: 0, dirOut: 1, ladoDelTruco: true }));
  const nombre = `${lleva('switch') ? 'Switch ' : ''}${startMode === 'fakie' ? 'Fakie ' : ''}${entryMode === 'direct' ? '' : `${NOMBRE_ENTRADA[entryMode]} ${entrySpin}° `}${fila.nombre}${segundo ? ` → ${segundo.nombre}` : ''}${exitSpin ? ` · ${exitSpin}° Out` : ''}`;
  return {
    clave: fila.clave, nombre, nivel: DIFFICULTY_META[fila.nivel].label, spot,
    valores: {
      obstacle: spot, sitio: null, ledgeSide: lleva('switch') ? (lado === 'left' ? 'right' : 'left') : lado, studyPose: false, legCollision: true,
      activeTrickId: t.id, variation: variacion, startMode, entryMode, entrySpin, exitSpin, exitSpinDir,
      switchUpActive: Boolean(segundo), switchUpQueue: cola, switchUpCuts: [], switchUpStyle: 'pop', switchUpStartMode: startMode, switchUpEntryMode: entryMode, switchUpEntrySpin: entrySpin, switchUpExitSpin: exitSpin, switchUpExitSpinDir: exitSpinDir
    }
  };
}
// ¿Todavía existe? Pudo cambiar la lista, o el parque, desde que se guardó la partida
export const sirve = (truco, spots) => Boolean(truco && truco.valores && spots.includes(truco.valores.obstacle) && Array.isArray(truco.valores.switchUpQueue) && truco.valores.switchUpQueue.length && truco.valores.switchUpQueue.every(c => sePuedeElegir(c.trickId, c.variation)));
export const conPose = v => ({ ...v, activePose: extractPoseFromEntry(guardado.customPoses[`${v.activeTrickId}:${v.variation}`]) || buildDefaultPoseFor(v.activeTrickId, v.variation) });
