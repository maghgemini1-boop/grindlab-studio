/* El patín para derrapar: bota dura con hebilla, chasis corto y cuatro ruedas iguales en línea, de canto redondeado. Origen: el tobillo; el
   piso queda a SUELO. Cada patín son tres mallas (lo fijo, las ruedas y la caña). */
import * as THREE from 'three';
import { contornear } from '../../../comun/avatar/cel.js';
import { crearPaleta, mezcla } from '../../../comun/avatar/paleta.js';
import { scene } from '../../../comun/parque/escena.js';
import { armarBota, armarCana, ponerBota, taller } from '../../../comun/patines/bota.js';
import { mergeDirectMeshes } from '../../../comun/util/mallas.js';

export const RADIO = 0.039, EJE_Y = -0.166, SUELO = RADIO - EJE_Y; // del tobillo al piso: 0,205
const MEDIO = 0.038, PASO = 0.080, RUEDAS = [-1.5, -0.5, 0.5, 1.5].map(n => MEDIO + n * PASO), VUELTA = Math.PI * 2;
// El canto de la rueda: [a cuánto del centro, radio]. Redondeado: al ladear el patín sigue tocando
const CANTO = [[-0.012, 0.0325], [-0.0095, 0.0362], [-0.006, 0.0382], [0, RADIO], [0.006, 0.0382], [0.0095, 0.0362], [0.012, 0.0325]];
const colores = crearPaleta(['bota', 'refuerzo', 'suela', 'cordon', 'forro', 'chasis', 'acero', 'rueda', 'nucleo'], 0.45, 0.10, { piso: 0.16, borde: 0.40, relleno: 1, side: THREE.DoubleSide });

export const PUNTOS = RUEDAS.flatMap(z => [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75].flatMap(a => { const g = a * Math.PI / 180; return CANTO.map(([x, r]) => [x, EJE_Y - r * Math.cos(g), z + r * Math.sin(g), 'rueda']); }));

function crearPatin() {
  const root = new THREE.Group(), { pintada, caja, tubo } = taller(colores, root), ejes = [];
  armarBota(colores, root);
  // Chasis: dos paredes que bajan hasta los ejes, más angostas entre rueda y rueda, y el puente que las une a la bota
  const pared = new THREE.Shape(), [a, , , b] = RUEDAS;
  pared.moveTo(a + 0.006, -0.112);
  pared.lineTo(b - 0.010, -0.112);
  pared.quadraticCurveTo(b + 0.006, -0.128, b + 0.010, EJE_Y + 0.004);
  pared.quadraticCurveTo(b + 0.008, EJE_Y - 0.010, b, EJE_Y - 0.010);
  for (let i = 3; i > 0; i--) { const m = (RUEDAS[i] + RUEDAS[i - 1]) / 2; pared.quadraticCurveTo(RUEDAS[i] - 0.012, EJE_Y - 0.009, m, EJE_Y + 0.004); pared.quadraticCurveTo(RUEDAS[i - 1] + 0.012, EJE_Y - 0.009, RUEDAS[i - 1], EJE_Y - 0.010); }
  pared.quadraticCurveTo(a - 0.009, EJE_Y - 0.010, a - 0.010, EJE_Y + 0.004);
  pared.quadraticCurveTo(a - 0.006, -0.128, a + 0.006, -0.112);
  [-0.012, 0.074].forEach(z => { const v = new THREE.Path(); v.moveTo(z - 0.020, -0.124); v.lineTo(z + 0.020, -0.124); v.lineTo(z + 0.012, -0.140); v.lineTo(z - 0.012, -0.140); v.closePath(); pared.holes.push(v); });
  const geo = new THREE.ExtrudeGeometry(pared, { depth: 0.0035, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -0.00175).rotateY(-Math.PI / 2);
  [-0.0165, 0.0165].forEach(x => pintada('chasis', geo.clone(), root, x));
  caja('chasis', 0.040, 0.012, 0.205, 0, -0.113, MEDIO);
  // Las cuatro ruedas, con núcleo y perno
  const perfil = [[0.012, CANTO[0][0]], ...CANTO.map(([x, r]) => [r, x]), [0.012, CANTO.at(-1)[0]]].map(([r, y]) => new THREE.Vector2(r, y)), llanta = new THREE.LatheGeometry(perfil, 22).rotateZ(Math.PI / 2);
  for (const z of RUEDAS) {
    const eje = new THREE.Group();
    eje.position.set(0, EJE_Y, z);
    pintada('rueda', llanta.clone(), eje);
    pintada('nucleo', new THREE.CylinderGeometry(0.0205, 0.0205, 0.0250, 14).rotateZ(Math.PI / 2), eje);
    for (let k = 0; k < 3; k++) pintada('acero', new THREE.BoxGeometry(0.0262, 0.0050, 0.034), eje, 0, 0, 0, [k * Math.PI / 3, 0, 0]);
    tubo('acero', 0.0052, 0.0052, 0.0440, 8, 0, EJE_Y, z, [0, 0, Math.PI / 2]);
    mergeDirectMeshes(eje);
    contornear(eje.children[0]);
    root.add(eje);
    ejes.push(eje);
  }
  mergeDirectMeshes(root, ejes);
  contornear(root.children.find(m => m.isMesh));
  const cana = armarCana(colores, root, true);
  root.add(cana);
  scene.add(root);
  return { root, cana, ejes };
}
const patines = { L: crearPatin(), R: crearPatin() };
function ponerPatin(lado, tobillo, quat, rodilla, avance = 0) {
  ponerBota(patines[lado], tobillo, quat, rodilla);
  patines[lado].ejes.forEach(e => { e.rotation.x = (avance / RADIO) % VUELTA; });
}
export function pintarPatines({ bota, detalles, chasis, ruedas, nucleos }) {
  colores.pintar({ bota, refuerzo: mezcla(bota, '#fbf8ff', 0.16), suela: '#15121d', cordon: detalles, forro: '#2b2636', chasis, acero: '#aab4c4', rueda: ruedas, nucleo: nucleos });
}
export const modeloSlide = { suelo: SUELO, medio: MEDIO, puntos: PUNTOS, huellas: RUEDAS.map(z => [z, 0]), chispa: [], poner: ponerPatin };
