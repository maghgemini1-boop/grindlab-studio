// Poleras, chaquetas y cadera del pantalón
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import {
  darkAccentMat, hardwareMetalMat, innerAccentMat, neonAccentMat, paleSkinMat, parkaCuffMat, parkaMat,
  parkaPlainMat, parkaTrimMat, seatMat, sockMat, teeMat, teeStrapMat
} from './materiales.js';
import { bell, ease, lerpN, table, wrapAngle } from '../util/matematica.js';
import { innerPrintMat, plaidMat } from './telas.js';
import { bezier, clearDynamicGroup, createSurface, tubeFn } from '../util/superficies.js';
import { pelvisGroup, seatGroup } from './esqueleto.js';
import { addTorsoMesh, JACKET, SEAT, TEE, torsoActivo, torsoParts } from './torso.js';

// Forma del torso según el cuerpo. fitted 1 = ceñida; menos = la prenda cae más suelta.
function shapeTorsoRadii(h, rxBase, rzBase, t, spec, fitted = 1.0) {
  const shBelt = ease(0.30, 0.52, h);
  const loose = 0.45 + 0.55 * fitted;
  const rx = rxBase * lerpN(1.0, spec.torsoX, shBelt * 0.85 + 0.15)
    * lerpN(1.0, spec.waistX, bell(h, 0.19, 0.11) * loose)
    * lerpN(1.0, spec.hipXScale, bell(h, -0.02, 0.11) * loose)
    + spec.trap * bell(h, 0.60, 0.045);
  const a = wrapAngle(t);
  const vert = h > spec.bustY ? bell(h, spec.bustY, 0.085) : bell(h, spec.bustY, 0.058);
  const twin = Math.min(1, bell(a, 0.44, 0.36) + bell(a, -0.44, 0.36) + (1 - fitted) * 0.5 * bell(a, 0, 0.4));
  const glute = spec.glute * bell(h, -0.07, 0.085) * Math.max(0, -Math.cos(t));
  const depth = lerpN(1, 0.90, spec.isFem ? bell(h, 0.19, 0.1) * loose : 0);
  return [rx, rzBase * spec.torsoZ * depth + spec.bustZ * vert * twin * (0.55 + 0.45 * fitted) + glute];
}

// --- ROPA SUPERIOR: una función por prenda; las claves son las opciones del panel Avatar ---
// En las prendas cerradas u = 0.5 es el pecho y la unión queda en la espalda.
export const FRONT = u => (u - 0.5) * Math.PI * 2;
function innerTopPoint(spec, u, v, hMin, hMax, grow = 1.0, loose = 0) {
  const h = lerpN(hMin, hMax, v), t = FRONT(u);
  const [, rx0, rz0] = table(TEE, THREE.MathUtils.clamp(h, 0.02, 0.66));
  const [rx, rz] = shapeTorsoRadii(h, rx0, rz0, t, spec, 1.0 - loose * 0.7);
  // Por fuera del pantalón: nunca más angosta que la cadera
  const over = 1 - ease(0.06, 0.17, h), cover = isUntucked() ? 1.20 * seatScaleOf(state.avatar.pants) : 0.98;
  const seat = table(SEAT, THREE.MathUtils.clamp(h, -0.10, 0.11));
  const X = Math.max(rx, over * seat[1] * seatWidth(spec, h) * cover), Z = Math.max(rz, over * (seat[2] * cover + Math.max(0, -Math.cos(t)) * spec.glute * bell(h, -0.05, 0.06) * 1.15));
  const drop = loose * (1 - ease(0.36, 0.56, h));
  const wrinkle = 1 + Math.sin(h * 60 + Math.sin(t * 3) * 2) * 0.012 * (1 - ease(0.22, 0.4, h)) + Math.sin(t * 5 + h * 14) * 0.018 * drop;
  return new THREE.Vector3(Math.sin(t) * (X + drop * 0.034) * wrinkle * grow, h, Math.cos(t) * (Z + drop * 0.030) * wrinkle * grow);
}
// Ancho de cadera según altura: arriba se acerca a la cintura para que el pantalón calce
const seatWidth = (spec, h) => lerpN(spec.hipXScale, lerpN(1, spec.waistX, 0.5), ease(-0.01, 0.11, h));
const seatScaleOf = pants => ({ wide: 1.12, jorts: 1.10, skinny: 0.92 }[pants] || 1.0);
const isUntucked = () => state.avatar.outerTop === 'none' && ['oversize', 'jersey'].includes(state.avatar.innerTop);
const innerBand = (spec, mat, h0, h1, grow, loose = 0) => addTorsoMesh(40, 3, mat, (u, v) => innerTopPoint(spec, u, v, h0, h1, grow + Math.sin(v * Math.PI) * 0.012, loose), true);
function plainTee(spec, mat, collarMat, loose = 0) {
  addTorsoMesh(44, 30, mat, (u, v) => innerTopPoint(spec, u, v, isUntucked() ? -0.045 - loose * 0.045 : 0.055, 0.636, 1.0, loose), true);
  innerBand(spec, collarMat, 0.618, 0.642, 1.05);
}
const INNER_TOPS = {
  tee(spec) { plainTee(spec, teeMat, parkaTrimMat); },
  turtleneck(spec) { addTorsoMesh(44, 28, teeMat, (u, v) => innerTopPoint(spec, u, v, 0.055, 0.66, 1.01), true); },
  graphic(spec) { plainTee(spec, innerPrintMat, teeMat); },
  stripes(spec) { plainTee(spec, innerPrintMat, teeMat); },
  jersey(spec) { plainTee(spec, innerPrintMat, neonAccentMat, 0.55); },
  oversize(spec) { plainTee(spec, teeMat, parkaTrimMat, 1); if (isUntucked()) innerBand(spec, parkaTrimMat, -0.093, -0.080, 1.012, 1); },
  crop(spec) {
    addTorsoMesh(36, 14, paleSkinMat, (u, v) => innerTopPoint(spec, u, v, 0.060, 0.26, 0.955), true);
    addTorsoMesh(44, 20, teeMat, (u, v) => innerTopPoint(spec, u, v, 0.235, 0.63, 1.015), true);
    innerBand(spec, darkAccentMat, 0.222, 0.250, 1.03);
    innerBand(spec, parkaTrimMat, 0.614, 0.638, 1.05);
  },
  longsleeve(spec) {
    plainTee(spec, innerAccentMat, teeMat);
    // Franja al pecho
    innerBand(spec, neonAccentMat, 0.470, 0.482, 1.012);
    innerBand(spec, teeMat, 0.488, 0.520, 1.010);
  },
  tank(spec) {
    addTorsoMesh(44, 30, paleSkinMat, (u, v) => innerTopPoint(spec, u, v, 0.40, 0.645, 0.965), true);
    const top = t => 0.548 - Math.pow(Math.max(0, Math.cos(t)), 2) * 0.070 - Math.pow(Math.max(0, -Math.cos(t)), 2) * 0.04;
    const cut = (u, v, grow) => innerTopPoint(spec, u, v, 0.055, top(FRONT(u)), grow);
    addTorsoMesh(44, 24, teeMat, (u, v) => cut(u, v, 1.012), true);
    addTorsoMesh(44, 1, parkaTrimMat, (u, v) => cut(u, 0.982 + v * 0.018, 1.026), true);
    // Tirantes: suben por delante a una distancia fija del centro, pasan sobre el hombro y bajan por detrás
    const xs = spec.isFem ? 0.070 : 0.092, side = h => innerTopPoint(spec, 0.75, 0, h, h).x, front = (h, q) => innerTopPoint(spec, q > 0 ? 0.5 : 0, 0, h, h).z;
    let hTop = 0.50;
    while (hTop < 0.64 && side(hTop + 0.004) * 0.965 > xs + 0.004) hTop += 0.004;
    [-1, 1].forEach(s => addTorsoMesh(4, 24, teeStrapMat, (u, v) => {
      const q = 1 - v * 2, x = xs + (u - 0.5) * (spec.isFem ? 0.022 : 0.038), h = lerpN(0.485, hTop, Math.sqrt(1 - q * q)), k = Math.min(1, x / side(h));
      return new THREE.Vector3(s * x, h + 0.004, front(h, q) * Math.sqrt(1 - k * k) * 1.02);
    }));
  }
};

// La prenda exterior siempre pasa por fuera del pantalón
function clearSeat(spec, h, t, rx, rz) {
  const k = 1 - ease(0.10, 0.17, h);
  if (k <= 0) return [rx, rz];
  const [, sx, sz] = table(SEAT, THREE.MathUtils.clamp(h, -0.05, 0.11)), g = seatScaleOf(state.avatar.pants) * 1.17;
  const glute = spec.glute * Math.pow(Math.max(0, -Math.cos(t)), 0.8) * (h > -0.05 ? bell(h, -0.05, 0.06) : 1);
  return [Math.max(rx, k * sx * seatWidth(spec, h) * g), Math.max(rz, k * (sz + glute) * g + 0.006 * k)];
}
// Contorno de chaqueta: abierta al frente (jacketPoint) o cerrada (closedPoint)
function jacketPoint(spec, u, v, grow = 1.0, hMin = -0.11, hMax = 0.655, gapScale = 1.0, extraFit = 0.65) {
  const h = lerpN(hMin, hMax, v);
  const hClamped = THREE.MathUtils.clamp(h, -0.11, 0.655);
  const [, rx0, rz0, gap0] = table(JACKET, hClamped);
  const extraFlare = h < -0.11 ? (-0.11 - h) * 0.16 : 0;
  const gap = THREE.MathUtils.clamp(gap0 * gapScale + (h < 0.0 ? (-h) * 1.35 * (hMin < -0.15 ? 1 : 0) : 0), 0.0, 1.35);
  const t = gap + u * (Math.PI * 2 - gap * 2);
  const [rx, rz] = clearSeat(spec, hClamped, t, ...shapeTorsoRadii(hClamped, rx0 + extraFlare, rz0 + extraFlare * 0.7, t, spec, extraFit));
  const low = 1 - ease(0.45, 0.6, hClamped);
  const fold = 1 + Math.sin(t * 7 + h * 19) * 0.016 * low + Math.sin(h * 46 + t * 2) * 0.007 * low;
  return new THREE.Vector3(Math.sin(t) * rx * fold * grow, h, Math.cos(t) * rz * fold * grow - 0.006);
}
function closedPoint(spec, t, h, o) {
  const [, rx0, rz0] = table(JACKET, THREE.MathUtils.clamp(h, -0.11, 0.655));
  const k = (h - o.h0) / (o.h1 - o.h0);
  const puff = 1 + Math.sin(k * Math.PI) * (o.puff || 0);
  const cinch = 1 - (o.cinch || 0) * (1 - ease(o.h0, o.h0 + 0.10, h));
  const [rx, rz] = clearSeat(spec, h, t, ...shapeTorsoRadii(h, rx0 * o.w * puff * cinch, rz0 * (o.w + 0.02) * puff * cinch, t, spec, o.fit));
  const fold = 1 + Math.sin(t * 5 + h * 18) * (o.fold || 0) * (1 - ease(0.45, 0.62, h));
  const out = fold * (o.grow || 1);
  return new THREE.Vector3(Math.sin(t) * rx * out, h, Math.cos(t) * rz * out - 0.005);
}
// Pieza pegada al contorno: parche entre dos ángulos y dos alturas
function patch(spec, shape, mat, t0, t1, h0, h1, grow, puff = 0, nu = 8, nv = 8) {
  addTorsoMesh(nu, nv, mat, (u, v) => closedPoint(spec, lerpN(t0, t1, u), lerpN(h0, h1, v), { ...shape, grow: grow + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.5) * puff }));
}
function openFront(spec, o, trimMat, metal) {
  [0, 1].forEach(edge => {
    const s = edge ? -1 : 1;
    addTorsoMesh(3, 28, trimMat, (u, v) => {
      const p = jacketPoint(spec, edge, v, 1.025, ...o);
      p.x += s * u * (0.016 + 0.034 * ease(0.55, 0.85, v)); p.z += u * 0.008;
      return p;
    });
    if (metal) addTorsoMesh(2, 28, hardwareMetalMat, (u, v) => { const p = jacketPoint(spec, edge, v, 1.045, ...o); p.x += s * u * 0.005; return p; });
  });
}
// Bolsillo sobre una chaqueta abierta (u va de un borde al otro pasando por la espalda)
function jacketPocket(spec, o, uC, uW, v0, v1, mat, grow = 1.05) {
  [uC, 1 - uC].forEach(c => {
    addTorsoMesh(8, 8, mat, (u, v) => jacketPoint(spec, c + (u - 0.5) * uW, lerpN(v0, v1, v), grow + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.4) * 0.03, ...o));
    addTorsoMesh(8, 3, parkaTrimMat, (u, v) => jacketPoint(spec, c + (u - 0.5) * uW * 1.08, lerpN(v1 - (v1 - v0) * 0.28, v1 + 0.012, v), grow + 0.045 - v * 0.02, ...o));
  });
}
// Cuello: aro alrededor del cuello, abierto al frente según gap
function collar(spec, mat, h0, h1, r0, r1, gap, flare = 0) {
  addTorsoMesh(32, 6, mat, (u, v) => {
    const t = gap + u * (Math.PI * 2 - gap * 2), w = 0.35 + 0.65 * spec.torsoX;
    const r = lerpN(r0, r1, v) * w + flare * Math.sin(v * Math.PI) + (spec.neck - 0.05);
    return new THREE.Vector3(Math.sin(t) * r, lerpN(h0, h1, v) + Math.cos(t) * -0.008, Math.cos(t) * r * 0.95 - 0.006);
  }, gap === 0);
}
// Solapas de camisa / mezclilla: dos hojas dobladas hacia afuera
function foldedCollar(spec, mat) {
  [-1, 1].forEach(s => addTorsoMesh(14, 5, mat, (u, v) => {
    const t = s * lerpN(0.42, Math.PI, u), w = 0.35 + 0.65 * spec.torsoX;
    const r = lerpN(0.078, 0.112 + 0.020 * (1 - ease(0, 0.35, u)), v) * w + (spec.neck - 0.05);
    return new THREE.Vector3(Math.sin(t) * r, 0.668 - v * (0.040 + 0.045 * (1 - ease(0, 0.4, u))) - (1 - ease(0, 0.5, u)) * 0.022, Math.cos(t) * r * 1.02 - 0.004);
  }));
}
// Capucha caída sobre la espalda (cuando la prenda trae capucha y no está puesta)
function hoodDown(spec) {
  if (state.avatar.hoodUp) return;
  addTorsoMesh(30, 12, parkaPlainMat, (u, v) => {
    const t = lerpN(0.55, Math.PI * 2 - 0.55, u), a = v * Math.PI * 1.75 - 0.5, back = Math.pow(Math.max(0, -Math.cos(t)), 0.7);
    const w = 0.4 + 0.6 * spec.torsoX, thick = 0.018 + 0.026 * back;
    const r = 0.098 * w + 0.018 * back + Math.cos(a) * thick;
    return new THREE.Vector3(Math.sin(t) * r * 1.04, 0.630 - back * 0.034 + Math.sin(a) * thick * 1.25, Math.cos(t) * r - 0.006 - back * 0.016);
  });
}
const PARKA = [], TRENCH = [-0.26, 0.66, 0.92, 0.72], SHORT_JACKET = [0.078, 0.655, 0.72, 0.85], SHIRT = [-0.12, 0.65, 0.80, 0.62];
const HOODIE = { h0: -0.04, h1: 0.645, w: 1.03, cinch: 0.12, fit: 0.55, fold: 0.018 };
const BOMBER = { h0: 0.072, h1: 0.635, w: 1.02, cinch: 0.16, fit: 0.60, puff: 0.10 };
const WIND = { h0: -0.05, h1: 0.645, w: 1.04, cinch: 0.10, fit: 0.50, puff: 0.05, fold: 0.024 };
const closedBody = (spec, shape, mat, grow = 1, h0 = shape.h0, h1 = shape.h1, nv = 28) =>
  addTorsoMesh(48, nv, mat, (u, v) => closedPoint(spec, FRONT(u), lerpN(h0, h1, v), { ...shape, grow }), true);
function zipper(spec, shape, h0, h1, grow = 1.035) {
  patch(spec, shape, darkAccentMat, -0.055, 0.055, h0, h1, grow - 0.008, 0, 4, 22);
  patch(spec, shape, hardwareMetalMat, -0.018, 0.018, h0, h1, grow, 0, 2, 22);
  patch(spec, shape, hardwareMetalMat, -0.035, 0.035, h1 - 0.045, h1 - 0.012, grow + 0.02, 0.01, 2, 2);
}
const OUTER_TOPS = {
  parka(spec) {
    addTorsoMesh(48, 30, parkaMat, (u, v) => jacketPoint(spec, u, v, 1.0));
    openFront(spec, PARKA, parkaTrimMat, true);
    addTorsoMesh(48, 1, parkaTrimMat, (u, v) => jacketPoint(spec, u, v * 0.035, 1.02));
    jacketPocket(spec, PARKA, 0.115, 0.13, 0.13, 0.32, parkaPlainMat);
    // Canesú de hombros y vivo reflectante en la espalda
    addTorsoMesh(44, 5, parkaTrimMat, (u, v) => jacketPoint(spec, lerpN(0.05, 0.95, u), lerpN(0.76, 0.90, v), 1.022));
    addTorsoMesh(30, 1, neonAccentMat, (u, v) => jacketPoint(spec, lerpN(0.26, 0.74, u), lerpN(0.745, 0.757, v), 1.030));
    hoodDown(spec);
  },
  hoodie(spec) {
    closedBody(spec, HOODIE, parkaMat);
    closedBody(spec, HOODIE, parkaCuffMat, 1.018, -0.045, 0.028, 3);
    // Bolsillo canguro
    addTorsoMesh(18, 10, parkaTrimMat, (u, v) => {
      const half = v < 0.45 ? 0.72 : lerpN(0.72, 0.42, (v - 0.45) / 0.55);
      return closedPoint(spec, lerpN(-half, half, u), lerpN(0.035, 0.205, v), { ...HOODIE, grow: 1.035 + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.5) * 0.04 });
    });
    // Cordones con punta metálica
    [-1, 1].forEach(s => {
      patch(spec, HOODIE, sockMat, s * 0.17 - 0.018, s * 0.17 + 0.018, 0.43 - s * 0.012, 0.60, 1.055, 0, 3, 10);
      patch(spec, HOODIE, hardwareMetalMat, s * 0.17 - 0.022, s * 0.17 + 0.022, 0.41 - s * 0.012, 0.432 - s * 0.012, 1.06, 0, 3, 2);
    });
    patch(spec, HOODIE, neonAccentMat, 0.38, 0.62, 0.448, 0.462, 1.02, 0, 4, 1); // etiqueta al pecho
    hoodDown(spec);
  },
  bomber(spec) {
    closedBody(spec, BOMBER, parkaMat);
    closedBody(spec, BOMBER, parkaCuffMat, 1.022, 0.068, 0.128, 3);
    collar(spec, parkaCuffMat, 0.622, 0.680, 0.104, 0.080, 0, 0.004);
    zipper(spec, BOMBER, 0.08, 0.635);
    [-1, 1].forEach(s => addTorsoMesh(2, 8, hardwareMetalMat, (u, v) => closedPoint(spec, s * (lerpN(0.62, 0.86, v) + (u - 0.5) * 0.05), lerpN(0.27, 0.16, v), { ...BOMBER, grow: 1.02 })));
    patch(spec, BOMBER, neonAccentMat, 0.42, 0.62, 0.43, 0.47, 1.016, 0, 4, 2);
  },
  vest(spec) {
    const V = [0.105, 0.60, 0.95, 0.80];
    const body = (u, v, g) => { const p = jacketPoint(spec, u, v, g * 0.95, ...V); return p; };
    // Acolchado por franjas
    addTorsoMesh(48, 40, parkaMat, (u, v) => body(u, v, 1.02 + Math.pow(Math.abs(Math.sin(v * Math.PI * 6)), 0.6) * 0.055));
    openFront(spec, V, parkaTrimMat, true);
    [0.13, 0.87].forEach(c => addTorsoMesh(8, 8, parkaTrimMat, (u, v) => body(c + (u - 0.5) * 0.13, lerpN(0.42, 0.66, v), 1.10 + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.4) * 0.05)));
    addTorsoMesh(40, 2, darkAccentMat, (u, v) => body(u, lerpN(0.12, 0.19, v), 1.10));
    const shape = { h0: 0.05, h1: 0.6, w: 0.97, fit: 0.8 };
    patch(spec, shape, darkAccentMat, -0.62, 0.62, 0.166, 0.198, 1.10, 0, 12, 2);
    patch(spec, shape, hardwareMetalMat, -0.15, 0.15, 0.160, 0.204, 1.13, 0.02, 4, 3);
    collar(spec, parkaTrimMat, 0.588, 0.676, 0.108, 0.078, 0.42, 0.006);
  },
  trench(spec) {
    addTorsoMesh(48, 36, parkaMat, (u, v) => jacketPoint(spec, u, v, 1.01, ...TRENCH));
    openFront(spec, TRENCH, parkaTrimMat, false);
    collar(spec, parkaTrimMat, 0.600, 0.700, 0.098, 0.098, 0.56);
    jacketPocket(spec, TRENCH, 0.15, 0.13, 0.20, 0.33, parkaPlainMat);
    // Cinturón y capa corta de espalda
    addTorsoMesh(48, 2, darkAccentMat, (u, v) => jacketPoint(spec, u, lerpN(0.475, 0.520, v), 1.04, ...TRENCH));
    addTorsoMesh(36, 8, parkaPlainMat, (u, v) => jacketPoint(spec, lerpN(0.18, 0.82, u), lerpN(0.68, 0.93, v), 1.05 - v * 0.03, ...TRENCH));
    [0.03, 0.97].forEach(c => addTorsoMesh(3, 3, hardwareMetalMat, (u, v) => jacketPoint(spec, c + (u - 0.5) * 0.045, lerpN(0.468, 0.527, v), 1.065, ...TRENCH)));
  },
  denim(spec) {
    addTorsoMesh(48, 28, parkaMat, (u, v) => jacketPoint(spec, u, v, 1.0, ...SHORT_JACKET));
    openFront(spec, SHORT_JACKET, parkaPlainMat, false);
    addTorsoMesh(48, 2, parkaPlainMat, (u, v) => jacketPoint(spec, u, v * 0.075, 1.035, ...SHORT_JACKET));
    jacketPocket(spec, SHORT_JACKET, 0.12, 0.13, 0.52, 0.70, parkaPlainMat, 1.02);
    for (let i = 0; i < 6; i++) addTorsoMesh(3, 3, hardwareMetalMat, (u, v) => jacketPoint(spec, 0.012 + (u - 0.5) * 0.018, 0.05 + i * 0.125 + (v - 0.5) * 0.020, 1.075, ...SHORT_JACKET));
    foldedCollar(spec, parkaPlainMat);
  },
  flannel(spec) {
    addTorsoMesh(48, 30, plaidMat, (u, v) => jacketPoint(spec, u, v, 1.0, ...SHIRT));
    openFront(spec, SHIRT, parkaPlainMat, false);
    for (let i = 0; i < 7; i++) addTorsoMesh(3, 3, sockMat, (u, v) => jacketPoint(spec, 0.010 + (u - 0.5) * 0.013, 0.06 + i * 0.12 + (v - 0.5) * 0.014, 1.055, ...SHIRT));
    [0.125, 0.875].forEach(c => addTorsoMesh(8, 8, plaidMat, (u, v) => jacketPoint(spec, c + (u - 0.5) * 0.11, lerpN(0.60, 0.74, v), 1.03 + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.3) * 0.022, ...SHIRT)));
    foldedCollar(spec, plaidMat);
  },
  windbreaker(spec) {
    // Bloques de color: base, pecho claro y vivo de acento
    closedBody(spec, WIND, parkaMat);
    closedBody(spec, WIND, sockMat, 1.012, 0.385, 0.500, 6);
    closedBody(spec, WIND, neonAccentMat, 1.016, 0.368, 0.385, 1);
    closedBody(spec, WIND, parkaCuffMat, 1.018, -0.052, -0.010, 2);
    collar(spec, parkaPlainMat, 0.634, 0.716, 0.126, 0.080, 0, 0.004);
    zipper(spec, WIND, 0.30, 0.645, 1.05);
    patch(spec, WIND, parkaTrimMat, -0.75, 0.75, 0.05, 0.19, 1.025, 0.03, 18, 8);
  }
};

// Cadera del pantalón, cinturón y detalles
export const DENIM_PANTS = ['jeans', 'jorts'];
function buildSeat(spec, pants) {
  const seatScale = seatScaleOf(pants), covered = isUntucked();
  const seatPoint = (t, h, grow = 1) => {
    const [, rx0, rz0] = table(SEAT, h);
    const glute = spec.glute * bell(h, -0.05, 0.06) * Math.pow(Math.max(0, -Math.cos(t)), 0.8) * (0.8 + 0.2 * Math.abs(Math.sin(t * 2)));
    return new THREE.Vector3(Math.sin(t) * rx0 * seatWidth(spec, h) * seatScale * grow, h, Math.cos(t) * (rz0 + glute) * seatScale * grow);
  };
  const piece = (nu, nv, mat, t0, t1, h0, h1, grow, puff = 0) => seatGroup.add(createSurface(nu, nv, mat, (u, v) => seatPoint(lerpN(t0, t1, u), lerpN(h0, h1, v), grow + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.5) * puff)));
  seatGroup.add(createSurface(36, 16, seatMat, (u, v) => seatPoint(FRONT(u), -0.135 + v * 0.245), true));
  const denim = DENIM_PANTS.includes(pants);
  const elastic = ['jogger', 'track', 'shorts', 'wide'].includes(pants);
  // Pretina elástica o cinturón con hebilla y presillas
  seatGroup.add(createSurface(36, 3, elastic ? seatMat : darkAccentMat, (u, v) => seatPoint(FRONT(u), 0.060 + v * 0.040, 1.055 + (elastic ? Math.abs(Math.sin(u * 150)) * 0.012 : 0)), true));
  if (!elastic && !covered) {
    [-1.9, -0.75, 0.75, 1.9, Math.PI].forEach(t => piece(2, 3, seatMat, t - 0.05, t + 0.05, 0.052, 0.106, 1.10));
    piece(5, 4, hardwareMetalMat, -0.17, 0.17, 0.058, 0.102, 1.10, 0.02);
    piece(3, 3, darkAccentMat, -0.10, 0.10, 0.068, 0.092, 1.135);
  }
  // Cierre, bolsillos delanteros y traseros
  piece(2, 6, seatMat, -0.02, 0.10, -0.07, 0.055, 1.022);
  [-1, 1].forEach(s => {
    piece(3, 6, darkAccentMat, s * 0.62, s * 0.72, -0.015, 0.055, 1.012);
    piece(6, 6, seatMat, Math.PI + s * 0.30, Math.PI + s * 0.86, -0.075, 0.020, 1.02, 0.03);
  });
  // Etiqueta trasera de los jeans / cordones colgantes
  if (denim) piece(3, 2, sockMat, Math.PI + 0.52, Math.PI + 0.78, 0.062, 0.096, 1.09);
  if ((elastic || pants === 'cargo') && !covered) {
    [-1, 1].forEach(s => {
      const c = bezier([
        new THREE.Vector3(s * 0.012, 0.07, 0.126 * seatScale), new THREE.Vector3(s * 0.03, -0.02, 0.165 * seatScale), new THREE.Vector3(s * 0.02, -0.09 - s * 0.012, 0.138 * seatScale)
      ]);
      seatGroup.add(createSurface(6, 20, sockMat, tubeFn(c, v => (v > 0.93 ? 0.0052 : 0.0034), new THREE.Vector3(1, 0, 0)), true));
    });
  }
  // Cadena al costado para los jeans
  if (denim) {
    const c = bezier([seatPoint(0.75, 0.055, 1.12), new THREE.Vector3(0.20, -0.16, 0.10), new THREE.Vector3(0.24, -0.15, -0.04), seatPoint(2.2, 0.03, 1.12)]);
    for (let i = 0; i < 26; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0018, 5, 9), hardwareMetalMat);
      link.position.copy(c(i / 25)); link.rotation.set(i % 2 ? 1.2 : 0, i * 0.12, 0.6);
      seatGroup.add(link);
    }
  }
}

export function rebuildTorsoAndSeat(spec) {
  torsoParts.forEach(({ m }) => {
    pelvisGroup.remove(m);
    if (m.geometry) m.geometry.dispose();
  });
  torsoParts.length = 0;
  clearDynamicGroup(seatGroup);
  torsoActivo.pose = '';

  const { innerTop, outerTop, pants } = state.avatar;
  if (INNER_TOPS[innerTop]) INNER_TOPS[innerTop](spec);
  if (OUTER_TOPS[outerTop]) OUTER_TOPS[outerTop](spec);
  buildSeat(spec, pants);
}
