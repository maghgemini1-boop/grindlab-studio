/* Zapatillas de skate: suela plana de goma, puntera, lengüeta gorda, cordones y una franja al costado. El calcetín sigue a la
   canilla y entra bien arriba en el pantalón, así no queda hueco con ninguno. Origen: el tobillo; la suela va 0,104 más abajo
   (motor/medidas.js). Los colores salen de una paleta: cada zapatilla es una sola malla. */
import * as THREE from 'three';
import { contornear } from '../../../comun/avatar/cel.js';
import { talla } from '../../../comun/avatar/esqueleto.js';
import { sockMat } from '../../../comun/avatar/materiales.js';
import { scene } from '../../../comun/parque/escena.js';
import { mergeDirectMeshes } from '../../../comun/util/mallas.js';
import { ease, lerpN, table } from '../../../comun/util/matematica.js';
import { createSurface } from '../../../comun/util/superficies.js';
import { SUELA } from '../motor/medidas.js';
import { crearPaleta, mezcla } from '../../../comun/avatar/paleta.js';

const colores = crearPaleta(['tela', 'refuerzo', 'goma', 'caucho', 'cordon', 'forro'], 0.75, 0.02, { piso: 0.16, borde: 0.40, relleno: 1, side: THREE.DoubleSide });

/* La horma en cortes horizontales: [altura, talón, punta, medio ancho, cuadratura]. La punta retrocede al subir: es el empeine. */
const HORMA = [
  [-0.104, -0.103, 0.183, 0.0485, 0.66], [-0.080, -0.105, 0.185, 0.0500, 0.68], [-0.064, -0.104, 0.182, 0.0500, 0.72], [-0.050, -0.101, 0.168, 0.0490, 0.78],
  [-0.036, -0.096, 0.138, 0.0470, 0.85], [-0.020, -0.090, 0.106, 0.0450, 0.92], [-0.004, -0.083, 0.082, 0.0435, 0.96], [0.016, -0.077, 0.066, 0.0435, 1], [0.030, -0.076, 0.060, 0.0440, 1]
];
const _p = new THREE.Vector3(), VUELTA = Math.PI * 2, MEDIO = 0.030, vuelta = u => (u - 0.5) * VUELTA;
// t: 0 = punta, PI = talón; crece: separación de la superficie
function horma(t, y, crece = 0) {
  const [, talon, punta, ancho, k] = table(HORMA, y), s = Math.sin(t), c = Math.cos(t);
  const z = c > 0 ? (punta - MEDIO) * Math.pow(c, k) : (talon - MEDIO) * Math.pow(-c, k * 0.9);
  return _p.set(Math.sign(s) * Math.pow(Math.abs(s), k) * (ancho + crece), y, MEDIO + z + Math.sign(c) * crece * Math.abs(c));
}
// Altura del empeine a ese largo
function empeine(z) {
  let a = -0.08, b = 0.03;
  for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (table(HORMA, m)[2] > z) a = m; else b = m; }
  return a;
}
const sobre = (x, z, alto) => _p.set(x, empeine(z) + alto - Math.pow(Math.abs(x) / 0.044, 2.3) * 0.013, z);
// La boca: baja a los lados del tobillo, alta en el talón
const boca = t => 0.006 - 0.010 * Math.pow(Math.sin(t), 2) + 0.022 * Math.pow(Math.max(0, -Math.cos(t)), 3);
const levanta = z => 0.007 * ease(0.120, 0.186, z); // la punta de la suela se despega un poco

function crearZapato() {
  const root = new THREE.Group(), cana = new THREE.Group();
  const pieza = (color, nu, nv, fn, cierra = false) => { const m = createSurface(nu, nv, colores.mat, fn, cierra); colores.de(color, m.geometry); m.receiveShadow = true; root.add(m); return m; };
  // Un aro de goma que sobresale, con el borde de arriba parejo. Sobre él montan los refuerzos
  const banda = (color, abajo, arriba, crece) => pieza(color, 28, 3, (u, v) => { const p = horma(vuelta(u), lerpN(abajo, arriba, Math.min(1, v * 1.5)), v === 1 ? 0 : crece); p.y += levanta(p.z) * (1 - v); return p; }, true);
  pieza('tela', 28, 9, (u, v) => horma(vuelta(u), lerpN(-0.084, boca(vuelta(u)), v)), true);
  // Suela: la goma del canto, una raya, y el caucho de la planta, que se ve cuando el pie va en el aire
  banda('goma', -0.098, -0.071, 0.0044);
  banda('caucho', -SUELA, -0.096, 0.0036);
  pieza('caucho', 28, 2, (u, v) => { const p = horma(vuelta(u), -SUELA, 0.0030); p.y += levanta(p.z); p.x *= 1 - v; p.z = lerpN(p.z, MEDIO, v); if (v) p.y = lerpN(p.y, -SUELA + 0.001, v); return p; }, true);
  // Puntera y talón: un refuerzo encima
  pieza('refuerzo', 16, 4, (u, v) => { const t = lerpN(-1.02, 1.02, u); return horma(t, lerpN(-0.078, -0.049 - 0.017 * Math.pow(Math.abs(t) / 1.02, 2), v), 0.0022); });
  pieza('refuerzo', 12, 4, (u, v) => { const t = Math.PI + lerpN(-0.72, 0.72, u); return horma(t, lerpN(-0.078, 0.004 - 0.052 * Math.pow(Math.abs(t - Math.PI) / 0.72, 1.6), v), 0.0024); });
  // Franja: sube desde la suela, adelante, hacia el talón
  for (const lado of [-1, 1]) pieza('cordon', 10, 2, (u, v) => { const t = lado * lerpN(1.02, 2.32, u), y = lerpN(-0.074, -0.018, Math.pow(u, 0.8)); return horma(t, y + (v - 0.5) * lerpN(0.010, 0.021, u) + 0.004, 0.0026); });
  // Collar acolchado, y un fondo oscuro que cierra la boca alrededor del calcetín
  pieza('forro', 24, 6, (u, v) => { const t = vuelta(u), a = v * VUELTA, p = horma(t, boca(t), Math.cos(a) * 0.0058 - 0.0035); p.y += Math.sin(a) * 0.0062; return p; }, true);
  pieza('forro', 16, 1, (u, v) => { const t = vuelta(u), p = horma(t, boca(t) - 0.004, -0.004); p.x *= 1 - v; p.z = lerpN(p.z, -0.005, v); return p; }, true);
  // Lengüeta: gorda, sale por delante del calcetín. Las dos caras van juntas en una vuelta cerrada
  pieza('tela', 16, 7, (u, v) => {
    const a = u * VUELTA, z = lerpN(0.112, 0.052, v), alto = v < 0.62 ? empeine(z) : empeine(lerpN(0.112, 0.052, 0.62)) + (v - 0.62) / 0.38 * 0.046, grueso = 0.0062 * Math.sin(Math.min(1, 0.25 + v) * Math.PI * (v > 0.9 ? 0.86 : 0.5)), ancho = lerpN(0.024, 0.031, v);
    return _p.set(Math.cos(a) * ancho, alto + 0.004 + Math.sin(a) * grueso - Math.pow(Math.cos(a), 2) * 0.005, z + (v > 0.62 ? Math.sin(a) * grueso * 1.3 : 0) - Math.pow(Math.cos(a), 2) * 0.007 * v);
  }, true);
  // Cordones, gruesos para que se lean de lejos
  [0.070, 0.086, 0.102, 0.118, 0.133].forEach((z, i) => pieza('cordon', 8, 5, (u, v) => {
    const a = v * VUELTA, x = lerpN(-1, 1, u) * (0.034 - i * 0.0020), p = sobre(x, z + Math.cos(a) * 0.0047 - Math.abs(x) * 0.10, 0.0085);
    p.y += Math.sin(a) * 0.0036;
    return p;
  }));
  mergeDirectMeshes(root);
  contornear(root.children[0]);
  // Calcetín: parte redondo dentro de la zapatilla y sube 20 cm por la canilla, más angosto donde ya va dentro del pantalón
  const calcetin = createSurface(16, 9, sockMat, (u, v) => {
    const t = vuelta(u), y = lerpN(-0.036, 0.200, v), r = lerpN(lerpN(0.0365, 0.0390, ease(0.02, 0.07, y)), 0.0335, ease(0.09, 0.13, y)) * (v === 0 ? 0.2 : 1) + 0.0012 * Math.abs(Math.sin(v * 26)) * ease(0.02, 0.05, y);
    return _p.set(Math.sin(t) * r, y, Math.cos(t) * r * 1.06);
  }, true);
  calcetin.receiveShadow = true;
  contornear(calcetin, true);
  cana.add(calcetin);
  root.add(cana);
  root.userData.cana = cana;
  scene.add(root);
  return root;
}
export const zapatos = { L: crearZapato(), R: crearZapato() };

const ARRIBA = new THREE.Vector3(0, 1, 0), TOPE = 70 * Math.PI / 180, _hacia = new THREE.Vector3(), _giro = new THREE.Quaternion(), _eje = new THREE.Vector3();
export function ponerZapato(lado, tobillo, quat, rodilla) {
  const root = zapatos[lado], { cana } = root.userData;
  root.position.copy(tobillo);
  root.quaternion.copy(quat);
  _hacia.subVectors(rodilla, tobillo).normalize().applyQuaternion(_giro.copy(quat).invert());
  const angulo = Math.acos(THREE.MathUtils.clamp(_hacia.y, -1, 1));
  if (angulo > TOPE) cana.quaternion.setFromAxisAngle(_eje.crossVectors(ARRIBA, _hacia).normalize(), TOPE);
  else cana.quaternion.setFromUnitVectors(ARRIBA, _hacia);
  cana.scale.y = talla.pierna; // en una pierna más larga el ruedo queda más arriba
}
export function pintarZapatillas({ zapatillas, cordones }) {
  colores.pintar({ tela: zapatillas, refuerzo: mezcla(zapatillas, '#07060f', 0.26), goma: '#f4efe2', caucho: '#d08f4c', cordon: cordones, forro: mezcla(zapatillas, '#07060f', 0.55) });
}
