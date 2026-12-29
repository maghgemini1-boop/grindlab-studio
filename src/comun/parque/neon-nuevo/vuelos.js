/* Por dónde vuelan los drones de Localhost Skatepub. Solo números. Aquí el cielo está lleno de pasarelas: bajan y suben por los pozos que quedan entre ellas,
   y cada ruta se revisa entera antes de usarla, para que ninguno atraviese nada. */
import * as THREE from 'three';
import { ANCHO, FONDO, LETRERO, PASARELAS, piso, X, Z } from './trazado.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), entre = (a, b) => a + (b - a) * Math.random();
const CIELO = 25, BAJO = 12, HOLGURA = 0.95; // de dónde aparecen, en lo oscuro entre las pasarelas; hasta dónde bajan derecho; espacio alrededor del dron
const TRAMOS = PASARELAS.map(([[x0, z0], [x1, z1], y, ancho]) => { const dx = x1 - x0, dz = z1 - z0; return { x0, z0, dx, dz, l2: dx * dx + dz * dz, y, r: ancho / 2 + HOLGURA + 0.2 }; });
const SOBRE_MUROS = 8.9; // más alto que el techo del bar y los sillones
// Si un dron cabe en ese punto, en coordenadas del parque
export function cabeDron({ x, y, z }) {
  const a = x - X(0), b = z - Z(0);
  if (a < -8 || a > 63 || b < -2.6 || b > 50) return false; // los edificios
  if (TRAMOS.some(t => { if (Math.abs(y - t.y) > 1.65 + HOLGURA) return false; const u = Math.max(0, Math.min(1, ((a - t.x0) * t.dx + (b - t.z0) * t.dz) / t.l2)); return Math.hypot(a - t.x0 - t.dx * u, b - t.z0 - t.dz * u) < t.r; })) return false;
  if (b < 3.6 && a > LETRERO.x0 - 3.2 && a < LETRERO.x1 + 3.2 && y < 11.6) return false; // el DJ y el letrero
  if (b < 0.6 && y < 12.2) return false; // los letreros de los edificios
  if (Math.hypot(a + 5, b - 12) < 3.3 && y < 11) return false; // el estanque
  if (a < 1 || a > ANCHO - 1 || b > FONDO - 1) return y > SOBRE_MUROS;
  const suelo = piso(x, z);
  return suelo > 20 || y > suelo + 1;
}
export const rutaLibre = (ruta, n = 110) => ruta.getSpacedPoints(n).every(p => p.y > CIELO || cabeDron(p));
// Los pozos: lugares desde donde se puede bajar derecho, de CIELO a BAJO, sin tocar una pasarela
export const POZOS = [];
for (let a = -6; a <= 61; a += 1.5) for (let b = 4; b <= 48; b += 1.5) {
  let libre = true;
  for (let y = BAJO; y <= CIELO && libre; y += 0.5) libre = cabeDron(V(X(a), y, Z(b)));
  if (libre) POZOS.push([X(a), Z(b)]);
}
const pozoCerca = p => Array.from({ length: 5 }, () => POZOS[Math.floor(Math.random() * POZOS.length)]).sort((m, n) => Math.hypot(m[0] - p.x, m[1] - p.z) - Math.hypot(n[0] - p.x, n[1] - p.z))[0];
// La altura sale de la cámara: un poco más arriba del centro de la imagen, para que se vea pasar. alto: lo más que se eleva del piso
export const enParque = (alto, { ojo, inclina }) => (x, z) => {
  x = Math.max(X(3), Math.min(X(ANCHO - 3), x)); z = Math.max(Z(5.5), Math.min(Z(FONDO - 4.2), z));
  const suelo = Math.max(0, piso(x, z)), y = ojo.y + Math.hypot(x - ojo.x, z - ojo.z) * (inclina + entre(0.10, 0.27));
  return V(x, Math.max(suelo + 1.5, Math.min(suelo + alto + 1.6, y)), z);
};
/* Una pasada: baja por un pozo, cruza por a y b, y se va por otro. null si no encontró por dónde */
export function pasada(a, b, intentos = 12) {
  for (let i = 0; i < intentos; i++) {
    const [p, q] = [pozoCerca(a), pozoCerca(b)], hacia = ([x, z], c, y) => V(x + (c.x - x) * 0.45, y, z + (c.z - z) * 0.45);
    const ruta = new THREE.CatmullRomCurve3([V(p[0], CIELO, p[1]), V(p[0], BAJO, p[1]), hacia(p, a, entre(7.5, 9)), a, b, hacia(q, b, entre(7.5, 9)), V(q[0], BAJO, q[1]), V(q[0], CIELO, q[1])], false, 'centripetal');
    if (rutaLibre(ruta)) return ruta;
  }
  return null;
}
// Los que dan vueltas siempre sobre el parque, por debajo de las pasarelas
const ronda = (puntos, y) => new THREE.CatmullRomCurve3(puntos.map(([a, b, sube = 0]) => V(X(a), y + sube, Z(b))), true, 'centripetal');
export const RONDAS = {
  afuera: ronda([[5, 7], [16, 6, 0.4], [28, 8], [41, 6.5, 0.6], [51, 9], [52, 20, -0.4], [51, 32], [40, 35, 0.5], [26, 33], [13, 35, -0.3], [4, 31], [3.5, 18, 0.5]], 6),
  adentro: ronda([[13, 12], [12, 24, 0.5], [20, 30], [33, 27, -0.4], [44, 28], [47, 17, 0.4], [38, 11], [25, 13, 0.5]], 7.6)
};
