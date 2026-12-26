// Lienzo del rostro: medidas, material y herramientas de pintura
import * as THREE from 'three';
import { AVATAR_OPTIONS } from './opciones.js';
import { charMat } from './materiales.js';
import { canvasTexture, newCanvas } from './telas.js';

/* ROSTRO. El relieve (nariz, cuencas, mentón) está en la malla; ojos, cejas, boca y sombras se pintan
   en un lienzo que cubre la cara. Las medidas del lienzo están en metros, igual que la malla. */
export const FACE_X = 0.10, FACE_Y0 = 0.02, FACE_H = 0.24, EYE_Y = 0.1315, MOUTH_Y = 0.0710, NOSE_Y = 0.1000;

/* ESQUINAS DEL LIENZO. La cabeza es ovalada y nunca usa las esquinas: ahí se guardan los párpados cerrados,
   el cuello con la sombra de la mandíbula y el tono oscuro de las orejas. Así no hacen falta más texturas. */
export const PARPADO = { ancho: 0.0254, alto: 0.0175, escala: 0.735, x: 0.0810, y: 0.2462, dx: 0.0042, cy: EYE_Y + 0.0050 };
export const CUELLO = { x: 0.081, y0: 0.0225, y1: 0.0475 }, HUECO = { x: -0.081, y: 0.035 };
export const uvRostro = (x, y) => [(x + FACE_X) / (FACE_X * 2), (y - FACE_Y0) / FACE_H];

export const [faceCanvas, faceCtx] = newCanvas(1024);
export const [glowCanvas, glowCtx] = newCanvas(1024);
export const faceTex = canvasTexture(faceCanvas), glowTex = canvasTexture(glowCanvas);
export const faceMat = charMat(0x808080, 0.66, 0.0, { tinte: 0.16, relleno: 1, enfoque: 1.3, borde: 0.12, map: faceTex, emissive: 0xffffff, emissiveMap: glowTex, emissiveIntensity: 1.1 });

export const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
// El tono de la cámara apaga los colores: la piel se pinta más viva que su muestra del panel
const _hsl = {}, pielViva = hex => { const c = new THREE.Color(hex); c.getHSL(_hsl); return '#' + c.setHSL(_hsl.h, Math.min(1, _hsl.s * THREE.MathUtils.mapLinear(Math.min(0.85, Math.max(0.4, _hsl.l)), 0.4, 0.85, 0.90, 1.22)), Math.min(0.86, _hsl.l * 1.02)).getHexString(); };
export const optionColor = (prop, val) => { const o = AVATAR_OPTIONS.find(x => x.prop === prop), hex = (o.colors[val] || Object.values(o.colors)[0])[1]; return prop === 'skin' ? pielViva(hex) : hex; };
// Sombra de piel: baja la luz sin ensuciar, tirando a rojo violeta. k de 0 a 1
const SOMBRA = new THREE.Color(0.52, 0.27, 0.33), SOMBRA_FRIA = new THREE.Color(0.34, 0.36, 0.50);
export const sombraPiel = (hex, k) => {
  const c = new THREE.Color(hex), fria = c.b > c.r; // la piel sintética es azulada
  return '#' + c.clone().multiply(fria ? SOMBRA_FRIA : SOMBRA).lerp(c, 1 - k).getHexString();
};

// La piel lleva luz propia: así las luces de neón la tiñen sin partir la cara en dos ni dejar sombras negras
export const SKIN_FILL = 0.52, SKIN_LIT = 0.44;
const fillHex = hex => { const n = parseInt(hex.slice(1), 16), f = c => Math.round(c * SKIN_FILL).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
faceMat.color.setScalar(SKIN_LIT); // misma mezcla que el resto de la piel
export function paintSkin(mat, hex, isSkin = true) {
  mat.color.set(hex);
  mat.emissive.set(isSkin ? fillHex(hex) : '#000000');
  mat.emissiveIntensity = faceMat.emissiveIntensity;
  if (isSkin) mat.color.multiplyScalar(SKIN_LIT);
}

// Deja el lienzo en metros, con y hacia arriba
export const enMetros = (c, size) => c.setTransform(size / (FACE_X * 2), 0, 0, -size / FACE_H, size / 2, size * (FACE_Y0 + FACE_H) / FACE_H);
// Traza una lista de puntos [x, y]
export const trazar = (c, pts, cerrar = false) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (cerrar) c.closePath(); };

// Trazo de neón bajo la piel: surco oscuro, línea encendida y resplandor alrededor
export function neonStroke(points, width, color, close = false) {
  [faceCtx, glowCtx].forEach(c => { c.lineCap = 'round'; c.lineJoin = 'round'; });
  trazar(faceCtx, points, close); faceCtx.strokeStyle = 'rgba(6,6,12,0.75)'; faceCtx.lineWidth = width * 2.6; faceCtx.stroke(); faceCtx.strokeStyle = color; faceCtx.lineWidth = width; faceCtx.stroke();
  [[9, 0.07], [5, 0.12], [2.6, 0.22], [1.1, 1]].forEach(([k, a]) => { trazar(glowCtx, points, close); glowCtx.strokeStyle = rgba(color, a); glowCtx.lineWidth = width * k; glowCtx.stroke(); });
}
export function neonDot(x, y, r, color) {
  faceCtx.fillStyle = 'rgba(6,6,12,0.8)'; faceCtx.beginPath(); faceCtx.arc(x, y, r * 1.9, 0, 7); faceCtx.fill();
  [[3.2, 0.14], [1, 1]].forEach(([k, a]) => { glowCtx.fillStyle = rgba(color, a); glowCtx.beginPath(); glowCtx.arc(x, y, r * k, 0, 7); glowCtx.fill(); });
}
