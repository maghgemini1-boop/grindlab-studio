/* Una pose siempre sale de aquí completa y sana. Los datos llegan de archivos importados, del navegador o de
   respaldos viejos: lo que falte se toma de la pose de fábrica, y lo que no sea un número normal se descarta. */
import { TRICKS } from '../datos/trucos.js';

const SUPERFICIES = new Set(['soul', 'grove_ext', 'hblock', 'grove_int', 'negative', 'air']);
const BRAZOS = new Set(['balance', 'soul', 'mizou', 'compact']);
const CUERPO = {
  pelvisZ: 0, pelvisPitch: 7, pelvisRoll: 0,
  torsoSideLean: 0, chestTwist: 0, spineCurve: 0,
  torsoOffsetY: 0, torsoOffsetX: 0, torsoOffsetZ: 0,
  headPitch: 0, armHeight: 0, legSpread: 0,
  ledgeKneeExt: 0, ledgeKneeX: 0, ledgeKneeZ: 0, ledgeKneeY: 0,
  outerKneeExt: 0, outerKneeX: 0, outerKneeZ: 0, outerKneeY: 0
};
const GRADOS = new Set(['yaw', 'pitch', 'roll', 'pelvisPitch', 'pelvisRoll', 'torsoSideLean', 'torsoLean', 'torsoYaw', 'chestTwist', 'spineCurve', 'headPitch', 'headYaw']);
// Topes amplios, bastante más allá de los deslizadores: solo frenan valores absurdos
const tope = (k, v) => {
  if (k === 'pelvisY') return Math.min(3, Math.max(0.3, v));
  const max = GRADOS.has(k) ? 360 : 3;
  return Math.min(max, Math.max(-max, v));
};
const esObjeto = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const PROHIBIDAS = new Set(['__proto__', 'prototype', 'constructor']);

// Copia los números que sirven, en su mismo orden, y completa los que falten
function numeros(raw, fabrica, partida = {}) {
  const out = { ...partida };
  if (esObjeto(raw)) Object.keys(raw).forEach(k => { if (!PROHIBIDAS.has(k) && Number.isFinite(raw[k])) out[k] = tope(k, raw[k]); });
  Object.keys(fabrica).forEach(k => { if (typeof fabrica[k] === 'number' && out[k] === undefined) out[k] = fabrica[k]; });
  return out;
}
function pie(raw, fabrica) {
  const surface = esObjeto(raw) && SUPERFICIES.has(raw.surface) ? raw.surface : fabrica.surface;
  return { surface, ...numeros(raw, fabrica) };
}
export function normalizarPose(raw, fabrica = TRICKS.soul.pose) {
  const p = esObjeto(raw) ? raw : {}, body = numeros(p.body, fabrica.body, CUERPO);
  body.armStyle = esObjeto(p.body) && BRAZOS.has(p.body.armStyle) ? p.body.armStyle : fabrica.body.armStyle;
  return { ledgeFoot: pie(p.ledgeFoot, fabrica.ledgeFoot), outerFoot: pie(p.outerFoot, fabrica.outerFoot), body };
}
export const tienePose = p => esObjeto(p) && esObjeto(p.ledgeFoot) && esObjeto(p.outerFoot) && esObjeto(p.body);

// Poses guardadas ("truco:variante" -> ficha). Una ficha sin pose no sirve: ese truco usa la de fábrica
export function normalizarPoses(raw) {
  const out = {};
  if (!esObjeto(raw)) return out;
  Object.entries(raw).forEach(([clave, ficha]) => {
    if (PROHIBIDAS.has(clave) || !esObjeto(ficha)) return;
    const base = TRICKS[clave.split(':')[0]], fabrica = base ? base.pose : undefined;
    if (tienePose(ficha.pose)) {
      out[clave] = { ...ficha, pose: normalizarPose(ficha.pose, fabrica) };
      if (ficha.params !== undefined && !esObjeto(ficha.params)) delete out[clave].params;
    } else if (tienePose(ficha)) out[clave] = normalizarPose(ficha, fabrica);
  });
  return out;
}
const TEXTOS = ['name', 'family', 'difficulty', 'note', 'description'];
const soloTextos = ficha => { const t = { ...ficha }; TEXTOS.forEach(k => { if (t[k] !== undefined && typeof t[k] !== 'string') delete t[k]; }); return t; };
export function normalizarTrucos(raw) {
  const out = {};
  if (!esObjeto(raw)) return out;
  Object.entries(raw).forEach(([id, ficha]) => {
    if (PROHIBIDAS.has(id) || TRICKS[id] || !esObjeto(ficha)) return;
    const t = soloTextos(ficha);
    out[id] = { ...t, id, name: (t.name || '').trim() || 'Sin nombre', pose: normalizarPose(ficha.pose) };
  });
  return out;
}
export function normalizarFichas(raw) {
  const out = {};
  if (esObjeto(raw)) Object.entries(raw).forEach(([id, ficha]) => { if (!PROHIBIDAS.has(id) && esObjeto(ficha)) out[id] = soloTextos(ficha); });
  return out;
}
