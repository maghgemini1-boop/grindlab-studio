/* Lo que se tiene que ver. Que nada del parque le pase por delante a la cámara. El skater mira a la cámara, así que a veces se lo filma desde un costado del
   obstáculo por donde el patín no se ve nunca, y ahí hay pilares, lámparas y letreros más cerca que lo anotado en parques.js. */
import { deporte } from '../../../comun/base/deporte.js';
import { alEncuadrar, cam, encuadre, frente } from '../../../comun/camara/camara.js';
import { ladoDeCamara } from '../../../comun/camara/lado.js';
import { state } from '../../../comun/estado/estado.js';
import { parque, tomasDelParque } from '../../../comun/parque/parques.js';

// Metros libres a ese costado, medidos con rayos de la cámara al cuerpo durante toda la vuelta: [Tres cuartos, las tomas bajas]
const MAS_CERCA = {
  neon: { 'ledge-left': [5, 5] },
  subterraneo: { 'down_ledge-right': [2.3, 1.75], 'kink_ledge-right': [2.3, 2.3] }
};
const espacio = (spot, baja = true) => MAS_CERCA[parque.id]?.[spot]?.[+baja] ?? tomasDelParque().espacio[spot];

const ANGULOS = { 34: () => deporte.tresCuartos() ?? 0.92, ciudad: () => 0.5 }; // los de applyCameraPreset()
function cerrar() {
  const mira = ladoDeCamara(), angulo = ANGULOS[state.camPreset]?.(), libre = espacio(`${state.obstacle}-${mira === 1 ? 'left' : 'right'}`, state.camPreset !== '34');
  if (!angulo || !libre || frente.giro !== null || cam.theta !== -mira * angulo) return; // recién puesta: si alguien la movió, manda su dedo
  cam.theta = -mira * Math.min(angulo, Math.asin(Math.min(1, libre / (cam.radius * Math.sin(cam.phi) * encuadre.lejos))));
}
export function conectarDespejado() {
  deporte.espacio = spot => espacio(spot);
  alEncuadrar.push(cerrar);
}
