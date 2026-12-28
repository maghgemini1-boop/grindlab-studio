// Lo que el skate recuerda en este navegador: postura, último truco y lugar, y los colores de la tabla. Nunca toca al personaje
import { clavePropia, escribir, readStorageRecord } from '../../../comun/estado/almacen.js';
import { state } from '../../../comun/estado/estado.js';
import { ledgeSideDe } from '../motor/signos.js';
import { sePuedeEn, trucoPorId, trucosVisibles } from './lista.js';
import './estado-skate.js';

const CLAVE = 'grindlab_skate_v1', VISITA = 'grindlab_visita_skate';
const COLORES = clavePropia('grindlab_skate_tabla_v1', 'grindlab_skate_tabla_publico_v1');

// Se llama en cada cambio de truco: si el navegador no deja guardar, un aviso cada vez taparía los que sirven
export function guardarSkate() {
  escribir(CLAVE, { pie: state.pie, truco: state.activeTrickId, obstaculo: state.obstacle, cara: state.cara }, 'tu truco', true);
}
export const ponerLado = () => { state.ledgeSide = ledgeSideDe(state.cara, state.pie); };

// Vuelve a donde quedó. Lo que ya no existe, o no se puede, se ignora
export function recuperarSkate() {
  const d = readStorageRecord(CLAVE, 'tu truco'), truco = trucoPorId(d.truco);
  if (d.pie === 1 || d.pie === -1) state.pie = d.pie;
  if (d.cara === 'fs' || d.cara === 'bs') state.cara = d.cara;
  if (truco && trucosVisibles().includes(truco)) {
    state.activeTrickId = truco.id;
    state.obstacle = sePuedeEn(truco, d.obstaculo) ? d.obstaculo : truco.spot;
  }
  ponerLado();
}
// true si es la primera vez que se abre el skate en este navegador. anotar: desde ahora ya no lo es
export function primeraVisita(anotar = false) {
  let vino = null;
  try { vino = window.localStorage.getItem(VISITA); if (anotar) window.localStorage.setItem(VISITA, '1'); } catch (_) {}
  return !vino;
}

export const leerColores = () => readStorageRecord(COLORES, 'los colores de tu tabla');
export const guardarColores = colores => escribir(COLORES, colores, 'los colores de tu tabla');
