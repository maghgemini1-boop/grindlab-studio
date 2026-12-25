// Pose que se está usando: cargar y guardar
import { saveCustomPoses } from './estado-patin.js';
import { TRICKS } from '../datos/trucos.js';
import { guardado } from './guardado.js';
import {
  clonePose, extractParamsFromEntry, extractPoseFromEntry, getTrickById, inferFootMetaFromPose
} from './lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { normalizeEntrySpinForCurrentTrick } from './giros.js';

export function trickSupportsVariation(t) {
  return Boolean(t && (t.family === 'soul' || t.family === 'custom'));
}

export function getPoseStorageKey(trickId = state.activeTrickId, variation = state.variation) {
  const t = getTrickById(trickId);
  const effVar = trickSupportsVariation(t) ? variation : 'normal';
  return `${trickId}:${effVar}`;
}

export function buildDefaultPoseFor(trickId, variation = 'normal') {
  if (trickId === 'custom') {
    return clonePose(state.manualBasePose || state.activePose);
  }
  const t = getTrickById(trickId) || TRICKS.soul;
  const p = clonePose(t.pose);
  if (trickSupportsVariation(t)) {
    if (variation === 'topside') {
      p.ledgeFoot.surface = 'grove_ext';
      p.ledgeFoot.roll = 52;
      p.ledgeFoot.x = -0.02;
      p.body.pelvisX -= 0.08;
      p.body.pelvisY = Math.max(0.85, p.body.pelvisY - 0.06);
    } else if (variation === 'negative') {
      p.ledgeFoot.surface = 'negative';
      p.ledgeFoot.roll = -46;
      p.ledgeFoot.x = 0.03;
      p.body.pelvisX += 0.04;
      p.body.pelvisY = Math.max(0.85, p.body.pelvisY - 0.04);
    }
  }
  return p;
}

export function loadPoseForCurrentTrick() {
  if (state.activeTrickId === 'custom') {
    if (state.manualBasePose) state.activePose = clonePose(state.manualBasePose);
    state.poseDirty = false;
    return;
  }
  const key = getPoseStorageKey();
  const saved = guardado.customPoses[key];
  const savedPose = extractPoseFromEntry(saved);
  if (savedPose) {
    state.activePose = savedPose;
    const savedParams = extractParamsFromEntry(saved);
    if (savedParams) {
      if (savedParams.startMode) state.startMode = savedParams.startMode;
      if (savedParams.entryMode) state.entryMode = savedParams.entryMode;
      if (Number.isFinite(savedParams.entrySpin)) state.entrySpin = savedParams.entrySpin;
    }
    normalizeEntrySpinForCurrentTrick();
  } else {
    state.activePose = buildDefaultPoseFor(state.activeTrickId, state.variation);
  }
  state.poseDirty = false;
}

export function commitCurrentPoseToStorage() {
  const key = getPoseStorageKey();
  guardado.customPoses[key] = {
    version: 2,
    trickId: state.activeTrickId,
    variation: state.variation,
    savedAt: new Date().toISOString(),
    pose: clonePose(state.activePose),
    params: {
      startMode: state.startMode,
      entryMode: state.entryMode,
      entrySpin: state.entrySpin,
      variation: state.variation,
      ledgeFoot: inferFootMetaFromPose(state.activePose.ledgeFoot),
      outerFoot: inferFootMetaFromPose(state.activePose.outerFoot)
    }
  };
  state.poseDirty = false;
  saveCustomPoses();
}
