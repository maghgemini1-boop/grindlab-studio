// Los letreros de neón de Localhost Skatepub, todos en inglés. Cada uno es un lienzo propio que se repinta cuando cargan las letras
import * as THREE from 'three';
import { ponerEn } from '../piezas/taller.js';
import { registerFontTextureRedraw } from '../texturas.js';
import { M, ZONA } from './materiales.js';
import { X, Z } from './trazado.js';

export const css = c => `#${c.toString(16).padStart(6, '0')}`;
export function conLetras(w, h, pintar) {
  const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c), x = c.getContext('2d');
  c.width = w; c.height = h; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const dibujar = () => { x.clearRect(0, 0, w, h); x.save(); pintar(x, w, h); x.restore(); t.needsUpdate = true; };
  dibujar();
  registerFontTextureRedraw(dibujar);
  return t;
}
export function materialDeCartel(map) {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  M.carteles.push(m);
  return m;
}
const CREMA = '#fff4ea', letra = (peso, tam, fuente) => `${peso} ${tam}px "${fuente}", "Barlow Condensed", sans-serif`;
/* Un cartel de tubos: letras claras con el borde del color de su zona, y su resplandor en la pared.
   w y h en metros; x, y, z: su centro, en las coordenadas del dibujo; ry: hacia dónde mira */
export function cartel(g, texto, zona, w, h, [x, y, z], ry = 0, { fuente = 'Saira Condensed', peso = 700, ancho = Math.min(1536, Math.round(w * 150)) } = {}) {
  const color = css(ZONA[zona]), poner = ponerEn(g), s = Math.sin(ry), c = Math.cos(ry);
  const map = conLetras(ancho, Math.round(ancho * h / w), (t, a, b) => {
    t.textAlign = 'center'; t.textBaseline = 'middle'; t.lineJoin = 'round';
    let tam = b * 0.74;
    t.font = letra(peso, tam, fuente);
    const mide = t.measureText(texto).width;
    if (mide > a * 0.92) { tam *= a * 0.92 / mide; t.font = letra(peso, tam, fuente); }
    t.shadowColor = t.strokeStyle = color; t.lineWidth = tam * 0.15; t.shadowBlur = tam * 0.34;
    t.strokeText(texto, a / 2, b * 0.53); t.strokeText(texto, a / 2, b * 0.53);
    t.shadowBlur = 0; t.fillStyle = CREMA; t.fillText(texto, a / 2, b * 0.53);
    t.globalCompositeOperation = 'source-atop'; t.globalAlpha = 0.22; t.fillStyle = color; t.fillRect(0, 0, a, b); // el tubo se tiñe de su color
  });
  poner(new THREE.PlaneGeometry(w, h), materialDeCartel(map), X(x), y, Z(z), { ry, recibe: false }).renderOrder = 2;
  poner(new THREE.PlaneGeometry(w * 1.5, h * 2.4), M.derrames[zona], X(x) - s * 0.03, y, Z(z) - c * 0.03, { ry, recibe: false }).renderOrder = 1;
}
// Los de los edificios, de arriba a abajo
export function cartelVertical(g, texto, zona, w, h, [x, y, z]) {
  const color = css(ZONA[zona]), poner = ponerEn(g);
  const map = conLetras(192, Math.round(192 * h / w), (t, a, b) => {
    t.fillStyle = '#0a0810'; t.fillRect(0, 0, a, b);
    t.strokeStyle = t.shadowColor = color; t.lineWidth = 9; t.shadowBlur = 22; t.strokeRect(14, 14, a - 28, b - 28); t.shadowBlur = 0;
    t.fillStyle = CREMA; t.textAlign = 'center'; t.textBaseline = 'middle';
    const paso = (b - 90) / texto.length; t.font = letra(800, Math.min(112, paso * 0.95), 'Saira Condensed');
    [...texto].forEach((l, i) => t.fillText(l, a / 2, 48 + (i + 0.5) * paso));
  });
  poner(new THREE.PlaneGeometry(w, h), materialDeCartel(map), X(x), y, Z(z), { recibe: false });
  poner(new THREE.PlaneGeometry(w * 4.5, h * 1.9), M.derrames[zona], X(x), y, Z(z) - 0.05, { recibe: false }).renderOrder = 1;
}
