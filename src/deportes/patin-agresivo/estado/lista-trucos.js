// Lista completa de trucos y copia de poses
import { TRICKS } from '../datos/trucos.js';
import { guardado } from './guardado.js';
import { normalizarPose, tienePose } from './pose.js';

function getAllBaseIds() {
  return [...Object.keys(TRICKS), ...Object.keys(guardado.customTricks)];
}
/* Un truco de la familia Soul aparece en tres categorías: Soul, Topside y Negative. Cada aparición es una versión
   ("mizou:normal", "mizou:topside") que se quita, se ordena y se llama por su cuenta, sin tocar a las otras.
   En guardado.hiddenTricks, un id solo ("mizou") es un truco quitado entero, como se guardaba antes. */
const VERSIONES = ['normal', 'topside', 'negative'];
export const esCategoriaDeVersion = categoria => categoria === 'topside' || categoria === 'negative';
export const esVersion = (t, variacion) => Boolean(t && t.family === 'soul' && esCategoriaDeVersion(variacion));
const estaQuitado = (id, variacion = 'normal') => guardado.hiddenTricks.includes(id) || guardado.hiddenTricks.includes(`${id}:${variacion}`);
const partir = clave => { const i = clave.lastIndexOf(':'); return i > 0 && VERSIONES.includes(clave.slice(i + 1)) ? [clave.slice(0, i), clave.slice(i + 1)] : [clave, '']; };

// ¿Se puede elegir ese truco con esa variación?
export function versionDisponible(id, variacion = 'normal') {
  const t = getTrickById(id);
  return Boolean(t) && !estaQuitado(id, esVersion(t, variacion) ? variacion : 'normal');
}
export function quitarVersion(id, variacion = 'normal') {
  const t = getTrickById(id), clave = t && t.family === 'soul' ? `${id}:${variacion}` : id;
  if (t && !estaQuitado(id, variacion)) guardado.hiddenTricks.push(clave);
}
// Lo que está quitado de una categoría: [{ id, variacion, entrada }]. Con "all", todo
export function quitadosDe(categoria) {
  return guardado.hiddenTricks.flatMap(entrada => {
    const [id, una] = partir(entrada), t = getTrickById(id);
    if (!t) return [];
    return (una ? [una] : t.family === 'soul' ? VERSIONES : ['normal'])
      .filter(v => v === 'normal' || esVersion(t, v))
      .filter(v => categoria === 'all' || (categoria === 'custom' && v === 'normal' && t.isCustom) || categoria === (v === 'normal' ? t.family : v))
      .map(variacion => ({ id, variacion, entrada }));
  });
}
// Trae de vuelta lo de una categoría; lo quitado de las otras sigue quitado. Devuelve cuántos trucos volvieron
export function restaurarDe(categoria) {
  const vuelven = quitadosDe(categoria), claves = new Set(vuelven.map(q => `${q.id}:${q.variacion}`));
  guardado.hiddenTricks = guardado.hiddenTricks.flatMap(entrada => {
    if (!vuelven.some(q => q.entrada === entrada)) return [entrada];
    const [id, una] = partir(entrada);
    return una || getTrickById(id).family !== 'soul' ? [] : VERSIONES.map(v => `${id}:${v}`).filter(k => !claves.has(k));
  });
  return new Set(vuelven.map(q => q.id)).size;
}

/* El orden: primero los ids, que mandan en Soul, Groove, Todos y la página pública; al final van claves "id:topside" e
   "id:negative", que solo ordenan esas dos categorías (también para los trucos creados ahí). */
export function ensureFullTrickOrder() {
  const allBase = getAllBaseIds(), baseSet = new Set(allBase);
  const ids = guardado.trickOrder.filter(id => baseSet.has(id));
  const claves = guardado.trickOrder.filter(k => { const [id, v] = partir(k); return !baseSet.has(k) && esCategoriaDeVersion(v) && baseSet.has(id); });
  return [...new Set([...ids, ...allBase, ...claves])];
}
export function todosLosIds() {
  const baseSet = new Set(getAllBaseIds());
  return ensureFullTrickOrder().filter(id => baseSet.has(id));
}
export function idsEnOrden(categoria) {
  const ids = todosLosIds();
  if (!esCategoriaDeVersion(categoria)) return ids;
  const lugar = new Map(guardado.trickOrder.map((k, i) => [k, i])), de = id => lugar.get(`${id}:${categoria}`) ?? Infinity;
  const propios = ids.filter(id => { const f = getTrickById(id).family; return f === 'soul' || f === categoria; });
  return propios.map((id, i) => [de(id), i, id]).sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] - b[0])).map(x => x[2]);
}
export function guardarOrden(categoria, ids) {
  const full = ensureFullTrickOrder(), base = new Set(getAllBaseIds());
  guardado.trickOrder = esCategoriaDeVersion(categoria)
    ? [...full.filter(k => base.has(k) || partir(k)[1] !== categoria), ...ids.map(id => `${id}:${categoria}`)]
    : [...ids, ...full.filter(k => !base.has(k))];
}
export function getTrickIds() {
  const ids = todosLosIds(), visible = ids.filter(id => !estaQuitado(id));
  return visible.length ? visible : ids;
}
export function isTrickOrderCustom() {
  const base = getAllBaseIds();
  return ensureFullTrickOrder().some((id, i) => id !== base[i]);
}
export function getTrickById(id) {
  const base = TRICKS[id] || guardado.customTricks[id];
  if (!base) return null;
  const meta = guardado.trickMeta[id];
  return {
    ...base,
    name: (meta && meta.name) ? meta.name : base.name,
    family: (meta && meta.family) ? meta.family : (base.family || 'custom'),
    difficulty: (meta && meta.difficulty) ? meta.difficulty : (base.difficulty || 'intermedio'),
    note: (meta && typeof meta.note === 'string') ? meta.note : (base.note || ''),
    description: (meta && typeof meta.description === 'string') ? meta.description : (base.description || ''),
    isCustom: Boolean(guardado.customTricks[id])
  };
}
/* La ficha de una versión: la del truco, más lo que se le haya cambiado solo a ella (nombre, dificultad, notas).
   Mientras no tenga algo propio, sigue al original. */
export function getTrickVersion(id, variacion = 'normal') {
  const t = getTrickById(id);
  if (!esVersion(t, variacion)) return t;
  const suya = guardado.trickMeta[`${id}:${variacion}`] || {}, version = { ...t, nombrePropio: Boolean(suya.name) };
  ['name', 'difficulty', 'note', 'description'].forEach(k => { if (suya[k] !== undefined) version[k] = suya[k]; });
  return version;
}
export function getAllTricksList() {
  return getTrickIds().map(id => getTrickById(id)).filter(Boolean);
}

// Todo lo que se puede elegir de la lista: los trucos, y las versiones Topside y Negative que tienen su pose guardada
export function trucosParaElegir() {
  const versiones = ['topside', 'negative'].flatMap(v => idsEnOrden(v)
    .filter(id => esVersion(getTrickById(id), v) && versionDisponible(id, v) && guardado.customPoses[`${id}:${v}`])
    .map(id => ({ t: getTrickVersion(id, v), variacion: v })));
  return [...getAllTricksList().map(t => ({ t, variacion: 'normal' })), ...versiones];
}
export const sePuedeElegir = (id, variacion) => trucosParaElegir().some(x => x.t.id === id && x.variacion === variacion);

// Copia completa y sana: ver normalizarPose
export const clonePose = p => normalizarPose(p);

// En un Switch-Up se piden varias poses por cuadro: cada ficha se revisa una sola vez y después solo se copia
const revisadas = new WeakMap();
export function extractPoseFromEntry(entry) {
  if (!entry) return null;
  const pose = tienePose(entry.pose) ? entry.pose : tienePose(entry) ? entry : null;
  if (!pose) return null;
  if (!revisadas.has(pose)) revisadas.set(pose, normalizarPose(pose, TRICKS[entry.trickId] ? TRICKS[entry.trickId].pose : undefined));
  const sana = revisadas.get(pose);
  return { ledgeFoot: { ...sana.ledgeFoot }, outerFoot: { ...sana.outerFoot }, body: { ...sana.body } };
}
export function extractParamsFromEntry(entry) {
  return (entry && entry.params) ? entry.params : null;
}
function inferFootMetaFromPose(fp) {
  const isAir = fp.surface === 'air';
  const pos = isAir ? 'air' : (fp.z >= 0.05 ? 'front' : 'back');
  let angle = 'plano';
  if (!isAir) {
    if (fp.pitch <= -12) angle = 'toeup';
    else if (fp.pitch >= 12) angle = 'toedown';
    else if (fp.roll >= 24) angle = 'backlean';
    else if (fp.roll <= -24) angle = 'fwdlean';
  }
  return { pos, surface: fp.surface, angle };
}
// Los dos pies juntos: si ambos apoyan, el de más adelante es "front" y el otro "back"
export function inferFeetMetaFromPose(pose) {
  const ledgeFoot = inferFootMetaFromPose(pose.ledgeFoot), outerFoot = inferFootMetaFromPose(pose.outerFoot);
  if (ledgeFoot.pos !== 'air' && ledgeFoot.pos === outerFoot.pos) {
    const ledgeFirst = pose.ledgeFoot.z >= pose.outerFoot.z;
    ledgeFoot.pos = ledgeFirst ? 'front' : 'back';
    outerFoot.pos = ledgeFirst ? 'back' : 'front';
  }
  return { ledgeFoot, outerFoot };
}
