// Ritmo de la vuelta: qué tan rápido avanza el tiempo en cada fase
import * as THREE from 'three';
import { state } from '../../../comun/estado/estado.js';
import { getObstacleInfo } from '../../../comun/parque/medidas.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { ultimoGiro } from './comunes.js';
import { calmaEnRampa } from './por-rampa.js';
import { esGiroPropio, getResolvedSwitchUpItems, normalizeTransitionSpin, ultimoGiroSU } from './switchup-giros.js';

const { clamp, lerp } = THREE.MathUtils;

const VUELTAS_POR_SEGUNDO = 0.175; // a velocidad normal

// Velocidad que corresponde al momento p. Entre una fase y otra pasa de a poco.
function ritmoEn(p) {
  const trucos = state.switchUpActive ? getResolvedSwitchUpItems() : [], cuantos = trucos.length;

  // Entrada: con giro grande el salto va más lento, para que se alcance a leer
  const lento = ultimoGiro.entrada > 2.6 ? lerp(1, 0.42, clamp((ultimoGiro.entrada - 2.6) / 9.9, 0, 1)) : 1;
  const salto = lerp(state.approachSpeed, state.grindSpeed, smoothstep(0.32, 0.44, p)) * lerp(1, lento, smoothstep(0.29, 0.335, p));

  // Grind: una secuencia larga o con giros toma más tiempo
  let giros = 0;
  for (let i = 0; i < cuantos - 1; i++) {
    const giro = normalizeTransitionSpin(trucos[i].trick, trucos[i + 1].trick, trucos[i].spinOut || 0);
    if (!esGiroPropio(trucos[i], trucos[i + 1], giro)) giros += giro; // el giro propio del cambio no pide más tiempo
  }
  const pausa = cuantos >= 2 ? 1 / (1 + (cuantos - 1) * 0.45 + (giros / 360) * 0.25) : 1;
  const cambio = cuantos >= 2 && ultimoGiroSU.transicion > 2.6
    ? lerp(1, 0.52, clamp((ultimoGiroSU.transicion - 2.6) / 6.8, 0, 1)) : 1;
  const grind = state.grindSpeed * (getObstacleInfo().isKink ? 0.78 : getObstacleInfo().rampa ? 0.7 : 1) * pausa * cambio;

  // Salida: con giro grande mantiene un ritmo legible para apreciar la rotación completa
  const giroSalida = cuantos > 0 ? state.switchUpExitSpin : state.exitSpin;
  const salida = giroSalida >= 270 ? clamp(state.grindSpeed * 0.85, 0.75, 1.05) : state.grindSpeed;

  return lerp(lerp(salto, grind, smoothstep(0.415, 0.465, p)), salida, smoothstep(0.765, 0.815, p)) * calmaEnRampa(p);
}

// Segundos que toma ir de un momento a otro de la vuelta. ritmo(p): cuánto más lento se quiere en cada parte (1 = normal)
export function segundosEntre(desde, hasta, ritmo = () => 1) {
  const TRAMOS = 80, tramo = (hasta - desde) / TRAMOS;
  let total = 0;
  for (let i = 0; i < TRAMOS; i++) { const p = desde + (i + 0.5) * tramo; total += tramo / (VUELTAS_POR_SEGUNDO * ritmoEn(p) * ritmo(p)); }
  return total;
}

/* Lo que avanza la vuelta en este cuadro. El ritmo sigue al que corresponde con un retardo corto (0.07 s),
   así tampoco hay tirones cuando un giro entre trucos lo cambia a mitad de camino. */
const RETARDO = 0.07;
let actual = 0, ultimoP = -1;
export function avanceDelCuadro(p, dt) {
  const meta = ritmoEn(p);
  const corrido = Math.abs(p - ultimoP); // al dar la vuelta pasa de 1 a 0 y no cuenta como salto
  const salto = Math.min(corrido, Math.abs(corrido - 1)) > 0.0005; // el punto lo movió otro (barra, corte, línea nueva)
  actual = salto || !actual ? meta : actual + (meta - actual) * (1 - Math.exp(-dt / RETARDO));
  const paso = dt * VUELTAS_POR_SEGUNDO * state.speed * actual;
  ultimoP = p + paso;
  return paso;
}
