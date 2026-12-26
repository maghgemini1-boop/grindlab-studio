/* Lleva el cuerpo ya armado a otras medidas sin rehacer sus mallas, para que se vea mientras se arrastra un control.
   Piernas, brazos y cabeza salen exactos. La ropa del torso se vuelve a cortar, con las mismas funciones con que se armó, solo
   en unas pocas medidas (`cortes`), a lo más una por cuadro, y entre ellas se mezcla. El asiento del pantalón y el cuello se
   ensanchan. Al soltar se arma de verdad (rebuildAvatar): lo que cambia ahí son milímetros. */
import { state } from '../estado/estado.js';
import { ease, lerpN } from '../util/matematica.js';
import { ponerCuerpo } from './armado.js';
import { cuerpoActivo, getAvatarBodySpec } from './cuerpos.js';
import { headBaseGroup, seatGroup } from './esqueleto.js';
import { MEDIDAS } from './proporciones.js';
import { cuerpoEn, olvidarMedidas, torsoActivo, torsoParts } from './torso.js';

const CADA = 0.25; // distancia entre cortes
const CUELLO = 0.50; // la estatura y la cabeza cambian el torso solo de aquí para arriba
const MENTON = 0.05; // en la cabeza: de aquí para abajo es cuello
let molde = null; // el cuerpo como se armó

const mallas = (grupo, sirve = () => true) => grupo.children.filter(m => m.geometry && m.geometry.attributes.normal).map(({ geometry: { attributes: { position, normal } } }) => {
  const p = position.array.slice(), n = normal.array.slice(), cuales = [];
  for (let i = 0; i < p.length; i += 3) if (sirve(p[i + 1])) cuales.push(i);
  return { position, normal, p, n, cuales };
}).filter(m => m.cuales.length);
const cadera = spec => [cuerpoEn(spec, -0.02), cuerpoEn(spec, 0.09)];
function guardarMolde(spec, medidas) {
  molde = {
    primera: torsoParts[0], medidas, cuello: spec.cuello, cadera: cadera(spec), prop: null, puntos: [], cortes: new Map(),
    asiento: mallas(seatGroup), cabeza: mallas(headBaseGroup, y => y < MENTON)
  };
}
// Ensancha una malla desde como se armó: medida(y, z) da [ancho, hondo]; centro = dónde está su eje en z
function ensanchar({ position, normal, p, n, cuales }, medida, centro = 0) {
  const a = position.array, b = normal.array;
  for (const i of cuales) {
    const [ancho, hondo] = medida(p[i + 1], p[i + 2]);
    a[i] = p[i] * ancho; a[i + 2] = centro + (p[i + 2] - centro) * hondo;
    const x = n[i] / ancho, y = n[i + 1], z = n[i + 2] / hondo, l = Math.hypot(x, y, z) || 1;
    b[i] = x / l; b[i + 1] = y / l; b[i + 2] = z / l;
  }
  position.needsUpdate = normal.needsUpdate = true;
}

// El cuerpo con otras medidas, en el mismo objeto: las prendas miden con él
function medirCon(spec, avatar) {
  const real = state.avatar;
  state.avatar = avatar;
  try { Object.assign(spec, getAvatarBodySpec()); } finally { state.avatar = real; }
  olvidarMedidas();
  torsoActivo.alMedir.forEach(fn => fn());
}
// Seis números por punto: dónde va en el torso y, si sigue a la cabeza, dónde va en ella
const anotar = (d, o, p) => { d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; if (p.cabeza) { d[o + 3] = p.cabeza.x; d[o + 4] = p.cabeza.y; d[o + 5] = p.cabeza.z; } };
function cortar(puntos) {
  const d = new Float32Array(puntos.length * 6);
  puntos.forEach(({ parte: { fn, cols, filas }, i }, k) => { const c = i % cols; anotar(d, k * 6, fn(c / (cols - 1), (i - c) / cols / (filas - 1))); });
  return d;
}
function elegirPuntos(prop) {
  const { medidas } = molde, puntos = molde.puntos = [];
  torsoParts.forEach(parte => parte.rest.forEach((r, i) => { if (prop === 'contextura' || r.y > CUELLO) puntos.push({ parte, r, i }); }));
  const d = new Float32Array(puntos.length * 6);
  puntos.forEach(({ r }, k) => anotar(d, k * 6, r));
  molde.prop = prop;
  molde.cortes = new Map([[medidas[prop], d]]);
}

export function amoldar() {
  const spec = cuerpoActivo.spec, { avatar } = state, ahora = Object.fromEntries(MEDIDAS.map(m => [m, avatar[m]]));
  if (!molde || molde.primera !== torsoParts[0]) return; // sin molde no se sabe de dónde se parte
  const prop = MEDIDAS.find(m => ahora[m] !== molde.medidas[m]) || molde.prop;
  if (!prop) return;
  if (prop !== molde.prop) elegirPuntos(prop);
  const v = ahora[prop], { cortes, puntos } = molde;
  const vecinos = () => { let a = -Infinity, b = Infinity; for (const c of cortes.keys()) { if (c <= v) a = Math.max(a, c); if (c >= v) b = Math.min(b, c); } return [a, b]; };
  let [a, b] = vecinos();
  if (b - a > CADA + 1e-6) { // falta un corte cerca: primero hacia donde no hay nada
    const c = (a === -Infinity || (b !== Infinity && b - v > v - a) ? Math.floor(v / CADA) : Math.ceil(v / CADA)) * CADA;
    if (!cortes.has(c)) { medirCon(spec, { ...avatar, [prop]: c }); cortes.set(c, cortar(puntos)); }
    [a, b] = vecinos();
  }
  medirCon(spec, avatar);
  ponerCuerpo(spec);
  const da = cortes.get(a) || cortes.get(b), db = cortes.get(b) || da, t = a === b || da === db ? 0 : (v - a) / (b - a);
  puntos.forEach(({ r }, k) => {
    const o = k * 6;
    r.x = lerpN(da[o], db[o], t); r.y = lerpN(da[o + 1], db[o + 1], t); r.z = lerpN(da[o + 2], db[o + 2], t);
    if (r.cabeza) { r.cabeza.x = lerpN(da[o + 3], db[o + 3], t); r.cabeza.y = lerpN(da[o + 4], db[o + 4], t); r.cabeza.z = lerpN(da[o + 5], db[o + 5], t); }
  });
  const _m = [1, 1];
  if (prop === 'contextura') {
    const [c0, b0] = molde.cadera, [c1, b1] = cadera(spec);
    molde.asiento.forEach(m => ensanchar(m, (y, z) => {
      const k = ease(-0.02, 0.09, y), e = z > 0 ? 1 : 2;
      _m[0] = lerpN(c1[0] / c0[0], b1[0] / b0[0], k);
      _m[1] = lerpN(c1[e] / c0[e], b1[e] / b0[e], k);
      return _m;
    }));
  }
  const kc = spec.cuello / molde.cuello;
  molde.cabeza.forEach(m => ensanchar(m, y => { _m[0] = _m[1] = 1 + (kc - 1) * ease(MENTON, 0.02, y); return _m; }, -0.013));
  torsoActivo.version++;
  torsoActivo.pose = '';
}
/* Antes del primer movimiento, con el cuerpo todavía como se armó */
export function empezarMolde() {
  guardarMolde(cuerpoActivo.spec, Object.fromEntries(MEDIDAS.map(m => [m, state.avatar[m]])));
}
