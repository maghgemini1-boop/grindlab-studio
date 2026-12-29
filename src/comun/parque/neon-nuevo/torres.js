/* Lo que rodea la azotea de Localhost Skatepub: edificios más altos por los cuatro lados y, entre ellos, pasarelas a distintas alturas que casi no dejan
   ver el cielo. Nada de esto se puede tocar: está fuera de los muros, o más arriba de donde llega la cámara. */
import * as THREE from 'three';
import { azar, entre, ponerEn } from '../piezas/taller.js';
import { ANCHO, FONDO, X, Z } from './trazado.js';
import { M } from './materiales.js';

const HONDO = -6; // los edificios siguen hacia abajo
// Una caja con las ventanas del tamaño que corresponde. ancho y alto de la imagen, en metros
function bloque(w, h, d, [metrosX, metrosY], [u, v]) {
  const g = new THREE.BoxGeometry(w, h, d), { uv, normal: n } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.abs(n.getX(i)) > 0.5 ? d : w) / metrosX + u, uv.getY(i) * h / metrosY + v);
  return g;
}
function torres(g) {
  const poner = ponerEn(g);
  const torre = (x, z, w, d) => { const h = entre(44, 60); poner(bloque(w, h, d, [22, 62], [Math.floor(azar() * 9) / 9, Math.floor(azar() * 20) / 20]), M.fachadas[azar() < 0.5 ? 0 : 1], X(x), h / 2 + HONDO, Z(z), { recibe: false }); };
  const hilera = (desde, hasta, poner1) => { for (let a = desde; a < hasta;) { const w = entre(9, 14); poner1(a + w / 2, w - 0.5); a += w; } };
  hilera(-14, 72, (x, w) => torre(x, -9.6 - entre(0, 1.4), w, 12));
  hilera(-14, 72, (x, w) => torre(x, 57 + entre(0, 1.4), w, 12));
  hilera(-8, 54, (z, w) => torre(-15 - entre(0, 1.2), z, 12, w));
  hilera(-8, 54, (z, w) => torre(70 + entre(0, 1.2), z, 12, w));
}
// Las pasarelas: de dónde a dónde, a qué altura, qué ancho y de qué color es su luz. Las abiertas no tienen techo ni ventanas
const PASARELAS = [
  [[-10, 4], [66, 2], 17, 3.2, 'magenta'], [[-10, 8], [66, 13], 20, 3.4, 'oro'], [[14, -4], [20, 52], 24.5, 3, 'cian'], [[44, -4], [38, 52], 22.5, 3.2, 'violeta'],
  [[-10, 24], [66, 19], 27.5, 4, 'magenta'], [[-10, 35], [66, 38], 22.8, 3.2, 'cian'], [[-10, 12], [66, 2], 31, 4.5, 'oro'], [[-2, -4], [4, 52], 30, 4, 'violeta'],
  [[56, -4], [60, 52], 29, 4, 'oro'], [[28, -4], [31, 52], 33.5, 5, 'magenta'], [[-10, 30], [66, 30], 35, 5, 'cian'], [[-10, 4], [66, 8], 37, 6, 'violeta'], [[-10, 45], [66, 44], 30, 5, 'magenta'],
  [[-10, -2], [25, -2], 15.6, 1.8, 'cian', true], [[40, -2], [66, -2], 12.6, 1.8, 'oro', true]
];
function pasarela(padre, [de, a, y, ancho, color, abierta]) {
  const A = new THREE.Vector3(X(de[0]), y, Z(de[1])), B = new THREE.Vector3(X(a[0]), y, Z(a[1])), largo = A.distanceTo(B), g = new THREE.Group(), poner = ponerEn(g), sola = { recibe: false };
  if (abierta) {
    poner.caja(largo, 0.35, ancho, M.pasarela, 0, -1.2, 0, sola);
    for (const s of [-1, 1]) {
      poner.caja(largo, 0.07, 0.07, M.acero, 0, -0.05, s * ancho / 2, sola);
      for (let u = -largo / 2; u < largo / 2; u += 2) poner.caja(0.05, 1.1, 0.05, M.acero, u, -0.6, s * ancho / 2, sola);
    }
  } else {
    poner.caja(largo, 2.9, ancho, M.pasarela, 0, 0, 0, sola);
    const corre = azar();
    for (const s of [-1, 1]) {
      const lado = new THREE.PlaneGeometry(largo, 2.9), { uv } = lado.attributes;
      for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * largo / 20 + corre);
      poner(lado, M.costado, 0, 0, s * (ancho / 2 + 0.02), { ry: s < 0 ? Math.PI : 0, recibe: false });
    }
  }
  for (let u = -largo / 2 + 2; u < largo / 2; u += 4) poner.caja(0.3, 0.25, ancho + 0.3, M.acero, u, -1.5, 0, sola);
  for (const s of [-1, 1]) poner.caja(largo, 0.09, 0.09, M[color], 0, -1.5, s * (ancho / 2 + 0.05), sola);
  g.position.lerpVectors(A, B, 0.5);
  g.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
  padre.add(g);
}
// Lo que quedó de la azotea abandonada, detrás de los muros
function azotea(g) {
  const poner = ponerEn(g), en = (x, y, z) => [X(x), y, Z(z)];
  poner(new THREE.PlaneGeometry(ANCHO + 22, FONDO + 16), M.concreto, 0, -1.8, 0, { rx: -Math.PI / 2, recibe: false });
  // Estanque de agua
  poner(new THREE.CylinderGeometry(2, 2, 3.4, 22), M.estanque, ...en(-5, 7.2, 12));
  poner(new THREE.CylinderGeometry(0.1, 2.25, 1.1, 22), M.acero, ...en(-5, 9.4, 12));
  [5.7, 7.2, 8.7].forEach(y => poner(new THREE.CylinderGeometry(2.04, 2.04, 0.09, 22, 1, true), M.acero, ...en(-5, y, 12)));
  [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(([a, b]) => poner.barra(en(-5 + a, -1.8, 12 + b), en(-5 + a, 5.5, 12 + b), 0.11, M.acero, {}, 8));
  poner.barra(en(-6.4, 0.8, 13.4), en(-3.6, 4.6, 13.4), 0.05, M.acero, {}, 6); poner.barra(en(-3.6, 0.8, 13.4), en(-6.4, 4.6, 13.4), 0.05, M.acero, {}, 6);
  // Aires acondicionados sobre patas, asomados al muro de atrás
  [6, 15, 42, 50].forEach(x => {
    poner.caja(2.4, 1.7, 1.6, M.equipo, ...en(x, 5.1, -1.4));
    [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]].forEach(([a, b]) => poner.caja(0.1, 6.2, 0.1, M.acero, ...en(x + a, 1.2, -1.4 + b)));
    poner(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 22), M.negro, ...en(x - 0.4, 5.1, -0.57), { rx: Math.PI / 2 });
    for (let k = 0; k < 4; k++) poner.caja(0.62, 0.05, 0.04, M.acero, ...en(x + 0.75, 4.75 + k * 0.22, -0.58));
  });
  // Antenas viejas y ductos
  [[52.5, 8.6], [54.2, 7.4], [2, 9.2]].forEach(([x, alto]) => {
    poner.barra(en(x, -1.8, -1.5), en(x, alto, -1.5), 0.05, M.acero, {}, 6);
    [0.86, 0.92, 0.98].forEach((k, i) => poner.barra(en(x - 0.7 + i * 0.16, alto * k, -1.5), en(x + 0.7 - i * 0.16, alto * k, -1.5), 0.025, M.acero, {}, 5));
  });
  poner.barra(en(18.5, 4.7, -1.6), en(27.6, 4.7, -1.6), 0.28, M.equipo, {}, 14); poner.barra(en(27.6, 4.7, -1.6), en(27.6, -1.8, -1.6), 0.28, M.equipo, {}, 14);
  poner(new THREE.PlaneGeometry(92, 82), M.techo, 0, 42, 0, { rx: Math.PI / 2, recibe: false }); // por si queda un hueco
}
export function armarTorres(g) {
  torres(g); azotea(g);
  PASARELAS.forEach(p => pasarela(g, p));
}
