// Poleras y chaquetas: una función por prenda. Las claves son las opciones del panel Avatar.
import { state } from '../estado/estado.js';
import {
  darkAccentMat, hardwareMetalMat, innerAccentMat, neonAccentMat, paleSkinMat, parkaCuffMat, parkaMat,
  parkaPlainMat, parkaTrimMat, sockMat, teeMat, trazoMat
} from './materiales.js';
import { ease, lerpN } from '../util/matematica.js';
import { innerPrintMat, plaidMat } from './telas.js';
import { clearDynamicGroup } from '../util/superficies.js';
import { pelvisGroup, seatGroup } from './esqueleto.js';
import {
  abiertaPunto, capuchaCaida, cuelloAlto, cuelloCamisa, cuelloCapucha, cuelloRedondo, cuerpoAbierto, cuerpoCerrado, escote, franja, FRONT, parche,
  parcheAbierto, ponerSisa, queMande, seguirPrenda, tapeta, telaPunto
} from './corte.js';
import { armarMusculosa } from './musculosa.js';
import { armarCadera } from './pantalon.js';
import { addTorsoMesh, torsoActivo, torsoParts } from './torso.js';

export { FRONT } from './corte.js';
export { DENIM_PANTS } from './pantalon.js';

const PIEL = { aire: 0, caida: 0, pliegues: 0, ruedo: 0.05, frente: 0.64, nuca: 0.655, dentro: true };
// Piel que asoma por el escote
const piel = (spec, h0 = 0.50, h1 = 0.660) => addTorsoMesh(32, 10, paleSkinMat, (u, v) => telaPunto(spec, FRONT(u), lerpN(h0, h1, v), PIEL), true);
// Sin chaqueta, la polera cae por fuera del pantalón; con chaqueta va metida
const suelta = () => state.avatar.outerTop === 'none';
function polera(spec, mat, matCuello, { aire = 0.013, caida = 0.26, vuelo = 0, ruedo = -0.040, hombro = 0.588, axila = 0.440 } = {}) {
  const o = suelta()
    ? { aire, caida, vuelo, ruedo, frente: 0.599, nuca: 0.630 }
    : { aire: 0.005, caida: 0.10, ruedo: 0.055, frente: 0.599, nuca: 0.630, dentro: true, pliegues: 0.6 };
  piel(spec);
  cuerpoCerrado(spec, o, mat, 30);
  if (suelta()) franja(spec, o, mat === innerPrintMat ? teeMat : mat, ruedo - 0.002, ruedo + 0.016, 0.0022, 2);
  cuelloRedondo(spec, o, matCuello);
  ponerSisa(spec, o, suelta() ? hombro : 0.588, suelta() ? axila : 0.445);
  return o;
}
const INNER_TOPS = {
  tee(spec) { polera(spec, teeMat, parkaTrimMat); },
  graphic(spec) { polera(spec, innerPrintMat, teeMat); },
  stripes(spec) {
    const { ruedo, frente, nuca } = polera(spec, innerPrintMat, teeMat);
    torsoActivo.rayas = { ruedo, alto: escote(Math.PI / 2, frente, nuca) - ruedo };
  },
  jersey(spec) { polera(spec, innerPrintMat, neonAccentMat, { aire: 0.020, caida: 0.55, ruedo: -0.070, axila: 0.420 }); },
  oversize(spec) { polera(spec, teeMat, parkaTrimMat, { aire: 0.026, caida: 0.80, vuelo: 0.02, ruedo: -0.095, hombro: 0.582, axila: 0.400 }); },
  longsleeve(spec) {
    const o = polera(spec, innerAccentMat, teeMat, { aire: 0.012, caida: 0.24 });
    franja(spec, o, neonAccentMat, 0.462, 0.474, 0.0030, 1);
    franja(spec, o, teeMat, 0.382, 0.456, 0.0025, 4);
  },
  turtleneck(spec) {
    const o = { aire: 0.005, caida: 0.08, ruedo: 0.055, frente: 0.640, nuca: 0.655, dentro: true, pliegues: 0.5 };
    cuerpoCerrado(spec, o, teeMat, 30);
    ponerSisa(spec, o);
  },
  crop(spec) {
    const o = { aire: 0.012, caida: 0.45, ruedo: 0.262, frente: 0.590, nuca: 0.630, pliegues: 0 };
    piel(spec);
    addTorsoMesh(36, 12, paleSkinMat, (u, v) => telaPunto(spec, FRONT(u), lerpN(0.055, 0.34, v), PIEL), true);
    cuerpoCerrado(spec, o, teeMat, 20);
    franja(spec, o, darkAccentMat, 0.258, 0.284, 0.003);
    cuelloRedondo(spec, o, parkaTrimMat);
    ponerSisa(spec, o);
  },
  tank(spec) {
    piel(spec, 0.34, 0.660);
    armarMusculosa(spec, { frente: 0.599, nuca: 0.630, ...(suelta() ? { aire: 0.009, caida: 0.30, ruedo: -0.045 } : { aire: 0.005, caida: 0.1, ruedo: 0.055, dentro: true, pliegues: 0.6 }) });
  }
};

const HOODIE = { aire: 0.026, caida: 0.85, recoge: 0.75, ruedo: -0.045, frente: 0.606, nuca: 0.634, capa: 0.008, pliegues: 1.5 };
const BOMBER = { aire: 0.028, caida: 0.95, recoge: 0.85, ruedo: 0.020, frente: 0.606, nuca: 0.632, capa: 0.008, pliegues: 1.4 };
const WIND = { aire: 0.028, caida: 0.95, recoge: 0.55, ruedo: -0.050, frente: 0.606, nuca: 0.632, capa: 0.008, pliegues: 1.6 };
const PARKA = { aire: 0.030, caida: 0.95, vuelo: 0.05, ruedo: -0.115, frente: 0.610, nuca: 0.634, capa: 0.012, abre: 0.058, esquina: 0.022, pliegues: 1.2 };
const ABRIGO = { aire: 0.026, caida: 0.75, vuelo: 0.10, ruedo: -0.260, frente: 0.610, nuca: 0.634, capa: 0.012, abre: 0.060, vuela: 0.22, esquina: 0.050, pliegues: 1.3 };
const MEZCLILLA = { aire: 0.024, caida: 0.90, ruedo: 0.035, frente: 0.610, nuca: 0.634, capa: 0.010, abre: 0.060, pliegues: 0.7, recoge: 0.35 };
const CAMISA = { aire: 0.022, caida: 0.90, vuelo: 0.05, ruedo: -0.110, frente: 0.610, nuca: 0.634, capa: 0.010, abre: 0.064, esquina: 0.045, pliegues: 1.2 };
const CHALECO = { aire: 0.030, caida: 0.90, ruedo: 0.045, frente: 0.606, nuca: 0.632, capa: 0.010, abre: 0.054, pliegues: 0 };

function cierre(spec, o, h0, h1) {
  parche(spec, o, darkAccentMat, -0.050, 0.050, h0, h1, 0.003, 0, 4, 20);
  parche(spec, o, hardwareMetalMat, -0.017, 0.017, h0, h1, 0.0050, 0, 2, 20);
  parche(spec, o, hardwareMetalMat, -0.030, 0.030, h1 - 0.036, h1 - 0.014, 0.008, 0.002, 2, 2);
}
// Botones: discos chicos a lo largo del borde
const botones = (spec, o, mat, n, v0, v1, u = 0.012) => { for (let i = 0; i < n; i++) { const v = lerpN(v0, v1, i / (n - 1)); parcheAbierto(spec, o, mat, u - 0.006, u + 0.006, v - 0.009, v + 0.009, 0.008, 0.002, 2, 2); } };
// Bolsillos espejados en los dos frentes de una prenda abierta
const bolsillos = (spec, o, mat, u, ancho, v0, v1, infla = 0.010) => [u, 1 - u].forEach(c => {
  parcheAbierto(spec, o, mat, c - ancho / 2, c + ancho / 2, v0, v1, 0.003, infla);
  parcheAbierto(spec, o, parkaTrimMat, c - ancho * 0.54, c + ancho * 0.54, v1 - 0.030, v1 + 0.010, 0.005, infla, 6, 2);
});
const ruedoAbierto = (spec, o, mat, alto = 0.045) => parcheAbierto(spec, o, mat, 0, 1, 0, alto, 0.004, 0, 44, 2);

const nuca = (spec, o, gap) => { if (state.avatar.hoodUp) cuelloCapucha(spec, o, parkaPlainMat, parkaTrimMat, gap); };
/* Bolsillo canguro: una pieza lisa sobre la prenda, con trazo de tinta alrededor y más grueso en las dos bocas */
function canguro(spec, prenda, mat, h0, h1) {
  const o = { ...prenda, pliegues: 0 }, capa = (borde, m, grow, nu, nv) => {
    const lugar = (u, v) => {
      const q = v < 0.35 ? 0 : (v - 0.35) / 0.65, medio = lerpN(0.80, 0.46, q) + borde * (v < 0.35 ? 3 : 6.5);
      return [lerpN(-medio, medio, u), lerpN(h0 - borde, h1 + borde, v)];
    };
    const pieza = addTorsoMesh(nu, nv, m, (u, v) => telaPunto(spec, ...lugar(u, v), o, grow + Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.4) * 0.005));
    seguirPrenda(pieza, prenda, lugar);
  };
  capa(0.0035, trazoMat, 0.0095, 18, 8);
  capa(0, mat, 0.0125, 18, 8);
}

const OUTER_TOPS = {
  parka(spec) {
    cuerpoAbierto(spec, PARKA, parkaMat, 30);
    tapeta(spec, PARKA, parkaTrimMat);
    ruedoAbierto(spec, PARKA, parkaTrimMat, 0.035);
    bolsillos(spec, PARKA, parkaPlainMat, 0.155, 0.13, 0.16, 0.34);
    // Canesú y vivo reflectante en la espalda
    parcheAbierto(spec, PARKA, parkaTrimMat, 0.30, 0.70, 0.74, 0.90, 0.004, 0, 24, 4);
    parcheAbierto(spec, PARKA, neonAccentMat, 0.30, 0.70, 0.715, 0.732, 0.005, 0, 24, 1);
    capuchaCaida(spec, parkaPlainMat);
    nuca(spec, PARKA);
    ponerSisa(spec, PARKA, 0.586, 0.420);
  },
  hoodie(spec) {
    cuerpoCerrado(spec, HOODIE, parkaMat, 30);
    franja(spec, HOODIE, parkaCuffMat, HOODIE.ruedo - 0.004, HOODIE.ruedo + 0.045, 0.002, 3);
    cuelloRedondo(spec, HOODIE, parkaPlainMat, 0.007, 0.012);
    canguro(spec, HOODIE, parkaPlainMat, 0.035, 0.195);
    // Cordones con punta metálica
    [-1, 1].forEach(s => {
      parche(spec, HOODIE, sockMat, s * 0.20 - 0.020, s * 0.20 + 0.020, 0.44 - s * 0.012, 0.598, 0.004, 0.002, 2, 10);
      parche(spec, HOODIE, hardwareMetalMat, s * 0.20 - 0.024, s * 0.20 + 0.024, 0.418 - s * 0.012, 0.442 - s * 0.012, 0.005, 0.002, 2, 2);
    });
    parche(spec, HOODIE, neonAccentMat, 0.42, 0.72, 0.452, 0.466, 0.003, 0, 4, 1); // etiqueta al pecho
    capuchaCaida(spec, parkaPlainMat);
    nuca(spec, HOODIE, 0.45);
    ponerSisa(spec, HOODIE, 0.584, 0.415);
  },
  bomber(spec) {
    cuerpoCerrado(spec, BOMBER, parkaMat, 28);
    franja(spec, BOMBER, parkaCuffMat, BOMBER.ruedo - 0.004, BOMBER.ruedo + 0.050, 0.002, 3);
    cuelloAlto(spec, BOMBER, parkaCuffMat, { alto: 0.650 });
    cierre(spec, BOMBER, 0.022, 0.600);
    [-1, 1].forEach(s => addTorsoMesh(2, 6, hardwareMetalMat, (u, v) => telaPunto(spec, s * (lerpN(0.72, 0.98, v) + (u - 0.5) * 0.05), lerpN(0.27, 0.16, v), BOMBER, 0.003)));
    parche(spec, BOMBER, neonAccentMat, 0.46, 0.72, 0.43, 0.47, 0.003, 0, 4, 2);
    ponerSisa(spec, BOMBER, 0.586, 0.418);
  },
  vest(spec) {
    // Acolchado: franjas anchas con la costura hundida
    const cojin = (u, v, g) => abiertaPunto(spec, u, v, CHALECO, g + 0.013 * Math.pow(Math.abs(Math.sin(v * Math.PI * 6)), 0.55) * (1 - ease(0.93, 1, v)));
    const cuerpo = addTorsoMesh(48, 42, parkaMat, (u, v) => cojin(u, v, 0));
    cuerpo.userData.capa = 0.014;
    queMande(cuerpo, true);
    tapeta(spec, CHALECO, parkaTrimMat, 0.018);
    // Cinta de alta visibilidad y vivo de la sisa
    parcheAbierto(spec, CHALECO, neonAccentMat, 0, 1, 0.488, 0.512, 0.0105, 0, 44, 1);
    [-1, 1].forEach(s => addTorsoMesh(28, 5, parkaTrimMat, (u, v) => {
      const a = u * Math.PI * 2, q = v * Math.PI * 2, h = 0.503 + 0.088 * Math.cos(a), t = s * (Math.PI / 2 - Math.sin(a) * 0.80);
      return telaPunto(spec, t, h + Math.sin(q) * 0.006, CHALECO, 0.007 + Math.cos(q) * 0.006);
    }, true));
    cuelloAlto(spec, CHALECO, parkaTrimMat, { alto: 0.672, aire: 0.020, gap: 0.55, panza: 0.006 });
  },
  trench(spec) {
    cuerpoAbierto(spec, ABRIGO, parkaMat, 34);
    tapeta(spec, ABRIGO, parkaTrimMat, 0.032, 34);
    cuelloAlto(spec, ABRIGO, parkaTrimMat, { alto: 0.694, aire: 0.030, gap: 0.60 });
    bolsillos(spec, ABRIGO, parkaPlainMat, 0.17, 0.12, 0.22, 0.34);
    // Cinturón y capa corta de espalda
    parcheAbierto(spec, ABRIGO, darkAccentMat, 0, 1, 0.475, 0.515, 0.006, 0, 44, 2);
    parcheAbierto(spec, ABRIGO, parkaPlainMat, 0.22, 0.78, 0.72, 0.94, 0.007, 0, 30, 5);
    [0.03, 0.97].forEach(c => parcheAbierto(spec, ABRIGO, hardwareMetalMat, c - 0.02, c + 0.02, 0.468, 0.522, 0.010, 0.002, 2, 2));
    ponerSisa(spec, ABRIGO, 0.586, 0.425);
  },
  denim(spec) {
    cuerpoAbierto(spec, MEZCLILLA, parkaMat, 28);
    tapeta(spec, MEZCLILLA, parkaPlainMat);
    ruedoAbierto(spec, MEZCLILLA, parkaPlainMat, 0.075);
    bolsillos(spec, MEZCLILLA, parkaPlainMat, 0.15, 0.12, 0.56, 0.72, 0.005);
    botones(spec, MEZCLILLA, hardwareMetalMat, 6, 0.05, 0.86);
    cuelloCamisa(spec, MEZCLILLA, parkaPlainMat);
    ponerSisa(spec, MEZCLILLA, 0.586, 0.425);
  },
  flannel(spec) {
    cuerpoAbierto(spec, CAMISA, plaidMat, 30);
    tapeta(spec, CAMISA, parkaPlainMat, 0.018);
    botones(spec, CAMISA, sockMat, 7, 0.06, 0.88);
    [0.15, 0.85].forEach(c => parcheAbierto(spec, CAMISA, plaidMat, c - 0.052, c + 0.052, 0.62, 0.76, 0.003, 0.005));
    cuelloCamisa(spec, CAMISA, plaidMat);
    ponerSisa(spec, CAMISA, 0.586, 0.425);
  },
  windbreaker(spec) {
    // Bloques de color: base, pecho claro y vivo de acento
    cuerpoCerrado(spec, WIND, parkaMat, 30);
    franja(spec, WIND, sockMat, 0.385, 0.500, 0.0025, 6);
    franja(spec, WIND, neonAccentMat, 0.366, 0.385, 0.0030, 1);
    franja(spec, WIND, parkaCuffMat, WIND.ruedo - 0.004, WIND.ruedo + 0.035, 0.002, 2);
    cuelloAlto(spec, WIND, parkaPlainMat, { alto: 0.684, aire: 0.020 });
    cierre(spec, WIND, 0.30, 0.600);
    canguro(spec, WIND, parkaTrimMat, 0.040, 0.185);
    ponerSisa(spec, WIND, 0.584, 0.415);
  }
};

export function rebuildTorsoAndSeat(spec) {
  torsoParts.forEach(({ m }) => {
    pelvisGroup.remove(m);
    if (m.geometry) m.geometry.dispose();
  });
  torsoParts.length = 0;
  clearDynamicGroup(seatGroup);
  torsoActivo.pose = '';
  torsoActivo.rayas = null;
  torsoActivo.alMedir = [];
  torsoActivo.version++;

  const { innerTop, outerTop, pants } = state.avatar;
  if (INNER_TOPS[innerTop]) INNER_TOPS[innerTop](spec);
  torsoActivo.interior = torsoActivo.sisa.tela;
  if (OUTER_TOPS[outerTop]) OUTER_TOPS[outerTop](spec); // su sisa reemplaza a la de adentro
  armarCadera(spec, pants, suelta() && !['turtleneck', 'crop'].includes(innerTop) || ['hoodie', 'bomber', 'windbreaker'].includes(outerTop));
}
