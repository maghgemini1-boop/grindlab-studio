// El salto: pop, parábola, flip y shove. Los ángulos quedan en radianes del mundo
import { loma, smoothstep as S } from '../../../comun/util/matematica.js';
import { EJE_Y, EJE_Z, TOPE_COLA } from './medidas.js';
import { flipDe, giroPiso, RAD } from './signos.js';

export const SUBE = 0.576;                       // lo que sube con gravedad real en 0,686 s. Es una parábola: no suavizarla, o flota
export const parabola = u => 4 * u * (1 - u);
export const GIRA_DESDE = 0.13, GIRA_HASTA = 0.70, ATRAPA = 0.82; // la tabla gira entre los dos primeros; en el último, todavía arriba, ya está pisada

// De 0 a 1 a velocidad pareja, con las puntas suaves: en el aire nada acelera solo
export function parejo(u, desde, hasta, r = 0.18) {
  const x = Math.min(1, Math.max(0, (u - desde) / (hasta - desde))), q = 2 * r * (1 - r);
  if (x < r) return x * x / q;
  return x > 1 - r ? 1 - (1 - x) * (1 - x) / q : (x - r / 2) / (1 - r);
}

/* Al levantar la nariz sobre las ruedas de atrás, el centro de la tabla sube y se atrasa (y al revés, al levantar la cola) */
export const pivoteAlto = c => EJE_Z * Math.sin(Math.abs(c)) - EJE_Y * (Math.cos(c) - 1);
export const pivoteLargo = c => -Math.sign(c) * (EJE_Z * (1 - Math.cos(c)) - EJE_Y * Math.sin(Math.abs(c)));

// El pop: la nariz sube cada vez más rápido, hasta que la cola pega en el piso. El golpe es seco: no frena antes
export const golpeDeCola = u => TOPE_COLA * Math.pow(u, 1.6);
/* Cuánto queda de la nariz arriba del pop. Con giro nivela antes, para que el flip salga plano. Sin giro, la nariz sigue subiendo un
   momento más, con la velocidad que traía del golpe, mientras el pie de adelante raspa: ese es el gesto que hace reconocible al ollie. */
const SIGUE = 13 * RAD, MAS_ALTA = 0.11, NIVELA = 0.52;
export function narizDelPop(u, truco) {
  if (truco.flip || truco.shove) return TOPE_COLA * (1 - S(0.05, 0.36, u));
  const x = Math.max(0, u) / MAS_ALTA;
  return TOPE_COLA * (1 - S(0.05, NIVELA, u)) + SIGUE * x * Math.exp(1 - x) * (1 - S(0.25, NIVELA, u));
}

/* Atrapar antes o después (truco.atrapa, solo en los hechos en Estudio): el giro y los pies siguen un reloj corrido, que parte y termina
   con el vuelo y marca ATRAPA justo en ese punto. Sin `atrapa` es el mismo u. */
export function relojDelGiro(u, { atrapa }) { return atrapa ? u + (ATRAPA - atrapa) / (atrapa * (1 - atrapa)) * u * (1 - u) : u; }

/* Gira la pose según el truco. Solo el cuerpo gira con la persona; flip y shove son de la tabla */
export function girarEnVuelo(u, truco, pie, out) {
  const gira = parejo(relojDelGiro(u, truco), GIRA_DESDE, GIRA_HASTA);
  out.giroCuerpo = giroPiso(truco.cuerpo || 0, 0, pie) * RAD * parejo(u, 0, 0.94, 0.30);
  out.shove = giroPiso(0, truco.shove || 0, pie) * RAD * gira;
  out.giro = out.giroCuerpo + out.shove;
  out.flip = truco.flip ? flipDe(truco.flip, pie) * RAD * gira : 0;
}

/* Un 180 cae rodando hacia atrás (fakie) y rueda así un segundo. Después da media vuelta lenta sobre las ruedas, en sentido
   contrario y sin saltar: en el mismo sentido sumaría 360 y se leería como otro truco. Mientras gira alivia las ruedas de adelante, como
   se hace de verdad: cuatro ruedas pegadas al piso no se dejan girar. */
const ALIVIA = 7 * RAD;
export function girarRodando(p, truco, pie, out) {
  out.giroCuerpo = giroPiso((truco.cuerpo || 0) % 360, 0, pie) * RAD * (1 - S(0.80, 0.97, p)); // un 360 ya cayó de frente
  out.cabeceo = (truco.cuerpo || 0) % 360 ? ALIVIA * loma((p - 0.79) / 0.19) : 0;
  out.giro = out.giroCuerpo + giroPiso(0, truco.shove || 0, pie) * RAD; // el shove queda con la nariz atrás: la tabla es igual por los dos lados
}
