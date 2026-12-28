/* Cintura, pecho y cabeza. El pecho se abre hacia el avance más que la cadera y el cuello pone el resto: de lado sobre la tabla,
   para ver adelante hay que mirar por sobre el hombro. */
import * as THREE from 'three';
import { chestPivot, headPivot, pelvisGroup, waistPivot } from '../../../comun/avatar/esqueleto.js';
import { columnaEn, lerpN, smoothstep as S, topeSuave } from '../../../comun/util/matematica.js';
import { abreAlAvance, ladeoANariz, RAD } from '../motor/signos.js';
import { toque } from '../../../comun/estudio/toques.js';
import { cadera } from './cadera.js';
import { deTorso, vaiven } from './compas.js';
import { estiloDe, personaje } from './estilo.js';

const CUELLO = 1.12, CUELLO_ATRAS = 1.32, PECHO = 0.75, NUCA = 0.72, MENTON = 1.0; // topes en radianes
const TORSO = 0.45;                        // parte de la inclinación y del giro que pone la cintura; el resto, el pecho

/* Los hombros cuando gira la persona: van en contra al cargar, se adelantan al soltar y llegan primero. [momento desde el salto, parte] */
const LLEVA = [[-0.12, 0], [-0.026, -25], [0.045, 28], [0.105, 5], [0.145, -5], [0.20, 0]];
function hombros({ p, truco, tiempos, lado, pie, apoyo }) {
  const meta = truco.cuerpo ? pie * truco.cuerpo : apoyo ? lado * apoyo.giro : 0, sentido = Math.sign(meta) * Math.min(1, Math.abs(meta) / 120);
  if (!sentido) return 0;
  return sentido * (columnaEn(LLEVA, 1, p - tiempos.salto) - (tiempos.sale && apoyo ? 0.8 * columnaEn(LLEVA, 1, (p - tiempos.sale) * 1.2) : 0));
}
/* Hacia dónde tiene que mirar para ver adelante, desde la cadera. En un BS 180 la vista no alcanza a seguir por el mismo hombro: baja
   al piso mientras gira y aparece por el otro cuando ya cayó. cambia: 0 = el hombro de siempre, 1 = el otro. */
const ALCANCE = 2.1;
const alAvance = { falta: 0, piso: 0 };
function buscarAvance({ p, pie, truco, tiempos, giroCuerpo }) {
  const falta = abreAlAvance(90 - cadera.abre, pie) * RAD - giroCuerpo;
  alAvance.falta = falta; alAvance.piso = 0;
  if (Math.abs(truco.cuerpo) >= 360) { vueltaEntera(p, tiempos, falta, abreAlAvance(360 * Math.sign(truco.cuerpo), pie) * RAD); return; }
  if (!truco.cuerpo || Math.abs(90 - truco.cuerpo) <= 180) return;
  const cambia = S(tiempos.salto + 0.03, tiempos.cae + 0.085, p) * (1 - S(0.755, 0.985, p));
  alAvance.falta = lerpN(topeSuave(falta, ALCANCE), topeSuave(falta - abreAlAvance(360, pie) * RAD, ALCANCE), cambia);
  alAvance.piso = 4 * cambia * (1 - cambia);
}

// En un 360 la cabeza se queda atrás, pierde de vista el avance y lo vuelve a encontrar por el otro hombro antes de caer
function vueltaEntera(p, { salto, cae }, falta, vuelta) {
  if (p < salto || p >= cae) return; // ya cayó: mira como rodando
  const cambia = S(salto + 0.03, cae, p);
  alAvance.falta = lerpN(lerpN(falta, topeSuave(falta, ALCANCE), S(salto, salto + 0.03, p)), falta + vuelta, cambia);
  alAvance.piso = 4 * cambia * (1 - cambia);
}

export function ponerTorso(c) {
  const { p, pie, tabla, truco } = c, estilo = estiloDe(truco), yo = personaje(), sobre = vaiven.sobre;
  buscarAvance(c);
  const { falta, piso } = alAvance, atras = S(1.5, 2.5, Math.abs(falta));
  const echa = (deTorso(1, p) + yo.inclina + vaiven.sobre * estilo.inclina + vaiven.a * (1.5 + 3.5 * sobre) + toque(truco, 'tInclina', p)) * RAD, inclina = echa - cadera.inclina;
  const abre = deTorso(2, p) + yo.abre + estilo.abre * (1 - vaiven.rueda * 0.6) - vaiven.b * (3 + 2.5 * sobre);
  const pecho = topeSuave(falta * 0.36, PECHO) + (abreAlAvance(abre * (1 - atras) + toque(truco, 'tAbre', p), pie) + hombros(c)) * RAD;
  // Los hombros acompañan a la tabla
  const ladea = ladeoANariz(-tabla.cabeceo / RAD * 0.22 + deTorso(3, p) + yo.ladea + sobre * estilo.ladea + vaiven.b * (1 + 2.5 * sobre) + toque(truco, 'tLadea', p), pie) * RAD;
  waistPivot.rotation.set(inclina * TORSO, pecho * TORSO, ladea * TORSO);
  chestPivot.rotation.set(inclina * (1 - TORSO), pecho * (1 - TORSO), ladea * (1 - TORSO));
  mirar(pecho, falta + abreAlAvance(toque(truco, 'kGira', p), pie) * RAD, deTorso(4, p) + yo.vista + 0.35 * piso + toque(truco, 'kBaja', p) * RAD, echa, lerpN(CUELLO, CUELLO_ATRAS, atras));
}

const _cuerpo = new THREE.Quaternion(), _euler = new THREE.Euler(0, 0, 0, 'YXZ');
// Se calcula en el mundo, con el cuerpo ya girado: así la cabeza queda derecha aunque el torso esté torcido
function mirar(pecho, falta, baja, inclina, tope) {
  const giro = pecho + topeSuave(falta - pecho, tope), echada = inclina * Math.cos(giro), resta = baja - echada;
  _euler.set(echada + topeSuave(resta, lerpN(NUCA, MENTON, S(-0.2, 0.2, resta))), cadera.giro + giro, inclina * Math.sin(giro) * 0.35);
  _cuerpo.copy(pelvisGroup.quaternion).multiply(waistPivot.quaternion).multiply(chestPivot.quaternion).invert();
  headPivot.quaternion.setFromEuler(_euler).premultiply(_cuerpo);
}
