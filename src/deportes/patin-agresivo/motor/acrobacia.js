/* Los números de un aéreo: cuánto gira, cuántos mortales da y cuánto se recoge en cada parte del vuelo (u, de 0 a 1).
   Un aéreo es { altura (cm sobre el canto), giro (grados, + a la izquierda), mortal (vueltas), hacia (una clave de HACIA), recoge (cm) }.
   Aquí no se dibuja nada: lo usa recorrido.js. */
import { smoothstep } from '../../../comun/util/matematica.js';

// Hacia dónde da la vuelta, en grados: 0 es adelante, y crece hacia la derecha
export const HACIA = { adelante: 0, adelanteDer: 45, derecha: 90, atrasDer: 135, atras: 180, atrasIzq: 225, izquierda: 270, adelanteIzq: 315 };
export const ejeDe = ({ hacia }) => { const a = HACIA[hacia] * Math.PI / 180; return { adelante: Math.cos(a), derecha: Math.sin(a) }; };

/* En el aire nada empuja: gira a velocidad pareja, con las puntas suaves. Parte apenas deja el canto y termina antes de tocar la rampa */
const PARTE = 0.02, TERMINA = 0.94, PUNTA = 0.24;
export function avanceAcrobacia(u) {
  const x = Math.min(1, Math.max(0, (u - PARTE) / (TERMINA - PARTE))), rapidez = 1 / (1 - PUNTA);
  if (x < PUNTA) return rapidez * x * x / (2 * PUNTA);
  if (x > 1 - PUNTA) return 1 - rapidez * (1 - x) ** 2 / (2 * PUNTA);
  return rapidez * (x - PUNTA / 2);
}
// Lo que lleva del mortal, en radianes
export const vueltaEn = (u, { mortal }) => avanceAcrobacia(u) * mortal * Math.PI * 2;
// Metros que se recogen las piernas, además de lo que ya hacen en el quarter
export const recogeEn = (u, { recoge }) => recoge / 100 * smoothstep(0.04, 0.32, u) * (1 - smoothstep(0.64, 0.95, u));

/* ¿Alcanza a dar todo eso? Segundos de vuelo que pide, a lo más rápido que gira una persona, y la altura que hace falta */
const RAPIDO = { giro: 720, mortal: 420 }; // grados por segundo
const G = 9.8;
export const segundosQuePide = ({ giro, mortal }) => Math.max(Math.abs(giro) / RAPIDO.giro, mortal * 360 / RAPIDO.mortal);
export const segundosEnElAire = altura => 2 * Math.sqrt(2 * altura / 100 / G);
export const alturaQuePide = aereo => Math.ceil(G * (segundosQuePide(aereo) / 2) ** 2 / 2 * 10) * 10; // en cm, de 10 en 10
