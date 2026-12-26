// Rostro vivo: parpadeo
import * as THREE from 'three';
import { headBaseGroup } from './esqueleto.js';
import { faceSurface, normalLimpia } from './rostro-forma.js';
import { faceMat, PARPADO, uvRostro } from './rostro-lienzo.js';

/* PARPADEO. El ojo cerrado ya está pintado en una esquina del lienzo. Aquí se arma un párpado de malla por ojo,
   a ras de piel, y parpadear es solo mostrarlo u ocultarlo: no se repinta ni se sube nada a la tarjeta gráfica. */
const parpados = new THREE.Group();
parpados.name = 'parpados'; // al ser un grupo, la unión de mallas no lo toca
const NU = 12, NV = 9;

// Busca el ángulo t donde el rostro pasa por x
function anguloEn(x, ny, spec) {
  let a = -1.35, b = 1.35;
  for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (faceSurface(m, ny, spec).x < x) a = m; else b = m; }
  return (a + b) / 2;
}
export function buildEyelids(spec) {
  const P = PARPADO; parpados.clear(); parpados.visible = false;
  [-1, 1].forEach(s => {
    const pos = [], uv = [], nor = [], idx = [], n = new THREE.Vector3();
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const y = P.cy + (j / NV * 2 - 1) * P.alto * 0.93, ny = (y - 0.14) / spec.headRy, cx = s * (spec.eyeX + P.dx), x = cx + (i / NU * 2 - 1) * P.ancho * 0.95;
      const p = faceSurface(anguloEn(x, ny, spec), ny, spec);
      normalLimpia(p, n.set(p.x, 0, p.z).normalize(), spec); nor.push(n.x, n.y, n.z);
      uv.push(...uvRostro(s * P.x + (p.x - cx) * P.escala, P.y + (y - P.cy) * P.escala));
      p.addScaledVector(n, 0.0009); pos.push(p.x, p.y, p.z);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, c = a + NU + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = new THREE.BufferGeometry();
    [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]].forEach(([k, d, m]) => g.setAttribute(k, new THREE.Float32BufferAttribute(d, m)));
    g.setIndex(idx); parpados.add(new THREE.Mesh(g, faceMat));
  });
  headBaseGroup.add(parpados);
}

// Reloj del parpadeo: cada 2 a 5 segundos, y a veces dos seguidos
const reloj = { espera: 1.6, cerrado: 0, doble: false };
const CIERRE = 0.11;
/** Avanza el parpadeo. segundos = tiempo transcurrido desde el cuadro anterior. */
export function pasoRostro(segundos) {
  if (!(segundos > 0)) return;
  if (reloj.cerrado > 0) {
    reloj.cerrado -= segundos;
    if (reloj.cerrado <= 0) { reloj.espera = reloj.doble ? 0.12 : 2 + Math.random() * 3; reloj.doble = false; }
  } else {
    reloj.espera -= segundos;
    if (reloj.espera <= 0) { const segundo = reloj.espera > -0.1 && reloj.seguido; reloj.cerrado = CIERRE; reloj.doble = !segundo && Math.random() < 0.16; reloj.seguido = reloj.doble; }
  }
  parpados.visible = reloj.cerrado > 0;
}
