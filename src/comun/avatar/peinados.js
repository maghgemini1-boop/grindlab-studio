// Los 12 peinados
import * as THREE from 'three';
import { neonAccentMat } from './materiales.js';
import { ease, lerpN, wrapAngle } from '../util/matematica.js';
import { ellipsoid, tubeFn } from '../util/superficies.js';
import { hairGroup } from './esqueleto.js';
import { bordePelo, dir } from './pelo.js';
import { uvMecha } from './pelo-tela.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, LADOS = [-1, 1];
// Mecha suelta que enmarca la cara por delante de la oreja
const patilla = (k, s, fin = -0.45, ancho = 0.020) => k.mechon([k.H(s * 0.45, 0.78, 0.006), k.H(s * 0.80, 0.52, 0.013), k.H(s * 1.06, 0.05, 0.010), k.H(s * 1.02, fin, 0.010)], ancho, 0.010);
// Mecha larga que cae por delante del hombro
function cortina(k, s, t, x, fin, ancho) {
  const z = y => 0.074 + ease(0.02, -0.20, y) * (0.080 + k.spec.bustZ * 0.7), m = lerpN(0.03, fin, 0.5);
  k.mechon([k.H(s * t * 0.55, 0.86, 0.004), k.H(s * t * 0.92, 0.55, 0.018), k.H(s * t, 0.02, 0.017), V(s * x, 0.055, 0.060), V(s * (x + 0.006), m, z(m)), V(s * (x - 0.010), fin, z(fin))], ancho, ancho * 0.46, { nv: 15, brillo: 0.98 });
}
function corto(k, { nuca = true } = {}) {
  k.casco({ n: 11, lift: 0.011, punta: 0.04, valle: 0.30, degrade: 0.30 });
  if (k.tapado) { k.asoma(); return; }
  // Arriba: mechas que nacen en una raya baja y barren hacia el otro lado, cada una de ancho y largo distintos
  const barrida = (t0, n0, t1, n1, a, alto, brillo) => { const A = dir(t0, n0), B = dir(t1, n1), P = (q, l) => k.D(A.clone().lerp(B, q).normalize(), l); k.mechon([k.D(A, 0.004), P(0.34, alto), P(0.70, alto * 0.86), k.D(B, 0.008)], a, 0.022, { raiz: 0.80, brillo }); };
  barrida(-0.75, 0.80, -0.62, 0.30, 0.030, 0.015, 0);
  barrida(-0.95, 0.90, -0.12, 0.33, 0.044, 0.024, 0.98);
  barrida(-1.30, 0.95, 0.46, 0.24, 0.054, 0.031, 0);
  barrida(-2.20, 0.97, 0.98, 0.30, 0.048, 0.030, 0.86);
  // Corona y costados: puntas pegadas al cráneo que caen hacia atrás
  [[-1.9, 0.86, -1.65, 0.36, 0.040, 0], [2.6, 0.97, 1.62, 0.44, 0.046, 0], [3.0, 0.93, 2.45, 0.30, 0.046, 1.0], [-2.8, 0.93, -2.55, 0.28, 0.046, 0], [3.14, 0.86, 3.14, 0.18, 0.040, 0]].forEach(([a, b, c, d, w, br]) => barrida(a, b, c, d, w, Math.abs(c) < 2 ? 0.014 : 0.019, br));
  if (nuca) [[2.05, -0.20], [2.45, -0.42], [2.90, -0.56], [3.40, -0.54], [3.85, -0.44], [4.24, -0.22]].forEach(([t, fin]) => k.pegada(t, 0.40, t, fin - 0.13, 0.034, 0.013));
}
// Coleta: gajos gruesos que nacen juntos en T. eje = dirección del ancho; puntos = recorrido relativo a T
function cola(k, T, eje, puntos, ancho, gajos) {
  gajos.forEach(([dx, dz, largo, a]) => k.mechon([T.clone(), ...puntos.map(([x, y, z], i) => V(T.x + x + dx * (i + 1) / puntos.length, T.y + y * (i ? largo : 1), T.z + z + dz * (i + 1) / puntos.length))], ancho * a, ancho * a * 0.62, { raiz: 0.42, nv: 14, lado: eje }));
}

export const HAIR_STYLES = {
  long(k) {
    LADOS.forEach(s => k.raya(s, { n: 6, lift: 0.014 }));
    if (!k.hood) k.melena({ t0: 1.30, t1: PI * 2 - 1.30, n: 9, fin: t => -0.115 - 0.055 * Math.max(0, -Math.cos(t)), lift: 0.022, grosor: 0.028, pico: 0.030, cae: 0.092, abre: 0.004, desde: 0.62, suave: 0.40, nv: 16 });
    LADOS.forEach(s => { cortina(k, s, 1.12, 0.084, -0.150, 0.040); cortina(k, s, 1.34, 0.098, -0.105, 0.036); patilla(k, s, -0.30, 0.018); });
  },
  ponytail(k) {
    const polo = k.tapado ? dir(PI, -0.42) : dir(PI, 0.62), T = k.D(polo, k.tapado ? 0.016 : 0.020);
    k.casco({ polo, n: 14, lift: 0.010, valle: 0.34, punta: 0 });
    if (k.hood) { LADOS.forEach(s => patilla(k, s, s > 0 ? -0.52 : -0.38, 0.020)); return; } // la coleta queda adentro de la capucha
    k.lazo(T, 0.0155, k.tapado ? [0.25, 0, 0] : [0.9, 0, 0]);
    const sube = k.tapado ? [[0, -0.010, -0.030], [0, -0.080, -0.050], [0, -0.190, -0.052]] : [[0, 0.036, -0.038], [0, 0.000, -0.086], [0, -0.130, -0.096], [0, -0.270, -0.060]];
    cola(k, T, V(1, 0, 0), sube, 0.062, [[0, 0, 1, 1], [0.030, 0.012, 0.88, 0.8], [-0.030, 0.012, 0.94, 0.8], [0.012, -0.018, 0.80, 0.8], [-0.012, 0.030, 0.72, 0.7]]);
    if (!k.tapado) LADOS.forEach(s => patilla(k, s, s > 0 ? -0.52 : -0.38, 0.018));
  },
  bob(k) {
    k.casco({ n: 10, lift: 0.014, punta: 0.02, valle: 0.35 });
    if (k.hood) LADOS.forEach(s => patilla(k, s, -0.78, 0.036)); // la capucha se lleva la melena: quedan dos mechas
    else k.melena({ t0: 0.92, t1: PI * 2 - 0.92, n: 10, fin: t => 0.046 + 0.016 * Math.max(0, -Math.cos(t)), lift: 0.023, grosor: 0.028, pico: 0.010, abre: 0.012, desde: 0.80, suave: 0.62, nv: 14 });
    k.flequillo(4, 0.74, 0.24, { ancho: 0.050, barre: 0.05, punta: 0.80 }); // chasquilla recta
  },
  undercut(k) {
    k.rapado();
    if (k.tapado) { k.asoma(); return; }
    // Largo de arriba peinado hacia atrás, con volumen, y una mecha que se escapa a la frente
    k.tapa({ n: 6 });
    k.mechon([k.H(-0.30, 0.66, 0.012), k.H(0.05, 0.74, 0.046), k.H(0.46, 0.58, 0.040), k.H(0.66, 0.22, 0.016)], 0.036, 0.018, { raiz: 0.8 });
    k.mechon([k.H(-0.05, 0.66, 0.012), k.H(0.36, 0.72, 0.044), k.H(0.72, 0.56, 0.034), k.H(0.92, 0.30, 0.014)], 0.030, 0.016, { raiz: 0.8 });
  },
  bun(k) {
    const polo = k.tapado ? dir(PI, -0.40) : dir(PI, 0.88), R = k.tapado ? 0.026 : 0.040, T = k.D(polo, 0.010), n = k.D(polo, 0.010 + R * 0.92), eje = n.clone().sub(T).normalize();
    k.casco({ polo, n: 14, lift: 0.010, valle: 0.34, punta: 0 });
    if (k.hood) { LADOS.forEach(s => patilla(k, s, s > 0 ? -0.60 : -0.42, 0.020)); return; }
    // Moño: una bola con gajos en espiral
    const a = new THREE.Vector3().crossVectors(eje, V(1, 0, 0)).normalize(), b = new THREE.Vector3().crossVectors(eje, a), G = 6;
    k.masa(G * 7, 12, (u, v) => {
      const f = lerpN(-1.35, PI / 2, v), th = (u + v * 0.22) * PI * 2, g = u * G, x = Math.abs(2 * (g - Math.floor(g)) - 1), r = R * (1 - 0.13 * Math.pow(x, 3) * Math.cos(f)), c = Math.cos(f) * r;
      return [n.clone().addScaledVector(eje, Math.sin(f) * r * 0.86).addScaledVector(a, Math.cos(th) * c).addScaledVector(b, Math.sin(th) * c), ...uvMecha(x * Math.min(1, Math.cos(f) * 2), 0.15 + v * 0.8)];
    });
    if (!k.tapado) k.lazo(T.clone().addScaledVector(eje, 0.004), R * 0.74, [Math.atan2(-eje.y, -eje.z) , 0, 0]);
    LADOS.forEach(s => patilla(k, s, s > 0 ? -0.60 : -0.42, 0.017));
  },
  twintails(k) {
    LADOS.forEach(s => {
      const polo = k.tapado ? dir(s * 1.95, -0.30) : dir(s * 1.92, 0.42), T = k.D(polo, 0.018), alto = PI - Math.asin(bordePelo(PI)), bajo = Math.asin(bordePelo(0));
      // Cada mitad se peina hacia su coleta: borde por la línea del pelo y vuelta por la partidura
      const borde = u => { if (u < 0.62) { const t = u / 0.62 * PI; return [s * t, bordePelo(t)]; } const f = lerpN(alto, bajo, (u - 0.62) / 0.38); return [Math.cos(f) > 0 ? s * 0.001 : s * PI, Math.sin(f)]; };
      k.casco({ borde: u => borde(Math.min(0.99999, u)), polo, n: 13, lift: 0.011, valle: 0.34, punta: 0, fase: 0 });
      if (k.hood) { cortina(k, s, 1.20, 0.090, -0.150, 0.044); cortina(k, s, 1.36, 0.098, -0.110, 0.034); return; } // bajo la capucha salen por delante
      k.lazo(T, 0.0145, [0, s * 1.2, 0]);
      const caida = k.tapado ? [[s * 0.012, -0.020, 0.000], [s * 0.018, -0.110, 0.055], [s * 0.004, -0.210, 0.090]] : [[s * 0.040, 0.026, -0.006], [s * 0.074, -0.040, -0.010], [s * 0.070, -0.170, 0.004], [s * 0.040, -0.290, 0.030]];
      cola(k, T, V(0, 0, s), caida, 0.054, [[0, 0, 1, 1], [s * 0.014, 0.026, 0.86, 0.8], [s * 0.010, -0.026, 0.90, 0.8], [s * -0.020, 0.004, 0.76, 0.7]]);
    });
    k.flequillo(4, 0.72, 0.27, { ancho: 0.040, barre: 0.24, lift: 0.018 });
  },
  short(k) { corto(k); },
  buzz(k) { k.rapado(0.0034); },
  mohawk(k) {
    if (k.tapado) { corto(k); return; }
    k.rapado();
    // Cresta: aletas anchas que se montan una sobre otra
    const N = 9;
    for (let i = 0; i < N; i++) {
      const q = i / (N - 1), a = lerpN(-0.74, 2.25, q), l = 0.028 + 0.080 * Math.sin(lerpN(0.62, 2.72, q));
      const d = V(0, Math.cos(a), -Math.sin(a)), base = V(0, 0.14 + Math.cos(a) * k.spec.headRy * 0.94, -Math.sin(a) * k.spec.headRz * 0.94), atras = V(0, Math.sin(-a), -Math.cos(a));
      k.mechon([base, base.clone().addScaledVector(d, l * 0.45), base.clone().addScaledVector(d, l * 0.85).addScaledVector(atras, l * 0.12), base.clone().addScaledVector(d, l * 1.22).addScaledVector(atras, l * 0.42)], 0.078, 0.066, { fuera: V(1, 0, 0), raiz: 0.95, punta: 0.05 });
    }
  },
  afro(k) {
    // Nube de rizos: una bola que nace en la línea del pelo, cubierta de bultos redondos
    const C = V(0, 0.166, -0.020), g = V(0, 0, 0);
    const rizo = (c, r, luz) => {
      const m = k.masa(10, 7, (u, v) => {
        const a = u * PI * 2, f = lerpN(-PI / 2, PI / 2, v), y = Math.sin(f);
        return [V(c.x + Math.sin(a) * Math.cos(f) * r, c.y + y * r * 0.94, c.z + Math.cos(a) * Math.cos(f) * r), ...uvMecha(0.12, 0.42 + (luz ? 0.30 : 0.22) * y)];
      }), P = m.geometry.attributes.position, N = m.geometry.attributes.normal;
      // La luz ve sobre todo la bola completa: así cada rizo no se parte en gajos
      for (let i = 0; i < N.count; i++) { g.fromBufferAttribute(P, i).sub(C).normalize().multiplyScalar(1.4); g.set(g.x + N.getX(i), g.y + N.getY(i), g.z + N.getZ(i)).normalize(); N.setXYZ(i, g.x, g.y, g.z); }
    };
    if (k.hat && !k.hood) { // con gorro: base lisa y rizos en hileras por debajo del borde
      k.casco({ n: 8, lift: 0.006, valle: 0, punta: 0 });
      for (let i = 0; i < 19; i++) { const t = lerpN(0.98, PI * 2 - 0.98, i / 18), top = k.gorro(t) - 0.17, low = bordePelo(t) + 0.04, n = Math.max(1, Math.round((top - low) / 0.24) + 1); for (let j = 0; j < n; j++) rizo(k.H(t + (j % 2) * 0.12, n > 1 ? lerpN(top, low, j / (n - 1)) : Math.min(top, low + 0.05), 0.011), 0.021 + k.rnd() * 0.007 - (n === 1 ? 0.006 : 0), false); }
      return;
    }
    const R = k.tapado ? 0.112 : 0.128, d = V(0, 0, 0);
    const linea = t => { const a = Math.abs(wrapAngle(t)); return Math.asin(a < 1.05 ? bordePelo(t) : lerpN(bordePelo(1.05), -0.56, ease(1.0, 2.2, a))); };
    const falda = t => { const c = Math.cos(t); return c > 0 ? lerpN(-0.34, 0.66, Math.pow(c, 0.75)) : lerpN(-0.34, -0.60, -c); }; // hasta dónde baja la bola
    k.masa(44, 18, (u, v) => {
      const t = u * PI * 2, lleno = Math.pow(ease(-0.01, 0.24, v), 0.7), low = linea(t), q = lerpN(lerpN(low, PI / 2, v), lerpN(falda(t), PI / 2, Math.max(0, (v - 0.08) / 0.92)), lleno);
      d.set(Math.sin(t) * Math.cos(q), Math.sin(q), Math.cos(t) * Math.cos(q));
      return [k.H(t, Math.sin(lerpN(low, PI / 2, v)), 0.002).lerp(d.clone().multiplyScalar(R * 0.94).add(C), lleno), ...uvMecha(0.15, 0.22)];
    });
    const M = k.tapado ? 44 : 74;
    for (let i = 0; i < M; i++) {
      const y = 1 - (i + 0.5) / M * 1.72, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, t = wrapAngle(a);
      if (Math.asin(y) < falda(t) + 0.10) continue;
      rizo(V(Math.sin(a) * q, y, Math.cos(a) * q).multiplyScalar(R * (0.80 + 0.06 * k.rnd())).add(C), 0.034 + k.rnd() * 0.012, i % 5 === 1);
    }
    // Rizos chicos que rematan la línea del pelo
    for (let i = 0; i < 12; i++) { const t = lerpN(-1.42, 1.42, i / 11) + (k.rnd() - 0.5) * 0.10, s = Math.sin(linea(t)); rizo(k.H(t, Math.min(0.9, s + 0.13 + 0.10 * k.rnd()), 0.004 + k.rnd() * 0.008), 0.017 + k.rnd() * 0.012, false); }
  },
  braids(k) {
    k.casco({ polo: dir(PI, 0.30), n: 13, lift: 0.009, valle: 0.75, punta: 0, div: 8 });
    const trenza = (pts, r) => {
      const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), G = 26;
      const fn = tubeFn((v, o) => c.getPoint(v, o || V(0, 0, 0)), (v, a) => r * (0.74 + 0.34 * Math.abs(Math.sin(v * G + (Math.cos(a) > 0 ? 0 : PI / 2)))) * (v > 0.95 ? 0.65 : 1), V(1, 0, 0.2));
      k.masa(6, 34, (u, v) => { const s = Math.abs(Math.sin(v * G + (Math.cos(u * PI * 2) > 0 ? 0 : PI / 2))); return [fn(u, v).clone(), ...uvMecha(0.15, 0.04 + 0.46 * ease(0.15, 0.55, s))]; });
      const e = c.getPoint(0.92); hairGroup.add(ellipsoid(neonAccentMat, r * 1.25, r * 1.5, r * 1.25, e.x, e.y, e.z, 8));
    };
    LADOS.forEach(s => (k.hood ? [0, 1] : [0, 1, 2, 3, 4, 5]).forEach(i => { // con capucha solo salen las de adelante
      const frente = i < 2, t = s * [1.02, 1.30, 1.95, 2.30, 2.65, 2.98][i], x = [0.082, 0.098, 0.100, 0.076, 0.046, 0.015][i], fin = -0.125 - k.rnd() * 0.07, g = frente ? 1 : -1;
      const z = y => g * (0.082 + ease(0, 0.2, -y) * (0.085 + (frente ? k.spec.bustZ * 0.7 : 0)));
      trenza([k.H(t * 0.9, 0.72, 0.004), k.H(t, 0.40, 0.013), k.H(t, 0.0, 0.015), V(s * x, 0.035, g * 0.080), V(s * x, fin * 0.5, z(fin * 0.5)), V(s * (x - 0.004), fin, z(fin))], 0.0118);
    }));
  },
  mullet(k) {
    corto(k, { nuca: false });
    if (!k.hood) k.melena({ t0: 1.86, t1: PI * 2 - 1.86, n: 6, fin: t => -0.030 - 0.030 * Math.max(0, -Math.cos(t)), lift: 0.022, grosor: 0.026, pico: 0.028, cae: 0.085, abre: 0.008, desde: 0.30 });
  }
};
