// Cadera del pantalón: asiento, pretina y detalles. De su superficie nacen las piernas (ver extremidades.js).
import * as THREE from 'three';
import { darkAccentMat, hardwareMetalMat, seatMat, sockMat } from './materiales.js';
import { contornear } from './cel.js';
import { ease, lerpN } from '../util/matematica.js';
import { bezier, createSurface, tubeFn } from '../util/superficies.js';
import { seatGroup } from './esqueleto.js';
import { caderaEn, FONDO, FRONT } from './corte.js';
import { contorno, torsoActivo } from './torso.js';

export const DENIM_PANTS = ['jeans', 'jorts'];
const PRETINA = [0.070, 0.112];
const _c = [0, 0, 0];

export function armarCadera(spec, pants, cubierta) {
  const punto = (t, h, grow = 0, out) => {
    const [rx, rf, rb] = caderaEn(spec, h, t, _c);
    return contorno(t, h, rx + grow, rf + grow, rb + grow, out);
  };
  /* Ingle: la curva de la cadera donde nace cada pierna. vuelta: 0 costado, PI/2 adelante, PI entrepierna.
     Va alta por fuera, cruza en diagonal y termina en el tiro. */
  let tope;
  const E = 2.4, medir = () => { [tope] = caderaEn(spec, 0.02, Math.PI / 2, [0, 0, 0]); };
  medir();
  torsoActivo.alMedir.push(medir);
  // Mayor que 1 afuera de la cadera, menor adentro: de aquí sale la normal
  const campo = (x, h, z) => { const [rx, rf, rb] = caderaEn(spec, h, z > 0 ? 0.55 : 2.6, _c); return Math.pow(Math.abs(x) / rx, E) + Math.pow(Math.abs(z) / (z > 0 ? rf : rb), E); };
  const ingle = {
    punto(lado, vuelta, out) {
      const c = Math.cos(vuelta), s = Math.sin(vuelta), h = -0.048 + 0.076 * c + 0.024 * s;
      const [rx, rf, rb] = caderaEn(spec, h, s > 0 ? 0.55 : 2.6, _c), x = Math.min(tope * (0.50 + 0.52 * c), rx);
      return out.set(lado * x, h, Math.sign(s) * (s > 0 ? rf : rb) * Math.pow(1 - Math.pow(Math.abs(x) / rx, E), 1 / E) * Math.min(1, Math.abs(s) * 3));
    },
    normal(lado, vuelta, out) {
      const { x, y, z } = ingle.punto(lado, vuelta, out), d = 0.004;
      return out.set(campo(x + d, y, z) - campo(x - d, y, z), campo(x, y + d, z) - campo(x, y - d, z), campo(x, y, z + d) - campo(x, y, z - d)).normalize();
    }
  };
  torsoActivo.asiento = ingle;
  const pieza = (nu, nv, mat, t0, t1, h0, h1, grow, infla = 0) => seatGroup.add(createSurface(nu, nv, mat, (u, v) => punto(lerpN(t0, t1, u), lerpN(h0, h1, v), grow + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.5) * infla)));
  const asiento = createSurface(40, 18, seatMat, (u, v) => punto(FRONT(u), lerpN(FONDO, PRETINA[1] - 0.004, v)), true);
  // Bajo la ingle el asiento se mete hacia adentro: ahí manda la pierna. Conserva la luz de la superficie
  // entera, así donde llegue a asomar se confunde con el muslo.
  const pos = asiento.geometry.attributes.position, nor = asiento.geometry.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const c = Math.max(-1, Math.min(1, (Math.abs(pos.getX(i)) / tope - 0.50) / 0.52)), ingleH = -0.048 + 0.076 * c + 0.024 * Math.sqrt(1 - c * c) * Math.sign(pos.getZ(i));
    const k = -0.024 * ease(0.006, 0.040, ingleH - pos.getY(i));
    pos.setXYZ(i, pos.getX(i) + nor.getX(i) * k, pos.getY(i) + nor.getY(i) * k, pos.getZ(i) + nor.getZ(i) * k);
  }
  contornear(asiento, true);
  seatGroup.add(asiento);

  const denim = DENIM_PANTS.includes(pants), elastica = ['jogger', 'track', 'shorts', 'wide'].includes(pants);
  // Pretina con grosor: elástica fruncida, o cinturón con hebilla y presillas
  seatGroup.add(createSurface(40, 4, elastica ? seatMat : darkAccentMat, (u, v) => punto(FRONT(u), lerpN(...PRETINA, v), 0.001 + 0.0045 * Math.sqrt(Math.sin(v * Math.PI)) + (elastica ? Math.sin(u * 126) * 0.0012 : 0)), true));
  if (cubierta) return;
  if (!elastica) {
    [-1.9, -0.75, 0.75, 1.9, Math.PI].forEach(t => pieza(2, 2, seatMat, t - 0.045, t + 0.045, PRETINA[0] - 0.008, PRETINA[1] + 0.004, 0.0085));
    pieza(4, 3, hardwareMetalMat, -0.17, 0.17, PRETINA[0] - 0.001, PRETINA[1] + 0.001, 0.008, 0.002);
    pieza(2, 2, darkAccentMat, -0.10, 0.10, PRETINA[0] + 0.010, PRETINA[1] - 0.010, 0.0115);
  }
  // Cierre y bolsillos
  pieza(2, 5, seatMat, -0.02, 0.11, -0.050, 0.066, 0.003);
  [-1, 1].forEach(s => {
    pieza(2, 5, darkAccentMat, s * 0.74, s * 0.80, 0.010, 0.066, 0.0025);
    pieza(5, 5, seatMat, Math.PI + s * 0.34, Math.PI + s * 0.90, 0.000, 0.056, 0.003, 0.003);
  });
  if (denim) pieza(3, 2, sockMat, Math.PI + 0.52, Math.PI + 0.78, PRETINA[0] + 0.004, PRETINA[1] - 0.004, 0.007);
  if (elastica) { // cordones que cuelgan
    [-1, 1].forEach(s => {
      const z = h => punto(0, h).z, c = bezier([
        new THREE.Vector3(s * 0.010, 0.088, z(0.088) + 0.006), new THREE.Vector3(s * 0.026, 0.02, z(0.02) + 0.020), new THREE.Vector3(s * 0.020, -0.045 - s * 0.010, z(-0.045) + 0.010)
      ]);
      seatGroup.add(createSurface(6, 14, sockMat, tubeFn(c, v => (v > 0.90 ? 0.0052 : 0.0034), new THREE.Vector3(1, 0, 0)), true));
    });
  }
  if (denim) { // cadena al costado
    const k = tope / 0.164, c = bezier([punto(0.75, 0.062, 0.010), new THREE.Vector3(0.21 * k, -0.13, 0.12 * k), new THREE.Vector3(0.245 * k, -0.13, -0.05 * k), punto(2.2, 0.045, 0.010)]);
    for (let i = 0; i < 26; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0018, 4, 8), hardwareMetalMat);
      link.position.copy(c(i / 25)); link.rotation.set(i % 2 ? 1.2 : 0, i * 0.12, 0.6);
      seatGroup.add(link);
    }
  }
}
