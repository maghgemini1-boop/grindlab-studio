/* Deslizamiento largo: en el bowl, un combo recorre el borde a velocidad natural en vez de quedarse en 7 metros (interruptor bowlLargo). Los tiempos
   del combo no cambian: cada truco y cada cambio duran lo mismo de siempre (ver ritmo.js), y los metros salen de ahí. Con dos trucos son unos 14;
   con tres, cerca de media vuelta. */
import { hayNovedad } from '../../../comun/base/novedades.js';
import { state } from '../../../comun/estado/estado.js';
import { getObstacleInfo, getSideSign } from '../../../comun/parque/medidas.js';
import { avancePorParque, rutaDe } from './peso.js';
import { getResolvedSwitchUpItems } from './switchup-giros.js';
import { ventanasDeCambio } from './switchup.js';
import { armarTramo } from './tramo-largo.js';

const guardados = new Map();
// El del combo que está puesto, o null si va en los metros de siempre
export function tramoLargo() {
  if (!state.switchUpActive || !getObstacleInfo().vuelta || !hayNovedad('bowlLargo')) return null;
  const trucos = getResolvedSwitchUpItems(), sentido = getSideSign();
  if (trucos.length < 2) return null;
  const clave = [sentido, state.switchUpStyle, state.switchUpStartMode, state.switchUpEntryMode, state.switchUpEntrySpin, state.switchUpCuts, ...trucos.map(t => `${t.key}${t.spinOut}${t.dirOut}${t.ladoDelTruco}${t.pose.body.torsoYaw}`)].join('|');
  let tramo = guardados.get(clave);
  if (!tramo) {
    if (guardados.size > 40) guardados.clear();
    guardados.set(clave, tramo = armarTramo(trucos.length, ventanasDeCambio(trucos, sentido)));
  }
  return tramo;
}
// Metros a lo largo del spot en el momento p, para el truco o el combo que está puesto
export function avanceDelTruco(p, tramo = tramoLargo()) { return tramo ? tramo.avance(p) : avancePorParque(p, rutaDe(getObstacleInfo())); }
