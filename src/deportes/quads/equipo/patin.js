/* El patín quad: bota alta de cordones, placa, dos ejes con dos ruedas cada uno, taco para deslizar entre los ejes y freno en la punta.
   Origen: el tobillo; el piso queda a SUELO. Todo es una paleta de colores: cada patín son tres mallas (lo fijo y las ruedas de cada eje) y
   la caña, que sigue a la pierna. */
import * as THREE from 'three';
import { contornear } from '../../../comun/avatar/cel.js';
import { crearPaleta, mezcla } from '../../../comun/avatar/paleta.js';
import { scene } from '../../../comun/parque/escena.js';
import { mergeDirectMeshes } from '../../../comun/util/mallas.js';
import { ease, lerpN, table } from '../../../comun/util/matematica.js';
import { createSurface } from '../../../comun/util/superficies.js';

export const RADIO = 0.030, EJE_Y = -0.164, SUELO = RADIO - EJE_Y;          // del tobillo al piso: 0,194
const EJES = [0.128, -0.046], RUEDA_X = 0.054, RUEDA_ANCHO = 0.034, MEDIO = 0.041; // dónde va cada eje y cada rueda a lo largo y a lo ancho
const TACO = { y: -0.156, largo: 0.052, ancho: 0.040 }, FRENO = { y: -0.156, z: 0.198, r: 0.021 };
const VUELTA = Math.PI * 2, vuelta = u => (u - 0.5) * VUELTA;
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

/* La horma en cortes horizontales: [altura, talón, punta, medio ancho, cuadratura] */
const HORMA = [
  [-0.104, -0.098, 0.180, 0.0470, 0.68], [-0.082, -0.102, 0.183, 0.0495, 0.70], [-0.064, -0.102, 0.178, 0.0500, 0.74], [-0.048, -0.099, 0.160, 0.0490, 0.80],
  [-0.032, -0.094, 0.130, 0.0470, 0.87], [-0.016, -0.088, 0.103, 0.0455, 0.93], [0.002, -0.082, 0.084, 0.0450, 0.97], [0.022, -0.077, 0.071, 0.0455, 1], [0.040, -0.075, 0.066, 0.0465, 1]
];
const _p = new THREE.Vector3(), CENTRO = 0.028;
function horma(t, y, crece = 0) {
  const [, talon, punta, ancho, k] = table(HORMA, y), s = Math.sin(t), c = Math.cos(t);
  const z = c > 0 ? (punta - CENTRO) * Math.pow(c, k) : (talon - CENTRO) * Math.pow(-c, k * 0.9);
  return _p.set(Math.sign(s) * Math.pow(Math.abs(s), k) * (ancho + crece), y, CENTRO + z + Math.sign(c) * crece * Math.abs(c));
}
function empeine(z) {
  let a = -0.08, b = 0.04;
  for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (table(HORMA, m)[2] > z) a = m; else b = m; }
  return a;
}
function crearPatin() {
  const root = new THREE.Group(), cana = new THREE.Group(), ejes = [];
  const pintada = (color, geo, en = root, x = 0, y = 0, z = 0, gira) => { const m = new THREE.Mesh(colores.de(color, geo), colores.mat); if (gira) m.rotation.set(...gira); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; en.add(m); return m; };
  const pieza = (color, nu, nv, fn, cierra = false, en = root) => { const m = createSurface(nu, nv, colores.mat, fn, cierra); colores.de(color, m.geometry); m.receiveShadow = true; en.add(m); return m; };
  const caja = (color, w, h, d, ...lugar) => pintada(color, new THREE.BoxGeometry(w, h, d), root, ...lugar);
  const tubo = (color, r, r2, l, n, ...lugar) => pintada(color, new THREE.CylinderGeometry(r, r2, l, n), root, ...lugar);
  // Bota: el pie, la suela con su taco bajo atrás, la puntera, el refuerzo del talón y los cordones
  pieza('bota', 28, 11, (u, v) => { const p = horma(vuelta(u), lerpN(-0.090, 0.030, Math.min(1, v * 1.1))); if (v > 0.95) { p.x *= 0.55; p.z = lerpN(p.z, -0.004, 0.45); p.y += 0.006; } return p; }, true); // arriba se cierra alrededor del tobillo
  pieza('suela', 28, 2, (u, v) => horma(vuelta(u), lerpN(-0.106, -0.086, v), v === 1 ? 0.001 : 0.0040), true);
  pieza('suela', 28, 1, (u, v) => { const p = horma(vuelta(u), -0.106, 0.004); p.x *= 1 - v; p.z = lerpN(p.z, CENTRO, v); return p; }, true);
  pieza('refuerzo', 16, 4, (u, v) => { const t = lerpN(-0.98, 0.98, u); return horma(t, lerpN(-0.086, -0.050 - 0.016 * Math.pow(Math.abs(t) / 0.98, 2), v), 0.0024); });
  pieza('refuerzo', 12, 4, (u, v) => { const t = Math.PI + lerpN(-0.72, 0.72, u); return horma(t, lerpN(-0.086, 0.012 - 0.056 * Math.pow(Math.abs(t - Math.PI) / 0.72, 1.6), v), 0.0026); });
  pieza('forro', 10, 6, (u, v) => { const x = lerpN(0.027, -0.027, u), z = lerpN(0.074, 0.142, v); return _p.set(x, empeine(z) + 0.0045 - Math.pow(Math.abs(x) / 0.044, 2.3) * 0.013, z); });
  [0.082, 0.099, 0.116, 0.133].forEach((z, i) => pieza('cordon', 8, 5, (u, v) => { const a = v * VUELTA, x = lerpN(-1, 1, u) * (0.034 - i * 0.002), zz = z + Math.cos(a) * 0.0046 - Math.abs(x) * 0.10; return _p.set(x, empeine(zz) + 0.0085 - Math.pow(Math.abs(x) / 0.044, 2.3) * 0.013 + Math.sin(a) * 0.0036, zz); }));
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

  // Caña: abraza el tobillo y sigue a la pierna, con la lengüeta por delante y sus cordones
  const radio = y => 0.050 + 0.008 * ease(0.02, 0.13, y), borde = t => lerpN(0.118, 0.146, Math.pow(0.5 - 0.5 * Math.cos(t), 1.4)), hueco = 0.40;
  const punto = (t, y, crece = 0) => { const c = Math.cos(t); return _p.set(Math.sin(t) * (radio(y) + crece), y, c * (radio(y) * 1.10 + crece) - 0.004 - (c < 0 ? 0.022 * -c * (1 - ease(-0.01, 0.075, y)) : 0) + (c > 0 ? 0.012 * c * (1 - ease(0, 0.06, y)) : 0)); };
  const abierta = u => hueco + u * (VUELTA - hueco * 2);
  pieza('bota', 28, 8, (u, v) => { const t = abierta(u); const atras = Math.pow(Math.max(0, -Math.cos(t)), 1.5); return punto(t, lerpN(-0.018 - 0.034 * atras, borde(t), v), 0.0035 * atras * (1 - v)); }, false, cana);
  pieza('forro', 28, 4, (u, v) => { const t = abierta(u), a = v * Math.PI; const p = punto(t, borde(t) - 0.002, -0.004 + Math.cos(a) * 0.006); p.y += Math.sin(a) * 0.006; return p; }, false, cana);
  pieza('forro', 18, 7, (u, v) => { const t = vuelta(u); return punto(t, lerpN(-0.010, 0.128 + 0.034 * Math.pow(Math.max(0, Math.cos(t)), 5), v), -0.0075 + 0.004 * Math.pow(Math.max(0, Math.cos(t)), 8)); }, true, cana);
  [0.020, 0.044, 0.068, 0.092, 0.113].forEach(y => pieza('cordon', 8, 5, (u, v) => { const a = v * VUELTA, t = lerpN(-0.52, 0.52, u), p = punto(t, y + Math.sin(a) * 0.0044, 0.0045); p.z += Math.cos(a) * 0.0036; return p; }, false, cana));
  mergeDirectMeshes(root, ejes);
  mergeDirectMeshes(cana);
  contornear(root.children.find(m => m.isMesh));
  contornear(cana.children[0]);
  root.add(cana);
  scene.add(root);
  return { root, cana, ejes };
}
export const patines = { L: crearPatin(), R: crearPatin() };

const ARRIBA = new THREE.Vector3(0, 1, 0), TOPE = 46 * Math.PI / 180, _hacia = new THREE.Vector3(), _giro = new THREE.Quaternion(), _eje = new THREE.Vector3();
export function ponerPatin(lado, tobillo, quat, rodilla, avance = 0) {
  const { root, cana, ejes } = patines[lado];
  root.position.copy(tobillo);
  root.quaternion.copy(quat);
  ejes.forEach(e => { e.rotation.x = (avance / RADIO) % VUELTA; });
  _hacia.subVectors(rodilla, tobillo).normalize().applyQuaternion(_giro.copy(quat).invert());
  const angulo = Math.acos(THREE.MathUtils.clamp(_hacia.y, -1, 1));
  if (angulo > TOPE) cana.quaternion.setFromAxisAngle(_eje.crossVectors(ARRIBA, _hacia).normalize(), TOPE); else cana.quaternion.setFromUnitVectors(ARRIBA, _hacia);
}
export function pintarPatines({ bota, cordones, placa, ruedas, freno }) {
  colores.pintar({ bota, refuerzo: mezcla(bota, '#07060f', 0.28), suela: '#2a2433', cordon: cordones, forro: mezcla(bota, '#07060f', 0.55), placa, acero: '#aab4c4', rueda: ruedas, nucleo: '#f1ede2', freno, taco: '#20242f' });
}
export const modeloQuad = { suelo: SUELO, medio: MEDIO, puntos: PUNTOS, chispa: ['eje'], poner: ponerPatin };
