// Lista completa de trucos y copia de poses
import { TRICKS } from '../datos/trucos.js';
import { guardado } from './guardado.js';
import { normalizarPose, tienePose } from './pose.js';

function getAllBaseIds() {
  return [...Object.keys(TRICKS), ...Object.keys(guardado.customTricks)];
}
export function ensureFullTrickOrder() {
  const allBase = getAllBaseIds();
  const baseSet = new Set(allBase);
  const out = [];
  const seen = new Set();
  for (const id of guardado.trickOrder) {
    if (baseSet.has(id) && !seen.has(id)) {
      out.push(id);
      seen.add(id);
    }
  }
  for (const id of allBase) {
    if (!seen.has(id)) {
      out.push(id);
      seen.add(id);
    }
  }
  return out;
}
export function getTrickIds() {
  const allBase = getAllBaseIds();
  const hiddenSet = new Set(guardado.hiddenTricks.filter(id => Boolean(TRICKS[id])));
  let visible = allBase.filter(id => !hiddenSet.has(id));
  if (visible.length === 0) visible = allBase;
  const visibleSet = new Set(visible);
  const ordered = [];
  const seen = new Set();
  for (const id of guardado.trickOrder) {
    if (visibleSet.has(id) && !seen.has(id)) {
      ordered.push(id);
      seen.add(id);
    }
  }
  for (const id of visible) {
    if (!seen.has(id)) {
      ordered.push(id);
      seen.add(id);
    }
  }
  return ordered;
}
export function isTrickOrderCustom() {
  const allBase = getAllBaseIds();
  const hiddenSet = new Set(guardado.hiddenTricks.filter(id => Boolean(TRICKS[id])));
  let defaultVisible = allBase.filter(id => !hiddenSet.has(id));
  if (defaultVisible.length === 0) defaultVisible = allBase;
  const current = getTrickIds();
  if (current.length !== defaultVisible.length) return false;
  for (let i = 0; i < current.length; i++) {
    if (current[i] !== defaultVisible[i]) return true;
  }
  return false;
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
export function getAllTricksList() {
  return getTrickIds().map(id => getTrickById(id)).filter(Boolean);
}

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
