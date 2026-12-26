// Edificios apilados: tiendas abajo, y encima pisos que sobresalen, miradores con cúpula de cobre, balcones y cañerías
import * as THREE from 'three';
import { azar, entre, ponerEn as ponerFino, rincon } from '../piezas/taller.js';
import { brillos, caneria, reja, tuboPor, voluta } from './hierro.js';
import { alumbrar, LUZ } from './horno.js';
import { celda, G, M } from './materiales.js';
import { ESTE, OESTE } from './trazado.js';

// Aquí hay miles de barras: con 5 lados bastan
const ponerEn = g => Object.assign(ponerFino(g), { lados: 5 });
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), PISO = 3.7, TIENDA = 4.7;
const elige = l => l[Math.floor(azar() * l.length)];

// Marco de medio punto alrededor de una ventana
function marco(poner, w, h, x, y, z, mat, grueso = 0.13) {
  const r = w / 2 + grueso * 0.4, recto = h - w / 2;
  poner(new THREE.TorusGeometry(r, grueso * 0.55, 3, 7, PI), mat, x, y - h / 2 + recto, z);
  [-1, 1].forEach(l => poner.caja(grueso, recto, grueso * 1.1, mat, x + l * r, y - h / 2 + recto / 2, z));
  poner.caja(w + grueso * 4, 0.12, 0.30, mat, x, y - h / 2 - 0.05, z + 0.06);
}
function ventana(poner, x, y, z, w, h, clase, detalle) {
  const v = clase === 'vitral', c = v ? Math.floor(azar() * 8) : clase === 'luz' ? Math.floor(azar() * 5) : 5 + Math.floor(azar() * 3);
  poner(celda(new THREE.PlaneGeometry(w, h), c, v ? 0 : 1, 8, 2), M.vidrios, x, y, z + 0.03, { recibe: false });
  if (detalle) marco(poner, w, h, x, y, z + 0.05, azar() > 0.5 ? M.cobre : M.hierro);
}
// Cúpula de cobre con remate; fraccion = 1 completa
export function cupula(poner, x, y, z, r, alto) {
  const p = [[1.10, 0], [1.12, 0.05], [1.0, 0.10], [1.04, 0.28], [0.98, 0.48], [0.78, 0.70], [0.46, 0.86], [0.20, 0.96], [0.12, 1.06], [0.15, 1.12], [0.05, 1.20]];
  const g = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a * r, b * alto)), 16), u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 2.5);
  poner(g, M.cobre, x, y, z);
  poner(new THREE.TorusGeometry(r * 1.10, 0.07, 4, 16), M.bronce, x, y + 0.03, z, { rx: PI / 2 });
  poner.barra([x, y + alto * 1.15, z], [x, y + alto * 1.15 + r * 0.9, z], 0.035, M.hierro);
  poner(new THREE.SphereGeometry(r * 0.11, 8, 6), M.bronce, x, y + alto * 1.15 + r * 0.5, z);
}
// Mirador: media torre que sale del muro, con ventanas alrededor y cúpula
function mirador(poner, x, y, z, r, pisos) {
  const h = pisos * PISO, caras = 5, an = 2 * r * Math.tan(PI / caras / 2);
  // La base se recoge en gajos, como el cáliz de una flor
  const caliz = new THREE.LatheGeometry([[0.05, -1.25], [0.30, -1.16], [0.38, -1.0], [0.36, -0.9], [0.58, -0.62], [0.90, -0.40], [1.02, -0.2], [1.05, 0]].map(([a, b]) => new THREE.Vector2(a * r, b)), 12, -PI / 2, PI);
  poner(caliz, M.bronce, x, y, z);
  poner(new THREE.SphereGeometry(r * 0.13, 8, 6), M.cobre, x, y - 1.34, z + r * 0.06);
  for (let k = 0; k < caras; k++) {
    const a = (k + 0.5) * PI / caras - PI / 2, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
    poner(new THREE.PlaneGeometry(an + 0.02, h, 1, pisos * 3), M.madera, cx, y + h / 2, cz, { ry: a });
    for (let f = 0; f < pisos; f++) {
      const w = an * 0.74, vy = y + f * PISO + PISO * 0.52;
      poner(celda(new THREE.PlaneGeometry(w, PISO * 0.66), (k + f * 3) % 8, 0, 8, 2), M.vidrios, cx + Math.sin(a) * 0.04, vy, cz + Math.cos(a) * 0.04, { ry: a, recibe: false });
    }
  }
  for (let f = 0; f <= pisos; f++) poner(new THREE.CylinderGeometry(r * 1.07, r * 1.07, 0.2, 10, 1, false, -PI / 2, PI), f === pisos ? M.bronce : M.hierro, x, y + f * PISO, z);
  cupula(poner, x, y + h + 0.05, z, r * 1.02, r * 1.35);
}
function balcon(poner, x, y, z, w) {
  const r = w / 2, s = 0.62, p = [];
  const losa = new THREE.CylinderGeometry(r, r * 0.92, 0.14, 18, 1, false, -PI / 2, PI); losa.scale(1, 1, s);
  poner(losa, M.hierro, x, y, z);
  for (let k = 0; k <= 8; k++) { const a = -PI / 2 + k * PI / 8; p.push([x + Math.sin(a) * r, y + 0.07, z + Math.cos(a) * r * s]); }
  for (let k = 0; k < 8; k++) reja(poner, p[k], p[k + 1], 0.95, M.reja, 1.6);
  [-1, 1].forEach(l => tuboPor([V(x + l * r * 0.7, y - 0.95, z + 0.02), V(x + l * r * 0.7, y - 0.85, z + 0.35), V(x + l * r * 0.7, y - 0.1, z + r * s * 0.7)], 0.045, M.hierro, poner, 6, 3));
}

// Planta baja con tienda: vitrina, puerta, marquesina, letrero y dos apliques
function tienda(poner, w, luzEn, i) {
  const ancho = Math.min(4.6, w * 0.56), x = w > 7 ? -w * 0.10 : 0, px = x + ancho / 2 + 0.95, h = 2.75;
  poner(new THREE.PlaneGeometry(w - 0.5, TIENDA, 8, 5), M.madera, 0, TIENDA / 2, 0.10);
  poner(celda(new THREE.PlaneGeometry(ancho, h), i % 2, Math.floor(i / 2) % 2, 2, 2), M.vitrinas, x, 0.62 + h / 2, 0.16, { recibe: false });
  poner.caja(ancho + 0.5, 0.6, 0.55, M.cobre, x, 0.30, 0.3);
  [-1, 1].forEach(l => { poner.caja(0.24, h + 0.9, 0.34, M.hierro, x + l * (ancho / 2 + 0.12), 0.45 + h / 2, 0.24); });
  // Puerta con vitral
  poner.caja(1.35, 2.9, 0.12, M.hierro, px, 1.45, 0.12);
  poner(celda(new THREE.PlaneGeometry(1.0, 2.25), (i * 3 + 2) % 8, 0, 8, 2), M.vidrios, px, 1.55, 0.20, { recibe: false });
  poner.caja(1.5, 0.12, 0.7, M.estuco, px, 0.06, 0.35);
  // Marquesina de cobre: media concha sobre la vitrina
  const concha = new THREE.SphereGeometry(1, 16, 6, -PI, PI, 0, PI / 2); concha.scale(ancho / 2 + 0.45, 1.02, 1.4); concha.rotateY(PI);
  poner(concha, M.cobre, x, 0.62 + h + 0.12, 0.12);
  const borde = new THREE.TorusGeometry(1, 0.045, 3, 16, PI); borde.rotateX(PI / 2); borde.scale(ancho / 2 + 0.45, 1, 1.35);
  poner(borde, M.bronce, x, 0.62 + h + 0.12, 0.12);
  [-1, 1].forEach(l => voluta(poner, x + l * (ancho / 2 + 0.05), 0.62 + h - 0.25, 0.42, 0.30, l, 1.5, 0.03, M.bronce, l > 0 ? PI / 2 : PI / 2));
  // Letrero sobre la marquesina
  const lw = Math.min(4.2, w * 0.62);
  poner(celda(new THREE.PlaneGeometry(lw, lw / 4), i % 2, Math.floor(i / 2) % 4, 2, 4), M.letreros, x, TIENDA + 0.12, 0.62, { recibe: false });
  poner.caja(lw * 0.86, lw / 4 * 0.6, 0.08, M.hierro, x, TIENDA + 0.12, 0.56);
  // Apliques
  [-1, 1].forEach(l => {
    const lx = l > 0 ? px + 0.95 : x - ancho / 2 - 0.55;
    if (Math.abs(lx) > w / 2 - 0.25) return;
    tuboPor([V(lx, 2.75, 0.1), V(lx, 3.05, 0.4), V(lx, 2.95, 0.62)], 0.03, M.bronce, poner, 10, 5);
    poner(new THREE.SphereGeometry(0.15, 12, 9), M.globo, lx, 2.76, 0.62);
    luzEn(lx, 2.76, 0.62, LUZ.ambar, 1.5, 7.5, 1.9);
  });
  luzEn(x, 1.9, 1.5, LUZ.dorada, 2.6, 10);
  poner(new THREE.PlaneGeometry(ancho + 5, 8.5), G.ambar, x, 0.018, 2.1, { rx: -PI / 2, recibe: false });
}
// Planta baja sin tienda: arcadas, cañerías y medidores
function muro(poner, w) {
  poner(new THREE.PlaneGeometry(w, TIENDA + 3.5, 7, 6), M.ladrillo, 0, (TIENDA - 3.5) / 2, 0.02);
  caneria(poner, [[-w / 2 + 0.5, -3, 0.34], [-w / 2 + 0.5, TIENDA + 2, 0.34]], 0.15);
  caneria(poner, [[-w / 2 + 0.95, 1.2, 0.30], [w / 2 - 0.5, 1.2, 0.30], [w / 2 - 0.5, TIENDA + 3, 0.30]], 0.10, M.cobre);
  ventana(poner, 0, 2.6, 0.03, 1.5, 2.6, 'vitral', true);
}

/* Un edificio completo. lado: 1 = vereda de las tiendas, -1 = del otro lado del canal.
   planta: 'tienda' | 'muro' | 'banca' | 'nada' */
export function edificio(g, { lado, z, w, y0, planta, tope, detalle = true, i = 0, frente = null }) {
  const c = frente ? rincon(g, frente.x, frente.z, frente.mira, y0) : rincon(g, lado > 0 ? ESTE : OESTE, z, lado > 0 ? -PI / 2 : PI / 2, y0), poner = ponerEn(c), m = new THREE.Matrix4(), v = V(0, 0, 0);
  c.updateMatrixWorld(true); m.copy(c.matrixWorld);
  const luzEn = (x, y, z1, color, f, r, brillo = 0) => { v.set(x, y, z1).applyMatrix4(m); alumbrar(v.x, v.y, v.z, color, f, r); if (brillo) brillos.push([v.x, v.y, v.z, brillo, 0xffa648]); };
  if (planta !== 'nada') poner(new THREE.PlaneGeometry(w, 4, 5, 3), M.ladrillo, 0, -2, 0);
  poner(new THREE.PlaneGeometry(w, TIENDA + 1.4, 6, 4), M.ladrillo, 0, (TIENDA + 1.4) / 2, 0);
  if (detalle) [-1, 1].forEach(l => poner.caja(0.34, TIENDA + 0.9, 0.42, M.estuco, l * (w / 2 - 0.12), (TIENDA + 0.9) / 2, 0.12)); // pilastras
  if (planta === 'tienda') tienda(poner, w, luzEn, i); else if (planta === 'muro') muro(poner, w);
  poner.caja(w, 0.34, 0.7, M.estuco, 0, TIENDA + 0.75, 0.2);
  // Pisos de a 2 a 4: cada grupo sobresale distinto, como cajas apiladas
  let y = TIENDA + 0.9, sale = 0;
  for (let grupo = 0; y < tope; grupo++) {
    const n = 2 + Math.floor(azar() * 3), h = n * PISO, mat = elige([M.ladrillo, M.ladrillo, M.estuco, M.madera]), antes = sale, an = grupo % 2 && !frente ? w - entre(0, 0.5) : w;
    sale = grupo ? entre(0, 1) > 0.4 ? entre(0.35, 1.25) : 0 : 0;
    poner(new THREE.PlaneGeometry(an, h, Math.ceil(an / 1.5), n * 2), mat, 0, y + h / 2, sale);
    if (sale) [-1, 1].forEach(l => poner(new THREE.PlaneGeometry(sale + 0.2, h, 1, n * 2), mat, l * an / 2, y + h / 2, sale / 2, { ry: l * PI / 2 }));
    if (sale > antes) { poner.caja(an, 0.3, sale + 0.15, M.hierro, 0, y, sale / 2); if (detalle) [-0.42, 0, 0.42].forEach(k => tuboPor([V(k * an, y - 1.25, antes + 0.04), V(k * an, y - 0.95, antes + 0.32), V(k * an, y - 0.12, sale)], 0.07, M.bronce, poner, 5, 3)); }
    poner.caja(an + 0.12, 0.24, 0.34, elige([M.cobre, M.estuco, M.hierro]), 0, y + h - 0.05, sale + 0.08);
    const torre = detalle && grupo < 3 && w > 7.5 && azar() > (grupo ? 0.5 : 0.18), tx = torre ? elige([-1, 1]) * (w / 2 - 2.1) : 99, tr = entre(1.25, 1.6), tp = grupo ? Math.min(n, 2) : 1;
    if (torre) mirador(poner, tx, y + 0.35, sale, tr, tp);
    const cols = Math.max(2, Math.round(an / 2.5));
    for (let f = 0; f < n; f++) {
      const vy = y + f * PISO + PISO * 0.50, cerca = detalle && y + f * PISO < 21, clase = elige(['vitral', 'luz', 'luz', 'luz', 'oscura', 'oscura']);
      for (let k = 0; k < cols; k++) {
        const vx = ((k + 0.5) / cols - 0.5) * (an - 0.6);
        if (torre && f < tp && Math.abs(vx - tx) < tr + 0.7) continue;
        const cl = azar() > 0.3 ? clase : elige(['luz', 'oscura', 'vitral']);
        ventana(poner, vx, vy, sale, 1.25, 2.25, cl, cerca);
        if (cl !== 'oscura' && azar() > 0.35) luzEn(vx, vy, sale + 1.0, LUZ.ambar, 0.85, 5.6);
      }
      if (cerca && azar() > 0.62 && !torre) balcon(poner, entre(-0.2, 0.2) * an, y + f * PISO + 0.35, sale, entre(2.6, 3.8));
    }
    if (detalle && azar() > 0.4) { const x = elige([-1, 1]) * (an / 2 - 0.35); caneria(poner, [[x, y - 0.6, sale + 0.26], [x, y + h, sale + 0.26]], entre(0.09, 0.19), elige([M.tubo, M.cobre])); }
    y += h;
  }
}
