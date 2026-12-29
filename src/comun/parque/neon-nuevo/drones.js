// Los drones de Localhost Skatepub (interruptor dronesLocalhost). Son los mismos de Neon, con las rutas de vuelos.js
import { calidadBaja } from '../../base/calidad.js';
import { hayNovedad } from '../../base/novedades.js';
import { crearFlota, cruzar } from '../drones.js';
import { ZONA } from './materiales.js';
import { enParque, pasada, RONDAS } from './vuelos.js';

// Devuelve lo que hay que llamar en cada cuadro, o null si están apagados
export function armarDrones(grupo) {
  if (!hayNovedad('dronesLocalhost')) return null;
  const pocos = calidadBaja(), { afuera, adentro } = RONDAS;
  const rondas = [{ ruta: afuera, vel: 3.6, color: ZONA.bowl, haz: true, en: 0.1 }, { ruta: adentro, vel: 4.4, color: ZONA.tubo, caja: true, en: 0.5 }, { ruta: afuera, vel: 3.6, color: ZONA.bar, caja: true, en: 0.6 }];
  return crearFlota({ grupo, cuantos: pocos ? 3 : 5, espera: pocos ? [8, 18] : [4, 11], primera: 3, neones: Object.values(ZONA), aparece: 0.07, apuro: [8.5, 2.6], alLlegar: 0.55, escala: 1.7, rondas: pocos ? rondas.slice(0, 1) : rondas, trazar: (baja, visto) => pasada(...cruzar(visto, enParque(baja))) });
}
