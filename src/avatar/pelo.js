// Peinados
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { hairMat, neonAccentMat } from './materiales.js';
import { bell, ease, lerpN, smoothAt, wrapAngle } from '../util/matematica.js';
import { createSurface, ellipsoid, tubeFn } from '../util/superficies.js';
import { hairGroup } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';

/* PEINADOS. Un mechón (lock) es una hoja con volumen que sigue una curva y termina en punta.
   H(t, ny, lift) = punto sobre la cabeza: t gira alrededor (0 = frente), ny va de -1 (mentón) a 1 (coronilla),
   lift = separación del cuero. rnd() es un azar fijo: el peinado sale siempre igual. */
const HAIRLINE = [[0, 0.60], [0.30, 0.645], [0.55, 0.62], [0.85, 0.47], [1.08, 0.26], [1.25, -0.04], [1.42, -0.10], [1.52, 0.10], [1.78, 0.02], [1.98, -0.42], [2.4, -0.62], [3.15, -0.68]];
const SHORT_HATS = { beanie: [0.40, -0.12], cap: [0.42, 0.10], capback: [0.42, 0.10], helmet: [0.36, -0.10] };
export const hatLine = (hat, t) => { const k = SHORT_HATS[hat]; return k ? lerpN(k[1], k[0], ease(-0.5, 0.9, Math.cos(t))) : 2; };

export function createHairKit(spec) {
  const hat = state.avatar.headwear, hood = isHoodOn();
  const strands = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const H = (t, ny, lift = 0) => {
    const p = evalHeadPoint(t, ny, 1, spec);
    const n = new THREE.Vector3(p.x, (p.y - 0.14) * 0.72, p.z).normalize();
    return p.addScaledVector(n, lift);
  };
  // Bajo un gorro o la capucha el pelo se aplasta para no atravesarlos
  const press = p => {
    const ex = p.x / spec.headRx, ey = (p.y - 0.14) / spec.headRy, ez = p.z / spec.headRz, r = Math.hypot(ex, ey, ez);
    let max = Infinity;
    if (SHORT_HATS[hat] && ey > hatLine(hat, Math.atan2(p.x, p.z)) * 0.95) max = 1.05;
    else if (hood && p.y > 0.0) max = p.y > 0.12 ? 1.26 : 1.55;
    if (r > max) { p.x *= max / r; p.z *= max / r; p.y = 0.14 + (p.y - 0.14) * max / r; }
    return p;
  };
  const lock = (pts, width, thick = width * 0.42, tip = 0.04) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    const NV = 14, frames = [], tan = new THREE.Vector3();
    for (let j = 0; j <= NV; j++) {
      const v = j / NV, c = curve.getPoint(v); curve.getTangent(v, tan);
      const out = new THREE.Vector3(c.x, Math.max(0, c.y - 0.15), c.z).normalize();
      const side = new THREE.Vector3().crossVectors(tan, out).normalize();
      out.crossVectors(side, tan).normalize();
      const w = v < 0.32 ? lerpN(0.55, 1, v / 0.32) : lerpN(1, tip, Math.pow((v - 0.32) / 0.68, 2.1));
      frames.push({ c, side, out, w });
    }
    strands.push(createSurface(6, NV, hairMat, (u, v) => {
      const f = frames[Math.round(v * NV)], a = u * Math.PI * 2, q = Math.sin(a);
      return press(f.c.clone().addScaledVector(f.side, Math.cos(a) * width * 0.5 * f.w).addScaledVector(f.out, q * thick * 0.5 * f.w * (q < 0 ? 0.4 : 1)));
    }, true));
  };
  // Cuero cabelludo: nace a ras de piel en la línea del pelo y toma volumen
  const cap = (grow = 1.05, low = t => smoothAt(HAIRLINE, Math.abs(wrapAngle(t)))) => {
    hairGroup.add(createSurface(72, 22, hairMat, (u, v) => {
      const t = u * Math.PI * 2;
      return press(evalHeadPoint(t, lerpN(low(t), 1, v), lerpN(1.003, grow, ease(0, 0.16, v)), spec));
    }, true));
  };
  const tie = (x, y, z, r, rot) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.34, 8, 18), neonAccentMat); m.position.set(x, y, z); m.rotation.set(...rot); hairGroup.add(m); };
  // Todo el pelo peinado hacia un punto (coletas y moños)
  const sweepTo = (target, n, from = 0, to = Math.PI * 2) => {
    for (let i = 0; i < n; i++) {
      const t = lerpN(from, to, (i + 0.5) / n), low = smoothAt(HAIRLINE, Math.abs(wrapAngle(t)));
      const a = H(t, Math.min(0.97, Math.max(low + 0.02, 0.14 * bell(Math.abs(wrapAngle(t)), 1.45, 0.25))), 0.001), b = H(t, Math.min(0.97, low + 0.22), 0.010);
      const m = b.clone().lerp(target, 0.52), e = Math.hypot(m.x / spec.headRx, (m.y - 0.14) / spec.headRy, m.z / spec.headRz);
      if (e < 1.14) { const k = 1.14 / e; m.set(m.x * k, 0.14 + (m.y - 0.14) * k, m.z * k); }
      lock([a, b, m, target.clone()], 0.034, 0.013, 0.35);
    }
  };
  // Flequillo: mechones desde arriba hacia la frente
  const bangs = (n, half, bottom, slant = 0) => {
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0 : i / (n - 1) * 2 - 1, t = k * half, end = bottom + slant * k + (rnd() - 0.5) * 0.10 + Math.pow(Math.abs(k), 2) * -0.16;
      lock([H(t * 0.5, 0.97, 0.004), H(t * 0.85, 0.80, 0.020), H(t, 0.52, 0.019), H(t + slant * 0.16 + (rnd() - 0.5) * 0.05, end, 0.010)], 0.021 + rnd() * 0.007, 0.010);
    }
  };
  // Mechón que cae libre: por delante del hombro o por la espalda
  const fall = (t, x, front, end, width) => {
    const s = Math.sign(Math.sin(t)) || 1, zAt = y => (front ? 1 : -1) * (0.075 + ease(0.02, -0.20, 0.02 - 0.20 - y) * (0.085 + (front ? spec.bustZ * 0.7 : 0)));
    const mid = lerpN(0.03, end, 0.45);
    lock([H(t > 1.4 && t < 4.9 ? Math.PI : 0, front ? 0.86 : 0.93, 0.002), H(s * Math.abs(wrapAngle(t)) * 0.8, 0.74, 0.016), H(t, 0.18, 0.021), new THREE.Vector3(s * x * 0.98, 0.045, front ? 0.070 : -0.088), new THREE.Vector3(s * x, mid, zAt(mid)), new THREE.Vector3(s * (x - 0.006), end, zAt(end))], width, width * 0.40);
  };
  return { rnd, H, lock, cap, tie, sweepTo, bangs, fall, press, strands, hat: Boolean(SHORT_HATS[hat]), hood, spec };
}
export const HAIR_STYLES = {
  long(k) {
    k.cap(1.05);
    [-1, 1].forEach(s => {
      for (let i = 0; i < 9; i++) k.fall(s * lerpN(0.92, 1.34, i / 8), 0.074 + i * 0.0035 + k.rnd() * 0.006, true, -0.10 - k.rnd() * 0.12 - (i % 3) * 0.02, 0.022 + k.rnd() * 0.008);
      for (let i = 0; i < 9; i++) k.fall(s * lerpN(1.45, 3.10, i / 8), lerpN(0.098, 0.008, i / 8), false, -0.12 - k.rnd() * 0.10, 0.034);
      k.lock([k.H(s * 0.12, 0.82, 0.004), k.H(s * 0.52, 0.66, 0.017), k.H(s * 0.88, 0.18, 0.016), k.H(s * 0.98, -0.36, 0.012), k.H(s * 0.90, -0.70, 0.016)], 0.012);
    });
  },
  ponytail(k) {
    const T = k.hat || k.hood ? new THREE.Vector3(0, 0.075, -0.108) : new THREE.Vector3(0, 0.236, -0.104);
    k.cap(1.035); k.sweepTo(T, 30);
    k.tie(T.x, T.y, T.z - 0.004, 0.017, k.hat || k.hood ? [0.25, 0, 0] : [0.55, 0, 0]);
    const up = k.hat || k.hood ? 0 : 0.030;
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2, r = 0.012 + k.rnd() * 0.016, x = Math.cos(a) * r, z = Math.sin(a) * r;
      k.lock([T.clone(), new THREE.Vector3(x * 0.9, T.y + up, T.z - 0.040 + z * 0.6), new THREE.Vector3(x * 1.7, T.y - 0.10, T.z - 0.078 + z), new THREE.Vector3(x * 1.5, T.y - 0.22, T.z - 0.070 + z), new THREE.Vector3(x * 0.8, T.y - 0.29 - k.rnd() * 0.07, T.z - 0.050 + z)], 0.024, 0.014);
    }
    [-1, 1].forEach(s => [0, 1].forEach(i => k.lock([k.H(s * 0.35, 0.80, 0.004), k.H(s * 0.62, 0.60, 0.016), k.H(s * (0.86 + i * 0.10), 0.10, 0.014), k.H(s * (0.92 + i * 0.08), -0.42 + i * 0.2, 0.010)], 0.012)));
  },
  bob(k) {
    k.cap(1.05);
    for (let i = 0; i < 46; i++) {
      const t = lerpN(0.80, Math.PI * 2 - 0.80, i / 45), back = Math.max(0, -Math.cos(t)), end = lerpN(-0.80, -0.62, back) + k.rnd() * 0.08, l = i % 2 ? 0.020 : 0.027;
      k.lock([k.H(t, 0.97, 0.003), k.H(t, 0.70, l * 0.9), k.H(t, 0.10, l * 1.1), k.H(t, -0.42, l * 1.15), k.H(t - Math.sin(t) * 0.10, end, 0.010)], 0.030, 0.012, 0.25);
    }
    k.bangs(10, 0.78, 0.27, 0.05);
  },
  undercut(k) {
    k.cap(1.024);
    // Largo de arriba peinado hacia atrás, con volumen
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
      const c = i / 8 * 2 - 1, x = c * 0.056, l = 0.030 - row * 0.004 - Math.abs(c) * 0.012 + k.rnd() * 0.008;
      const at = (z, lift) => { const e = Math.sqrt(Math.max(0.05, 1 - Math.pow(x / k.spec.headRx, 2) - Math.pow(z / k.spec.headRz, 2))); return new THREE.Vector3(x * (1 + lift * 3), 0.14 + k.spec.headRy * e + lift, z); };
      const z0 = 0.062 - row * 0.040 - Math.abs(c) * 0.012;
      k.lock([at(z0, 0.001), at(z0 - 0.004, l), at(z0 - 0.050, l * 1.15), at(Math.max(-0.088, z0 - 0.120), 0.010 + k.rnd() * 0.006)], 0.022 + k.rnd() * 0.006, 0.014);
    }
  },
  bun(k) {
    const low = k.hat || k.hood, B = low ? new THREE.Vector3(0, 0.085, -0.122) : new THREE.Vector3(0, 0.268, -0.062);
    k.cap(1.035); k.sweepTo(B, 30);
    const R = low ? 0.026 : 0.038;
    hairGroup.add(ellipsoid(hairMat, R, R * 0.86, R, B.x, B.y + (low ? 0 : 0.012), B.z, 16));
    for (let i = 0; i < 7; i++) {
      const pts = []; for (let j = 0; j <= 6; j++) { const a = i * 0.9 + j * 0.62, e = lerpN(-0.7, 0.8, j / 6); pts.push(new THREE.Vector3(B.x + Math.cos(a) * R * 1.02 * Math.cos(e), B.y + (low ? 0 : 0.012) + Math.sin(e) * R * 0.92, B.z + Math.sin(a) * R * 1.02 * Math.cos(e))); }
      k.lock(pts, 0.018, 0.012, 0.3);
    }
    if (!low) k.tie(B.x, B.y - 0.012, B.z, R * 0.86, [Math.PI / 2 - 0.35, 0, 0]);
    [-1, 1].forEach(s => [0, 1].forEach(i => k.lock([k.H(s * 0.30, 0.80, 0.004), k.H(s * 0.60, 0.62, 0.016), k.H(s * (0.88 + i * 0.12), 0.05, 0.015), k.H(s * (0.94 + i * 0.1), -0.62 + i * 0.25, 0.012)], 0.012)));
  },
  twintails(k) {
    k.cap(1.035);
    [-1, 1].forEach(s => {
      const low = k.hat || k.hood, T = low ? new THREE.Vector3(s * 0.086, 0.085, -0.045) : new THREE.Vector3(s * 0.094, 0.196, -0.040);
      k.sweepTo(T, 15, s > 0 ? 0.05 : Math.PI, s > 0 ? Math.PI : Math.PI * 2 - 0.05);
      k.tie(T.x + s * 0.004, T.y, T.z, 0.014, [0, s * 1.2, 0]);
      for (let i = 0; i < 13; i++) {
        const a = i / 13 * Math.PI * 2, r = 0.012 + k.rnd() * 0.012, dx = Math.cos(a) * r, dz = Math.sin(a) * r, out = low ? 0.018 : 0.050;
        k.lock([T.clone(), new THREE.Vector3(T.x + s * out + dx, T.y + (low ? -0.03 : 0.018), T.z + dz), new THREE.Vector3(T.x + s * out * 1.25 + dx * 1.4, T.y - 0.12, T.z + (low ? 0.10 : 0) + dz), new THREE.Vector3(T.x + s * out * 0.9 + dx, T.y - 0.24 - k.rnd() * 0.06, T.z + (low ? 0.15 : 0.005) + dz)], 0.022, 0.013);
      }
    });
    k.bangs(11, 0.80, 0.26);
  },
  short(k) {
    k.cap(1.045);
    [[0.95, 0.60, 14, 0.028], [0.80, 0.36, 24, 0.024], [0.52, -0.02, 30, 0.017]].forEach(([a, b, n, l], row) => {
      for (let i = 0; i < n; i++) {
        const t = (i + row * 0.5) / n * Math.PI * 2, f = Math.max(0, Math.cos(t)), side = Math.abs(Math.sin(t)); if (row === 2 && f > 0.35) continue;
        const j = (k.rnd() - 0.5) * 0.34, end = Math.max(b - k.rnd() * 0.10, smoothAt(HAIRLINE, Math.abs(wrapAngle(t))) - 0.14 - f * 0.06);
        k.lock([k.H(t, a, 0.002), k.H(t + j * 0.4, lerpN(a, b, 0.45), l * (1 - side * 0.25)), k.H(t + j * 0.8, lerpN(b, end, 0.6), l * 0.80), k.H(t + j, end, l * 0.45 + k.rnd() * 0.006)], 0.034 + k.rnd() * 0.010, 0.012);
      }
    });
  },
  buzz(k) { k.cap(1.026); },
  mohawk(k) {
    if (k.hat || k.hood) { HAIR_STYLES.short(k); return; }
    k.cap(1.024);
    for (let i = 0; i < 20; i++) for (let c = -1; c <= 1; c++) {
      const q = i / 19, a = lerpN(-0.70, 2.30, q), len = 0.030 + 0.060 * Math.sin(lerpN(0.45, 2.7, q)) + k.rnd() * 0.012; // a: ángulo desde la coronilla
      const dir = new THREE.Vector3(c * 0.10, Math.cos(a), -Math.sin(a)), base = new THREE.Vector3(c * 0.013, 0.14 + Math.cos(a) * k.spec.headRy, -Math.sin(a) * k.spec.headRz);
      k.lock([base, base.clone().addScaledVector(dir, len * 0.5), base.clone().addScaledVector(dir, len).add(new THREE.Vector3(0, 0, -len * 0.28))], 0.026, 0.020);
    }
  },
  afro(k) {
    // Esfera de rizos: nace en la línea del pelo y se abre hasta una bola con relieve
    const C = new THREE.Vector3(0, 0.172, -0.016), R = 0.150;
    const bump = (t, f) => Math.sin(t * 13 + f * 4) * Math.sin(f * 15 + t) * 0.030 + Math.sin(t * 29 + 2) * Math.sin(f * 33 + t * 2) * 0.018;
    const ball = createSurface(96, 48, hairMat, (u, v) => {
      const t = u * Math.PI * 2, low = smoothAt(HAIRLINE, Math.abs(wrapAngle(t))), f = lerpN(Math.asin(low), Math.PI / 2, v), full = Math.pow(ease(-0.04, 0.26, v), 0.6);
      const q = lerpN(f, lerpN(Math.min(Math.asin(low), 0.55) - 0.12, Math.PI / 2, v), full), r = R * (1 + bump(t, q)), c = Math.cos(q);
      const p = evalHeadPoint(t, Math.sin(f), 1.003, k.spec);
      return k.press(p.lerp(new THREE.Vector3(C.x + Math.sin(t) * c * r, C.y + Math.sin(q) * r * 0.96, C.z + Math.cos(t) * c * r), full));
    }, true);
    const uv = ball.geometry.attributes.uv; // rizos chicos: la textura se repite
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 2);
    hairGroup.add(ball);
  },
  braids(k) {
    k.cap(1.022);
    const braid = (pts, r) => {
      const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), fn = tubeFn((v, out) => c.getPoint(v, out || new THREE.Vector3()), (v, a) => r * (0.78 + 0.30 * Math.abs(Math.sin(v * 38 + (Math.cos(a) > 0 ? 0 : Math.PI / 2)))) * (v > 0.96 ? 0.7 : 1), new THREE.Vector3(1, 0, 0.2));
      k.strands.push(createSurface(7, 40, hairMat, (u, v) => k.press(fn(u, v).clone()), true));
      const e = c.getPoint(0.93); hairGroup.add(ellipsoid(neonAccentMat, r * 1.15, r * 1.3, r * 1.15, e.x, e.y, e.z, 7));
    };
    [-1, 1].forEach(s => {
      for (let i = 0; i < 13; i++) {
        const q = i / 12, front = i < 5, t = s * lerpN(0.98, 3.05, q), x = front ? 0.080 + i * 0.006 : lerpN(0.105, 0.010, (i - 5) / 7), end = -0.13 - k.rnd() * 0.09, sg = front ? 1 : -1;
        const z = y => sg * (0.080 + ease(0, 0.2, -y) * (0.085 + (front ? k.spec.bustZ * 0.7 : 0)));
        braid([k.H(s * lerpN(0.3, 2.9, q), 0.93, 0.003), k.H(t, 0.58, 0.011), k.H(t, 0.05, 0.013), new THREE.Vector3(s * x, 0.03, sg * 0.082), new THREE.Vector3(s * x, end * 0.5, z(end * 0.5)), new THREE.Vector3(s * (x - 0.004), end, z(end))], 0.0082);
      }
    });
  },
  mullet(k) {
    HAIR_STYLES.short(k);
    [-1, 1].forEach(s => { for (let i = 0; i < 9; i++) { const t = s * lerpN(1.72, 3.08, i / 8), x = lerpN(0.092, 0.008, i / 8), end = -0.05 - k.rnd() * 0.07; k.lock([k.H(t, 0.70, 0.004), k.H(t, 0.15, 0.022), k.H(t, -0.38, 0.018), new THREE.Vector3(s * x, 0.02, -0.100), new THREE.Vector3(s * (x + 0.012), end, -0.142 - k.rnd() * 0.012)], 0.032, 0.014); } });
  }
};
export const HAIR_FABRIC = { buzz: 'buzz', undercut: 'hair', afro: 'curls', braids: 'braid' };

export const isHoodOn = () => ['parka', 'hoodie'].includes(state.avatar.outerTop) && state.avatar.hoodUp;
