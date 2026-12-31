// Mano relajada: palma de una pieza con nudillos y dedos que se curvan cada vez más hacia el meñique
import * as THREE from 'three';
import { mergeDirectMeshes } from '../util/mallas.js';
import { createSurface, tubeFn } from '../util/superficies.js';
import { contornear } from './cel.js';
import { fingerMat, palmMat } from './materiales.js';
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

// El pulgar relajado, y otras maneras de ponerlo (x: hacia la palma)
const PULGAR = {
  relajado: [[0, -0.012, 0.014], [0.006, -0.036, 0.037], [0.013, -0.062, 0.049], [0.021, -0.083, 0.050]],
  afuera: [[0, -0.012, 0.014], [0.004, -0.031, 0.041], [0.007, -0.050, 0.063], [0.008, -0.066, 0.083]],
  cruzado: [[0, -0.012, 0.014], [0.014, -0.037, 0.036], [0.036, -0.060, 0.031], [0.047, -0.073, 0.008]],
  pinza: [[0, -0.012, 0.014], [0.012, -0.036, 0.038], [0.029, -0.063, 0.042], [0.041, -0.088, 0.030]],
  arriba: [[0, -0.012, 0.014], [0.003, -0.031, 0.040], [0.002, -0.041, 0.067], [-0.003, -0.047, 0.094]]
};
/* La mano sin contorno. forma: solo para dedos.js: { curvas: grados por dedo, abre, pulgar }; sin ella, la relajada de siempre.
   userData: piel y guante, las mallas que tienen dedos, y tramos, qué vértices son de cada dedo en cada una */
export function construirMano(lado, forma = null) {
  const mano = new THREE.Group(), guante = new THREE.Group(), palma = -lado, eje = new THREE.Vector3(1, 0, 0);
  const contorno = (u, d, crece = 0) => {
    const a = -u * Math.PI * 2, v = ease(-0.02, 0.08, d), g = smoothAt(GROSOR, d) + crece, w = smoothAt(ANCHO, d) + crece, x = Math.sin(a), z = Math.cos(a);
    const cierra = d > 0.079 ? 0.25 : 1, k = ease(-0.012, 0.03, d);
    // El lado de la palma es más lleno en la base del pulgar; en el dorso se marcan los nudillos
    const lleno = x * palma > 0 ? 0.0045 * bell(d, 0.022, 0.018) * Math.max(0, z) : 0;
    const zz = Math.sign(z) * Math.pow(Math.abs(z), lerpN(1, 0.8, k)) * w * (cierra < 1 ? 0.8 : 1);
    let nudillo = 0;
    if (x * palma < 0) DEDOS.forEach(([dz, dy]) => { const en = bell(zz, dz, 0.0062); nudillo += en * (0.0042 * bell(d, -dy - 0.004, 0.0085) + 0.0010 * bell(d, 0.045, 0.018)); });
    return new THREE.Vector3((Math.sign(x) * Math.pow(Math.abs(x), lerpN(1, 0.85, k)) * g + palma * lleno - palma * nudillo) * cierra, -d - (1 - z * z) * 0.004 * v, zz);
  };
  if (!forma) mano.add(createSurface(26, 15, palmMat, (u, v) => contorno(u, lerpN(-0.030, 0.080, v)), true));
  // Piezas del guante: puño con borde propio y la primera parte de cada dedo
  guante.add(createSurface(20, 7, palmMat, (u, v) => contorno(u, lerpN(-0.030, 0.012, v), 0.0052 * Math.sqrt(Math.sin(Math.min(1, v * 1.05) * Math.PI)) + 0.0006), true));
  const dedo = (curva, radio, nu) => {
    const tubo = tubeFn(curva, radio, eje);
    mano.add(createSurface(nu, 11, fingerMat, (u, v) => tubo(u, paso(v)), true));
    const funda = v => radio(v * 0.44) + 0.0016 * Math.sqrt(Math.sin(Math.min(1, 0.16 + v * 0.84) * Math.PI));
    guante.add(createSurface(nu, 5, palmMat, tubeFn((t, o) => curva(t * 0.44, o), funda, eje), true));
  };
  DEDOS.forEach(([z, y, largo, r, curva, abre], i) => dedo(curvaDedo(new THREE.Vector3(0, y + 0.012, z), largo + 0.012, THREE.MathUtils.degToRad(forma ? forma.curvas[i] : curva * 1.5), abre * (forma ? forma.abre : 1), palma), v => redondo(v, r, 0.22), 8));
  const pulgar = new THREE.CatmullRomCurve3(PULGAR[(forma && forma.pulgar) || 'relajado'].map(([x, y, z]) => new THREE.Vector3(palma * x, y, z)));
  dedo((t, o) => pulgar.getPoint(THREE.MathUtils.clamp(t, 0, 1), o || new THREE.Vector3()), v => redondo(v, 0.0125 - 0.0022 * Math.sin(v * Math.PI), 0.22), 9);
  // Al unir, los vértices quedan en fila y sin índice: tres por triángulo, en este mismo orden
  const enFila = (mallas, salta) => { let n = 0; return mallas.map((m, i) => { const de = n; n += m.geometry.index.count; return i < salta ? null : [de, n]; }).filter(Boolean); };
  const tramos = [enFila(mano.children.filter(m => m.material === fingerMat), 0), enFila(guante.children, 1)];
  mergeDirectMeshes(mano); mergeDirectMeshes(guante);
  Object.assign(mano.userData, { guante, tramos, piel: mano.children.find(m => m.material === fingerMat) });
  return mano;
}
export function crearMano(lado) {
  const mano = construirMano(lado), { guante } = mano.userData;
  mano.children.forEach(m => contornear(m, m.material === palmMat)); // la palma nace dentro del antebrazo: ahí no lleva línea
  guante.children.forEach(m => contornear(m));
  mano.add(guante);
  return mano;
}
