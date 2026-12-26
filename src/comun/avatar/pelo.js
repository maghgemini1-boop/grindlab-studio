// Herramientas del pelo: masas grandes que se combinan en peinados (peinados.js)
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { hairMat, neonAccentMat } from './materiales.js';
import { ease, lerpN, smoothAt, wrapAngle } from '../util/matematica.js';
import { createSurface } from '../util/superficies.js';
import { hairGroup } from './esqueleto.js';
import { caraPlana, evalHeadPoint } from './cuerpos.js';
import { sinBrillo, uvMecha, uvRapado } from './pelo-tela.js';

/* PIEZAS. Todo peinado se arma con pocas masas cerradas, sin huecos entre medio:
     casco    cubre el cráneo desde la línea del pelo hasta un polo (remolino, coleta o moño)
     raya     medio casco peinado desde la partidura hacia un lado
     melena   manto con grosor que cae por detrás y los lados
     mechon   una mecha gruesa con lomo, que sigue una curva y termina en punta
   t gira alrededor de la cabeza (0 = frente), ny va de -1 (mentón) a 1 (coronilla), lift = separación del cuero.
   rnd() es un azar fijo: el peinado sale siempre igual. */
const HAIRLINE = [[0, 0.53], [0.30, 0.555], [0.58, 0.55], [0.82, 0.45], [1.00, 0.28], [1.14, 0.08], [1.27, -0.07], [1.40, -0.11], [1.50, 0.08], [1.80, 0.12], [2.02, -0.22], [2.4, -0.50], [3.15, -0.58]];
export const bordePelo = t => smoothAt(HAIRLINE, Math.abs(wrapAngle(t)));
const SHORT_HATS = { beanie: [0.44, -0.10], cap: [0.46, 0.12], capback: [0.46, 0.12], helmet: [0.42, -0.10] };
export const hatLine = (hat, t) => { const k = SHORT_HATS[hat]; return k ? lerpN(k[1], k[0], ease(-0.5, 0.9, Math.cos(t))) : 2; };
export const gorroCorto = () => Boolean(SHORT_HATS[state.avatar.headwear]);
// Peinados que tapan las orejas (con gorro, las coletas y el moño bajan y pasan por encima)
export const tapaOrejas = () => isHoodOn() || ['long', 'bob', 'afro'].includes(state.avatar.hair) || (gorroCorto() && ['ponytail', 'twintails', 'bun'].includes(state.avatar.hair));
export const isHoodOn = () => ['parka', 'hoodie'].includes(state.avatar.outerTop) && state.avatar.hoodUp;

// Direcciones sobre la cabeza vista como esfera: sirven para peinar por el camino más corto
export const dir = (t, ny) => { const r = Math.sqrt(Math.max(0, 1 - ny * ny)); return new THREE.Vector3(Math.sin(t) * r, ny, Math.cos(t) * r); };
const entre = (a, b, q) => { const w = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1)), s = Math.sin(w); return s < 1e-4 ? a.clone() : a.clone().multiplyScalar(Math.sin((1 - q) * w) / s).addScaledVector(b, Math.sin(q * w) / s); };
export const CORONILLA = dir(Math.PI, 0.94);

export function createHairKit(spec) {
  const hat = state.avatar.headwear, hood = isHoodOn(), corto = gorroCorto();
  const strands = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const H = (t, ny, lift = 0) => {
    const p = evalHeadPoint(t, ny, 1, spec);
    return p.addScaledVector(new THREE.Vector3(p.x, (p.y - 0.14) * 0.72, p.z).normalize(), lift);
  };
  const D = (d, lift) => H(Math.atan2(d.x, d.z), THREE.MathUtils.clamp(d.y, -1, 1), lift);
  // Bajo un gorro o la capucha el pelo se aplasta para no atravesarlos
  const press = (p, suelta) => {
    const ex = p.x / spec.headRx, ey = (p.y - 0.14) / spec.headRy, ez = p.z / spec.headRz;
    const r = Math.hypot(ex, ey, ez) / caraPlana(ez / (Math.hypot(ex, ez) || 1), ey); // medido sobre la forma real de la cabeza: si no, asoma piel
    let max = Infinity; // cuánto puede alejarse del centro
    const sube = corto ? ey - hatLine(hat, Math.atan2(p.x, p.z)) : -1;
    if (sube > -0.34) max = lerpN(1.70, 1.062, ease(-0.34, -0.06, sube));
    else if (hat === 'headphones' && !hood && !suelta && p.y > 0.08) max = lerpN(1.12, 2.4, ease(p.y < 0.175 ? 0.030 : 0.012, p.y < 0.175 ? 0.056 : 0.040, Math.abs(p.z + 0.010))); // surco para el arco
    if (hood && p.y > -0.01) max = Math.min(max, lerpN(2.1, 1.13, ease(-0.01, 0.10, p.y)));
    if (r > max) { p.x *= max / r; p.z *= max / r; p.y = 0.14 + (p.y - 0.14) * max / r; }
    return p;
  };
  // Superficie de pelo: fn devuelve [punto, u, v] y se guarda para unirla al resto. suelta = cuelga lejos de la cabeza: los audífonos no la aplastan
  const masa = (nu, nv, fn, cerrada = true, suelta = false) => {
    const uv = [], m = createSurface(nu, nv, hairMat, (u, v) => { const [p, a, l] = fn(u, v); uv.push(a, l); return press(p, suelta); }, cerrada);
    m.geometry.attributes.uv.array.set(uv); strands.push(m); return m;
  };
  // Perfil de una mecha dentro de una masa: x = 0 en el lomo, 1 en el surco
  const mecha = (u, n) => { const f = u * n, x = Math.abs(2 * (f - Math.floor(f)) - 1); return [x, Math.pow(Math.max(0, 1 - Math.pow(x, 2.4)), 0.55)]; };
  // Brillo: solo algunas mechas lo llevan y a distinta altura, para que sea una franja rota
  const ALTURAS = [1, 0, 0.88, 0, 0, 1.13, 0], conLuz = (i, l) => { const k = ALTURAS[((i % 7) + 7) % 7]; return k ? Math.min(0.99, l * k) : sinBrillo(l); };
  const canto = q => (q < 0.13 ? Math.sqrt(1 - Math.pow(1 - q / 0.13, 2)) : 1); // borde redondeado

  const casco = ({ borde = u => { const t = u * Math.PI * 2; return [t, bordePelo(t)]; }, polo = CORONILLA, n = 9, lift = 0.014, valle = 0.42, punta = 0.08, giro = 0, fase = 0.5, div = 8, nv = 12, degrade = 1 } = {}) => // degrade = grosor que queda en el borde de abajo
    masa(n * div, nv, (u, v) => {
      const [x, lomo] = mecha(u + fase / n, n), q = Math.pow(v, 1.35), [t, ny] = borde(u + giro * q);
      const d = entre(dir(t, ny - punta * lomo), polo, q), alto = lift * lerpN(degrade, 1, ease(0.05, 0.60, q));
      return [D(d, lerpN(-0.003, alto * (1 - valle * (1 - lomo) * (1 - ease(0.72, 1, q))), canto(q))), ...uvMecha(x * (1 - ease(0.82, 1, q)), conLuz(Math.floor(u * n + fase), 0.10 + 0.90 * q))];
    });
  // Pelo rapado: sigue la línea del pelo a ras de piel
  const rapado = (lift = 0.0026) => masa(64, 10, (u, v) => { const t = u * Math.PI * 2; return [H(t, Math.sin(lerpN(Math.asin(bordePelo(t)), Math.PI / 2, v)), lerpN(0.0016, lift, ease(0, 0.10, v))), ...uvRapado(v)]; });
  // Medio casco desde la partidura (lado s): corre = hacia dónde se carga la raya
  const raya = (s, { n = 6, lift = 0.015, valle = 0.40, punta = 0.05, corre = 0, div = 8, nv = 12 } = {}) => {
    const alto = Math.PI - Math.asin(bordePelo(Math.PI)), bajo = Math.asin(bordePelo(0));
    return masa(n * div, nv, (u, v) => {
      const [x, lomo] = mecha(u, n), q = Math.pow(v, 1.35), t = u * Math.PI, k = Math.sin(t);
      const f = lerpN(bajo, alto, u), medio = new THREE.Vector3(corre * k, Math.sin(f), Math.cos(f)).normalize();
      const d = entre(dir(s * (t + (u < 0.5 ? corre * s * (1 - u * 2) : 0)), bordePelo(t) - punta * lomo * k), medio, q);
      return [D(d, lerpN(-0.003, lift * (1 - valle * (1 - lomo)) * (1 - 0.55 * ease(0.80, 1, q)), canto(q))), ...uvMecha(x, conLuz(Math.floor(u * n) + (s > 0 ? 0 : 3), 0.10 + 0.82 * q))];
    });
  };
  /* Manto de pelo entre los ángulos t0 y t1. fin(t) = altura donde termina; abre = cuánto se separa al caer */
  const melena = ({ t0, t1, n = 8, fin, lift = 0.016, grosor = 0.018, pico = 0.02, abre = 0, cae = 0, desde = 0.30, suave = 0.26, nv = 12 }) =>
    masa(n * 12 + 4, nv, (u, v) => {
      const fuera = u <= 0.5, k = fuera ? u * 2 : 2 - u * 2, t = lerpN(t0, t1, k), [x, lomo] = mecha(k, n);
      const yTope = 0.14 + desde * spec.headRy, y = lerpN(yTope, fin(t) + pico * (1 - lomo), v), ny = (y - 0.14) / spec.headRy, ne = Math.max(ny, -0.30);
      const orilla = Math.min(1, Math.min(k, 1 - k) * n * 0.8 + 0.30), p = H(t, ne, lift * orilla * (0.88 + 0.12 * lomo) * lerpN(0.30, 1, ease(0, suave, v))), h = Math.max(0, 0.14 - 0.30 * spec.headRy - y), rad = new THREE.Vector3(p.x, 0, p.z).normalize();
      p.y = y; p.addScaledVector(rad, abre * orilla * ease(0, 1, v) * Math.sin(v * Math.PI * 0.62));
      p.z += cae * ease(0, 0.24, h) * Math.min(0, Math.cos(t)) * 1.1; // sigue la espalda
      const g = grosor * (1 - 0.75 * ease(0.45, 1, v)) * Math.min(1, Math.min(k, 1 - k) * n * 1.6 + 0.12);
      if (!fuera) p.addScaledVector(rad, -g);
      return [p, ...(fuera ? uvMecha(x, lerpN(0.55, 0, v)) : uvMecha(0.55, 0.04))];
    });
  // Largo de arriba peinado de adelante hacia atrás: franja central de medio ancho `medio` (radianes)
  const tapa = ({ n = 7, medio = 0.72, desde = 0.60, hasta = 0.34, lift = 0.022, copete = 0.020, nv = 14 } = {}) =>
    masa(n * 6, nv, (u, v) => {
      const [x, lomo] = mecha(u, n), a = u * 2 - 1, q = lerpN(v, v * v * (3 - 2 * v), 0.5), f = lerpN(Math.asin(desde) - 0.10 * a * a, Math.PI - Math.asin(hasta) + 0.16 * lomo - 0.30 * a * a, q), l = a * medio;
      const lado = Math.pow(1 - Math.pow(Math.abs(a), 3), 0.5), alto = (lift + copete * Math.pow(1 - q, 1.6)) * (0.62 + 0.38 * lomo);
      return [D(new THREE.Vector3(Math.sin(l), Math.cos(l) * Math.sin(f), Math.cos(l) * Math.cos(f)), lerpN(-0.002, alto, lado * canto(q * 0.8) * (1 - 0.92 * ease(0.62, 1, q)))), ...uvMecha(x * 0.98, conLuz(Math.floor(u * n) + 2, 1 - 0.95 * q))];
    }, false);
  /* Mecha gruesa. fuera = dirección del lomo (por defecto, hacia afuera de la cabeza); lado = eje fijo del ancho, para coletas; raiz = ancho al nacer;
     brillo = altura de la media luna de luz (0 = sin ella) */
  const mechon = (pts, ancho, grueso = ancho * 0.45, { punta = 0.03, raiz = 0.62, fuera = null, lado = null, brillo = 0.95, nv = 11 } = {}) => {
    if (corto) brillo = 0; // con gorro la luz caería justo en el borde
    const curva = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), marcos = [], tan = new THREE.Vector3(), NU = 8;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, c = curva.getPoint(v); curva.getTangent(v, tan);
      const out = fuera ? fuera.clone() : new THREE.Vector3(c.x, Math.max(0, c.y - 0.15), c.z).normalize();
      const side = lado ? lado.clone() : new THREE.Vector3().crossVectors(tan, out).normalize(); out.crossVectors(side, tan).normalize();
      marcos.push({ c, side, out, w: v < 0.36 ? lerpN(raiz, 1, Math.sin(v / 0.36 * Math.PI / 2)) : lerpN(1, punta, Math.pow((v - 0.36) / 0.64, 1.9)) });
    }
    return masa(NU, nv, (u, v) => {
      const f = marcos[Math.round(v * nv)], a = u * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
      const p = f.c.clone().addScaledVector(f.side, x * ancho * 0.5 * f.w).addScaledVector(f.out, y * grueso * 0.5 * f.w * (y < 0 ? 0.55 : 1));
      return [p, ...uvMecha(y < -0.1 ? 0.55 : Math.abs(x) * 0.92, brillo ? Math.min(0.99, (1 - v) * brillo) : sinBrillo(1 - v))];
    }, true, Boolean(lado));
  };
  // Mecha pegada al cráneo: va de (t0, n0) a (t1, n1) siguiendo su curva, con lomo al centro y punta al final
  const pegada = (t0, n0, t1, n1, ancho, alto = 0.007, nv = 12) => {
    const A = dir(t0, n0), B = dir(t1, n1);
    return masa(8, nv, (u, v) => {
      const c = entre(A, B, v), lado = entre(A, B, Math.min(1, v + 0.02)).sub(entre(A, B, Math.max(0, v - 0.02))).cross(c).normalize(), x = u * 2 - 1;
      const w = v < 0.40 ? lerpN(0.86, 1, v / 0.40) : 1 - 0.97 * Math.pow((v - 0.40) / 0.60, 2);
      return [D(c.addScaledVector(lado, x * w * ancho * 0.5 / spec.headRz).normalize(), 0.0012 + alto * Math.sqrt(1 - x * x * 0.98) * (1 - 0.6 * v)), ...uvMecha(Math.abs(x) * 0.90, sinBrillo(1 - v))];
    }, false);
  };
  // Lo que asoma en la frente bajo un gorro o la capucha: pocas mechas, de ancho distinto y barridas a un lado
  const asoma = () => {
    if (hat === 'beanie' || hat === 'helmet') return; // cubren la frente
    const M = corto ? (hood ? [[-0.10, 0.66, 0.14, 0.052]] : [[-0.72, -0.40, 0.24, 0.036], [-0.30, 0.22, 0.13, 0.054], [0.36, 0.80, 0.16, 0.040]]) : [[-0.80, -0.52, 0.30, 0.036], [-0.42, 0.10, 0.20, 0.058], [0.24, 0.80, 0.24, 0.046]];
    M.forEach(([a, b, fin, ancho]) => pegada(a, corto ? 0.62 : 0.80, b, fin, ancho));
  };
  const lazo = (p, r, rot) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.42, 8, 18), neonAccentMat); m.position.copy(p); m.rotation.set(...rot); hairGroup.add(m); };
  // Flequillo: pocas mechas anchas desde arriba hacia la frente; barre = hacia qué lado caen
  const flequillo = (n, medio, abajo, { barre = 0, ancho = 0.036, lift = 0.020, grueso = 0.016, punta = 0.03 } = {}) => {
    if (corto || hood) { asoma(); return; }
    for (let i = 0; i < n; i++) {
      // Anchos y largos disparejos: si fueran iguales, la frente parecería una sierra
      const k = n === 1 ? 0 : i / (n - 1) * 2 - 1, t = k * medio, fin = abajo - 0.20 * k * k + [0.04, -0.08, 0.08, -0.04, 0.02][i % 5] * (punta > 0.3 ? 0.4 : 1);
      mechon([H(t * 0.45 - barre * 0.7, 0.95, 0.006), H(t * 0.80 - barre * 0.45, 0.82, lift), H(t, 0.58, lift * 0.95), H(t + barre * 0.5, fin, 0.009)], ancho * (punta > 0.3 ? 1 : [0.90, 1.45, 0.85, 1.35, 1.05][i % 5]), grueso, { punta, brillo: [0, 1.02, 0, 0.86, 0, 0.95][i % 6] });
    }
  };
  return { rnd, H, D, casco, rapado, raya, tapa, melena, mechon, pegada, masa, lazo, asoma, flequillo, press, strands, gorro: t => hatLine(hat, t), hat: corto, hood, tapado: corto || hood, spec };
}
