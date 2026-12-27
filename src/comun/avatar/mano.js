// Mano relajada: palma de una pieza con nudillos y dedos que se curvan cada vez más hacia el meñique
import * as THREE from 'three';
import { mergeDirectMeshes } from '../util/mallas.js';
import { createSurface, tubeFn } from '../util/superficies.js';
import { contornear } from './cel.js';
import { fingerMat, palmMat, unasMat } from './materiales.js';
import { bell, ease, lerpN, smoothAt } from '../util/matematica.js';

// La mano cuelga hacia -Y desde la muñeca; el pulgar mira a +Z y la palma, hacia el cuerpo.
// La muñeca es redonda y del grosor del antebrazo, así la piel sigue sin escalón.
const GROSOR = [[-0.030, 0.0226], [-0.014, 0.0230], [0, 0.0212], [0.020, 0.0174], [0.045, 0.0160], [0.066, 0.0136], [0.080, 0.0092]];
const ANCHO = [[-0.030, 0.0226], [-0.014, 0.0232], [0, 0.0242], [0.020, 0.0296], [0.045, 0.0372], [0.066, 0.0385], [0.080, 0.0345]];
// [z del nudillo, y del nudillo, largo, radio, curva total en grados, abre hacia los lados]
const DEDOS = [[0.0270, -0.069, 0.066, 0.0092, 34, 0.10], [0.0092, -0.073, 0.074, 0.0095, 46, 0.02], [-0.0088, -0.071, 0.068, 0.0090, 57, -0.05], [-0.0260, -0.065, 0.054, 0.0078, 66, -0.13]];

function curvaDedo(base, largo, curva, abre, palma) {
  const N = 12, pts = [base.clone()];
  let ang = 0.10;
  for (let i = 0; i < N; i++) {
    const v = (i + 0.5) / N;
    // La mayor parte del giro ocurre en las tres articulaciones
    ang += curva * (Math.exp(-Math.pow((v - 0.04) / 0.10, 2)) * 0.30 + Math.exp(-Math.pow((v - 0.46) / 0.10, 2)) * 0.44 + Math.exp(-Math.pow((v - 0.76) / 0.09, 2)) * 0.26) / 2.05;
    pts.push(pts[i].clone().add(new THREE.Vector3(palma * Math.sin(ang), -Math.cos(ang), abre * Math.cos(ang)).multiplyScalar(largo / N)));
  }
  return t => { const f = THREE.MathUtils.clamp(t, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)); return pts[i].clone().lerp(pts[i + 1], f - i); };
}
// Afina hacia la punta y la cierra redonda; los aros se juntan en la punta para que la yema quede curva
const YEMA = 0.84;
const redondo = (v, r, punta) => r * (1 - v * punta) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - YEMA) / (1 - YEMA)), 2)));
const paso = v => (v < 0.6 ? v / 0.6 * YEMA : YEMA + (1 - YEMA) * Math.sin((v - 0.6) / 0.4 * Math.PI / 2));

export function crearMano(lado) {
  const mano = new THREE.Group(), guante = new THREE.Group(), unas = new THREE.Group(), palma = -lado, eje = new THREE.Vector3(1, 0, 0);
  const forma = (u, d, crece = 0) => {
    const a = -u * Math.PI * 2, v = ease(-0.02, 0.08, d), g = smoothAt(GROSOR, d) + crece, w = smoothAt(ANCHO, d) + crece, x = Math.sin(a), z = Math.cos(a);
    const cierra = d > 0.079 ? 0.25 : 1, k = ease(-0.012, 0.03, d);
    // El lado de la palma es más lleno en la base del pulgar; en el dorso se marcan los nudillos
    const lleno = x * palma > 0 ? 0.0045 * bell(d, 0.022, 0.018) * Math.max(0, z) : 0;
    const zz = Math.sign(z) * Math.pow(Math.abs(z), lerpN(1, 0.8, k)) * w * (cierra < 1 ? 0.8 : 1);
    let nudillo = 0;
    if (x * palma < 0) DEDOS.forEach(([dz, dy]) => { const en = bell(zz, dz, 0.0062); nudillo += en * (0.0042 * bell(d, -dy - 0.004, 0.0085) + 0.0010 * bell(d, 0.045, 0.018)); });
    return new THREE.Vector3((Math.sign(x) * Math.pow(Math.abs(x), lerpN(1, 0.85, k)) * g + palma * lleno - palma * nudillo) * cierra, -d - (1 - z * z) * 0.004 * v, zz);
  };
  mano.add(createSurface(26, 15, palmMat, (u, v) => forma(u, lerpN(-0.030, 0.080, v)), true));
  // Piezas del guante: puño con borde propio y la primera parte de cada dedo
  guante.add(createSurface(20, 7, palmMat, (u, v) => forma(u, lerpN(-0.030, 0.012, v), 0.0052 * Math.sqrt(Math.sin(Math.min(1, v * 1.05) * Math.PI)) + 0.0006), true));
  // Uña: una placa apenas levantada sobre el dorso de la yema. `dorso`: hacia dónde mira
  const una = (curva, radio, dorso) => {
    const p = new THREE.Vector3(), q = new THREE.Vector3(), sigue = new THREE.Vector3(), alto = new THREE.Vector3(), lado = new THREE.Vector3();
    unas.add(createSurface(8, 7, unasMat, (u, v) => {
      const t = lerpN(0.74, 0.985, v), a = lerpN(-0.95, 0.95, u) * (1 - 0.35 * Math.pow(Math.abs(v * 2 - 1), 3));
      curva(t, p); curva(t - 0.03, q); sigue.subVectors(p, q).normalize();
      alto.copy(dorso).addScaledVector(sigue, -dorso.dot(sigue)).normalize(); lado.crossVectors(sigue, alto);
      const r = Math.max(radio(t), radio(0.80) * 0.62) + 0.0009;
      return p.clone().addScaledVector(alto, Math.cos(a) * r).addScaledVector(lado, Math.sin(a) * r);
    }));
  };
  const dedo = (curva, radio, nu, dorso) => {
    una((t, o) => o.copy(curva(t)), radio, dorso);
    const tubo = tubeFn(curva, radio, eje);
    mano.add(createSurface(nu, 11, fingerMat, (u, v) => tubo(u, paso(v)), true));
    const funda = v => radio(v * 0.44) + 0.0016 * Math.sqrt(Math.sin(Math.min(1, 0.16 + v * 0.84) * Math.PI));
    guante.add(createSurface(nu, 5, palmMat, tubeFn((t, o) => curva(t * 0.44, o), funda, eje), true));
  };
  DEDOS.forEach(([z, y, largo, r, curva, abre]) => dedo(curvaDedo(new THREE.Vector3(0, y + 0.012, z), largo + 0.012, THREE.MathUtils.degToRad(curva) * 1.5, abre, palma), v => redondo(v, r, 0.22), 8, new THREE.Vector3(-palma, 0, 0)));
  const pulgar = new THREE.CatmullRomCurve3([[0, -0.012, 0.014], [palma * 0.006, -0.036, 0.037], [palma * 0.013, -0.062, 0.049], [palma * 0.021, -0.083, 0.050]].map(q => new THREE.Vector3(...q)));
  dedo((t, o) => pulgar.getPoint(THREE.MathUtils.clamp(t, 0, 1), o || new THREE.Vector3()), v => redondo(v, 0.0125 - 0.0022 * Math.sin(v * Math.PI), 0.22), 9, new THREE.Vector3(-palma * 0.75, 0, 0.66).normalize());
  mergeDirectMeshes(mano); mergeDirectMeshes(guante);
  mano.children.forEach(m => contornear(m, m.material === palmMat)); // la palma nace dentro del antebrazo: ahí no lleva línea
  guante.children.forEach(m => contornear(m));
  mergeDirectMeshes(unas);
  mano.add(guante, unas);
  mano.userData.unas = unas;
  mano.userData.guante = guante;
  return mano;
}
