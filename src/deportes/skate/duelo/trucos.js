// Los trucos del skate para el modo SKATE: los de la lista que se pueden en ese spot. Los de obstáculo salen por las dos caras
import { FAMILIAS, NIVELES, nivelDe, nombreCompleto, sePuedeEn, tieneCaras, trucoPorId, trucosVisibles } from '../estado/lista.js';

export const NIVELES_DUELO = Object.entries(NIVELES).filter(([id]) => trucosVisibles().some(t => [nivelDe(t), nivelDe(t, 'fs'), nivelDe(t, 'bs')].includes(id)));
export const FAMILIAS_DUELO = Object.entries(FAMILIAS);
export const EXTRAS_DUELO = [['switch', 'Switch']];
export const filasDuelo = spot => trucosVisibles().filter(t => sePuedeEn(t, spot)).flatMap(t => (tieneCaras(t) ? ['fs', 'bs'] : [undefined])
  .map(cara => ({ clave: cara ? `${t.id}:${cara}` : t.id, id: t.id, cara, nombre: nombreCompleto(t, cara), nivel: nivelDe(t, cara), familia: t.familia })));
export const armar = (fila, extras, spot) => ({ clave: fila.clave, id: fila.id, cara: fila.cara, spot, alReves: extras.includes('switch'), nombre: `${extras.includes('switch') ? 'Switch ' : ''}${fila.nombre}`, nivel: NIVELES[fila.nivel] });
export const sirve = t => Boolean(t && trucosVisibles().includes(trucoPorId(t.id)) && sePuedeEn(trucoPorId(t.id), t.spot));
