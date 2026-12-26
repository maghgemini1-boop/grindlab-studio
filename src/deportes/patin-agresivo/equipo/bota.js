// Bota del patín: horma, puntera, cordones, caña con hebilla y botín interior
import * as THREE from 'three';
import { charMat, darkAccentMat, hardwareMetalMat, skateBootMat, skateBuckleMat, skateCuffMat, skateLacesMat } from '../../../comun/avatar/materiales.js';
import { ease, lerpN, table } from '../../../comun/util/matematica.js';
import { createSurface } from '../../../comun/util/superficies.js';

const botinMat = charMat(0x2b3143, 0.85, 0, { piso: 0.10, relleno: 1, side: THREE.DoubleSide });
const suelaMat = charMat(0x0b0d14, 0.7, 0.05);

/* HORMA: la bota en cortes horizontales, de la suela a la boca. [altura, talón, punta, medio ancho, cuadratura].
   La punta retrocede al subir y de ahí sale sola la pendiente del empeine. */
const HORMA = [
  [-0.102, -0.100, 0.184, 0.0530, 0.72], [-0.086, -0.106, 0.190, 0.0560, 0.74], [-0.066, -0.107, 0.187, 0.0565, 0.76], [-0.048, -0.105, 0.172, 0.0555, 0.78],
  [-0.034, -0.101, 0.146, 0.0540, 0.82], [-0.020, -0.095, 0.114, 0.0530, 0.86], [-0.004, -0.088, 0.090, 0.0530, 0.90], [0.014, -0.081, 0.076, 0.0535, 0.94], [0.030, -0.077, 0.070, 0.0540, 0.96]
];
const _f = new THREE.Vector3();
// t: 0 = punta, PI = talón; crece = separación de la superficie
function hormaPunto(t, y, crece = 0, out = _f) {
  const [, talon, punta, ancho, k] = table(HORMA, y), s = Math.sin(t), c = Math.cos(t), z0 = 0.030;
  const z = c > 0 ? (punta - z0) * Math.pow(c, k) : (talon - z0) * Math.pow(-c, k * 0.9);
  return out.set(Math.sign(s) * Math.pow(Math.abs(s), k) * (ancho + crece), y, z0 + z + Math.sign(c) * crece * Math.abs(c));
}
const pieza = (root, nu, nv, mat, fn, cierra = false) => { const m = createSurface(nu, nv, mat, fn, cierra); m.receiveShadow = true; root.add(m); return m; };
const VUELTA = u => (u - 0.5) * Math.PI * 2;

// Boca de la bota: un poco más baja en el talón, donde se mueve la caña
const boca = t => 0.030 - 0.012 * Math.pow(Math.max(0, -Math.cos(t)), 1.5);

// Altura del empeine en un punto a lo largo de la bota
function empeine(z) {
  let a = -0.09, b = 0.03;
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (table(HORMA, m)[2] > z) a = m; else b = m; }
  return a;
}

export function armarBota(root, lado) {
  pieza(root, 32, 18, skateBootMat, (u, v) => { const t = VUELTA(u); return hormaPunto(t, lerpN(-0.102, boca(t), v)); }, true);
  // Collar acolchado del botín: sale de la boca de la bota y la tapa cuando la caña se inclina. Tres costuras hundidas.
  pieza(root, 20, 12, botinMat, (u, v) => {
    const t = VUELTA(u), sube = 0.002 + v * 0.042, junta = 0.0030 * Math.pow(Math.abs(Math.sin(v * Math.PI * 3)), 0.5) - 0.018 * ease(0.62, 1, v);
    const p = hormaPunto(t, Math.min(sube, 0.030), -0.0050 + junta);
    p.y = sube; return p;
  }, true);
  // Suela oscura, puntera y refuerzo del talón
  pieza(root, 32, 2, suelaMat, (u, v) => hormaPunto(VUELTA(u), lerpN(-0.104, -0.094, v), 0.0030), true);
  pieza(root, 16, 5, skateCuffMat, (u, v) => { const t = lerpN(-0.86, 0.86, u); return hormaPunto(t, lerpN(-0.094, -0.052 - 0.012 * Math.abs(t), v), 0.0026); });
  pieza(root, 14, 6, skateCuffMat, (u, v) => { const t = Math.PI + lerpN(-0.80, 0.80, u); return hormaPunto(t, lerpN(-0.094, -0.022 - 0.020 * Math.abs(t - Math.PI), v), 0.0026); });
  // Lengüeta y cordones sobre el empeine
  const lengua = (x, z, alto) => { const y = empeine(z); return new THREE.Vector3(x, y + alto - Math.pow(Math.abs(x) / 0.046, 2.4) * 0.013, z); };
  pieza(root, 8, 8, botinMat, (u, v) => lengua(lerpN(0.030, -0.030, u), lerpN(0.080, 0.150, v), 0.0040));
  [0.088, 0.104, 0.120, 0.136].forEach((z, i) => {
    const w = 0.037 - i * 0.002;
    pieza(root, 12, 5, skateLacesMat, (u, v) => {
      const a = v * Math.PI * 2, x = lerpN(-w, w, u), p = lengua(x, z + Math.cos(a) * 0.0042, 0.0072);
      p.y += Math.sin(a) * 0.0036;
      return p;
    });
  });
  // Correa del empeine (a 45°) con su traba
  pieza(root, 16, 4, darkAccentMat, (u, v) => {
    const a = lerpN(-1.45, 1.45, u), z = 0.060 + (v - 0.5) * 0.026 - Math.abs(a) * 0.020;
    return new THREE.Vector3(Math.sin(a) * 0.0580, lerpN(-0.040, 0.020, Math.pow(Math.max(0, Math.cos(a)), 0.7)) + (0.5 - v) * 0.014, z + Math.cos(a) * 0.022);
  });
  // Traba: un marco sobre la correa, con el pasador al centro
  [[0.0050, 0.030, 0.030, skateBuckleMat, 0], [0.0062, 0.016, 0.016, darkAccentMat, 0.0004], [0.0078, 0.018, 0.0045, skateBuckleMat, 0.0004]].forEach(([w, h, d, mat, sale]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(lado * (0.0578 + sale), -0.020, 0.043); m.rotation.x = 0.6; root.add(m);
  });
}

/* CAÑA: abraza el tobillo por fuera de la bota y gira con la pierna. Alta atrás, abierta adelante, con correa dentada y hebilla. */
export function armarCana(root, lado) {
  const cuffPivot = new THREE.Group();
  cuffPivot.position.set(0, -0.015, -0.005);
  root.add(cuffPivot);
  const radio = y => 0.0625 + 0.0095 * ease(0, 0.16, y);
  // Abajo y atrás se abre para montar sobre el talón de la bota
  const punto = (t, y, crece = 0) => {
    const c = Math.cos(t), talon = c < 0 ? 0.024 * -c * (1 - ease(0.0, 0.085, y)) : 0;
    return new THREE.Vector3(Math.sin(t) * (radio(y) + crece), y, c * (radio(y) * 1.06 + crece + talon) - 0.002);
  };
  const alto = t => lerpN(0.122, 0.160, Math.pow(0.5 - 0.5 * Math.cos(t), 1.5));
  // Borde de abajo: sube adelante para dejar ver el empeine, baja en el perno y tapa el talón
  const bajo = t => { const atras = Math.max(0, -Math.cos(t)), costado = Math.pow(Math.abs(Math.sin(t)), 2); return lerpN(0.036, -0.010, costado) - 0.040 * Math.pow(atras, 1.3); };
  const gap = y => lerpN(0.34, 0.62, ease(0.05, 0.14, y));
  const vuelta = (u, y) => { const g = gap(y); return g + u * (Math.PI * 2 - g * 2); };
  pieza(cuffPivot, 30, 10, skateCuffMat, (u, v) => { const t = vuelta(u, lerpN(0.03, 0.13, v)); return punto(t, lerpN(bajo(t), alto(t), v)); });
  // Bordes redondeados, arriba y abajo: le dan grosor de plástico
  [[alto, 0.13, 1], [bajo, 0.03, -1]].forEach(([borde, g, s]) => pieza(cuffPivot, 30, 4, skateCuffMat, (u, v) => {
    const t = vuelta(u, g), a = v * Math.PI, y = borde(t);
    return punto(t, y + s * Math.sin(a) * 0.0040, (-0.0035 + Math.cos(a) * 0.0045) * s);
  }));
  // Lomo de la espalda: refuerzo del color de la bota, con la lengüeta para calzarse
  pieza(cuffPivot, 6, 8, skateBootMat, (u, v) => { const w = lerpN(0.30, 0.20, v); return punto(Math.PI + lerpN(-w, w, u), lerpN(0.000, 0.148, v), 0.0010 + 0.0030 * Math.sqrt(Math.sin(u * Math.PI))); });
  pieza(cuffPivot, 6, 10, skateLacesMat, (u, v) => { const a = v * Math.PI, p = punto(Math.PI + lerpN(-0.13, 0.13, u), 0.155 + Math.sin(a) * 0.018, -0.0010); p.z += Math.cos(a) * 0.004 + 0.003; return p; });
  // Botín interior: asoma arriba, con la lengua más alta al frente
  pieza(cuffPivot, 22, 8, botinMat, (u, v) => {
    const t = VUELTA(u), lengua = Math.pow(Math.max(0, Math.cos(t)), 6);
    return punto(t, lerpN(0.014, 0.168 + 0.022 * lengua + 0.004 * Math.max(0, -Math.cos(t)), v), -0.0105 + 0.0035 * Math.sqrt(Math.abs(Math.sin(v * Math.PI * 4))) - 0.005 * ease(0.9, 1, v));
  }, true);
  // Correa
  const CORREA = 0.090, correa = t => CORREA + 0.006 * Math.cos(t);
  pieza(cuffPivot, 28, 4, darkAccentMat, (u, v) => { const t = VUELTA(u); return punto(t, correa(t) + (v - 0.5) * 0.028, 0.0012 + 0.0038 * Math.sqrt(Math.sin(v * Math.PI))); }, true);
  // Hebilla de cremallera: base, dientes sobre la correa y palanca inclinada. t = lugar en la vuelta, sale = separación
  const placa = (t, dy, sale, [w, h, d], mat, gira = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.copy(punto(lado * t, correa(t) + dy, sale)); m.rotation.y = lado * (t + gira); cuffPivot.add(m);
  };
  for (let i = 0; i < 7; i++) placa(0.30 + i * 0.085, 0, 0.0058, [0.0030, 0.016, 0.0040], skateBuckleMat);
  placa(1.24, 0, 0.0062, [0.050, 0.036, 0.0060], skateBootMat);
  placa(1.00, 0, 0.0095, [0.012, 0.030, 0.0120], hardwareMetalMat);
  placa(1.27, 0, 0.0142, [0.046, 0.019, 0.0050], skateBuckleMat, -0.16);
  placa(1.56, 0, 0.0180, [0.010, 0.024, 0.0060], skateBuckleMat, -0.16);
  // Pernos del tobillo
  [-1, 1].forEach(s => {
    const perno = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0135, 0.008, 12), hardwareMetalMat);
    perno.rotation.z = Math.PI / 2; perno.position.copy(punto(s * Math.PI / 2, 0.016, 0.002)); cuffPivot.add(perno);
  });
  return cuffPivot;
}
