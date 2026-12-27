/* Cara de susto: la misma cara, con la boca abierta y las cejas arriba. Se pinta una vez en un lienzo aparte,
   y ponerla o sacarla es solo cambiar de lienzo: no se repinta nada en el momento. */
import { state } from '../estado/estado.js';
import { cuerpoActivo } from './cuerpos.js';
import { faceCanvas, faceMat, faceTex, glowCanvas, glowTex } from './rostro-lienzo.js';
import { paintFace } from './rostro-pintura.js';
import { canvasTexture, newCanvas } from './telas.js';

let lista = '', cara = null, brillo = null;
const lienzo = de => { const [c, ctx] = newCanvas(de.width); return { ctx, tex: canvasTexture(c) }; };
const copiar = (de, a) => { a.ctx.clearRect(0, 0, de.width, de.height); a.ctx.drawImage(de, 0, 0); a.tex.needsUpdate = true; };

export function prepararSusto() {
  const clave = JSON.stringify(state.avatar);
  if (clave === lista) return;
  const { mouth } = state.avatar;
  cara ||= lienzo(faceCanvas); brillo ||= lienzo(glowCanvas);
  state.avatar.mouth = 'open';
  try { paintFace(cuerpoActivo.spec); copiar(faceCanvas, cara); copiar(glowCanvas, brillo); lista = clave; }
  finally { state.avatar.mouth = mouth; paintFace(cuerpoActivo.spec); }
}
export function ponerSusto(si) {
  const listo = si && lista === JSON.stringify(state.avatar);
  faceMat.map = listo ? cara.tex : faceTex;
  faceMat.emissiveMap = listo ? brillo.tex : glowTex;
}
