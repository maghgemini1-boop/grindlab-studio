// Corte de las prendas: cómo cae la tela sobre el cuerpo
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { bell, ease, lerpN } from '../util/matematica.js';
import { addTorsoMesh, contorno, cuerpoEn, mandar, seguir, torsoActivo } from './torso.js';

const { clamp } = THREE.MathUtils;
const _c = [0, 0, 0], _p = [0, 0, 0], _s = [0, 0, 0];

// --- PANTALÓN: contorno de la cadera. Lo usan el pantalón y las prendas que caen por fuera.
export const AIRE_PANTALON = { cargo: 0.012, straps: 0.012, jogger: 0.009, wide: 0.018, skinny: 0.003, shorts: 0.012, jeans: 0.008, track: 0.008, jorts: 0.014 };
export const FONDO = -0.142; // altura del tiro
export function caderaEn(spec, h, t, out = _s) {
  cuerpoEn(spec, Math.max(h, -0.06), out);
  const aire = AIRE_PANTALON[state.avatar.pants] * (1 - 0.55 * ease(0.02, 0.11, h));
  const cierra = h < -0.05 ? Math.sqrt(Math.max(0, 1 - Math.pow((-0.05 - h) / (-0.05 - FONDO), 2))) : 1;
  const lado = Math.abs(Math.sin(t)), nalga = spec.glute * bell(h, -0.045, 0.055) * bell(lado, 0.52, 0.34);
  out[0] = (out[0] + aire) * cierra; out[1] = (out[1] + aire) * cierra; out[2] = (out[2] + aire + nalga) * cierra;
  return out;
}

/* --- TELA SOBRE EL TORSO. o describe la prenda:
   aire = separación del cuerpo; caida = cuánto cuelga recta desde el pecho (0 ceñida, 1 recta); vuelo = se abre hacia abajo;
   ruedo = altura del borde inferior; recoge = elástico que la aprieta en el ruedo; pliegues = fuerza de las arrugas;
   dentro = va metida en el pantalón. */
export function telaPunto(spec, t, h, o, grow = 0, out = new THREE.Vector3()) {
  cuerpoEn(spec, h, _c);
  const aire = lerpN(o.aire, Math.min(o.aire, 0.006), ease(0.55, 0.625, h)) * (spec.isFem ? 0.86 : 1), baja = 1 - ease(0.26, 0.43, h);
  const c = Math.cos(t), s = Math.sin(t), lado = Math.abs(s);
  // Busto: dos volúmenes que la tela suelta une en uno solo
  const alto = h > spec.bustY ? bell(h, spec.bustY, 0.085) : bell(h, spec.bustY, 0.075);
  const doble = lerpN(bell(lado, 0.42, 0.34), 1 - 0.55 * lado * lado, clamp(o.aire * 45, 0, 1));
  let rx = _c[0] + aire, rf = _c[1] + aire + spec.bustZ * alto * (c > 0 ? doble : 0), rb = _c[2] + aire;
  if (baja > 0) {
    cuerpoEn(spec, 0.42, _p);
    const cae = o.caida * baja, caeF = Math.max(cae, spec.isFem ? baja * clamp(o.aire * 70, 0, 0.9) : 0), vuelo = (o.vuelo || 0) * Math.max(0, 0.40 - h);
    rx = lerpN(rx, Math.max(rx, _p[0] + aire), cae) + vuelo;
    rf = lerpN(rf, Math.max(rf, _p[1] + aire + spec.bustZ * 0.80), caeF) + vuelo * 0.7;
    rb = lerpN(rb, Math.max(rb, _p[2] + aire), cae) + vuelo * 0.9;
  }
  if (o.recoge) {
    // La tela sobra encima del elástico y cae abombada sobre él
    caderaEn(spec, Math.max(o.ruedo, -0.05), 0, _s);
    const sobra = 1 - ease(o.ruedo + 0.11, o.ruedo + 0.27, h), b = (o.capa || 0) + 0.018;
    rx = lerpN(rx, Math.max(rx, _s[0] + b), sobra); rf = lerpN(rf, Math.max(rf, _s[1] + b), sobra); rb = lerpN(rb, Math.max(rb, _s[2] + b), sobra);
    const k = o.recoge * (1 - ease(o.ruedo + 0.040, o.ruedo + 0.085, h));
    cuerpoEn(spec, Math.max(h, 0), _p);
    rx = lerpN(rx, _p[0] + 0.012, k); rf = lerpN(rf, _p[1] + 0.012, k); rb = lerpN(rb, _p[2] + 0.012, k);
  }
  // Arrugas grandes: la tela se amontona en la cintura y sobre el ruedo; hacia abajo, ondas verticales
  const f = o.pliegues ?? 1;
  if (f > 0) {
    const cintura = Math.sin(h * 54 + s * 1.4 + c * 0.8) * bell(h, 0.17, 0.085) * (0.45 + 0.55 * lado) * 0.0062;
    const ruedo = o.recoge ? Math.sin((h - o.ruedo) * 62 + Math.sin(t * 2) * 1.1) * bell(h, o.ruedo + 0.09, 0.045) * 0.0065 : Math.sin(t * 5 + 0.6 + h * 6) * (1 - ease(o.ruedo, o.ruedo + 0.20, h)) * 0.0050;
    const d = (cintura + ruedo) * f;
    rx += d; rf += d; rb += d;
  }
  if (h < 0.17) {
    const k = 1 - ease(0.115, 0.17, h);
    if (o.dentro) { // metida en la pretina, con un poco de tela sobrante encima
      cuerpoEn(spec, h, _p);
      const b = 0.010 * bell(h, 0.145, 0.022);
      rx = lerpN(rx, _p[0] - 0.004, k) + b; rf = lerpN(rf, _p[1] - 0.004, k) + b; rb = lerpN(rb, _p[2] - 0.004, k) + b;
    } else {
      caderaEn(spec, Math.max(h, -0.05), t, _s);
      const x = (o.capa || 0) + 0.011;
      rx = Math.max(rx, lerpN(rx, _s[0] + x, k)); rf = Math.max(rf, lerpN(rf, _s[1] + x, k)); rb = Math.max(rb, lerpN(rb, _s[2] + x, k));
    }
  }
  return contorno(t, h, rx + grow, rf + grow, rb + grow, out);
}

// En las prendas cerradas u = 0.5 es el pecho y la unión queda en la espalda.
export const FRONT = u => (u - 0.5) * Math.PI * 2;
// Borde de arriba: baja al frente y sube en la nuca
export const escote = (t, frente, nuca) => lerpN(nuca, frente, Math.pow(0.5 + 0.5 * Math.cos(t), 0.8));

/* --- PIEZAS. La última prenda armada manda, y sus parches la siguen. */
let manda = null;
export const queMande = (m, abierta) => { manda = mandar(m, abierta); return m; };
// Lugar de un ángulo y una altura dentro de una prenda cerrada
const enCerrada = (o, t, h) => [t / (Math.PI * 2) + 0.5, (h - o.ruedo) / (escote(t, o.frente, o.nuca) - o.ruedo)];
// lugar(u, v) = [ángulo, altura] de un parche sobre una prenda cerrada
export const seguirPrenda = (m, o, lugar) => seguir(m, manda, (u, v) => enCerrada(o, ...lugar(u, v)));
// Prenda cerrada. o.frente y o.nuca son las alturas del escote
export const cuerpoCerrado = (spec, o, mat, nv = 28, grow = 0) => {
  const m = addTorsoMesh(48, nv, mat, (u, v) => { const t = FRONT(u); return telaPunto(spec, t, lerpN(o.ruedo, escote(t, o.frente, o.nuca), v), o, grow); }, true);
  m.userData.capa = (o.capa || 0) + 0.004;
  return queMande(m);
};
export function franja(spec, o, mat, h0, h1, grow = 0.004, nv = 2, nu = 44) {
  const m = addTorsoMesh(nu, nv, mat, (u, v) => telaPunto(spec, FRONT(u), lerpN(h0, h1, v), o, grow + Math.sin(v * Math.PI) * 0.0025), true);
  seguirPrenda(m, o, (u, v) => [FRONT(u), lerpN(h0, h1, v)]);
  return m;
}
// Parche entre dos ángulos y dos alturas; infla = volumen al centro (bolsillos)
export function parche(spec, o, mat, t0, t1, h0, h1, grow = 0.004, infla = 0, nu = 6, nv = 6) {
  const m = addTorsoMesh(nu, nv, mat, (u, v) => telaPunto(spec, lerpN(t0, t1, u), lerpN(h0, h1, v), o, grow + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.5) * infla));
  seguirPrenda(m, o, (u, v) => [lerpN(t0, t1, u), lerpN(h0, h1, v)]);
  return m;
}
// Cuello de punto: un cordón de tela que sigue el escote
export function cuelloRedondo(spec, o, mat, ancho = 0.0045, alto = 0.0095, frente = o.frente, nuca = o.nuca) {
  addTorsoMesh(36, 7, mat, (u, v) => {
    const t = FRONT(u), q = v * Math.PI * 2, p = telaPunto(spec, t, escote(t, frente, nuca), o);
    p.x += Math.sin(t) * Math.cos(q) * ancho; p.z += Math.cos(t) * Math.cos(q) * ancho; p.y += Math.sin(q) * alto;
    return p;
  }, true);
}
// Cuello parado, alrededor del cuello; gap = abertura al frente.
// Nace del escote de la prenda, así no queda hueco.
export function cuelloAlto(spec, o, mat, { alto = 0.668, aire = 0.016, gap = 0, panza = 0.003, cae = 0.012 } = {}) {
  const arriba = new THREE.Vector3();
  addTorsoMesh(34, 7, mat, (u, v) => {
    const t = gap + u * (Math.PI * 2 - gap * 2), r = spec.neck + aire, c = Math.cos(t);
    const p = telaPunto(spec, t, escote(t, o.frente, o.nuca) - 0.007, o, 0.003);
    arriba.set(Math.sin(t) * r * 1.04, alto - c * cae, c * r - 0.012);
    const k = Math.pow(v, 0.8), lomo = Math.sin(v * Math.PI) * panza;
    p.set(lerpN(p.x, arriba.x, k) + Math.sin(t) * lomo, lerpN(p.y, arriba.y, v), lerpN(p.z, arriba.z, k) + c * lomo);
    return p;
  }, gap === 0);
}
// Cuello de camisa: dos hojas que nacen junto al cuello, doblan y apoyan sobre la prenda
export function cuelloCamisa(spec, o, mat) {
  const arriba = new THREE.Vector3();
  [-1, 1].forEach(s => addTorsoMesh(14, 6, mat, (u, v) => {
    const t = lerpN(0.42, Math.PI, u), punta = 1 - ease(0, 0.42, u), c = Math.cos(t), r = spec.neck + 0.012;
    const p = telaPunto(spec, s * (t - punta * 0.02), escote(t, o.frente, o.nuca) - 0.016 - 0.050 * punta, o, 0.006);
    arriba.set(Math.sin(s * t) * r * 1.05, 0.652 - c * 0.014, c * r * 1.02 - 0.011);
    const k = v * v * (1.6 - 0.6 * v), lomo = 0.010 * Math.sin(v * Math.PI);
    return p.set(lerpN(arriba.x, p.x, Math.pow(v, 0.8)), lerpN(arriba.y, p.y, k) + lomo * 0.6, lerpN(arriba.z, p.z, Math.pow(v, 0.8)) + c * lomo);
  }));
}
/* Cuello de la capucha puesta: nace del escote y sube por fuera de ella hasta la nuca. La orilla de arriba sigue
   a la cabeza y la de abajo al pecho, así la tela se estira al agachar la cabeza y no deja hueco. */
export function cuelloCapucha(spec, o, mat, matBorde, gap = 0.62) {
  const punto = (u, v) => {
    const t = gap + u * (Math.PI * 2 - gap * 2), c = Math.cos(t), s = Math.sin(t), atras = 0.5 - 0.5 * c;
    const p = telaPunto(spec, t, escote(t, o.frente, o.nuca) - 0.010, o, 0.004);
    const lomo = 0.006 * Math.sin(v * Math.PI);
    p.x += s * lomo; p.z += c * lomo;
    // En reposo la cabeza está 0.65 sobre la cadera
    const cabeza = new THREE.Vector3(s * (spec.cuello + 0.060 + 0.010 * atras), lerpN(0.004, 0.052, atras), c * (spec.cuello + 0.052 + 0.014 * atras) - 0.013);
    cabeza.w = Math.pow(v, 1.15);
    p.cabeza = cabeza;
    return p;
  };
  addTorsoMesh(36, 9, mat, punto);
  [0, 1].forEach(e => addTorsoMesh(6, 9, matBorde, (u, v) => {
    const p = punto(e, v), a = u * Math.PI * 2, x = Math.cos(a) * 0.0052, z = Math.sin(a) * 0.0052;
    p.x += x; p.z += z; p.cabeza.x += x; p.cabeza.z += z;
    return p;
  }, true));
}
// Capucha caída sobre la espalda
export function capuchaCaida(spec, mat) {
  if (state.avatar.hoodUp) return;
  addTorsoMesh(32, 12, mat, (u, v) => {
    const t = lerpN(0.62, Math.PI * 2 - 0.62, u), a = v * Math.PI * 1.85 - 0.7, c = Math.cos(t), atras = Math.pow(Math.max(0, -c), 0.8);
    const punta = ease(0, 0.10, u) * (1 - ease(0.90, 1, u)), grueso = (0.012 + 0.030 * atras) * (0.35 + 0.65 * punta);
    const r = spec.neck + 0.026 + 0.026 * atras + Math.cos(a) * grueso;
    return new THREE.Vector3(Math.sin(t) * r * 1.12, 0.622 - c * 0.018 - atras * 0.044 + Math.sin(a) * grueso * 1.2, c * r - 0.014);
  });
}

/* --- PRENDAS ABIERTAS. abre = distancia del centro al borde; u va de un borde al otro pasando por la espalda. */
const _b = [0, 0, 0];
function orilla(spec, h, o) {
  cuerpoEn(spec, h, _b);
  const x = o.abre + Math.max(0, 0.16 - h) * (o.vuela ?? 0.16) + ease(0.50, 0.62, h) * 0.012, rx = Math.max(_b[0] + o.aire, 0.07);
  return Math.asin(Math.pow(clamp(x / rx, 0, 0.93), 1.2));
}
export function abiertaPunto(spec, u, v, o, grow = 0) {
  const h0 = lerpN(o.ruedo, o.nuca, v), g = orilla(spec, h0, o), t = g + u * (Math.PI * 2 - g * 2);
  // Esquina redondeada: el ruedo sube al llegar al borde
  const ruedo = o.ruedo + (o.esquina || 0) * Math.pow(clamp(1 - Math.min(u, 1 - u) / 0.085, 0, 1), 2);
  return telaPunto(spec, t, lerpN(ruedo, escote(t, o.frente, o.nuca), v), o, grow);
}
export function cuerpoAbierto(spec, o, mat, nv = 28) {
  const m = addTorsoMesh(48, nv, mat, (u, v) => abiertaPunto(spec, u, v, o));
  m.userData.capa = (o.capa || 0) + 0.004;
  return queMande(m, true);
}
export function parcheAbierto(spec, o, mat, u0, u1, v0, v1, grow = 0.005, infla = 0, nu = 6, nv = 6) {
  const m = addTorsoMesh(nu, nv, mat, (u, v) => abiertaPunto(spec, lerpN(u0, u1, u), lerpN(v0, v1, v), o, grow + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.5) * infla));
  seguir(m, manda, (u, v) => [lerpN(u0, u1, u), lerpN(v0, v1, v)]);
  return m;
}
// Tapeta de los bordes: dobla hacia adentro y le da grosor a la chaqueta
export function tapeta(spec, o, mat, ancho = 0.024, nv = 30) {
  [0, 1].forEach(e => {
    const s = e ? -1 : 1, lugar = u => e + s * (Math.abs(u * 2 - 1) * ancho - 0.003);
    // u = 0: por fuera de la tela; u = 1: por dentro
    seguir(addTorsoMesh(4, nv, mat, (u, v) => abiertaPunto(spec, lugar(u), v, o, (1 - u * 2) * 0.0045)), manda, (u, v) => [lugar(u), v]);
  });
}

/* --- SISA: la curva del torso donde nace la manga. vuelta: 0 arriba, PI/2 adelante, PI axila. */
export function ponerSisa(spec, o, arriba = 0.588, abajo = 0.440) {
  const lugar = vuelta => [Math.PI / 2 - Math.sin(vuelta) * 0.74, (arriba + abajo) / 2 + (arriba - abajo) / 2 * Math.cos(vuelta)];
  const en = (lado, t, h, out) => telaPunto(spec, lado * t, h, { ...o, pliegues: 0 }, 0, out);
  torsoActivo.sisa = {
    tela: o,
    altura: vuelta => lugar(vuelta)[1],
    punto: (lado, vuelta, out) => en(lado, ...lugar(vuelta), out),
    normal(lado, vuelta, out) {
      const [t, h] = lugar(vuelta), dt = en(lado, t + 0.04, h).sub(en(lado, t - 0.04, h)), dh = en(lado, t, h + 0.006).sub(en(lado, t, h - 0.006));
      out.crossVectors(dh, dt).normalize();
      return out.x * lado < 0 ? out.negate() : out;
    }
  };
}
