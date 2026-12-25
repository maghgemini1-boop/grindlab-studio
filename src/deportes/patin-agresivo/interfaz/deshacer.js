// Deshacer y rehacer poses
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { guardado } from '../estado/guardado.js';
import { clonePose, extractPoseFromEntry } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { buildDefaultPoseFor, getPoseStorageKey } from '../estado/pose-activa.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { snapToGrindStudyPose } from './calibrador.js';
import { syncUI } from './sincronizar.js';
import { isAnyModalOpen } from './teclado.js';

// --- Deshacer y rehacer: un historial por truco y variación
const POSE_HISTORY_MAX = 60;
const poseHistory = new Map(); // clave -> { past, future, last }
const poseSignature = p => JSON.stringify(['ledgeFoot', 'outerFoot', 'body'].map(part => Object.entries(p[part]).sort((a, b) => (a[0] < b[0] ? -1 : 1))));
const samePose = (a, b) => poseSignature(a) === poseSignature(b);

function getPoseHistory(key = getPoseStorageKey()) {
  if (!poseHistory.has(key)) poseHistory.set(key, { past: [], future: [], last: null });
  return poseHistory.get(key);
}
// Se llama al terminar cada gesto: todo el arrastre de un control cuenta como un solo paso.
export function recordPoseStep() {
  const h = getPoseHistory();
  const now = clonePose(state.activePose);
  if (h.last && !samePose(h.last, now)) {
    h.past.push(h.last);
    if (h.past.length > POSE_HISTORY_MAX) h.past.shift();
    h.future = [];
  }
  h.last = now;
  syncUndoButtons();
}
function stepPoseHistory(dir) {
  recordPoseStep(); // incluye un cambio que aún no se había registrado
  const h = getPoseHistory();
  const from = dir < 0 ? h.past : h.future, to = dir < 0 ? h.future : h.past;
  if (!from.length) return;
  to.push(h.last);
  h.last = from.pop();
  state.activePose = clonePose(h.last);
  const saved = extractPoseFromEntry(guardado.customPoses[getPoseStorageKey()]) || buildDefaultPoseFor(state.activeTrickId, state.variation);
  state.poseDirty = !samePose(clonePose(saved), h.last);
  if (!state.switchUpActive) snapToGrindStudyPose();
  syncUI();
  updateSceneForProgress(state.progress);
  syncUndoButtons();
}
function syncUndoButtons() {
  const h = getPoseHistory();
  [['btn-pose-undo', h.past], ['btn-pose-redo', h.future]].forEach(([id, list]) => {
    const b = document.getElementById(id);
    b.disabled = list.length === 0;
    b.classList.toggle('opacity-35', b.disabled);
  });
}

export function conectarDeshacer() {
  document.getElementById('btn-pose-undo').addEventListener('click', () => stepPoseHistory(-1));
  document.getElementById('btn-pose-redo').addEventListener('click', () => stepPoseHistory(1));
  ['change', 'click', 'dblclick'].forEach(type => document.addEventListener(type, () => { if (!IS_READ_ONLY) recordPoseStep(); }));
  window.addEventListener('keydown', e => {
    if (IS_READ_ONLY || !(e.ctrlKey || e.metaKey) || e.altKey || isAnyModalOpen()) return;
    if (state.sheet !== 'estudio' || state.studioTab !== 'pose') return;
    const el = e.target, typing = el && (el.isContentEditable || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type !== 'range'));
    if (typing) return;
    const k = e.key.toLowerCase();
    if (k !== 'z' && k !== 'y') return;
    e.preventDefault();
    stepPoseHistory(k === 'y' || e.shiftKey ? 1 : -1);
  });
}
