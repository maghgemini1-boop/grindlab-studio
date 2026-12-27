// Tela del pelo: color, sombra y brillo gráfico
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { hairMat } from './materiales.js';
import { canvasTexture, newCanvas } from './telas.js';
import { optionColor } from './rostro-lienzo.js';

/* Una sola textura chica, pintada con el color elegido. Todas las mechas la leen igual:
   u = distancia al centro de la mecha (0 lomo, 1 surco), v = altura (0 punta, 1 raíz).
   La franja de la derecha es para el pelo rapado. */
const W = 128, H = 256, MECHA = 0.74, RAPADO = 0.88;
const [lienzo, ctx] = newCanvas(W, H), tex = canvasTexture(lienzo);
tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
Object.assign(hairMat, { map: tex, emissiveMap: tex, bumpMap: null });
Object.assign(hairMat.userData.cel.uBorde, { value: 0.20 }); Object.assign(hairMat.userData.cel.uCorte, { value: 0.82 }); // masas planas: con el filo común saldría una película gris
hairMat.emissive.setScalar(0.20); hairMat.color.setScalar(0.92);
export const uvMecha = (a, l) => [0.01 + a * (MECHA - 0.03), 0.01 + l * 0.98];
export const sinBrillo = l => (l < 0.4 ? l : 0.4 + (l - 0.4) * 0.28); // altura que se queda bajo la media luna de luz
export const uvRapado = l => [RAPADO, 0.01 + l * 0.98];

let pintado = '';
export function vestirPelo() {
  const hex = optionColor('hairColor', state.avatar.hairColor), piel = optionColor('skin', state.avatar.skin);
  if (pintado === hex + piel) return;
  pintado = hex + piel;
  const c = new THREE.Color(hex), luz = c.r * 0.30 + c.g * 0.59 + c.b * 0.11, mezcla = (b, k) => '#' + c.clone().lerp(new THREE.Color(b), k).getHexString();
  const neutro = state.avatar.hairColor === 'jet'; // negro sin nada de azul
  const base = mezcla(neutro ? '#5c5c60' : '#5a6090', luz < 0.03 ? (neutro ? 0.05 : 0.10) : 0), sombra = '#' + c.clone().multiply(new THREE.Color(0.46, 0.38, 0.58)).getHexString();
  const brillo = mezcla(neutro ? '#a9abb2' : luz < 0.10 ? '#9fb4ff' : '#ffffff', luz < 0.03 ? 0.22 : luz < 0.2 ? 0.28 : 0.50), surco = '#' + c.clone().multiplyScalar(0.16).getHexString();
  const X = a => a * MECHA * W, Y = l => (1 - l) * H;
  const forma = (color, pts) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([a, l]) => ctx.lineTo(X(a), Y(l))); ctx.closePath(); ctx.fill(); };
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
  // Punta en sombra, con el corte en diente
  forma(sombra, [[0, 0], [0, 0.10], [0.30, 0.20], [0.42, 0.13], [0.72, 0.34], [1.02, 0.62], [1.02, 0]]);
  // Hebras: dos trazos finos que afinan hacia la raíz
  forma(sombra, [[0.30, 0.12], [0.36, 0.12], [0.31, 0.52]]); forma(sombra, [[0.60, 0.20], [0.68, 0.20], [0.60, 0.70]]);
  // Brillo: media luna que cruza la mecha
  forma(brillo, [[0, 0.720], [0.24, 0.708], [0.48, 0.668], [0.68, 0.590], [0.46, 0.632], [0.24, 0.664], [0, 0.674]]);
  ctx.fillStyle = surco; ctx.fillRect(X(0.93), 0, X(0.08), H);
  // Rapado: la piel se trasluce
  ctx.fillStyle = '#' + c.clone().lerp(new THREE.Color(piel), 0.05).multiplyScalar(0.85).getHexString(); ctx.fillRect(X(1.01), 0, W, H);
  tex.needsUpdate = true;
}
