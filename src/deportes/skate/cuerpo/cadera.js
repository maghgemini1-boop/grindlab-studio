// Dónde va la cadera y hacia dónde mira. Deja en `cadera` lo que después usan el torso y los brazos
import * as THREE from 'three';
import { acercarCadera, SUAVE } from '../../../comun/avatar/alcance.js';
import { alturaCadera, hipAnchorL, hipAnchorR, pelvisGroup, talla } from '../../../comun/avatar/esqueleto.js';
import { sobrante } from '../../../comun/util/matematica.js';
import { abreAlAvance, giroCadera, haciaPuntas, RAD } from '../motor/signos.js';
import { caderaDe } from './caderas.js';
import { toque } from '../../../comun/estudio/toques.js';
import { compasDe, deCadera, vaiven } from './compas.js';

const MENOS = 0.435;                             // lo más corta que puede quedar la pierna, en largos de siempre
export const cadera = { giro: 0, abre: 0, inclina: 0 }; // giro: del mundo, radianes. abre: grados
const _corre = new THREE.Vector3(), _ancla = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0);

export function ponerCadera(c) {
  const { p, pie, tabla, fase, truco } = c, { x, y, z } = compasDe(c), { position, rotation } = pelvisGroup;
  cadera.abre = deCadera(3, p);
  cadera.giro = (giroCadera(0, pie) + abreAlAvance(cadera.abre + vaiven.rueda * vaiven.a * 4, pie)) * RAD + c.giroCuerpo;
  cadera.inclina = deCadera(4, p);
  // La corrida va con el cuerpo, no con el flip ni el shove
  const talones = deCadera(2, p) * Math.max(1, talla.pierna) + vaiven.a * (0.015 + 0.010 * vaiven.sobre) + toque(truco, 'cTalones', p);
  _corre.set(haciaPuntas(-talones, pie), 0, deCadera(1, p) + vaiven.b * 0.016 + toque(truco, 'cLargo', p)).applyAxisAngle(ARRIBA, c.giroCuerpo);
  const izquierdo = c.pies[pie === 1 ? 0 : 1].pos, derecho = c.pies[pie === 1 ? 1 : 0].pos;
  pelvisGroup.scale.setScalar(talla.tronco);
  position.set(x + _corre.x, alturaCadera(y - 0.012 * vaiven.sobre * (1 - vaiven.b) + toque(truco, 'cAlto', p), Math.min(izquierdo.y, derecho.y)), tabla.avance + z + _corre.z);
  rotation.set(cadera.inclina, cadera.giro, 0);
  pelvisGroup.updateMatrixWorld(true);
  position.y += Math.max(falta(hipAnchorL, izquierdo), falta(hipAnchorR, derecho));
  const sobre = fase === 'apoyo' && caderaDe(c.apoyo);
  acercarCadera(position, cadera.inclina, cadera.giro, 0, izquierdo, derecho, sobre && sobre.suave || SUAVE, talla);
  pelvisGroup.updateMatrixWorld(true);
}
// Cuánto hay que subir para que esa rodilla no se pliegue de más
function falta(ancla, tobillo) {
  const largo = _ancla.setFromMatrixPosition(ancla.matrixWorld).distanceTo(tobillo) / talla.pierna;
  return sobrante(MENOS - largo, 0.03) * talla.pierna;
}
