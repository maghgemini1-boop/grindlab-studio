// Implantes 3D
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { charMat, darkLensMat, hardwareMetalMat } from './materiales.js';
import { lerpN } from '../util/matematica.js';
import { createSurface, ellipsoid, tubeFn } from '../util/superficies.js';
import { EYE_Y, NOSE_Y } from './rostro-lienzo.js';
import { faceSurface } from './rostro-forma.js';

/* IMPLANTES. Todo se apoya en faceSurface: la misma superficie del rostro, así calzan aunque cambie la cara. */
const implantMat = charMat(0x2b303c, 0.34, 0.72, { side: THREE.DoubleSide });
const implantDarkMat = charMat(0x0d0f15, 0.42, 0.55, { side: THREE.DoubleSide });
export const implantNeonMat = charMat(0x00e5ff, 0.30, 0.10, { emissive: 0x00e5ff, emissiveIntensity: 1.0, side: THREE.DoubleSide });
const faceAt = (t, y, spec, lift = 0) => {
  const p = faceSurface(t, THREE.MathUtils.clamp((y - 0.14) / spec.headRy, -0.995, 0.995), spec);
  const n = new THREE.Vector3(p.x / spec.headRx, (p.y - 0.14) / spec.headRy * 0.55, p.z / spec.headRz).normalize();
  return p.addScaledVector(n, lift);
};
export function buildImplants(spec, add) {
  const av = state.avatar, kind = av.implant, on = (...k) => kind === 'full' || k.includes(kind);
  if (kind === 'none') return;
  const covered = av.mask !== 'none', S = -1; // S: lado del rostro con más metal
  // Cable: curva suave por varios puntos
  const cable = (pts, r, mat, ribs = 0) => {
    const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    add(createSurface(8, 44, mat, tubeFn((v, o) => c.getPoint(v, o || new THREE.Vector3()), v => r * (1 + (ribs ? 0.16 * Math.sign(Math.sin(v * ribs)) : 0)), new THREE.Vector3(0.2, 1, 0.1)), true));
    return c;
  };
  // Placa atornillada: cuatro esquinas [ángulo, altura]; el borde baja hasta la piel
  const plate = (s, a, b, c, d, lift = 0.0030, mat = implantMat, screws = true) => {
    const at = (u, v, l) => { const x = lerpN(lerpN(a[0], b[0], u), lerpN(d[0], c[0], u), v), y = lerpN(lerpN(a[1], b[1], u), lerpN(d[1], c[1], u), v); return faceAt(s * x, y, spec, l); };
    add(createSurface(18, 12, mat, (u, v) => { const e = Math.min(u, 1 - u) * 9, f = Math.min(v, 1 - v) * 7; return at(u, v, lerpN(-0.0012, lift, Math.min(1, e, f))); }));
    if (screws) [[0.14, 0.2], [0.86, 0.2], [0.86, 0.8], [0.14, 0.8]].forEach(([u, v]) => { const p = at(u, v, lift + 0.0002); add(ellipsoid(hardwareMetalMat, 0.0016, 0.0016, 0.0016, p.x, p.y, p.z, 6)); });
    return at;
  };
  const neonLine = (s, pts, r = 0.0009, lift = 0.0034) => cable(pts.map(([t, y]) => faceAt(s * t, y, spec, lift)), r, implantNeonMat);
  // Disco orientado hacia afuera del rostro
  const disc = (p, dir, r, depth, mat, off = 0, sides = 24) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, depth, sides), mat);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.position.copy(p).addScaledVector(dir, off); add(m);
  };
  const ringAt = (p, dir, r, w, mat, off = 0) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 32), mat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); m.position.copy(p).addScaledVector(dir, off); add(m); };

  if (on('optic') && av.glasses === 'none') {
    // Ojo óptico: anillo atornillado al hueso, lente negra y pupila encendida
    const c = new THREE.Vector3(S * spec.eyeX, EYE_Y, faceSurface(S * 0.36, (EYE_Y - 0.14) / spec.headRy, spec).z + 0.0005), dir = new THREE.Vector3(S * 0.20, 0.02, 1).normalize();
    const R = spec.eyeW * 0.92;
    disc(c, dir, R * 1.18, 0.007, implantMat, -0.001, 28);
    ringAt(c, dir, R * 1.04, 0.0021, implantDarkMat, 0.0030); ringAt(c, dir, R * 0.80, 0.0012, hardwareMetalMat, 0.0036);
    disc(c, dir, R * 0.78, 0.005, darkLensMat, 0.0020);
    ringAt(c, dir, R * 0.50, 0.0009, implantNeonMat, 0.0048); disc(c, dir, R * 0.20, 0.001, implantNeonMat, 0.0050);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, q = c.clone().add(new THREE.Vector3(Math.cos(a) * R * 1.10, Math.sin(a) * R * 1.10, 0)).addScaledVector(dir, 0.0035); add(ellipsoid(hardwareMetalMat, 0.0013, 0.0013, 0.0013, q.x, q.y, q.z, 6)); }
    plate(S * 1, [0.66, 0.150], [1.16, 0.158], [1.16, 0.136], [0.66, 0.128]);
    neonLine(S, [[0.72, 0.139], [0.92, 0.143], [1.10, 0.147]]);
  }
  if (on('temple')) {
    // Puertos en la sien, con cables que entran por la nuca
    [-1, 1].forEach(s => {
      const p = faceAt(s * 1.22, 0.170, spec, 0), dir = new THREE.Vector3(p.x, 0.012, p.z * 0.6).normalize();
      disc(p, dir, 0.0105, 0.007, implantMat, 0.001); ringAt(p, dir, 0.0072, 0.0011, implantNeonMat, 0.0050); disc(p, dir, 0.0046, 0.004, implantDarkMat, 0.0045);
      [0, 1, 2].forEach(i => {
        const y = 0.162 - i * 0.013, X = spec.headRx + 0.011 + i * 0.002;
        cable([p.clone().addScaledVector(dir, 0.004).add(new THREE.Vector3(0, -i * 0.003, 0)), new THREE.Vector3(s * X, y, 0.002), new THREE.Vector3(s * X * 0.96, y - 0.030, -0.046), new THREE.Vector3(s * 0.034, 0.052 - i * 0.012, -spec.headRz * 0.92), new THREE.Vector3(s * 0.016, 0.005 - i * 0.010, -spec.cuello - 0.014)], i === 1 ? 0.0016 : 0.0025, i === 1 ? implantNeonMat : implantDarkMat, i === 1 ? 0 : 150);
      });
    });
    [0, 1, 2].forEach(i => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.0085, 0.012), implantMat); m.position.set(0, 0.030 - i * 0.013, -spec.cuello - 0.014); add(m); const l = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0016, 0.0130), implantNeonMat); l.position.copy(m.position); l.position.z -= 0.0002; add(l); });
  }
  if (on('jaw') && !covered) {
    // Mandíbula reforzada: placas a cada lado, bisagra y mentón. Con barba completa va por encima del pelo
    const sube = av.facialHair === 'beard' ? 0.007 : 0;
    [-1, 1].forEach(s => {
      if (kind === 'full' && s !== S) return;
      plate(s, [0.62, 0.064], [1.40, 0.088], [1.40, 0.062], [0.70, 0.038], 0.0036 + sube);
      plate(s, [1.20, 0.112], [1.52, 0.112], [1.52, 0.092], [1.26, 0.092], 0.0040 + sube, implantDarkMat, false);
      neonLine(s, [[0.74, 0.054], [1.00, 0.064], [1.34, 0.077]], 0.0010, 0.0044 + sube);
      const h = faceAt(s * 1.38, 0.101, spec, 0.003 + sube), d = new THREE.Vector3(h.x, 0, h.z * 0.5).normalize(); disc(h, d, 0.0068, 0.005, hardwareMetalMat, 0.001, 18); ringAt(h, d, 0.0044, 0.0008, implantNeonMat, 0.0038);
    });
    if (kind === 'jaw') { plate(1, [-0.30, 0.056], [0.30, 0.056], [0.26, 0.034], [-0.26, 0.034], 0.0036 + sube * 1.5); neonLine(1, [[-0.20, 0.0455], [0, 0.0445], [0.20, 0.0455]], 0.0010, 0.0044 + sube * 1.5); }
  }
  if (on('tubes') && !covered) {
    // Sondas: salen de la nariz, cruzan la mejilla y entran detrás de la oreja
    [-1, 1].forEach(s => {
      if (kind === 'full' && s === S) return;
      const start = new THREE.Vector3(s * 0.0042, NOSE_Y - 0.0065, faceAt(0, NOSE_Y - 0.004, spec, 0).z - 0.004);
      const path = [start, faceAt(s * 0.20, NOSE_Y - 0.012, spec, 0.0050), faceAt(s * 0.52, 0.097, spec, 0.0030), faceAt(s * 0.90, 0.110, spec, 0.0030), faceAt(s * 1.28, 0.128, spec, 0.0036), new THREE.Vector3(s * (spec.headRx + 0.006), 0.152, -0.014)];
      cable(path, 0.0017, implantNeonMat);
      const c = new THREE.CatmullRomCurve3(path, false, 'catmullrom', 0.5);
      [0.30, 0.52, 0.74].forEach(v => { const q = c.getPoint(v), g = c.getTangent(v), m = new THREE.Mesh(new THREE.CylinderGeometry(0.0033, 0.0033, 0.0052, 12), implantDarkMat); m.position.copy(q); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), g); add(m); });
    });
  }
  if (on('plates')) {
    // Placa craneal en la frente y rejillas en el pómulo
    if (kind === 'plates') plate(-S, [0.22, 0.196], [0.86, 0.190], [0.92, 0.170], [0.34, 0.174], 0.0030);
    const s = -S;
    [0, 1, 2].forEach(i => { const t = 0.70 + i * 0.115, y = 0.1235 + i * 0.003; if (kind === 'full') return; const a = faceAt(s * t, y, spec, 0.0014), b = faceAt(s * (t + 0.05), y - 0.013, spec, 0.0014); cable([a, a.clone().lerp(b, 0.5).addScaledVector(a.clone().setY(0).normalize(), 0.0006), b], 0.0019, implantNeonMat); });
    if (kind === 'plates') { plate(s, [0.62, 0.130], [1.12, 0.138], [1.16, 0.112], [0.70, 0.104], 0.0010, implantDarkMat); neonLine(s, [[0.42, 0.183], [0.62, 0.181], [0.80, 0.179]]); }
  }
}
