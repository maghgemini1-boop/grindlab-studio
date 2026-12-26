// Dibujo de texturas: lienzos que se repiten sin costura
import * as THREE from 'three';
import { azar, entre } from './taller.js';

export function lienzo(w, h, pintar, { color = true, repetir = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// Pinta algo que cruza el borde también del otro lado, para que la textura calce al repetirse
export const envolver = (x, w, h, dibujar) => [-1, 0, 1].forEach(a => [-1, 0, 1].forEach(b => { x.save(); x.translate(a * w, b * h); dibujar(); x.restore(); }));
export function manchas(x, w, h, cuantas, r0, r1, colores) {
  for (let i = 0; i < cuantas; i++) {
    const a = azar() * w, b = azar() * h, r = entre(r0, r1), color = colores[i % colores.length];
    envolver(x, w, h, () => {
      const g = x.createRadialGradient(a, b, 0, a, b, r);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2);
    });
  }
}
export function vetas(x, w, h, cuantas, color, grueso, quiebre) {
  for (let i = 0; i < cuantas; i++) {
    let a = azar() * w, b = azar() * h, dir = entre(0.35, 1.0);
    const pts = [[a, b]];
    for (let k = 0; k < 26; k++) { dir += entre(-quiebre, quiebre); a += Math.cos(dir) * w * 0.045; b += Math.sin(dir) * h * 0.045; pts.push([a, b]); }
    const ancho = entre(0.4, 1) * grueso, alfa = entre(0.25, 1);
    envolver(x, w, h, () => {
      x.strokeStyle = color; x.globalAlpha = alfa; x.lineWidth = ancho; x.lineJoin = 'round';
      x.beginPath(); pts.forEach(([c, d]) => x.lineTo(c, d)); x.stroke(); x.globalAlpha = 1;
    });
  }
}
export const grano = (x, w, h, cuantos, claro, oscuro) => {
  for (let i = 0; i < cuantos; i++) { x.fillStyle = i % 2 ? claro : oscuro; x.fillRect(azar() * w, azar() * h, 1 + (i % 5 === 0), 1 + (i % 7 === 0)); }
};
