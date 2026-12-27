/* "Dónde va cada pie", contado con palabras. Nada está escrito a mano por truco: sale de los mismos números con que el motor pone
   los pies (datos/puestas.js) y con que el cuerpo carga el peso (cuerpo/caderas.js). Si cambia el número, cambia la frase. */
import { infoDe } from '../../../comun/parque/medidas.js';
import { CADERAS } from '../cuerpo/caderas.js';
import { PUESTAS } from '../datos/puestas.js';
import { apoyoDe } from '../motor/apoyos.js';
import { PLANO } from '../motor/medidas.js';

function delante({ a, c, gira }) {
  const donde = a >= PLANO ? 'Sobre la nariz' : a >= 0.16 ? 'Sobre los tornillos de adelante' : a >= 0.09 ? 'Justo detrás de los tornillos de adelante' : 'Detrás de los tornillos, cerca del centro';
  return `${donde}${gira >= 25 ? ', en diagonal' : gira >= 12 ? ', un poco girado hacia la nariz' : ', atravesado'}${c >= 0.03 ? ' y con los dedos asomados' : c <= -0.03 ? ' y con el talón asomado' : ''}.`;
}
function atras({ a, c }) {
  const donde = a <= -0.355 ? 'En la punta de la cola' : a <= -0.30 ? 'Sobre la cola' : 'Sobre los tornillos de atrás';
  return `${donde}${c >= 0.03 ? ', hacia el lado de los dedos' : c <= -0.03 ? ', con el talón asomado' : ''}.`;
}
// Qué hacen al saltar: el golpe de la cola, el barrido del shove y la patada del flip. Sin el golpe sería otro truco
function alSaltar(truco) {
  const { flip = 0, cuerpo = 0 } = truco, { barre = 0 } = PUESTAS[truco.pies], frases = [];
  if (barre) frases.push(`El de atrás golpea la cola y la ${barre < 0 ? 'barre hacia los talones' : 'empuja hacia los dedos'}${Math.abs(barre) > 0.1 ? ', con fuerza' : ''}.`);
  else if (flip) frases.push('El de atrás golpea la cola.');
  if (flip) frases.push(`El de adelante patea hacia la nariz, por el lado de ${flip > 0 ? 'los talones' : 'los dedos'}.`);
  if (cuerpo) frases.push('Saltas como en el ollie, y los hombros parten el giro.');
  if (!frases.length) frases.push('El de atrás golpea la cola contra el piso y el de adelante sube raspando la lija.');
  return frases.join(' ');
}
const peso = puesta => { const { largo } = CADERAS[puesta]; return largo > 0.06 ? 'El peso va adelante.' : largo < -0.06 ? 'El peso va atrás.' : 'El peso va repartido entre los dos.'; };

/* Los momentos que se muestran, en orden: [{ titulo, puesta, apoyo, delante, atras, nota }]. apoyo: solo si la tabla va sobre algo.
   En el piso es uno; sobre un obstáculo son dos, antes de saltar y arriba. */
export function momentosDePies(truco, spot) {
  const armar = (titulo, puesta, nota, apoyo = null) => ({ titulo, puesta, apoyo, delante: delante(PUESTAS[puesta].delante), atras: atras(PUESTAS[puesta].atras), nota });
  const apoyo = apoyoDe(truco, spot);
  if (!apoyo) return [armar('Antes de saltar', truco.pies, alSaltar(truco))];
  const arriba = armar(infoDe(spot).libre ? 'En equilibrio' : `Sobre ${infoDe(spot).isRail ? 'la baranda' : 'el cajón'}`, apoyo.puesta, peso(apoyo.puesta), apoyo);
  return apoyo.en === 'ruedasTras' ? [arriba] : [armar('Antes de saltar', truco.pies, alSaltar(truco)), arriba];
}
