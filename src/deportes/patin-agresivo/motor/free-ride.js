/* Free ride: arma líneas al azar con los trucos que existen.
   Una línea es un Switch-Up de 1 a 4 trucos en uno de los seis spots. Antes de mostrarla
   se calcula completa, por partes, y se descarta si alguna pierna o patín choca. */
import { encuadre } from '../../../comun/camara/camara.js';
import { camera } from '../../../comun/parque/escena.js';
import { tomasDelParque } from '../../../comun/parque/parques.js';
import { getSideSign, OBSTACLE_META } from '../../../comun/parque/medidas.js';
import { state } from '../../../comun/estado/estado.js';
import { getValidEntrySpinsForTrick, getValidExitSpinsForTrick } from '../estado/giros.js';
import { trucosParaElegir } from '../estado/lista-trucos.js';
import { getDodgeSegment, MOTION_LIMITS, planDodge, rateDodge } from './esquive.js';
import { getValidTransitionSpins } from './switchup-giros.js';
import { getSwitchUpCutCenters } from './switchup.js';

const azar = lista => lista[Math.floor(Math.random() * lista.length)];
const moneda = prob => Math.random() < prob;
// Elige según peso: conPeso([['a', 3], ['b', 1]])
function conPeso(opciones) {
  let n = Math.random() * opciones.reduce((s, [, p]) => s + p, 0);
  for (const [valor, p] of opciones) if ((n -= p) < 0) return valor;
  return opciones[0][0];
}
function mezclar(lista) {
  const out = [...lista];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

const CUANTOS = [[1, 20], [2, 34], [3, 30], [4, 16]];
let porVisitar = [], ultimoSpot = '';
let recientes = []; // trucos de las últimas líneas: se evitan para no repetir

// Pasa por los seis spots antes de repetir uno
function siguienteSpot() {
  if (!porVisitar.length) {
    porVisitar = mezclar(Object.keys(OBSTACLE_META));
    if (porVisitar[0] === ultimoSpot) porVisitar.push(porVisitar.shift());
  }
  return (ultimoSpot = porVisitar.shift());
}
function elegirTrucos(cuantos, todos) {
  const clave = x => `${x.t.id}:${x.variacion}`, visto = x => recientes.includes(clave(x));
  const elegidos = [...mezclar(todos.filter(x => !visto(x))), ...mezclar(todos.filter(visto))].slice(0, cuantos);
  recientes = [...elegidos.map(clave), ...recientes].slice(0, Math.floor(todos.length / 2));
  return elegidos;
}
// Los giros chicos salen más seguido que los grandes
const giro = valores => conPeso(valores.slice(0, 2).map((v, i) => [v, i ? 1 : 3]));

/* simple: un solo truco, sin adornos. solo: un solo truco. spot: dónde (vacío = el que toque).
   filas: de cuáles elegir, [{ t, variacion }]; vacío = de todos los de la lista */
export function armarLinea({ simple = false, solo = false, spot = '', filas = [] } = {}) {
  const elegidos = elegirTrucos(simple || solo ? 1 : conPeso(CUANTOS), filas.length ? filas : trucosParaElegir()), trucos = elegidos.map(x => x.t);
  const entrada = simple ? 'direct' : conPeso([['direct', 62], ['alleyoop', 21], ['truespin', 17]]);
  const ultimo = trucos[trucos.length - 1];
  return {
    obstacle: spot || siguienteSpot(),
    ledgeSide: azar(['left', 'right']),
    studyPose: false,
    legCollision: true,
    switchUpActive: true,
    switchUpCuts: [],
    switchUpStyle: moneda(0.75) ? 'pop' : 'direct',
    switchUpStartMode: !simple && moneda(0.2) ? 'fakie' : 'regular',
    switchUpEntryMode: entrada,
    switchUpEntrySpin: giro(getValidEntrySpinsForTrick(trucos[0])),
    switchUpExitSpin: simple || moneda(0.5) ? 0 : giro(getValidExitSpinsForTrick(ultimo).filter(Boolean)),
    switchUpExitSpinDir: moneda(0.5) ? 1 : -1,
    switchUpQueue: trucos.map((t, i) => ({
      trickId: t.id, variation: elegidos[i].variacion, dirOut: moneda(0.5) ? 1 : -1,
      spinOut: i < trucos.length - 1 && moneda(0.3) ? giro(getValidTransitionSpins(t, trucos[i + 1]).filter(Boolean)) : 0
    }))
  };
}

// Calcula los saltos de la línea que esté puesta en el estado. Cede el paso seguido; devuelve si quedó limpia.
export function* revisarLinea() {
  const cortes = getSwitchUpCutCenters(state.switchUpQueue.length).slice(1, -1);
  for (const p of [0.38, ...cortes, 0.85]) {
    const seg = getDodgeSegment(p);
    if (!seg) continue;
    const desvio = yield* planDodge(seg[0], seg[1], seg[2]);
    yield;
    if (rateDodge(desvio, seg[1], seg[2], MOTION_LIMITS) > 0) return false;
    yield;
  }
  return true;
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
  const { espacio, voltear } = tomasDelParque(), spot = `${state.obstacle}-${state.ledgeSide}`;
  // Si a ese lado hay un muro, la cámara se cierra hacia el frente para quedar delante de él
  if (espacio[spot] && angulo < Math.PI / 2) angulo = Math.min(angulo, Math.asin(Math.min(1, espacio[spot] / (radius * encuadre.lejos))));
  // En algunas orillas, la toma lejana se pone hacia adentro para que no la tapen los pilares
  const lado = nombre === 'lejos' && voltear.includes(spot) ? -1 : 1;
  return { theta: -getSideSign() * angulo * lado, phi, radius, yOffset };
}
