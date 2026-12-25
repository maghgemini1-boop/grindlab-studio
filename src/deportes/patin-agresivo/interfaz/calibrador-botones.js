// Botones y deslizadores del calibrador
import { saveCustomPoses } from '../estado/estado-patin.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { DIFFICULTY_META } from '../datos/trucos.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { guardado, saveCustomTricksAndMeta } from '../estado/guardado.js';
import { clonePose, extractPoseFromEntry, getTrickById } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { getPhysicalFootKey, getPhysicalKneePrefix, normalizeEntrySpinForCurrentTrick } from '../estado/giros.js';
import {
  buildDefaultPoseFor, commitCurrentPoseToStorage, getPoseStorageKey, loadPoseForCurrentTrick
} from '../estado/pose-activa.js';
import { composeTrickName } from '../estado/nombres.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { applyCameraPreset } from '../../../comun/camara/camara.js';
import { elCopySelect } from './elementos.js';
import { editorLista, resetTrickOrder, restoreHiddenTricks } from './acciones-truco.js';
import { resetCategoriesToDefault } from './categorias.js';
import { renderTrickPickerList } from './selector.js';
import { populateCopyPoseSelect, snapToGrindStudyPose, syncCustomizerControls, updatePlayUI } from './calibrador.js';
import { switchGrooveStance, switchSoulPosture, syncFamFilterButtons } from './posturas.js';
import { syncUI } from './sincronizar.js';
import { openTrickModal } from './modal-truco.js';
import { createBackup } from './respaldos.js';

function applyCalibSurface(surf) {
  if (state.calibSection !== 'leftFoot' && state.calibSection !== 'rightFoot') return;
  snapToGrindStudyPose();
  const fp = state.activePose[getPhysicalFootKey(state.calibSection)];
  fp.surface = surf;
  if (surf === 'air' && fp.y < 0.15) { fp.y = 0.34; fp.x = -0.32; }
  else if (surf !== 'air' && fp.y > 0.1) { fp.y = 0; fp.x = (surf === 'soul' || surf === 'negative') ? 0.01 : 0; }
  state.poseDirty = true;
  syncUI();
}

// Bindings de sliders + doble clic reset a valor base de fábrica
const footSliderBindings = [
  ['sl-foot-z', 'z'], ['sl-foot-x', 'x'], ['sl-foot-y', 'y'],
  ['sl-foot-yaw', 'yaw'], ['sl-foot-pitch', 'pitch'], ['sl-foot-roll', 'roll']
];

const bodySliderBindings = [
  ['sl-body-py', 'pelvisY'], ['sl-body-px', 'pelvisX'], ['sl-body-pz', 'pelvisZ'],
  ['sl-body-ppitch', 'pelvisPitch'], ['sl-body-proll', 'pelvisRoll'],
  ['sl-body-yaw', 'torsoYaw'], ['sl-body-lean', 'torsoLean'], ['sl-body-sidelean', 'torsoSideLean'],
  ['sl-body-curve', 'spineCurve'], ['sl-body-ctwist', 'chestTwist'],
  ['sl-body-ty', 'torsoOffsetY'], ['sl-body-tx', 'torsoOffsetX'], ['sl-body-tz', 'torsoOffsetZ'],
  ['sl-body-legspread', 'legSpread'], ['sl-body-knee', 'kneeSpread'],
  ['sl-body-army', 'armHeight'], ['sl-body-head', 'headYaw'], ['sl-body-headpitch', 'headPitch']
];

const kneeSliderBindings = [
  ['sl-lknee-ext', 'left', 'Ext'], ['sl-lknee-x', 'left', 'X'], ['sl-lknee-z', 'left', 'Z'], ['sl-lknee-y', 'left', 'Y'],
  ['sl-oknee-ext', 'right', 'Ext'], ['sl-oknee-x', 'right', 'X'], ['sl-oknee-z', 'right', 'Z'], ['sl-oknee-y', 'right', 'Y']
];

export function conectarCalibradorBotones() {
  document.getElementById('btn-reset-trick-order').addEventListener('click', e => {
    e.stopPropagation();
    resetTrickOrder();
  });
  document.getElementById('btn-restore-hidden-tricks').addEventListener('click', e => {
    e.stopPropagation();
    restoreHiddenTricks();
  });
  document.getElementById('btn-reset-categories').addEventListener('click', e => {
    e.stopPropagation();
    resetCategoriesToDefault();
  });
  document.querySelectorAll('.groove-filter-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      state.grooveFilter = btn.dataset.grooveFilter;
      syncFamFilterButtons();
      renderTrickPickerList();
    });
  });

  // Modificadores
  document.querySelectorAll('.mod-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const mod = btn.dataset.mod, val = btn.dataset.val;
      if (mod === 'obstacle') {
        state.obstacle = val;
        if (!state.camFixed) applyCameraPreset(state.camPreset);
      }
      else if (mod === 'ledge') { state.ledgeSide = val; if (!state.camFixed) applyCameraPreset(state.camPreset); }
      else if (mod === 'start') state.startMode = val;
      else if (mod === 'entry') {
        state.entryMode = val;
        normalizeEntrySpinForCurrentTrick();
        if (val === 'alleyoop' || val === 'truespin') {
          state.studyPose = false;
          state.playing = true;
          state.progress = 0.25;
          updatePlayUI();
        }
      }
      else if (mod === 'variation') {
        editorLista.scrollRowOnce = state.pickerOpen;
        switchSoulPosture(val);
      }
      else if (mod === 'grooveStance') {
        editorLista.scrollRowOnce = state.pickerOpen;
        switchGrooveStance(val);
      }
      syncUI();
    });
  });

  // Selector rápido de dificultad en Estudio Pose (guarda directo en trickMeta / customTricks)
  document.querySelectorAll('.diff-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (IS_READ_ONLY || state.activeTrickId === 'custom') return;
      const diff = btn.dataset.setDiff;
      const id = state.activeTrickId;
      if (guardado.customTricks[id]) {
        guardado.customTricks[id].difficulty = diff;
      } else {
        const prev = guardado.trickMeta[id] || {};
        guardado.trickMeta[id] = { ...prev, difficulty: diff };
      }
      saveCustomTricksAndMeta();
      syncUI();
      showToast(`Dificultad: ${DIFFICULTY_META[diff].label}`);
    });
  });

  // Subsecciones del calibrador
  document.querySelectorAll('.calib-sec-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.calibSection = btn.dataset.calibSec;
      syncCustomizerControls();
    });
  });
  document.querySelectorAll('[data-calib-zone]').forEach(z => {
    z.addEventListener('click', () => applyCalibSurface(z.dataset.calibZone));
  });
  document.querySelectorAll('.calib-surf-btn').forEach(btn => {
    btn.addEventListener('click', () => applyCalibSurface(btn.dataset.calibSurf));
  });
  footSliderBindings.forEach(([id, prop]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.title = 'Doble clic para volver al valor base';
    el.addEventListener('input', e => {
      if (state.calibSection !== 'leftFoot' && state.calibSection !== 'rightFoot') return;
      snapToGrindStudyPose();
      state.activePose[getPhysicalFootKey(state.calibSection)][prop] = parseFloat(e.target.value);
      state.poseDirty = true;
      syncCustomizerControls();
      updateSceneForProgress(state.progress);
    });
    el.addEventListener('dblclick', () => {
      if (state.calibSection !== 'leftFoot' && state.calibSection !== 'rightFoot') return;
      const fk = getPhysicalFootKey(state.calibSection);
      state.activePose[fk][prop] = buildDefaultPoseFor(state.activeTrickId, state.variation)[fk][prop] ?? 0;
      state.poseDirty = true;
      syncCustomizerControls();
      updateSceneForProgress(state.progress);
      showToast('Valor restablecido a base');
    });
  });
  bodySliderBindings.forEach(([id, prop]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.title = 'Doble clic para volver al valor base';
    el.addEventListener('input', e => {
      snapToGrindStudyPose();
      state.activePose.body[prop] = parseFloat(e.target.value);
      state.poseDirty = true;
      syncCustomizerControls();
      updateSceneForProgress(state.progress);
    });
    el.addEventListener('dblclick', () => {
      state.activePose.body[prop] = buildDefaultPoseFor(state.activeTrickId, state.variation).body[prop] ?? 0;
      state.poseDirty = true;
      syncCustomizerControls();
      updateSceneForProgress(state.progress);
      showToast('Valor restablecido a base');
    });
  });
  kneeSliderBindings.forEach(([id, side, suffix]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.title = 'Doble clic para volver a 0';
    el.addEventListener('input', e => {
      snapToGrindStudyPose();
      state.activePose.body[getPhysicalKneePrefix(side) + suffix] = parseFloat(e.target.value);
      state.poseDirty = true;
      syncCustomizerControls();
      updateSceneForProgress(state.progress);
    });
    el.addEventListener('dblclick', () => {
      state.activePose.body[getPhysicalKneePrefix(side) + suffix] = 0;
      state.poseDirty = true;
      syncCustomizerControls();
      updateSceneForProgress(state.progress);
      showToast('Rodilla restablecida');
    });
  });

  document.getElementById('btn-toggle-leg-collision').addEventListener('click', () => {
    state.legCollision = !state.legCollision;
    syncCustomizerControls();
    updateSceneForProgress(state.progress);
  });
  document.getElementById('btn-reset-knees').addEventListener('click', () => {
    snapToGrindStudyPose();
    const b = state.activePose.body;
    b.legSpread = 0; b.kneeSpread = 0.18;
    b.ledgeKneeExt = 0; b.ledgeKneeX = 0; b.ledgeKneeZ = 0; b.ledgeKneeY = 0;
    b.outerKneeExt = 0; b.outerKneeX = 0; b.outerKneeZ = 0; b.outerKneeY = 0;
    state.poseDirty = true;
    syncCustomizerControls();
    updateSceneForProgress(state.progress);
  });
  document.getElementById('btn-reset-torso-lean').addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    snapToGrindStudyPose();
    const b = state.activePose.body;
    b.torsoLean = 14; b.torsoSideLean = 0; b.spineCurve = 0; b.chestTwist = 0;
    b.torsoOffsetY = 0; b.torsoOffsetX = 0; b.torsoOffsetZ = 0;
    b.pelvisPitch = 7; b.pelvisRoll = 0; b.headYaw = 0; b.headPitch = 0;
    state.poseDirty = true;
    syncCustomizerControls();
    updateSceneForProgress(state.progress);
  });
  document.querySelectorAll('.arm-style-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      snapToGrindStudyPose();
      state.activePose.body.armStyle = btn.dataset.arm;
      state.poseDirty = true;
      syncCustomizerControls();
      updateSceneForProgress(state.progress);
    });
  });
  document.getElementById('btn-swap-feet-pose').addEventListener('click', () => {
    snapToGrindStudyPose();
    const tmp = { ...state.activePose.ledgeFoot };
    state.activePose.ledgeFoot = { ...state.activePose.outerFoot };
    state.activePose.outerFoot = tmp;
    state.poseDirty = true;
    syncUI();
    showToast('Pies L / R intercambiados');
  });

  elCopySelect.addEventListener('change', () => {
    const srcId = elCopySelect.value;
    if (!srcId) return;
    state.activePose = extractPoseFromEntry(guardado.customPoses[`${srcId}:normal`]) || buildDefaultPoseFor(srcId, 'normal');
    state.poseDirty = true;
    elCopySelect.value = '';
    snapToGrindStudyPose();
    syncUI();
    showToast(`Pose clonada desde ${getTrickById(srcId)?.name || srcId}`);
  });

  document.getElementById('btn-save-pose').addEventListener('click', () => {
    if (state.activeTrickId === 'custom') { openTrickModal('create'); return; }
    commitCurrentPoseToStorage();
    populateCopyPoseSelect();
    syncUI();
    showToast(`Base guardada: ${composeTrickName().title}`);
  });
  document.getElementById('btn-revert-pose').addEventListener('click', () => {
    loadPoseForCurrentTrick();
    syncUI();
    showToast('Cambios revertidos');
  });
  document.getElementById('btn-reset-pose').addEventListener('click', () => {
    if (state.activeTrickId === 'custom') {
      if (state.manualBasePose) state.activePose = clonePose(state.manualBasePose);
      state.poseDirty = false;
      syncUI();
      showToast('Postura manual restablecida');
      return;
    }
    if (guardado.customPoses[getPoseStorageKey()]) createBackup(`Antes de volver ${composeTrickName().title} a base`);
    delete guardado.customPoses[getPoseStorageKey()];
    saveCustomPoses();
    state.activePose = buildDefaultPoseFor(state.activeTrickId, state.variation);
    state.poseDirty = false;
    populateCopyPoseSelect();
    syncUI();
    showToast('Restablecido a base de fábrica');
  });
}
