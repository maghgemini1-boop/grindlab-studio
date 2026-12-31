// Los números del deslizamiento largo: cuánto tiempo pide un combo y cuántos metros recorre en ese tiempo (ver deslizamiento.js)
import * as THREE from 'three';
import { porPendientes, smoothstep } from '../../../comun/util/matematica.js';

const { clamp, lerp } = THREE.MathUtils;
const RAPIDEZ = 19, TOPE = 36;      // metros por vuelta a ritmo normal (unos 3,3 m/s), y lo más que recorre: casi la vuelta entera al bowl
const DESDE_P = 0.44, HASTA_P = 0.80; // el momento en que engancha y en que suelta
const DESDE = -3.15, PASOS = 144;   // dónde engancha, igual que en 7 metros (RUTA_RAMPA, en peso.js)
export const EN_RAMPA = 0.7;        // cuánto más lento va el tiempo al deslizar en una rampa

// Cuánto más lento va el tiempo en un combo: total, por cantidad de trucos y giros; y en cada cambio con un giro grande
export const pausaDe = (cuantos, giros) => (cuantos >= 2 ? 1 / (1 + (cuantos - 1) * 0.45 + (giros / 360) * 0.25) : 1);
export const lentoPorGiro = giro => (giro > 2.6 ? lerp(1, 0.52, clamp((giro - 2.6) / 6.8, 0, 1)) : 1);

/* ventanas: desde y hasta cuándo dura cada cambio y cuánto gira el cuerpo en él; giros: la suma en grados (ver ventanasDeCambio, en switchup.js).
   Devuelve los metros y por dónde va en cada momento */
export function armarTramo(cuantos, { ventanas, giros }) {
  const g = EN_RAMPA * pausaDe(cuantos, giros), paso = (HASTA_P - DESDE_P) / PASOS;
  // Lo mismo que hace ritmo.js en cada momento: así, sobre el borde, la velocidad queda pareja
  const ritmo = p => {
    const v = ventanas.find(w => p >= w.desde && p <= w.hasta), enBorde = g * (v ? lentoPorGiro(v.giro) : 1);
    return lerp(lerp(1, enBorde, smoothstep(0.415, 0.465, p)), 1, smoothstep(0.765, 0.815, p));
  };
  const z = new Float64Array(PASOS + 1);
  for (let i = 0; i < PASOS; i++) z[i + 1] = z[i] + paso / ritmo(DESDE_P + (i + 0.5) * paso);
  const v = Math.min(RAPIDEZ, TOPE / z[PASOS]), largo = z[PASOS] * v;
  const antes = [[0, -14.40, 25], [0.32, -5.90, 23], [DESDE_P, DESDE, v / ritmo(DESDE_P)]], despues = [[HASTA_P, DESDE + largo, v / ritmo(HASTA_P)], [1, DESDE + largo + 5.55, 26]];
  return {
    largo,
    avance(p) {
      if (p <= DESDE_P) return porPendientes(antes, p);
      if (p >= HASTA_P) return porPendientes(despues, p);
      const u = (p - DESDE_P) / paso, i = Math.min(PASOS - 1, Math.floor(u));
      return DESDE + v * lerp(z[i], z[i + 1], u - i);
    }
  };
}
