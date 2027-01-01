/* La página /rodaje lleva adentro la app de un deporte, sin botones y con la forma exacta del video. Aquí la app sabe si está ahí:
   lo dice <html data-rodaje>, que pone construir.mjs en dist/rodaje/motor/. */
import { encuadre } from '../camara/camara.js';
import { distanciaQueCabe } from '../camara/cabe.js';

export const EN_RODAJE = typeof document !== 'undefined' && document.documentElement?.dataset?.rodaje !== undefined;

/* El encuadre depende solo de la forma, no de los píxeles: lo que se ve en la página es lo que sale en el video, mida lo que mida la ventana.
   depie: cuánto más se aleja en un video vertical (en skate va de lado, con los brazos abiertos). Devuelve false fuera de Rodaje */
export function encuadreDeRodaje(depie = 0.42, escena = false) {
  if (!EN_RODAJE) return false;
  // En una escena la distancia ya sale de la forma (ver patin-agresivo/interfaz/escena.js)
  if (escena) { Object.assign(encuadre, { lejos: 1, cabe: 0, escala: 1, sube: 0, corre: 0, piso: 0 }); return true; }
  const forma = window.innerWidth / window.innerHeight, angosta = Math.min(1, Math.max(0, (0.9 - forma) / 0.4));
  Object.assign(encuadre, { lejos: forma > 1.2 ? 1.22 : 1 + depie * angosta + 0.12 * (1 - angosta), cabe: distanciaQueCabe(0.86, 1), escala: 1, sube: 0, corre: 0, piso: 0 });
  return true;
}
