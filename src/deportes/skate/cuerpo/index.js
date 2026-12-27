/* El cuerpo sobre la tabla. Solo lee el cuadro. Con dt = 0 sale la pose exacta; dt > 0 (segundos) suma la vida: el torso y los
   brazos llegan un poco tarde, y corrige el equilibrio. Devuelve las rodillas, para la caña de las zapatillas. */
import * as THREE from 'three';
import { pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { updateOutfit } from '../../../comun/avatar/torso.js';
import { empezarVida, terminarVida, vidaTorso } from '../../../comun/avatar/vida.js';
import { sceneFocus } from '../../../comun/camara/camara.js';
import { ponerBrazos } from './brazos.js';
import { ponerCadera } from './cadera.js';
import { ponerPiernas } from './piernas.js';
import { ponerTorso } from './torso.js';

export function ponerCuerpo(cuadro, dt) {
  empezarVida(dt, cuadro.p, cuadro.truco.id + cuadro.pie);
  ponerCadera(cuadro);
  ponerTorso(cuadro);
  vidaTorso(cuadro.fase === 'apoyo' ? 1 : 0);
  pelvisGroup.updateMatrixWorld(true);
  ponerBrazos(cuadro);
  updateOutfit();
  const rodillas = ponerPiernas(cuadro);
  terminarVida();
  enfocar(cuadro);
  return rodillas;
}
// Hacia dónde mira la cámara: sigue a la tabla, sin subir ni bajar tanto como la cadera
function enfocar({ tabla, piso }) {
  const { x, y } = pelvisGroup.position;
  sceneFocus.set(tabla.pos.x * 0.45 + x * 0.55, piso + THREE.MathUtils.clamp((y - piso) * 0.78, 0.55, 1.55), tabla.avance);
}
