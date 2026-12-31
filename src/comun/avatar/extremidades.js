// Brazos y piernas: formas, telas y cómo siguen a los huesos en cada cuadro
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { scene } from '../parque/escena.js';
import { darkAccentMat, paleSkinMat, pantsMat, parkaCuffMat, parkaSleeveMat, sockMat } from './materiales.js';
import { bell, ease, lerpN, smoothAt } from '../util/matematica.js';
import { createSurface } from '../util/superficies.js';
import { contornear, hundirRaiz } from './cel.js';
import { cuerpoActivo } from './cuerpos.js';
import { chestPivot, FARM_LEN, pelvisGroup, talla, UARM_LEN } from './esqueleto.js';
import { crearMano } from './mano.js';
import { crearMiembro, crearRaiz } from './miembro.js';
import { ajustarBajos, torsoActivo } from './torso.js';
import { innerPrintMat } from './telas.js';

const TAU = Math.PI * 2, frente = (a, b) => Math.max(0, Math.cos(a - b));
// Perfil [posición, radio] como tabla suave de lectura rápida (se consulta por cada punto en cada cuadro)
function perfil(filas) {
  const N = 110, d = Float32Array.from({ length: N + 2 }, (_, i) => smoothAt(filas, i / N * 1.06));
  return v => { const f = Math.min(N, Math.max(0, v / 1.06 * N)), i = Math.floor(f); return d[i] + (d[i + 1] - d[i]) * (f - i); };
}
const REPOSO_PIERNA = new THREE.Vector3(0, -1, 0);

// --- PIERNAS. v va de la cadera (0) al tobillo (1); la rodilla queda en 0.5
const CARGO = perfil([[0, 0.092], [0.08, 0.099], [0.26, 0.095], [0.43, 0.085], [0.56, 0.082], [0.70, 0.086], [0.80, 0.088], [0.87, 0.085], [1.06, 0.080]]);
const JOGGER = perfil([[0, 0.089], [0.08, 0.094], [0.26, 0.086], [0.44, 0.073], [0.56, 0.068], [0.68, 0.068], [0.76, 0.066], [0.81, 0.054], [0.85, 0.048], [1.06, 0.046]]);
const PIERNA = {
  cargo: CARGO, straps: CARGO, shorts: perfil([[0, 0.094], [0.08, 0.100], [0.30, 0.099], [0.50, 0.102], [1.06, 0.102]]), jogger: JOGGER,
  wide: perfil([[0, 0.095], [0.08, 0.105], [0.30, 0.108], [0.50, 0.105], [0.75, 0.112], [0.92, 0.122], [1.06, 0.130]]),
  skinny: perfil([[0, 0.084], [0.08, 0.084], [0.26, 0.074], [0.42, 0.060], [0.54, 0.054], [0.66, 0.058], [0.80, 0.049], [0.90, 0.046], [1.06, 0.044]]),
  jeans: perfil([[0, 0.090], [0.08, 0.095], [0.26, 0.088], [0.44, 0.076], [0.56, 0.073], [0.72, 0.081], [0.84, 0.092], [0.94, 0.094], [1.06, 0.093]]),
  track: perfil([[0, 0.090], [0.08, 0.095], [0.28, 0.088], [0.46, 0.077], [0.64, 0.073], [0.78, 0.076], [0.88, 0.088], [1.06, 0.090]]),
  jorts: perfil([[0, 0.095], [0.08, 0.103], [0.30, 0.104], [0.545, 0.110], [1.06, 0.110]])
};
const PIEL_PIERNA = perfil([[0, 0.084], [0.25, 0.072], [0.40, 0.059], [0.47, 0.0535], [0.54, 0.0500], [0.62, 0.0520], [0.72, 0.0480], [0.84, 0.0375], [0.94, 0.0340], [1.06, 0.034]]);
// Fuerza de los pliegues de cada tela: [rodilla, amontonada sobre el patín]
const PLIEGUES = { cargo: [1, 1.1], straps: [0.9, 1.1], jogger: [0.8, 0.8], wide: [0.8, 0.6], skinny: [0.35, 0.35], shorts: [0, 0], jeans: [0.75, 0.9], track: [0.7, 0.6], jorts: [0, 0] };
export const LEG_REACH = { shorts: 0.46, jorts: 0.53 };           // hasta dónde llega la tela en los cortos
const HASTA = { ...LEG_REACH, cargo: 0.895, straps: 0.895, jogger: 0.845, wide: 1.0, skinny: 0.86, jeans: 0.945, track: 0.895 };
export const LEG_CUFFS = { cargo: [0.872, 0.028, 0.0845], straps: [0.872, 0.028, 0.0845], jogger: [0.800, 0.055, 0.0525] };
export const PANTS_FABRIC = { cargo: 'cargo', straps: 'tech', jogger: 'tech', wide: 'pants', skinny: 'pants', shorts: 'pants', jeans: 'jeans', track: 'pants', jorts: 'jeans' };
// Muslo y pantorrilla escalan por separado; en el ruedo la tela manda y la escala casi no cuenta
const legScaleAt = v => lerpN(cuerpoActivo.spec.thigh, lerpN(cuerpoActivo.spec.calf, 1, ease(0.72, 0.88, v)), ease(0.12, 0.60, v));
const armScaleAt = v => lerpN(cuerpoActivo.spec.armTop, cuerpoActivo.spec.armLow, ease(0.22, 0.70, v));
// En la muñeca manda el tamaño de la mano, y la piel se mete dentro de ella sin dejar escalón
const munecaAt = v => lerpN(armScaleAt(v), cuerpoActivo.spec.hand * 0.985, ease(0.80, 0.94, v)) * (1 - 0.34 * ease(0.95, 1.01, v));

/* a = ángulo del tubo, rotula = ángulo que mira adelante, dobla = flexión de la rodilla.
   Las mallas se recorren por aros: lo que depende solo de la altura se calcula una vez por aro. */
const CAE_SOBRE_CANA = ['cargo', 'straps', 'jeans', 'track'];
const aroP = { v: -1, dobla: -1, estilo: '', spec: null };
function medirAroPierna(v, dobla, pStyle) {
  const [enRodilla, abajo] = PLIEGUES[pStyle], hasta = HASTA[pStyle];
  aroP.v = v; aroP.dobla = dobla; aroP.estilo = pStyle; aroP.spec = cuerpoActivo.spec;
  aroP.r = PIERNA[pStyle](v) * legScaleAt(v);
  aroP.rotula = 0.006 * bell(v, 0.49, 0.055) * (1 + dobla); // rótula adelante
  aroP.gemelo = 0.004 * bell(v, 0.64, 0.09);                // gemelo atrás
  // Pliegues grandes: nacen detrás de la rodilla y mueren hacia los lados; abajo, la tela se amontona sobre el patín
  aroP.doblez = bell(v, 0.52, 0.085) * (0.35 + 0.65 * dobla) * 0.0085 * enRodilla;
  aroP.monton = bell(v, hasta - 0.105, 0.070) * 0.0085 * abajo;
  aroP.cana = CAE_SOBRE_CANA.includes(pStyle) ? 0.0095 * ease(0.70, 0.80, v) : 0; // atrás la tela pasa por fuera de la caña del patín
  aroP.vuelo = enRodilla ? 0 : 0.0045 * ease(0.18, 0.5, v);
  aroP.ancho = pStyle === 'wide' ? 0.007 * ease(0.60, 1, v) : 0;
  aroP.bolsillo = pStyle === 'cargo' ? 0.012 * ease(0.215, 0.235, v) * (1 - ease(0.385, 0.405, v)) : 0;
}
function evalLegRadius(v, a, rotula = Math.PI / 2, dobla = 0) {
  const pStyle = state.avatar.pants;
  if (aroP.v !== v || aroP.dobla !== dobla || aroP.estilo !== pStyle || aroP.spec !== cuerpoActivo.spec) medirAroPierna(v, dobla, pStyle);
  const c = Math.cos(a - rotula), f = c > 0 ? c : 0;
  let r = aroP.r + (c > 0 ? aroP.rotula * c : -(aroP.gemelo + aroP.cana) * c);
  if (aroP.doblez > 1e-5) r += Math.sin((v - 0.5) * 66 + c * 1.7) * (0.30 + 0.70 * (1 - f)) * aroP.doblez;
  if (aroP.monton > 1e-5) r += Math.sin((v - HASTA[pStyle]) * 74 + c * 1.4 + 1.2) * aroP.monton;
  if (aroP.vuelo) r += Math.sin(a * 4 + 0.7) * aroP.vuelo; // ruedo corto con vuelo
  if (aroP.ancho) r += Math.sin(a * 3 + 0.5) * aroP.ancho;
  if (aroP.bolsillo) r += aroP.bolsillo * ease(0.60, 0.78, Math.cos(a)); // bolsillo cargo al costado
  return r;
}

const NU_PIERNA = 24, RAIZ_PIERNA = 0.19;
function createLegRig(sideSign) {
  const mesh = createSurface(NU_PIERNA, 44, pantsMat, null, true);
  const cuff = createSurface(20, 4, parkaCuffMat, null, true);
  const skinMesh = createSurface(16, 20, paleSkinMat, null, true);
  const sockMesh = createSurface(16, 10, sockMat, null, true);
  const accentMesh = createSurface(14, 20, darkAccentMat, null, true);
  // La pierna derecha es espejo de la izquierda: también se espeja la tela
  if (sideSign < 0) { const uv = mesh.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  skinMesh.visible = false;
  sockMesh.visible = false;
  accentMesh.visible = false;
  hundirRaiz(mesh, 0.05, 0.22);
  contornear(mesh, true); contornear(sockMesh); contornear(cuff, true);
  const tube = crearMiembro(0.24), raiz = crearRaiz(NU_PIERNA, -0.0012), centro = new THREE.Vector3();
  const rotula = sideSign * Math.PI / 2; // ángulo del tubo que mira hacia adelante
  const radio = (v, a) => evalLegRadius(v, a, rotula, tube.doblez);
  // El ruedo ancho cae más por delante, sobre el empeine
  const cae = tv => (state.avatar.pants === 'wide' ? 0.026 : state.avatar.pants === 'jeans' ? 0.010 : 0) * ease(0.80, 1, tv) * sideSign;
  scene.add(mesh, cuff, skinMesh, sockMesh, accentMesh);
  return {
    mesh, cuff, skinMesh, sockMesh, accentMesh, sideSign, tube, raiz,
    knee: new THREE.Vector3(), muslo: { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0.1 },
    meshPoint: (u, v) => {
      const tv = v * HASTA[state.avatar.pants], a = u * TAU, i = Math.round(u * NU_PIERNA);
      if (tv >= RAIZ_PIERNA) return tube.punto(u, tv, radio(tv, a), cae(tv));
      const x = tv / RAIZ_PIERNA;
      if (i === 0) centro.copy(tube.punto(0, tv, 0));
      return raiz.unir(i, x * (2 - x), tube.punto(u, tv, radio(tv, a)), centro);
    },
    cuffPoint: (u, v) => {
      const pants = state.avatar.pants, a = u * TAU, reach = LEG_REACH[pants], lomo = 0.0035 * Math.sqrt(Math.sin(v * Math.PI));
      if (reach) { const tv = reach - 0.026 + v * 0.028; return tube.punto(u, tv, radio(Math.min(tv, reach), a) + 0.001 + lomo); }
      const [at, len, r] = LEG_CUFFS[pants] || LEG_CUFFS.cargo;
      const tv = at + v * len, atras = !CAE_SOBRE_CANA.includes(pants) ? 0 : 0.0095 * frente(a, rotula + Math.PI);
      return tube.punto(u, tv, (r + lomo) * legScaleAt(at) + atras);
    },
    skinPoint: (u, v) => {
      const tv = lerpN((LEG_REACH[state.avatar.pants] || 0.5) - 0.06, 0.80, v), a = u * TAU, f = frente(a, rotula), atras = frente(a, rotula + Math.PI);
      // Rótula, canilla recta adelante y gemelo atrás
      const r = PIEL_PIERNA(tv) + 0.0065 * bell(tv, 0.495, 0.040) * f - 0.004 * bell(tv, 0.66, 0.10) * f + 0.013 * bell(tv, 0.645, 0.075) * Math.pow(atras, 0.8) - 0.004 * bell(tv, 0.52, 0.03) * atras;
      return tube.punto(u, tv, r * legScaleAt(Math.min(tv, 0.7)));
    },
    sockPoint: (u, v) => {
      const tv = 0.715 + v * 0.20, a = u * TAU;
      return tube.punto(u, tv, (PIEL_PIERNA(tv) + 0.006 + 0.0025 * bell(v, 0.06, 0.07) + 0.006 * bell(tv, 0.70, 0.05) * frente(a, rotula + Math.PI)) * legScaleAt(0.7));
    },
    accentPoint: (u, v) => {
      // Lámina delgada: la mitad de los puntos queda afuera y la otra mitad, pegada a la tela
      const q = u * TAU, outer = Math.max(0, Math.cos(q)), swing = Math.sin(q), pants = state.avatar.pants;
      const rodillera = pants === 'straps';
      const tv = rodillera ? 0.425 + v * 0.145 : lerpN(0.10, pants === 'track' ? 0.885 : 0.745, v);
      const a = (rodillera ? rotula : 0) + swing * (rodillera ? 1.05 : 0.16);
      const alto = rodillera ? 0.004 + outer * (0.009 + 0.008 * Math.pow(Math.sin(v * Math.PI), 0.5)) : -0.001 + outer * 0.0046;
      const p = tube.punto(a / TAU, tv, (rodillera ? PIERNA[pants](tv) * legScaleAt(tv) + 0.007 : radio(tv, a)) + alto);
      if (tv >= RAIZ_PIERNA) return p;
      // Cerca de la cadera sigue la misma mezcla que la pierna
      const x = tv / RAIZ_PIERNA;
      centro.copy(tube.punto(0, tv, 0));
      return raiz.unir(0, x * (2 - x), tube.punto(a / TAU, tv, radio(tv, a) + alto), centro).addScaledVector(raiz.n[0], (outer * 0.0036 + 0.001) * (1 - x));
    }
  };
}

const _cadera = new THREE.Vector3(), _ladoPierna = new THREE.Vector3(), _abajo = new THREE.Vector3();
const muslos = [];
export function updateLeg(leg, hip, knee, ankle) {
  leg.knee.copy(knee);
  // El muslo nace un poco más adentro que la articulación
  _cadera.set(-leg.sideSign * 0.016, 0, 0).transformDirection(pelvisGroup.matrixWorld).multiplyScalar(0.016).add(hip);
  leg.tube.poner(_cadera, knee, ankle, pelvisGroup, REPOSO_PIERNA, _ladoPierna.set(leg.sideSign, 0, 0), leg.sideSign * Math.PI / 2);
  leg.raiz.preparar(torsoActivo.version, torsoActivo.asiento, leg.sideSign, a => a * leg.sideSign, 0);
  leg.raiz.ubicar(pelvisGroup.matrixWorld);
  leg.mesh.userData.update(leg.meshPoint);
  leg.raiz.alisar(leg.mesh, 4);
  if (leg.cuff.visible) leg.cuff.userData.update(leg.cuffPoint);
  if (leg.skinMesh.visible) leg.skinMesh.userData.update(leg.skinPoint);
  if (leg.sockMesh.visible) leg.sockMesh.userData.update(leg.sockPoint);
  if (leg.accentMesh.visible) leg.accentMesh.userData.update(leg.accentPoint);
  // Con los dos muslos listos, lo que cuelga de la polera o la chaqueta se apoya encima
  leg.muslo.a.copy(_cadera); leg.muslo.b.copy(knee); leg.muslo.r = evalLegRadius(0.2, Math.PI / 2);
  muslos[leg.sideSign > 0 ? 0 : 1] = leg.muslo;
  if (leg.sideSign < 0 && muslos[0]) ajustarBajos(muslos);
}

// --- BRAZOS. v va del hombro (0) a la muñeca (1); el codo queda en 0.52
const PIEL_BRAZO = perfil([[0, 0.050], [0.10, 0.0545], [0.20, 0.0510], [0.34, 0.0450], [0.46, 0.0385], [0.53, 0.0380], [0.63, 0.0415], [0.78, 0.0330], [0.92, 0.0240], [1.06, 0.0226]]);
const MANGA = {
  ajustada: perfil([[0, 0.055], [0.10, 0.0600], [0.26, 0.0550], [0.47, 0.0455], [0.55, 0.0460], [0.65, 0.0475], [0.82, 0.0395], [0.94, 0.0325], [1.06, 0.031]]),
  holgada: perfil([[0, 0.062], [0.10, 0.0720], [0.26, 0.0700], [0.45, 0.0620], [0.56, 0.0630], [0.70, 0.0620], [0.83, 0.0590], [0.90, 0.0480], [0.94, 0.0390], [1.06, 0.036]]),
  bomber: perfil([[0, 0.063], [0.10, 0.0750], [0.28, 0.0750], [0.46, 0.0670], [0.58, 0.0680], [0.74, 0.0680], [0.85, 0.0620], [0.91, 0.0470], [0.95, 0.0385], [1.06, 0.036]]),
  recta: perfil([[0, 0.060], [0.10, 0.0680], [0.28, 0.0640], [0.47, 0.0560], [0.58, 0.0555], [0.74, 0.0520], [0.92, 0.0470], [1.06, 0.045]]),
  corta: perfil([[0, 0.057], [0.10, 0.0660], [0.24, 0.0665], [0.40, 0.0690], [1.06, 0.069]]),
  ancha: perfil([[0, 0.060], [0.10, 0.0710], [0.26, 0.0760], [0.47, 0.0840], [1.06, 0.084]])
};
const ESTILO = { parka: 'holgada', hoodie: 'holgada', bomber: 'bomber', trench: 'recta', fitted: 'ajustada', short: 'corta', wideShort: 'ancha' };
const ARRUGA = { holgada: 1, bomber: 1.15, recta: 0.85, ajustada: 0.4 };

const aroB = { v: -1, dobla: -1, mangas: null };
function medirAroBrazo(v, dobla) {
  const corte = ESTILO[cuerpoActivo.mangas.style], k = ARRUGA[corte] || 0;
  aroB.v = v; aroB.dobla = dobla; aroB.mangas = cuerpoActivo.mangas; aroB.corta = Boolean(corte) && !k;
  aroB.r = (corte ? MANGA[corte] : PIEL_BRAZO)(v) * armScaleAt(v);
  aroB.vuelo = aroB.corta ? (corte === 'ancha' ? 0.0050 : 0.0022) * ease(0.12, 0.38, v) : 0;
  aroB.codo = 0.005 * bell(v, 0.52, 0.045) * dobla;
  // Pliegues grandes por dentro del codo y tela que se junta sobre el puño
  aroB.doblez = bell(v, 0.52, 0.10) * (0.35 + 0.65 * dobla) * 0.0075 * k;
  aroB.puno = bell(v, 0.80, 0.055) * 0.0055 * k;
}
function evalArmRadius(v, a, codo = -Math.PI / 2, dobla = 0.5) {
  if (aroB.v !== v || aroB.dobla !== dobla || aroB.mangas !== cuerpoActivo.mangas) medirAroBrazo(v, dobla);
  if (aroB.corta) return aroB.r + Math.sin(a * 3 + 1.2) * aroB.vuelo;
  if (cuerpoActivo.mangas.mode === 'bare') return aroB.r;
  const c = Math.cos(a - codo), punta = c > 0 ? c : 0;
  let r = aroB.r + aroB.codo * punta;
  if (aroB.doblez > 1e-5) r += Math.sin((v - 0.5) * 60 + c * 1.8) * (0.25 + 0.75 * (1 - punta)) * aroB.doblez;
  if (aroB.puno > 1e-5) r += Math.sin((v - 0.9) * 66 + Math.cos(a) * 1.5) * aroB.puno;
  return r;
}

// Grosor de la tela en un punto (0 a 1), para apoyar un brazo o una mano sobre la pierna
export const radioPierna = v => evalLegRadius(v, Math.PI / 2);
export const radioBrazo = v => evalArmRadius(v, 0);

const NU_BRAZO = 20, RAIZ_BRAZO = 0.17, R2 = Math.SQRT1_2;
// Brazo en reposo: a medio camino entre colgando y en cruz, así el tubo se tuerce lo menos posible
const REPOSO_BRAZO = { 1: new THREE.Vector3(R2, -R2, 0), '-1': new THREE.Vector3(-R2, -R2, 0) };
const LATERAL_BRAZO = { 1: new THREE.Vector3(R2, R2, 0), '-1': new THREE.Vector3(R2, -R2, 0) };

function createArmRig(sideSign) {
  const mesh = createSurface(NU_BRAZO, 40, parkaSleeveMat, null, true);
  const cuff = createSurface(18, 4, parkaCuffMat, null, true);
  const skinMesh = createSurface(NU_BRAZO, 30, paleSkinMat, null, true);
  skinMesh.visible = false;
  hundirRaiz(mesh, 0.10, 0.45); hundirRaiz(skinMesh, 0.10, 0.25);
  contornear(mesh, true); contornear(skinMesh, true); contornear(cuff, true);
  const tube = crearMiembro(0.22), raiz = crearRaiz(NU_BRAZO), centro = new THREE.Vector3();
  const hand = crearMano(sideSign);
  scene.add(mesh, cuff, skinMesh, hand);
  const conRaiz = (u, tv, r) => {
    const p = tube.punto(u, tv, r);
    if (tv >= RAIZ_BRAZO) return p;
    const i = Math.round(u * NU_BRAZO), x = tv / RAIZ_BRAZO, arriba = 0.5 + 0.5 * Math.cos(u * TAU) * sideSign;
    if (i === 0) { centro.copy(tube.punto(0, tv, 0)); tube.punto(u, tv, r); } // p es siempre el mismo vector
    return raiz.unir(i, x * (2 - x), p, centro, 0.010 * arriba * (1 - rig.sube)); // el bulto es el deltoides
  };
  const radio = (v, a) => evalArmRadius(v, a, tube.haciaFuera, tube.doblez);
  const rig = {
    mesh, cuff, skinMesh, hand, sideSign, tube, raiz,
    tapa: false, // cierra la boca de la manga alrededor de la muñeca (en la banca y el Modo escena, donde la mano se dobla)
    sube: 0, // cuánto está levantado el brazo (0 colgando, 1 en cruz o más arriba)
    meshPoint: (u, v) => {
      const m = cuerpoActivo.mangas, tv = m.mode === 'short' ? v * m.reach : v * 0.965;
      if (rig.tapa && v > 0.999 && m.mode === 'long' && !cuff.visible) return tube.punto(u, 0.962, 0.0195 * cuerpoActivo.spec.hand);
      return conRaiz(u, tv, radio(tv, u * TAU));
    },
    cuffPoint: (u, v) => {
      const m = cuerpoActivo.mangas, lomo = Math.sqrt(Math.sin(v * Math.PI));
      if (m.mode === 'short') { const tv = m.reach - 0.030 + v * 0.032; return tube.punto(u, tv, radio(Math.min(tv, m.reach), u * TAU) + 0.0008 + lomo * 0.002); }
      if (rig.tapa && v > 0.999) return tube.punto(u, 0.968, 0.0195 * cuerpoActivo.spec.hand);
      const base = { fitted: 0.0325, trench: 0.0470 }[m.style] || 0.0375;
      return tube.punto(u, 0.905 + v * 0.075, (base + lomo * 0.0035) * armScaleAt(0.95));
    },
    skinPoint: (u, v) => {
      const m = cuerpoActivo.mangas, tv = m.mode === 'short' ? lerpN(m.reach - 0.07, 1.0, v) : v, a = u * TAU, punta = frente(a, tube.haciaFuera);
      const r = PIEL_BRAZO(tv) + 0.004 * bell(tv, 0.52, 0.03) * punta + 0.005 * bell(tv, 0.26, 0.09) * (1 - punta) * tube.doblez;
      return conRaiz(u, tv, r * munecaAt(tv));
    }
  };
  return rig;
}

/* Tela de la manga. Con rayas, cada punto de la sisa parte en la misma raya que el torso a esa altura y, hacia el
   ruedo, las rayas se enderezan alrededor del brazo. Las demás telas van de 0 (hombro) a 1 (muñeca). */
export function calzarManga({ mesh, sideSign }) {
  const uv = mesh.geometry.attributes.uv, { sisa } = torsoActivo, rayas = cuerpoActivo.mangas.mat === innerPrintMat && torsoActivo.rayas, cols = NU_BRAZO + 1, filas = uv.count / cols;
  for (let i = 0; i < uv.count; i++) {
    const v = Math.floor(i / cols) / (filas - 1);
    if (!rayas) { uv.setY(i, v); continue; }
    const a = (i % cols) / NU_BRAZO * TAU, h = lerpN(sisa.altura(sideSign > 0 ? a : Math.PI - a), sisa.altura(0) - v * cuerpoActivo.mangas.reach * (UARM_LEN + FARM_LEN) * talla.brazo / talla.tronco, ease(0, 0.6, v));
    uv.setY(i, (h - rayas.ruedo) / rayas.alto);
  }
  uv.needsUpdate = true;
}

const _hombro = new THREE.Vector3(), _antebrazo = new THREE.Vector3(), _pecho = new THREE.Quaternion(), _gira = new THREE.Quaternion(), _pos = new THREE.Vector3(), _esc = new THREE.Vector3();
export function updateArm(arm, shoulder, elbow, wrist, chestRight) {
  const { sideSign } = arm, larga = cuerpoActivo.mangas.mode;
  // Al levantar el brazo el centro del tubo baja, para que el hombro siga la línea del cuello en vez de abultarse
  _pos.setFromMatrixColumn(chestPivot.matrixWorld, 1).normalize();
  arm.sube = ease(-0.75, 0.25, _antebrazo.subVectors(elbow, shoulder).normalize().dot(_pos));
  _hombro.copy(shoulder).addScaledVector(chestRight, -sideSign * 0.010).addScaledVector(_pos, -0.026 * arm.sube);
  arm.tube.poner(_hombro, elbow, wrist, chestPivot, REPOSO_BRAZO[sideSign], LATERAL_BRAZO[sideSign]);
  arm.raiz.preparar(torsoActivo.version, torsoActivo.sisa, sideSign, a => (sideSign > 0 ? a : Math.PI - a), 0.31);
  arm.raiz.ubicar(chestPivot.matrixWorld);
  if (arm.mesh.visible) { arm.mesh.userData.update(arm.meshPoint); arm.raiz.alisar(arm.mesh, larga === 'short' ? 6 : 3); }
  if (arm.cuff.visible) arm.cuff.userData.update(arm.cuffPoint);
  if (arm.skinMesh.visible) { arm.skinMesh.userData.update(arm.skinPoint); if (larga === 'bare') arm.raiz.alisar(arm.skinMesh, 3); }
  // La mano sigue al antebrazo sin perder el frente del pecho: el pulgar queda adelante
  chestPivot.matrixWorld.decompose(_pos, _pecho, _esc);
  _antebrazo.subVectors(wrist, elbow).normalize().applyQuaternion(_gira.copy(_pecho).invert());
  arm.hand.position.copy(wrist);
  arm.hand.quaternion.copy(_pecho).multiply(_gira.setFromUnitVectors(_abajo.set(0, -1, 0), _antebrazo));
}

export const legL = createLegRig(1);
export const legR = createLegRig(-1);
export const armL = createArmRig(1);
export const armR = createArmRig(-1);
