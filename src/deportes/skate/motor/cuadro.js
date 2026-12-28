/* El cuadro: dónde están la tabla y los pies en el momento p. Es el contrato entre el motor, que lo llena, y el cuerpo, el equipo y los
   efectos, que solo lo leen. Un solo objeto que se reutiliza. En metros y radianes, en el mundo. */
import * as THREE from 'three';
import { lerpN, loma, smoothstep as S } from '../../../comun/util/matematica.js';
import { apoyoDe, cabeceoDeManual, cabeceoDeSalida, poseApoyada, rozaFierro } from './apoyos.js';
import { agachaEn, avanceEn, carrilDe, faseEn, pisoBajo, tiemposDe } from './fases.js';
import { EJE_Z, TOPE_COLA } from './medidas.js';
import { ponerPies } from './pies.js';
import { abreAlAvance, ladeoANariz, orientar, RAD } from './signos.js';
import { toque } from '../../../comun/estudio/toques.js';
import { girarEnVuelo, girarRodando, golpeDeCola, narizDelPop, parabola, parejo, pivoteAlto, pivoteLargo, SUBE } from './vuelo.js';

export { momentosDe } from './fases.js';

const crearPie = () => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion(), pisa: 1 }); // el tobillo, y cuánto pisa (0 a 1)
export const crearCuadro = () => ({
  p: 0, truco: null, pie: 1, lado: 1, spot: 'suelo', tiempos: null,
  fase: 'rodar', u: 0,       // rodar, empujar, agachar, pop, vuelo, apoyo, salir o absorber; y cuánto va de esa fase
  piso: 0,                   // altura del piso bajo la tabla
  tabla: { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), giro: 0, cabeceo: 0, flip: 0, avance: 0 }, // avance: metros rodados
  pies: [crearPie(), crearPie()], // el de adelante (izquierdo en regular, derecho en goofy) y el de atrás
  giroCuerpo: 0,             // cuánto giró el cuerpo respecto de rodar normal
  agacha: 0, recoge: 0,      // 1 = cargado al máximo; 1 = rodillas arriba en el vuelo
  apoyo: null,               // la fila `apoyo` del truco, ya corregida por cajón o baranda
  contacto: { en: null, pos: new THREE.Vector3(), chispas: false }
});
export const cuadro = crearCuadro();

const crearPose = () => ({ x: 0, y: 0, z: 0, giro: 0, giroCuerpo: 0, cabeceo: 0, flip: 0, ladeo: 0, pend: 0, piso: 0, toca: new THREE.Vector3(), shove: 0 });
const pose = crearPose(), otra = crearPose(); // pend: + el piso baja hacia el avance. ladeo: la tabla echada de lado sobre el obstáculo, con los pies encima; el flip gira sin ellos
const _euler = new THREE.Euler(0, 0, 0, 'YXZ'), _pend = new THREE.Quaternion(), _x = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1), marco = new THREE.Quaternion(), suelta = new THREE.Quaternion();
const BAJA = 0.325; // lo que sube la salida: 0,514 s con gravedad real

function rodando(p, c, cabeceo) {
  pose.z = avanceEn(p, c.spot);
  pisoBajo(pose.z, c.spot, pose);
  pose.x = carrilDe(c.spot, c.lado);
  pose.giro = pose.giroCuerpo = pose.flip = pose.ladeo = 0;
  pose.cabeceo = cabeceo;
  if (p >= c.tiempos.cae && c.tiempos.clase === 'piso') girarRodando(p, c.truco, c.pie, pose);
  const atras = pivoteLargo(pose.cabeceo); // a lo largo de la tabla, que en la media vuelta va atravesada
  pose.y += pivoteAlto(pose.cabeceo);
  pose.x += atras * Math.sin(pose.giro);
  pose.z += atras * Math.cos(pose.giro);
}
function volando(p, c) {
  const { u, truco, spot, tiempos } = c, z = avanceEn(p, spot), sobra = 1 - S(0, 0.30, u); // sobra: lo que el pop dejó alto y atrás
  const cabeceo = narizDelPop(u, truco), carril = carrilDe(spot, c.lado);
  pisoBajo(avanceEn(tiempos.salto, spot), spot, otra);
  const sale = otra.y;
  pisoBajo(z, spot, pose);
  girarEnVuelo(u, truco, c.pie, pose);
  if (tiempos.clase === 'obstaculo') { // hacia el canto, girando como va a quedar
    poseApoyada(tiempos.cae, c.apoyo, c.lado, spot, otra);
    pose.x = lerpN(carril, otra.x, parejo(u, 0, 1, 0.12));
    pose.y = lerpN(sale, otra.y, u);
    pose.z = z + (otra.z - avanceEn(tiempos.cae, spot)) * u;
    pose.giro += otra.giro * parejo(u, 0.16, 0.90, 0.35);
    pose.giroCuerpo += otra.giro * parejo(u, 0.16, 0.90, 0.35);
    pose.cabeceo = cabeceo + otra.cabeceo * S(0.40, 0.94, u) + c.apoyo.pasa * RAD * loma((u - 0.36) / 0.62);
    pose.ladeo = otra.ladeo * S(0.40, 0.95, u);
    pose.pend = otra.pend * S(0.40, 0.95, u);
  } else {
    pisoBajo(avanceEn(tiempos.cae, spot), spot, otra);
    pose.x = carril;
    pose.y = lerpN(sale, otra.y, u);
    pose.z = z;
    pose.cabeceo = cabeceo;
    pose.ladeo = pose.pend = 0;
  }
  pose.y += SUBE * (c.truco.sube || 1) * parabola(u) + pivoteAlto(TOPE_COLA) * sobra;
  pose.z += pivoteLargo(TOPE_COLA) * sobra;
}
function saliendo(p, c) {
  const { u, spot, tiempos } = c;
  pisoBajo(avanceEn(tiempos.baja, spot), spot, pose);
  const cae = pose.y;
  poseApoyada(tiempos.sale, c.apoyo, c.lado, spot, otra);
  pose.z = avanceEn(p, spot) + (otra.z - avanceEn(tiempos.sale, spot)) * (1 - S(0, 0.6, u));
  pisoBajo(pose.z, spot, pose);
  pose.x = lerpN(otra.x, carrilDe(spot, c.lado), parejo(u, 0.05, 1, 0.24));
  pose.y = lerpN(otra.y, cae, u) + BAJA * parabola(u);
  pose.giro = pose.giroCuerpo = otra.giro * (1 - parejo(u, 0.06, 0.86, 0.30)); // vuelve por el mismo camino por el que entró
  pose.cabeceo = cabeceoDeSalida(u, c.apoyo);
  pose.ladeo = otra.ladeo * (1 - S(0, 0.5, u));
  pose.pend = otra.pend * (1 - S(0, 0.6, u));
  pose.flip = 0;
}

/* Llena `out` con el momento p del truco. Función pura: el mismo pedido da siempre lo mismo.
   como: { pie: 1 | -1, lado: 1 | -1, spot }. */
export function calcularCuadro(p, truco, como, out = cuadro) {
  const c = out, tiempos = tiemposDe(truco, como.spot);
  c.p = p; c.truco = truco; c.pie = como.pie; c.lado = como.lado; c.spot = como.spot; c.tiempos = tiempos;
  c.apoyo = tiempos.clase === 'piso' ? null : apoyoDe(truco, como.spot);
  faseEn(p, tiempos, c);
  c.agacha = agachaEn(p, tiempos);
  c.recoge = 0;
  c.contacto.en = null;
  c.contacto.chispas = false;

  if (tiempos.clase === 'manual') rodando(p, c, cabeceoDeManual(p, c.apoyo, tiempos));
  else if (c.fase === 'vuelo') { volando(p, c); c.recoge = parabola(c.u); }
  else if (c.fase === 'apoyo') { poseApoyada(p, c.apoyo, c.lado, c.spot, pose); pisoDe(c); }
  else if (c.fase === 'salir') { saliendo(p, c); c.recoge = 0.5 * parabola(c.u); }
  else rodando(p, c, c.fase === 'pop' ? golpeDeCola(c.u) : 0);
  if (c.fase === 'apoyo') tocar(c);

  const { tabla } = c, a = truco.toques ? aMano(p, truco, c.pie) : 0;
  c.piso = pose.piso;
  c.giroCuerpo = pose.giroCuerpo;
  tabla.pos.set(pose.x, pose.y, pose.z);
  tabla.giro = pose.giro; tabla.cabeceo = pose.cabeceo; tabla.flip = pose.flip;
  tabla.avance = avanceEn(p, c.spot);
  _pend.setFromAxisAngle(_x, pose.pend); // la pendiente se aplica en el mundo: sirve también con la tabla atravesada
  orientar(tabla.quat, _euler, pose.giro, pose.cabeceo, pose.flip + pose.ladeo).premultiply(_pend);
  orientar(marco, _euler, pose.giroCuerpo + a, pose.cabeceo, pose.ladeo).premultiply(_pend);
  orientar(suelta, _euler, pose.giroCuerpo, pose.cabeceo * 0.5).premultiply(_pend);
  if (c.apoyo && truco.shove && p >= tiempos.salto) girarSobreSuEje(c, marco);
  ponerPies(c, tiempos, marco, suelta);
  return c;
}
/* Lo que se ajustó a mano en Estudio. Devuelve cuánto giró la tabla: los pies que la pisan giran con ella */
function aMano(p, truco, pie) {
  const gira = abreAlAvance(toque(truco, 'bGira', p), pie) * RAD;
  pose.y += toque(truco, 'bAlto', p);
  pose.cabeceo += toque(truco, 'bCabeceo', p) * RAD;
  pose.ladeo += -ladeoANariz(toque(truco, 'bLadea', p), pie) * RAD; // + baja el canto de las puntas
  pose.giro += gira;
  return gira;
}
/* Un shove que termina sobre un obstáculo: la tabla queda dada vuelta respecto de los pies, así que gira sobre su propio eje, ya
   inclinada como va el apoyo. Si no, al llegar daría un salto. */
const _sobreSi = new THREE.Quaternion(), ARRIBA = new THREE.Vector3(0, 1, 0);
function girarSobreSuEje({ p, tiempos, truco, pie, tabla }, marco) {
  const giro = p < tiempos.cae ? pose.shove : abreAlAvance(truco.shove, pie) * RAD;
  tabla.quat.copy(marco).multiply(_sobreSi.setFromAxisAngle(ARRIBA, giro)).multiply(_sobreSi.setFromAxisAngle(Z, pose.flip));
}
function pisoDe(c) { const { y, pend } = pose; pisoBajo(pose.z, c.spot, pose); pose.y = y; pose.pend = pend; }
function tocar(c) {
  c.contacto.en = c.apoyo.en;
  c.contacto.chispas = rozaFierro(c.apoyo.en);
  if (c.tiempos.clase === 'manual') c.contacto.pos.set(pose.x, pose.piso, pose.z - EJE_Z);
  else c.contacto.pos.copy(pose.toca);
}
