/* Qué truco sigue en Sorpréndeme. Nunca del mismo tipo que el anterior, y sin repetir los últimos mientras haya otros.
   Los primeros son los que más impresionan, siempre que estén listos. */
import { tieneCaras } from './lista.js';

const PRIMEROS = [['tailslide', 'bs'], ['flip360'], ['lipslide', 'fs']], RECUERDA = 4;
const elegir = (lista, azar) => lista[Math.floor(azar() * lista.length)];

export function crearSorteo(visibles, azar = Math.random) {
  const faltan = PRIMEROS.map(([id, cara]) => ({ truco: visibles.find(t => t.id === id), cara })).filter(f => f.truco), ultimos = [];
  // actual: el truco que está en pantalla. Devuelve { truco, cara, spot }
  return actual => {
    const sirve = t => t !== actual && (!actual || t.familia !== actual.familia), i = faltan.findIndex(f => sirve(f.truco));
    let truco, cara;
    if (i >= 0) [{ truco, cara }] = faltan.splice(i, 1);
    else {
      const otros = visibles.filter(sirve), nuevos = otros.filter(t => !ultimos.includes(t));
      truco = elegir(nuevos.length ? nuevos : otros.length ? otros : visibles, azar);
    }
    ultimos.unshift(truco);
    ultimos.length = Math.min(ultimos.length, RECUERDA);
    return { truco, cara: tieneCaras(truco) ? cara || elegir(['fs', 'bs'], azar) : undefined, spot: elegir(truco.spots, azar) };
  };
}
