/* El patín quad: bota alta de cordones, placa, dos ejes con dos ruedas cada uno, taco para deslizar entre los ejes y freno en la punta.
   Origen: el tobillo; el piso queda a SUELO. Todo es una paleta de colores: cada patín son tres mallas (lo fijo y las ruedas de cada eje) y
   la caña, que sigue a la pierna. */
import * as THREE from 'three';
import { contornear } from '../../../comun/avatar/cel.js';
import { crearPaleta, mezcla } from '../../../comun/avatar/paleta.js';
import { scene } from '../../../comun/parque/escena.js';
import { mergeDirectMeshes } from '../../../comun/util/mallas.js';
import { armarBota, armarCana, ponerBota, taller } from '../../../comun/patines/bota.js';
import { lerpN } from '../../../comun/util/matematica.js';

export const RADIO = 0.030, EJE_Y = -0.164, SUELO = RADIO - EJE_Y;          // del tobillo al piso: 0,194
const EJES = [0.128, -0.046], RUEDA_X = 0.054, RUEDA_ANCHO = 0.034, MEDIO = 0.041; // dónde va cada eje y cada rueda a lo largo y a lo ancho
const TACO = { y: -0.156, largo: 0.052, ancho: 0.040 }, FRENO = { y: -0.156, z: 0.198, r: 0.021 };
const VUELTA = Math.PI * 2, _p = new THREE.Vector3();
const colores = crearPaleta(['bota', 'refuerzo', 'suela', 'cordon', 'forro', 'placa', 'acero', 'rueda', 'nucleo', 'freno', 'taco'], 0.6, 0.08, { piso: 0.16, borde: 0.40, relleno: 1, side: THREE.DoubleSide });

/* Por debajo, dónde puede apoyar (ver comun/patines/modelo.js). Las ruedas como cilindros, el taco como un bloque y el fierro del eje */
export const PUNTOS = [];
for (const z of EJES) {
  for (const s of [-1, 1]) for (const a of [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75]) for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) {
    const g = a * Math.PI / 180;
    PUNTOS.push([s * RUEDA_X + x * RUEDA_ANCHO, EJE_Y - RADIO * Math.cos(g), z + RADIO * Math.sin(g), 'rueda']);
  }
  for (let x = -0.036; x <= 0.0361; x += 0.006) for (const dz of [-0.008, 0, 0.008]) PUNTOS.push([x, EJE_Y - 0.010 + Math.abs(dz) * 0.3, z + dz, 'eje']);
}
for (let x = -TACO.ancho; x <= TACO.ancho + 1e-6; x += 0.010) for (let z = -TACO.largo; z <= TACO.largo + 1e-6; z += 0.0065) PUNTOS.push([x, TACO.y, MEDIO + z, 'taco']);
for (const a of [-60, -30, 0, 30, 60]) for (const x of [-1, 0, 1]) PUNTOS.push([x * FRENO.r * 0.7, FRENO.y - FRENO.r * Math.cos(a * Math.PI / 180), FRENO.z + FRENO.r * Math.sin(a * Math.PI / 180), 'freno']);

function crearPatin() {
  const root = new THREE.Group(), ejes = [];
  const { pintada, pieza, caja, tubo } = taller(colores, root);
  armarBota(colores, root);
  // Placa bajo la suela, con los dos ejes inclinados hacia el medio
  caja('placa', 0.058, 0.012, 0.236, 0, -0.112, MEDIO);
  caja('placa', 0.036, 0.016, 0.150, 0, -0.124, MEDIO);
  EJES.forEach((z, i) => {
    const m = i ? 1 : -1; // hacia el centro
    tubo('taco', 0.0165, 0.0165, 0.022, 14, 0, -0.134, z + m * 0.012, [m * 0.42, 0, 0]); // la goma
    caja('acero', 0.070, 0.017, 0.019, 0, EJE_Y + 0.003, z);
    caja('acero', 0.020, 0.012, 0.050, 0, EJE_Y + 0.016, z - m * -0.018, [m * -0.5, 0, 0]);
    tubo('acero', 0.0045, 0.0045, 0.150, 8, 0, EJE_Y, z, [0, 0, Math.PI / 2]);
    // Las dos ruedas de este eje giran juntas
    const eje = new THREE.Group(), w = RUEDA_ANCHO / 2, perfil = [[0.013, -w], [0.0235, -w], [0.0285, -w + 0.004], [RADIO, -w + 0.009], [RADIO, w - 0.009], [0.0285, w - 0.004], [0.0235, w], [0.013, w]].map(([r, y]) => new THREE.Vector2(r, y));
    eje.position.set(0, EJE_Y, z);
    for (const s of [-1, 1]) {
      pintada('rueda', new THREE.LatheGeometry(perfil, 20).rotateZ(Math.PI / 2), eje, s * RUEDA_X);
      pintada('nucleo', new THREE.CylinderGeometry(0.0145, 0.0145, RUEDA_ANCHO * 0.94, 12).rotateZ(Math.PI / 2), eje, s * RUEDA_X);
      for (let k = 0; k < 3; k++) pintada('acero', new THREE.BoxGeometry(RUEDA_ANCHO * 1.02, 0.0045, 0.023), eje, s * RUEDA_X, 0, 0, [k * Math.PI / 3, 0, 0]);
    }
    mergeDirectMeshes(eje);
    contornear(eje.children[0]);
    root.add(eje);
    ejes.push(eje);
  });
  // El taco para deslizar, con una canal suave al medio, y el freno
  pieza('taco', 12, 4, (u, v) => _p.set(lerpN(-TACO.ancho, TACO.ancho, v), TACO.y - 0.0005 + 0.005 * Math.pow(Math.cos((u - 0.5) * Math.PI), 2) * 0.4, MEDIO + lerpN(-TACO.largo, TACO.largo, u)));
  caja('taco', TACO.ancho * 2, 0.022, TACO.largo * 2, 0, TACO.y + 0.0118, MEDIO);
  tubo('acero', 0.007, 0.007, 0.040, 8, 0, -0.130, 0.174, [-0.75, 0, 0]);
  pintada('freno', new THREE.SphereGeometry(FRENO.r, 14, 10).scale(1.12, 0.92, 1), root, 0, FRENO.y, FRENO.z);

  mergeDirectMeshes(root, ejes);
  contornear(root.children.find(m => m.isMesh));
  const cana = armarCana(colores, root);
  root.add(cana);
  scene.add(root);
  return { root, cana, ejes };
}
export const patines = { L: crearPatin(), R: crearPatin() };

export function ponerPatin(lado, tobillo, quat, rodilla, avance = 0) {
  ponerBota(patines[lado], tobillo, quat, rodilla);
  patines[lado].ejes.forEach(e => { e.rotation.x = (avance / RADIO) % VUELTA; });
}
export function pintarPatines({ bota, cordones, placa, ruedas, freno }) {
  colores.pintar({ bota, refuerzo: mezcla(bota, '#07060f', 0.28), suela: '#2a2433', cordon: cordones, forro: mezcla(bota, '#07060f', 0.55), placa, acero: '#aab4c4', rueda: ruedas, nucleo: '#f1ede2', freno, taco: '#20242f' });
}
export const modeloQuad = { suelo: SUELO, medio: MEDIO, puntos: PUNTOS, chispa: ['eje'], poner: ponerPatin };
