// Herrería Art Nouveau e instalaciones: arcos, puentes, faroles, tuberías y cables
import * as THREE from 'three';
import { azar, entre, ponerEn as ponerFino, rincon } from '../piezas/taller.js';
import { alumbrar, LUZ } from './horno.js';
import { G, M } from './materiales.js';
import { ESTE, nivelEn, OESTE } from './trazado.js';

// Aquí hay miles de barras: con 5 lados bastan
const ponerEn = g => Object.assign(ponerFino(g), { lados: 5 });
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const tuboPor = (puntos, r, mat, poner, seg = 12, lados = 4) => poner(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), seg, r, lados), mat);
export const brillos = []; // destellos de los faroles: [x, y, z, tamaño, color]

// Voluta: espiral que nace en un punto y se enrolla. giro = 1 o -1
export function voluta(poner, x, y, z, r, giro, vueltas, grueso, mat, desde = 0) {
  const p = [];
  for (let t = 0; t <= 1.001; t += 1 / 18) { const a = desde + giro * t * vueltas * PI * 2, q = r * (1 - t * 0.86); p.push(V(x + Math.cos(a) * q, y + Math.sin(a) * q, z)); }
  tuboPor(p, grueso, mat, poner, 20, 3);
}

// Arco gigante que cruza la calle completa, con celosía, volutas y un farol en la clave
export function arco(g, z, base, alto, { farol = true, ancho = ESTE - OESTE, fino = false } = {}) {
  const c = rincon(g, (ESTE + OESTE) / 2, z, 0, base), poner = ponerEn(c), a = ancho / 2 - 0.3, sube = alto * 0.42, f = alto - sube, grosor = 1.15;
  const punto = (t, d) => { const an = PI - t * PI; return [Math.cos(an) * (a - d), sube + Math.sin(an) * (f - d)]; };
  (fino ? [0] : [-0.42, 0.42]).forEach(dz => {
    [[0, 0.17], [grosor, 0.12]].forEach(([d, r]) => {
      const p = [];
      for (let t = 0; t <= 1.001; t += 1 / 22) { const [x, y] = punto(t, d); p.push(V(x, y, dz)); }
      tuboPor(p, r, M.hierro, poner, 28, 4);
    });
    for (let i = 0; i <= 24; i++) { // celosía en zigzag
      const [x0, y0] = punto(i / 24, i % 2 ? 0 : grosor), [x1, y1] = punto(Math.min(1, (i + 1) / 24), i % 2 ? grosor : 0);
      if (i < 24) poner.barra([x0, y0, dz], [x1, y1, dz], 0.045, M.hierro);
      if (!fino && i % 3 === 1) { const [mx, my] = punto(i / 24, grosor / 2); poner(new THREE.TorusGeometry(0.36, 0.05, 3, 10), M.bronce, mx, my, dz); }
    }
    // Volutas que rellenan las esquinas
    [-1, 1].forEach(l => {
      voluta(poner, l * a * 0.80, sube + f * 0.94, dz, 1.75, l, 1.7, 0.085, M.hierro, l > 0 ? PI : 0);
      voluta(poner, l * a * 0.96, sube + f * 0.50, dz, 1.0, -l, 1.5, 0.07, M.hierro, PI / 2);
      if (!fino) { tuboPor([V(l * a * 0.97, sube * 0.98, dz), V(l * a * 0.88, sube + f * 0.06, dz), V(l * a * 0.72, sube + f * 0.30, dz), V(l * a * 0.70, sube + f * 0.52, dz)], 0.075, M.bronce, poner, 12, 4); voluta(poner, l * (a * 0.70 - 0.42), sube + f * 0.52, dz, 0.42, -l, 1.4, 0.055, M.bronce, l > 0 ? 0 : PI); }
    });
  });
  if (!fino) for (let i = 0; i <= 12; i++) { const [x, y] = punto(i / 12, 0); poner.barra([x, y, -0.42], [x, y, 0.42], 0.06, M.hierro); }
  poner.caja(ancho, 0.28, 0.9, M.hierro, 0, sube + f + 0.32, 0);
  [-1, 1].forEach(l => { poner.caja(1.9, 0.5, 1.5, M.estuco, l * (a - 0.5), sube - 0.2, 0); poner.caja(1.2, 0.5, 1.2, M.estuco, l * (a - 0.15), sube - 0.65, 0); poner(new THREE.SphereGeometry(0.3, 10, 7), M.bronce, l * (a + 0.02), sube - 1.05, 0); }); // ménsulas: el arco nace del muro
  if (!farol) return;
  const y = sube + f - grosor - 1.6;
  poner.barra([0, y + 0.4, 0], [0, y + 1.7, 0], 0.03, M.hierro);
  lampara(poner, 0, y, 0, 0.36);
  const w = (ESTE + OESTE) / 2;
  alumbrar(w, base + y, z, LUZ.ambar, 1.5, 15);
  brillos.push([w, base + y, z, 6, 0xffa648]);
}
function lampara(poner, x, y, z, r) {
  poner(new THREE.SphereGeometry(r, 12, 8), M.globo, x, y, z);
  poner(new THREE.SphereGeometry(r * 1.12, 10, 4, 0, PI * 2, 0, PI * 0.36), M.cobre, x, y + 0.02, z);
  [0, 1, 2, 3].forEach(k => poner(new THREE.TorusGeometry(r * 1.03, r * 0.05, 3, 10, PI), M.hierro, x, y, z, { ry: k * PI / 4, rz: PI / 2 }));
  poner(new THREE.ConeGeometry(r * 0.24, r * 0.7, 8), M.bronce, x, y + r * 1.4, z);
  poner(new THREE.SphereGeometry(r * 0.16, 8, 6), M.bronce, x, y - r * 1.1, z);
}

// Farol de vereda: tallo que se curva como una planta. hacia = 1 (mira a +X) o -1
export function farol(g, x, z, hacia, y = nivelEn(z), fuerza = 1.5) {
  const poner = ponerEn(g), alto = 4.3;
  poner(new THREE.CylinderGeometry(0.17, 0.25, 0.55, 10), M.hierro, x, y + 0.27, z);
  poner(new THREE.SphereGeometry(0.15, 10, 8), M.hierro, x, y + 0.62, z);
  tuboPor([V(x, y + 0.5, z), V(x, y + 2.4, z), V(x + hacia * 0.02, y + 3.6, z), V(x + hacia * 0.32, y + alto, z), V(x + hacia * 0.86, y + alto + 0.12, z), V(x + hacia * 1.05, y + alto - 0.22, z)], 0.055, M.hierro, poner, 26, 6);
  voluta(poner, x + hacia * 0.30, y + 3.45, z, 0.30, -hacia, 1.5, 0.03, M.bronce, hacia > 0 ? PI : 0);
  voluta(poner, x - hacia * 0.24, y + 3.9, z, 0.24, hacia, 1.4, 0.028, M.hierro, hacia > 0 ? 0 : PI);
  const lx = x + hacia * 1.05, ly = y + alto - 0.62;
  lampara(poner, lx, ly, z, 0.24);
  alumbrar(lx, ly, z, LUZ.ambar, fuerza * 1.7, 13);
  brillos.push([lx, ly, z, 3.2, 0xffa648]);
  poner(new THREE.PlaneGeometry(10, 10), G.ambar, lx, y + 0.016, z, { rx: -PI / 2, recibe: false });
}

// Tramo de reja entre dos puntos, aunque suba o baje
export function reja(poner, a, b, alto, mat = M.reja, cada = 1.9) {
  const largo = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(largo / 1.5)), pos = [], uv = [], nor = [], idx = [], nx = -(b[2] - a[2]) / largo, nz = (b[0] - a[0]) / largo;
  for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; [0, 1].forEach(k => { pos.push(x, y + k * alto, z); uv.push(t * largo / cada, k); nor.push(nx, 0, nz); }); if (i < n) { const q = i * 2; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  poner(geo, mat);
  poner.barra([a[0], a[1] + alto, a[2]], [b[0], b[1] + alto, b[2]], 0.035, mat === M.reja ? M.hierro : M.fierro);
}

// Puente de metal, alto sobre la calle
export function puente(g, z, y, ancho = 2.2) {
  const poner = ponerEn(g), x0 = OESTE, x1 = ESTE, n = 12, alza = 0.7, alturaEn = t => y + Math.sin(t * PI) * alza;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, xa = x0 + (x1 - x0) * a, xb = x0 + (x1 - x0) * b, ya = alturaEn(a), yb = alturaEn(b), l = Math.hypot(xb - xa, yb - ya), rz = Math.atan2(yb - ya, xb - xa);
    poner.caja(l + 0.05, 0.16, ancho, M.hierro, (xa + xb) / 2, (ya + yb) / 2, z, { rz });
    [-1, 1].forEach(l2 => { poner.caja(l + 0.05, 0.42, 0.09, M.tubo, (xa + xb) / 2, (ya + yb) / 2 - 0.12, z + l2 * ancho / 2, { rz }); reja(poner, [xa, ya + 0.08, z + l2 * ancho / 2], [xb, yb + 0.08, z + l2 * ancho / 2], 1.05); });
  }
  // Arco y tirantes por debajo
  [-1, 1].forEach(l => {
    const zz = z + l * (ancho / 2 - 0.15), p = [];
    for (let t = 0; t <= 1.001; t += 0.1) p.push(V(x0 + (x1 - x0) * t, y - 2.6 + Math.sin(t * PI) * 2.5, zz));
    tuboPor(p, 0.11, M.hierro, poner, 30, 6);
    for (let i = 1; i < 10; i++) { const t = i / 10, x = x0 + (x1 - x0) * t; poner.barra([x, y - 2.6 + Math.sin(t * PI) * 2.5, zz], [x, alturaEn(t) - 0.2, zz], 0.035, M.hierro); }
    [0.13, 0.87].forEach((t, i) => voluta(poner, x0 + (x1 - x0) * t, y - 0.95, zz, 0.55, i ? 1 : -1, 1.5, 0.05, M.bronce));
  });
  [0.3, 0.7].forEach(t => { const x = x0 + (x1 - x0) * t; poner.barra([x, alturaEn(t) - 0.9, z], [x, alturaEn(t), z], 0.02, M.hierro); lampara(poner, x, alturaEn(t) - 1.15, z, 0.2); alumbrar(x, alturaEn(t) - 1.15, z, LUZ.ambar, 1.1, 10); brillos.push([x, alturaEn(t) - 1.15, z, 2.8, 0xffa648]); });
}

// Cañería con uniones. puntos en metros
export function caneria(poner, puntos, r, mat = M.tubo) {
  for (let i = 0; i < puntos.length - 1; i++) {
    const a = V(...puntos[i]), b = V(...puntos[i + 1]), l = a.distanceTo(b), n = Math.max(1, Math.round(l / 3.2)), dir = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
    for (let k = 0; k < n; k++) poner.barra(a.clone().lerp(b, k / n).toArray(), a.clone().lerp(b, (k + 1) / n).toArray(), r, mat, {}, r > 0.2 ? 12 : 7);
    for (let k = 0; k <= n; k++) { const p = a.clone().lerp(b, k / n); poner(new THREE.CylinderGeometry(r * 1.3, r * 1.3, 0.09, 6), k % 2 ? M.bronce : M.hierro, p.x, p.y, p.z).quaternion.copy(q); }
    poner(new THREE.SphereGeometry(r * 1.05, 8, 5), mat, b.x, b.y, b.z);
  }
}
// Cable que cuelga entre dos puntos
export function cable(poner, a, b, cuelga, r, mat = M.goma, seg = 9) {
  const A = V(...a), B = V(...b), medio = A.clone().lerp(B, 0.5); medio.y -= cuelga * 2;
  return poner(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, medio, B), seg, r, 3), mat);
}
// La maraña: cables de muro a muro, troncales a lo largo de la calle y algunos con corriente
export function maranas(g) {
  const poner = ponerEn(g);
  for (let i = 0; i < 190; i++) {
    const z = entre(-57, 60); if (z < -45 && azar() > 0.25) continue; // que no tapen el nombre de la ciudad
    const z2 = z + entre(-9, 9), y = nivelEn(z) + 7.5 + azar() ** 1.5 * 28, y2 = y + entre(-3.5, 3.5), r = azar() > 0.8 ? entre(0.06, 0.12) : entre(0.018, 0.045);
    cable(poner, [OESTE + 0.1, y, z], [ESTE - 0.1, Math.max(nivelEn(z2) + 7.5, y2), z2], entre(0.4, 2.2), r, azar() > 0.8 ? M.cable : M.goma);
  }
  // Troncales: mazos gruesos que bajan con la calle, colgados de ménsulas
  [[ESTE - 0.55, 6.9, 7], [OESTE + 0.6, 7.6, 8], [OESTE + 0.7, 12.5, 6], [ESTE - 0.6, 14.5, 5]].forEach(([x, alto, n], k) => {
    const y = z => alto + 1.5 - (z - 0) / 60 * 1.5;
    for (let i = 0; i < n; i++) {
      const p = [], a = i * PI * 2 / n;
      for (let z = -58; z <= 62; z += 5) p.push(V(x + Math.cos(a) * 0.26 + entre(-0.05, 0.05), y(z) + Math.sin(a) * 0.26 - ((z + 58) % 10 ? entre(0.12, 0.42) : 0), z));
      tuboPor(p, entre(0.035, 0.085), [M.goma, M.cable, M.goma, M.tubo][i % 4], poner, 48, 4).userData.tinte = entre(0.45, 1.5);
    }
    for (let z = -58; z <= 62; z += 10) { poner(new THREE.TorusGeometry(0.37, 0.045, 3, 12), M.bronce, x, y(z), z); poner.barra([x, y(z) + 0.3, z], [x + (k % 3 ? -0.6 : 0.6), y(z) + 0.75, z], 0.04, M.hierro); }
  });
  // Con corriente: el pulso viaja por el cable
  for (let i = 0; i < 16; i++) {
    const largo = i % 2, z = entre(-50, 52), y = nivelEn(z) + entre(7.6, 15), mat = i % 3 ? G.pulsoVerde : G.pulsoAmbar;
    if (largo) cable(poner, [i % 4 === 1 ? OESTE + 0.9 : ESTE - 0.9, y, z], [i % 4 === 1 ? OESTE + 0.9 : ESTE - 0.9, y - 0.4, z + 22], 0.8, 0.03, mat, 26);
    else cable(poner, [OESTE + 0.1, y, z], [ESTE - 0.1, y + entre(-1, 2), z + entre(-4, 4)], entre(0.6, 1.6), 0.026, mat, 22);
  }
}
