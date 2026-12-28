/* La bota de un patín de ruedas, igual para todos los de comun/patines: el pie, la suela, la puntera, los cordones y la caña que sigue a la
   pierna. Cada deporte le pone abajo lo suyo. Origen: el tobillo; la suela queda a -0,106. Todo es una paleta de colores, que necesita
   `bota`, `refuerzo`, `suela`, `cordon` y `forro`. */
import * as THREE from 'three';
import { contornear } from '../avatar/cel.js';
import { mergeDirectMeshes } from '../util/mallas.js';
import { ease, lerpN, table } from '../util/matematica.js';
import { createSurface } from '../util/superficies.js';

const VUELTA = Math.PI * 2, vuelta = u => (u - 0.5) * VUELTA;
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
// Herramientas para armar piezas de un color de la paleta
export function taller(colores, root) {
  const pintada = (color, geo, en = root, x = 0, y = 0, z = 0, gira) => { const m = new THREE.Mesh(colores.de(color, geo), colores.mat); if (gira) m.rotation.set(...gira); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; en.add(m); return m; };
  const pieza = (color, nu, nv, fn, cierra = false, en = root) => { const m = createSurface(nu, nv, colores.mat, fn, cierra); colores.de(color, m.geometry); m.receiveShadow = true; en.add(m); return m; };
  const caja = (color, w, h, d, ...lugar) => pintada(color, new THREE.BoxGeometry(w, h, d), root, ...lugar);
  const tubo = (color, r, r2, l, n, ...lugar) => pintada(color, new THREE.CylinderGeometry(r, r2, l, n), root, ...lugar);
  return { pintada, pieza, caja, tubo };
}
export function armarBota(colores, root) {
  const { pieza } = taller(colores, root);
  // Bota: el pie, la suela con su taco bajo atrás, la puntera, el refuerzo del talón y los cordones
  pieza('bota', 28, 11, (u, v) => { const p = horma(vuelta(u), lerpN(-0.090, 0.030, Math.min(1, v * 1.1))); if (v > 0.95) { p.x *= 0.55; p.z = lerpN(p.z, -0.004, 0.45); p.y += 0.006; } return p; }, true); // arriba se cierra alrededor del tobillo
  pieza('suela', 28, 2, (u, v) => horma(vuelta(u), lerpN(-0.106, -0.086, v), v === 1 ? 0.001 : 0.0040), true);
  pieza('suela', 28, 1, (u, v) => { const p = horma(vuelta(u), -0.106, 0.004); p.x *= 1 - v; p.z = lerpN(p.z, CENTRO, v); return p; }, true);
  pieza('refuerzo', 16, 4, (u, v) => { const t = lerpN(-0.98, 0.98, u); return horma(t, lerpN(-0.086, -0.050 - 0.016 * Math.pow(Math.abs(t) / 0.98, 2), v), 0.0024); });
  pieza('refuerzo', 12, 4, (u, v) => { const t = Math.PI + lerpN(-0.72, 0.72, u); return horma(t, lerpN(-0.086, 0.012 - 0.056 * Math.pow(Math.abs(t - Math.PI) / 0.72, 1.6), v), 0.0026); });
  pieza('forro', 10, 6, (u, v) => { const x = lerpN(0.027, -0.027, u), z = lerpN(0.074, 0.142, v); return _p.set(x, empeine(z) + 0.0045 - Math.pow(Math.abs(x) / 0.044, 2.3) * 0.013, z); });
  [0.082, 0.099, 0.116, 0.133].forEach((z, i) => pieza('cordon', 8, 5, (u, v) => { const a = v * VUELTA, x = lerpN(-1, 1, u) * (0.034 - i * 0.002), zz = z + Math.cos(a) * 0.0046 - Math.abs(x) * 0.10; return _p.set(x, empeine(zz) + 0.0085 - Math.pow(Math.abs(x) / 0.044, 2.3) * 0.013 + Math.sin(a) * 0.0036, zz); }));
}
// dura: de plástico, más alta, con hebilla y correa; si no, de cuero con cordones
export function armarCana(colores, root, dura = false) {
  const cana = new THREE.Group(), { pieza, pintada } = taller(colores, root);
  // Caña: abraza el tobillo y sigue a la pierna, con la lengüeta por delante y sus cordones
  const radio = y => 0.050 + 0.008 * ease(0.02, 0.13, y), borde = t => lerpN(0.118, 0.146, Math.pow(0.5 - 0.5 * Math.cos(t), 1.4)), hueco = 0.40;
  const punto = (t, y, crece = 0) => { const c = Math.cos(t); return _p.set(Math.sin(t) * (radio(y) + crece), y, c * (radio(y) * 1.10 + crece) - 0.004 - (c < 0 ? 0.022 * -c * (1 - ease(-0.01, 0.075, y)) : 0) + (c > 0 ? 0.012 * c * (1 - ease(0, 0.06, y)) : 0)); };
  const abierta = u => hueco + u * (VUELTA - hueco * 2);
  pieza('bota', 28, 8, (u, v) => { const t = abierta(u); const atras = Math.pow(Math.max(0, -Math.cos(t)), 1.5); return punto(t, lerpN(-0.018 - 0.034 * atras, borde(t), v), 0.0035 * atras * (1 - v)); }, false, cana);
  pieza('forro', 28, 4, (u, v) => { const t = abierta(u), a = v * Math.PI; const p = punto(t, borde(t) - 0.002, -0.004 + Math.cos(a) * 0.006); p.y += Math.sin(a) * 0.006; return p; }, false, cana);
  pieza('forro', 18, 7, (u, v) => { const t = vuelta(u); return punto(t, lerpN(-0.010, 0.128 + 0.034 * Math.pow(Math.max(0, Math.cos(t)), 5), v), -0.0075 + 0.004 * Math.pow(Math.max(0, Math.cos(t)), 8)); }, true, cana);
  [0.020, 0.044, 0.068, 0.092, 0.113].forEach(y => pieza('cordon', 8, 5, (u, v) => { const a = v * VUELTA, t = lerpN(-0.52, 0.52, u), p = punto(t, y + Math.sin(a) * 0.0044, 0.0045); p.z += Math.cos(a) * 0.0036; return p; }, false, cana));
  if (dura) {
    const cinta = (color, alto, ancho, crece, desde = -Math.PI, hasta = Math.PI) => pieza(color, 24, 3, (u, v) => { const t = lerpN(desde, hasta, u); return punto(t, alto + 0.006 * Math.cos(t) + (v - 0.5) * ancho, crece + 0.003 * Math.sin(v * Math.PI)); }, false, cana);
    cinta('refuerzo', 0.098, 0.030, 0.0035);
    cinta('cordon', 0.098, 0.013, 0.0075, 0.35, 1.75);
    for (const s of [-1, 1]) { const p = punto(s * Math.PI / 2, 0.012, 0.004); pintada('acero', new THREE.CylinderGeometry(0.011, 0.012, 0.007, 12), cana, p.x, p.y, p.z, [0, 0, Math.PI / 2]); }
  }
  mergeDirectMeshes(cana);
  contornear(cana.children[0]);
  return cana;
}

const ARRIBA = new THREE.Vector3(0, 1, 0), TOPE = 46 * Math.PI / 180, _hacia = new THREE.Vector3(), _giro = new THREE.Quaternion(), _eje = new THREE.Vector3();
export function ponerBota({ root, cana }, tobillo, quat, rodilla) {
  root.position.copy(tobillo);
  root.quaternion.copy(quat);
  _hacia.subVectors(rodilla, tobillo).normalize().applyQuaternion(_giro.copy(quat).invert());
  const angulo = Math.acos(THREE.MathUtils.clamp(_hacia.y, -1, 1));
  if (angulo > TOPE) cana.quaternion.setFromAxisAngle(_eje.crossVectors(ARRIBA, _hacia).normalize(), TOPE); else cana.quaternion.setFromUnitVectors(ARRIBA, _hacia);
}
