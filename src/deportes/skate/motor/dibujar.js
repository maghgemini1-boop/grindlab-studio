/* Dibuja el momento p: llama a cada pieza en orden. CONGELADO.
   Con dt = 0 sale la pose exacta: depende solo de p y del estado. dt > 0 (segundos) suma la vida del cuerpo. */
import { deporte } from '../../../comun/base/deporte.js';
import { pies } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { getSideSign, infoDe } from '../../../comun/parque/medidas.js';
import { ubicarParque } from '../../../comun/parque/parques.js';
import { ponerCuerpo } from '../cuerpo/index.js';
import { caidaMira, caidaSigue, dibujarCaida, estaCayendo } from '../cuerpo/caida.js';
import { ponerEfectos } from '../cuerpo/efectos.js';
import { ponerTabla } from '../equipo/tabla.js';
import { ponerZapato } from '../../../comun/avatar/zapatillas.js';
import { trucoPorId } from '../estado/lista.js';
import { calcularCuadro, cuadro, momentosDe } from './cuadro.js';
import { alumbrarSpot } from './luces.js';
import { giroApoyo } from './signos.js';

const como = { pie: 1, lado: 1, spot: 'suelo' };
let id = '', truco = null;
export function trucoActivo() {
  if (id !== state.activeTrickId) truco = trucoPorId(id = state.activeTrickId);
  return truco;
}

// En Estudio el mismo truco cambia: la próxima vez se vuelve a pedir
export const olvidarTruco = () => { id = ''; };

export function dibujar(p, dt = 0) {
  como.pie = state.pie; como.lado = getSideSign(); como.spot = state.obstacle;
  ubicarParque(state.obstacle);
  calcularCuadro(p, trucoActivo(), como);
  if (caidaSigue(cuadro, dt)) { dibujarCaida(cuadro, dt); return; }
  ponerTabla(cuadro.tabla);
  const { rodillaL, rodillaR } = ponerCuerpo(cuadro, dt), [adelante, atras] = cuadro.pies;
  const izquierdo = cuadro.pie === 1 ? adelante : atras, derecho = cuadro.pie === 1 ? atras : adelante;
  ponerZapato('L', izquierdo.pos, izquierdo.quat, rodillaL);
  ponerZapato('R', derecho.pos, derecho.quat, rodillaR);
  alumbrarSpot(cuadro);
  ponerEfectos(cuadro, dt);
  caidaMira(cuadro, dt);
}

/* Muestra el pecho, salvo en el cajón con los trucos en que la tabla cuelga por el lado de acá: desde el otro el cajón la taparía. Y salvo
   en el smith: lo que lo distingue es la nariz colgando hacia quien mira. */
const ladoCamara = () => {
  const { apoyo } = trucoActivo();
  return apoyo && (apoyo.miraNariz || apoyo.cuelga && !infoDe(state.obstacle).isRail) ? getSideSign() : state.pie;
};
/* Con la tabla en diagonal y la nariz yéndose hacia el otro lado (crooked y feeble), desde el costado parece derecha: la toma Tres
   cuartos se pone más de frente, y se ve cómo cruza el borde. null = el ángulo de siempre. */
const DE_FRENTE = 0.45;
const tresCuartos = () => {
  const { apoyo } = trucoActivo(), giro = apoyo && apoyo.giro || 0;
  return giro && Math.abs(giro) < 60 && giroApoyo(giro, getSideSign()) * ladoCamara() > 0 ? DE_FRENTE : null;
};
export function conectarMotor() {
  Object.assign(deporte, { estaCayendo, dibujar, ladoCamara, tresCuartos, momentos: () => momentosDe(trucoActivo(), state.obstacle), queSeVe: () => `${state.activeTrickId}${state.pie}` });
  pies.leer = () => { pies.a.copy(cuadro.pies[0].pos); pies.b.copy(cuadro.pies[1].pos); };
}
