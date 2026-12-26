// Rostro pintado: junta piel, ojos, boca, barba y detalles en un solo lienzo
import { state } from '../estado/estado.js';
import { lerpN } from '../util/matematica.js';
import { evalHeadPoint } from './cuerpos.js';
import { bordePelo } from './pelo.js';
import { drawBrow, drawClosedEye, drawEye } from './rostro-ojos.js';
import { drawMouth, drawNose } from './rostro-boca.js';
import { CIRCUITS, drawBeard, drawDetail, drawFreckles } from './rostro-detalles.js';
import {
  CUELLO, enMetros, EYE_Y, FACE_H, FACE_X, FACE_Y0, faceCanvas, faceCtx, faceTex, glowCanvas, glowCtx, glowTex, HUECO,
  mixHex, NOSE_Y, optionColor, rgba, SKIN_FILL, sombraPiel
} from './rostro-lienzo.js';

export { optionColor, paintSkin } from './rostro-lienzo.js';

// Planos de sombra y color de la piel: manchas de borde limpio, como tinta plana
function paintPlanes(spec, av, skin) {
  const ctx = faceCtx, suave = sombraPiel(skin, 0.34), medio = sombraPiel(skin, 0.50);
  // Rubor: mejillas y punta de la nariz
  const rubor = (x, y, rx, ry, a) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, rgba('#ff4d4d', a)); g.addColorStop(0.55, rgba('#ff4d4d', a * 0.75)); g.addColorStop(1, rgba('#ff4d4d', 0)); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore(); };
  const a = av.skin === 'synth' ? 0.05 : (spec.isFem ? 0.17 : 0.10);
  [-1, 1].forEach(s => rubor(s * 0.045, 0.1045, 0.021, 0.0125, a)); rubor(0, NOSE_Y + 0.002, 0.012, 0.009, a);
  // Planos de él: un triángulo bajo el pómulo y otro en la mandíbula, de borde duro, que se cierran antes del costado
  if (!spec.isFem) [-1, 1].forEach(s => {
    const M = (x, y) => { ctx.beginPath(); ctx.moveTo(s * x, y); }, C = (a, b, x, y) => ctx.quadraticCurveTo(s * a, b, s * x, y);
    ctx.fillStyle = sombraPiel(skin, 0.17); M(0.0745, 0.1110); C(0.0620, 0.1000, 0.0410, 0.0765); C(0.0580, 0.0800, 0.0695, 0.0790); ctx.fill();
    ctx.fillStyle = sombraPiel(skin, 0.28);
    M(0.0690, 0.0760); C(0.0520, 0.0540, 0.0300, 0.0400); C(0.0150, 0.0345, 0, 0.0350); ctx.lineTo(0, 0.0200); ctx.lineTo(s * 0.0590, 0.0200); C(0.0700, 0.0560, 0.0690, 0.0760); ctx.fill();
  });
  // Sombra del pelo sobre la frente
  if (av.hair !== 'buzz') {
    ctx.fillStyle = medio; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const t = lerpN(-1.15, 1.15, i / 40), p = evalHeadPoint(t, bordePelo(t) - 0.075 - 0.02 * Math.cos(t * 5), 1, spec); ctx.lineTo(p.x, p.y); }
    ctx.lineTo(0.1, 0.225); ctx.lineTo(-0.1, 0.225); ctx.fill();
  }
  // Cuenca: cuña entre la ceja y la nariz
  ctx.fillStyle = suave;
  [-1, 1].forEach(s => { const x = v => s * v; ctx.beginPath(); ctx.moveTo(x(0.0085), EYE_Y + 0.0170); ctx.quadraticCurveTo(x(0.0160), EYE_Y + 0.0155, x(0.0250), EYE_Y + 0.0145); ctx.quadraticCurveTo(x(0.0130), EYE_Y + 0.0100, x(0.0105), EYE_Y - 0.0010); ctx.quadraticCurveTo(x(0.0070), EYE_Y + 0.0070, x(0.0085), EYE_Y + 0.0170); ctx.fill(); });
}
// Esquinas del lienzo: cuello con la sombra de la mandíbula y hueco de las orejas
function paintCorners(skin) {
  const ctx = faceCtx, c = CUELLO, corte = lerpN(c.y0, c.y1, 0.52);
  ctx.fillStyle = skin; ctx.fillRect(0.060, 0.02, 0.04, 0.032);
  ctx.fillStyle = sombraPiel(skin, 0.50); ctx.fillRect(0.060, corte, 0.04, 0.052 - corte);
  ctx.fillStyle = sombraPiel(skin, 0.80); ctx.fillRect(HUECO.x - 0.018, 0.02, 0.034, 0.030);
}
export function paintFace(spec) {
  const ctx = faceCtx, S = faceCanvas.width, av = state.avatar, skin = optionColor('skin', av.skin), hair = optionColor('hairColor', av.hairColor);
  const accent = optionColor('implantColor', av.implantColor);
  [[ctx, S, skin], [glowCtx, glowCanvas.width]].forEach(([c, size, fill]) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, size, size); if (fill) { c.fillStyle = fill; c.fillRect(0, 0, size, size); } enMetros(c, size); });
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  paintPlanes(spec, av, skin);
  paintCorners(skin);
  if (av.faceDetail === 'freckles') drawFreckles(skin, rnd);
  const vello = mixHex(hair, '#140d14', av.hairColor === 'silver' ? 0.34 : 0.58);
  if (av.facialHair !== 'none') drawBeard(av.facialHair, spec, skin, av.facialHair === 'beard' ? mixHex(hair, '#140d14', 0.16) : vello, rnd);
  drawNose(spec, skin);
  const vivas = new Path2D(); // zonas con más luz propia: ojos y dientes
  [-1, 1].forEach(s => drawEye(s, spec, av, vivas));
  [-1, 1].forEach(s => drawBrow(s, spec, av, vello));
  drawMouth(spec, av, skin, vivas);
  const encima = () => { if (CIRCUITS[av.circuit]) CIRCUITS[av.circuit](accent); drawDetail(av.faceDetail, accent, skin); };
  encima();
  [-1, 1].forEach(s => drawClosedEye(s, spec, av, () => { paintPlanes(spec, av, skin); drawBrow(s, spec, av, vello); }, encima));
  // Luz propia: el mismo rostro más oscuro (menos en ojos y dientes), y encima el brillo del neón
  const gs = glowCanvas.width, todo = p => { p.rect(-FACE_X, FACE_Y0, FACE_X * 2, FACE_H); return p; };
  glowCtx.globalCompositeOperation = 'destination-over';
  [[vivas, 'nonzero', 0.12], [todo(new Path2D(vivas)), 'evenodd', 1 - SKIN_FILL]].forEach(([zona, regla, a]) => { glowCtx.fillStyle = `rgba(0,0,0,${a})`; glowCtx.fill(zona, regla); });
  glowCtx.save(); glowCtx.setTransform(1, 0, 0, 1, 0, 0); glowCtx.drawImage(faceCanvas, 0, 0, gs, gs); glowCtx.restore();
  glowCtx.globalCompositeOperation = 'source-over';
  faceTex.needsUpdate = true; glowTex.needsUpdate = true;
}
