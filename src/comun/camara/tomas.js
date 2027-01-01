// Tomas de cámara de Cine y de Sorpréndeme, y el sorteo con que se eligen
import { deporte } from '../base/deporte.js';
import { state } from '../estado/estado.js';
import { camera } from '../parque/escena.js';
import { infoDe } from '../parque/medidas.js';
import { tomasDelParque } from '../parque/parques.js';
import { encuadre } from './camara.js';
import { ladoDeCamara } from './lado.js';

// Elige según peso: conPeso([['a', 3], ['b', 1]])
export function conPeso(opciones) {
  let n = Math.random() * opciones.reduce((s, [, p]) => s + p, 0);
  for (const [valor, p] of opciones) if ((n -= p) < 0) return valor;
  return opciones[0][0];
}

/* Tomas de cámara, como en un video de skate: [ángulo, inclinación, distancia, altura].
   El ángulo se cuenta desde el frente del patinador, hacia el lado por donde viene. */
const TOMAS = {
  ciudad: [0.5, 1.62, 4.5, 0.42], frente: [0.15, 1.53, 4.3, 0.25], costado: [1.3, 1.5, 3.9, 0.1],
  piso: [0.75, 1.63, 2.7, -0.22], atras: [2.65, 1.4, 4.1, 0.2], lejos: [0.95, 1.49, 7.2, 0.55]
};
const PESOS = { inicio: [['ciudad', 4], ['lejos', 3], ['frente', 2], ['atras', 3]], truco: [['ciudad', 3], ['piso', 3], ['costado', 3], ['frente', 2]] };
export function elegirToma(momento, distintaDe = '') {
  // De pie en el celular la pantalla es angosta: al llegar rodando, esas dos dejan al patinador en la orilla
  const angosta = momento === 'inicio' && camera.aspect < 1 ? ['atras', 'frente'] : [];
  return conPeso(PESOS[momento].filter(([t]) => t !== distintaDe && !angosta.includes(t)));
}
export function datosToma(nombre) {
  let [angulo, phi, radius, yOffset] = TOMAS[nombre];
  if (infoDe(state.obstacle).curva) angulo = Math.min(2.2, Math.max(0.85, angulo)); // el borde dobla: de frente o por detrás hay muro
  // El espacio libre se busca hacia donde va la cámara, que no siempre es el lado del obstáculo (ver lado.js)
  const { espacio, voltear } = tomasDelParque(), mira = ladoDeCamara(), spot = `${state.obstacle}-${mira === 1 ? 'left' : 'right'}`;
  // Si a ese lado hay un muro, la cámara se cierra hacia el frente para quedar delante de él
  const libre = deporte.espacio ? deporte.espacio(spot) : espacio[spot];
  if (libre && angulo < Math.PI / 2) angulo = Math.min(angulo, Math.asin(Math.min(1, libre / (radius * encuadre.lejos))));
  // En algunas orillas, la toma lejana se pone hacia adentro para que no la tapen los pilares
  const lado = nombre === 'lejos' && voltear.includes(spot) ? -1 : 1;
  return { theta: -mira * angulo * lado, phi, radius, yOffset };
}
