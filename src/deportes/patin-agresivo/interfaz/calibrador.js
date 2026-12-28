// Controles de pose: mostrar valores
import { DIFFICULTY_META } from '../datos/trucos.js';
import { guardado } from '../estado/guardado.js';
import { getAllTricksList, getTrickIds, getTrickVersion } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import {
  caeAlOtroLado, getPhysicalFootKey, getPhysicalKneePrefix, getValidEntrySpinsForTrick, getValidExitSpinsForTrick
} from '../estado/giros.js';
import { getPoseStorageKey } from '../estado/pose-activa.js';
import { otraVersion } from '../motor/switchup-giros.js';
import { SURF_BTN_ACTIVE } from '../../../comun/parque/medidas.js';
import { composeTrickName } from '../estado/nombres.js';
import { elCopySelect, elScrubber } from './elementos.js';
import { despertar } from './mirando.js';
import { cambiarPorEntrada } from './posturas.js';
import { syncUI } from './sincronizar.js';

export function populateCopyPoseSelect() {
  if (!elCopySelect) return;
  const prev = elCopySelect.value;
  elCopySelect.innerHTML = '<option value="">Copiar la pose de...</option>';
  getAllTricksList().forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = `${t.name}${t.isCustom ? ' (propio)' : ''}`;
    elCopySelect.appendChild(opt);
  });
  elCopySelect.value = prev;
}

export function snapToGrindStudyPose() {
  state.studyPose = true;
  state.playing = false;
  state.progress = 0.60;
  elScrubber.value = 600;
  updatePlayUI();
}

export function updatePlayUI() {
  const isPlaying = state.playing && !state.studyPose;
  document.getElementById('svg-icon-pause').classList.toggle('hidden', !isPlaying);
  document.getElementById('svg-icon-play').classList.toggle('hidden', isPlaying);
  document.getElementById('label-play-pause').textContent = isPlaying ? 'Pausar' : 'Reproducir';
  document.body.classList.toggle('en-pausa', !isPlaying);
  if (!isPlaying) despertar(); // en pausa los controles se quedan
}

// Mapea superficies detalladas de fábrica (groves/negative) a las 3 opciones simples de la UI
function mapSurfaceToSimpleUi(surface) {
  if (surface === 'air') return 'air';
  if (surface === 'soul' || surface === 'negative') return 'soul';
  return 'hblock';
}

export function syncCustomizerControls() {
  const t = getTrickVersion(state.activeTrickId, state.variation);
  const key = getPoseStorageKey();
  const isSaved = Boolean(guardado.customPoses[key]);

  const totalTricks = getTrickIds().length;
  const savedCount = getTrickIds().filter(id =>
    Boolean(guardado.customPoses[`${id}:normal`] || guardado.customPoses[`${id}:topside`] || guardado.customPoses[`${id}:negative`])
  ).length;

  const calibTitle = composeTrickName().title;
  const elCalibTarget = document.getElementById('calib-target-label');
  elCalibTarget.textContent = calibTitle;
  elCalibTarget.title = calibTitle;
  document.getElementById('btn-save-pose').classList.toggle('is-dirty', Boolean(state.poseDirty));
  const statusBadge = document.getElementById('calib-status-badge');
  if (state.poseDirty) {
    statusBadge.textContent = 'Sin guardar';
    statusBadge.className = 'text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300';
  } else if (isSaved) {
    statusBadge.textContent = 'Guardado';
    statusBadge.className = 'text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-white/15 text-white';
  } else {
    statusBadge.textContent = 'Base';
    statusBadge.className = 'text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-white/5 text-slate-400';
  }

  document.getElementById('calib-progress-label').textContent = `${savedCount} / ${totalTricks} configurados`;
  document.getElementById('calib-progress-bar').style.width = `${Math.round((savedCount / Math.max(1, totalTricks)) * 100)}%`;

  // Sincronizar selector rápido de dificultad en Estudio Pose
  const curDiffKey = (t && t.difficulty) ? t.difficulty : 'intermedio';
  const curDiffMeta = DIFFICULTY_META[curDiffKey] || DIFFICULTY_META.intermedio;
  const elCalibDiff = document.getElementById('calib-diff-current');
  if (elCalibDiff) elCalibDiff.textContent = curDiffMeta.label;
  document.querySelectorAll('.diff-pill-btn').forEach(btn => {
    const act = btn.dataset.setDiff === curDiffKey;
    btn.setAttribute('aria-pressed', String(act));
    btn.className = 'diff-pill-btn h-6 rounded-md text-[9.5px] transition ' +
      (act ? curDiffMeta.pillCls : 'font-semibold text-slate-400 hover:text-white');
  });

  const sec = state.calibSection;
  document.querySelectorAll('.calib-sec-btn').forEach(b => {
    const active = b.dataset.calibSec === sec;
    b.setAttribute('aria-pressed', String(active));
    b.className = 'calib-sec-btn h-7 rounded-lg text-[10px] transition ' +
      (active ? 'font-bold bg-amber-500 text-slate-950' : 'font-semibold text-slate-400 hover:text-white');
  });

  const isFootSec = sec === 'leftFoot' || sec === 'rightFoot';
  document.getElementById('calib-foot-controls').classList.toggle('hidden', !isFootSec);
  document.getElementById('calib-knees-controls').classList.toggle('hidden', sec !== 'knees');
  document.getElementById('calib-body-controls').classList.toggle('hidden', sec !== 'body');

  if (isFootSec) syncFootControls(sec);
  else if (sec === 'knees') syncKneeControls();
  else syncBodyControls();
}

// Deslizador y su valor escrito: comparten nombre (sl-… y val-…)
const asDegrees = v => `${Math.round(v)}°`, asMeters = v => `${v.toFixed(2)}m`, asDecimal = v => v.toFixed(2);
function setSlider(name, value, format) {
  document.getElementById(`sl-${name}`).value = value;
  document.getElementById(`val-${name}`).textContent = format(value);
}

function syncFootControls(sec) {
  const fp = state.activePose[getPhysicalFootKey(sec)];
  document.getElementById('calib-foot-title').textContent = sec === 'leftFoot' ? 'Pie izquierdo' : 'Pie derecho';

  const uiSurf = mapSurfaceToSimpleUi(fp.surface);
  const cSvg = document.getElementById('calib-sole-svg');
  if (cSvg) cSvg.style.transform = sec === 'rightFoot' ? 'scaleX(-1)' : 'scaleX(1)';
  document.querySelectorAll('[data-calib-zone]').forEach(z => {
    z.classList.toggle('is-active', z.dataset.calibZone === uiSurf);
  });

  document.querySelectorAll('.calib-surf-btn').forEach(btn => {
    const val = btn.dataset.calibSurf;
    const active = uiSurf === val;
    btn.setAttribute('aria-pressed', String(active));
    btn.className = 'calib-surf-btn h-7 px-2.5 rounded-lg text-[10px] font-bold border transition flex items-center justify-center gap-1.5 ' +
      (active ? SURF_BTN_ACTIVE[val] : 'bg-white/5 text-slate-400 border-white/10 hover:text-white');
  });
  ['z', 'x', 'y'].forEach(k => setSlider(`foot-${k}`, fp[k], asMeters));
  ['yaw', 'pitch', 'roll'].forEach(k => setSlider(`foot-${k}`, fp[k], asDegrees));
}

function syncKneeControls() {
  const bp = state.activePose.body;
  const legSpread = bp.legSpread || 0;
  const lPref = getPhysicalKneePrefix('left'), rPref = getPhysicalKneePrefix('right');

  setSlider('body-legspread', legSpread, v => `${v >= 0 ? '+' : ''}${v.toFixed(2)}m`);
  setSlider('body-knee', bp.kneeSpread || 0, asDecimal);
  [['lknee', lPref], ['oknee', rPref]].forEach(([id, pref]) => {
    setSlider(`${id}-ext`, bp[pref + 'Ext'] || 0, v => `${Math.round(v * 100)}%`);
    ['X', 'Z', 'Y'].forEach(axis => setSlider(`${id}-${axis.toLowerCase()}`, bp[pref + axis] || 0, asDecimal));
  });

  const btnCol = document.getElementById('btn-toggle-leg-collision');
  if (btnCol) {
    btnCol.textContent = state.legCollision ? 'Evitar choques: sí' : 'Evitar choques: no';
    btnCol.className = state.legCollision
      ? 'h-6 px-2 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[9.5px] font-mono-tech text-amber-300 transition'
      : 'h-6 px-2 rounded-lg bg-white/5 border border-white/10 text-[9.5px] font-mono-tech text-slate-400 transition';
  }
}

function syncBodyControls() {
  const bp = state.activePose.body;
  setSlider('body-lean', bp.torsoLean || 0, asDegrees);
  setSlider('body-sidelean', bp.torsoSideLean || 0, asDegrees);
  setSlider('body-curve', bp.spineCurve || 0, asDegrees);
  setSlider('body-yaw', bp.torsoYaw || 0, asDegrees);
  setSlider('body-ctwist', bp.chestTwist || 0, asDegrees);
  setSlider('body-ty', bp.torsoOffsetY || 0, asMeters);
  setSlider('body-tx', bp.torsoOffsetX || 0, asDecimal);
  setSlider('body-tz', bp.torsoOffsetZ || 0, asDecimal);
  setSlider('body-py', bp.pelvisY || 1.12, asMeters);
  setSlider('body-px', bp.pelvisX || 0, asMeters);
  setSlider('body-pz', bp.pelvisZ || 0, asMeters);
  setSlider('body-ppitch', bp.pelvisPitch ?? 7, asDegrees);
  setSlider('body-proll', bp.pelvisRoll || 0, asDegrees);
  setSlider('body-head', bp.headYaw || 0, asDegrees);
  setSlider('body-headpitch', bp.headPitch || 0, asDegrees);
  setSlider('body-army', bp.armHeight || 0, asMeters);

  document.querySelectorAll('.arm-style-btn').forEach(btn => {
    const active = (bp.armStyle || 'balance') === btn.dataset.arm;
    btn.setAttribute('aria-pressed', String(active));
    btn.className = 'arm-style-btn h-7 rounded-lg text-[9.5px] border transition ' +
      (active ? 'font-bold bg-amber-500 text-slate-950 border-amber-400' : 'font-semibold bg-white/5 text-slate-400 border-white/10 hover:text-white');
  });
}

export function syncEntrySpinControls() {
  const row = document.getElementById('entry-spin-row');
  const box = document.getElementById('entry-spin-buttons');
  const hint = document.getElementById('entry-spin-hint');
  if (!row || !box) return;
  const isSpinEntry = state.entryMode === 'alleyoop' || state.entryMode === 'truespin';
  row.classList.toggle('hidden', !isSpinEntry);
  if (!isSpinEntry) return;
  const t = getTrickVersion(state.activeTrickId);
  const valid = getValidEntrySpinsForTrick(t);
  if (hint) {
    hint.textContent = state.entryMode === 'alleyoop' ? 'Gira hacia el obstáculo' : 'Gira a ciegas, de espaldas al obstáculo';
  }
  box.textContent = '';
  valid.forEach(deg => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `${deg}°`;
    btn.setAttribute('aria-pressed', String(state.entrySpin === deg));
    if (caeAlOtroLado(t, state.activePose, { entrySpin: deg }) && (state.poseDirty || !otraVersion({ trick: t, pose: state.activePose }))) {
      btn.disabled = true;
      btn.title = state.poseDirty ? 'Guarda la pose para cambiar de versión' : `${t.name} no tiene versión hacia el otro lado`;
    }
    btn.addEventListener('click', () => {
      state.entrySpin = deg;
      cambiarPorEntrada();
      state.studyPose = false;
      state.playing = true;
      state.progress = 0.25;
      updatePlayUI();
      syncUI();
    });
    box.appendChild(btn);
  });
}

export function syncExitSpinControls() {
  const valid = getValidExitSpinsForTrick(getTrickVersion(state.activeTrickId));
  const box = document.getElementById('exit-spin-buttons');
  box.textContent = '';
  valid.forEach(deg => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = deg === 0 ? 'Sin giro' : `${deg}°`;
    btn.setAttribute('aria-pressed', String(state.exitSpin === deg));
    btn.addEventListener('click', () => {
      state.exitSpin = deg;
      // Muestra el giro de inmediato
      if (deg) { state.studyPose = false; state.playing = true; state.progress = 0.72; updatePlayUI(); }
      syncUI();
    });
    box.appendChild(btn);
  });
  document.getElementById('btn-exit-spin-dir').textContent = state.exitSpinDir === 1 ? 'Hacia la izquierda' : 'Hacia la derecha';
}

export function syncSpeedSliders() {
  ['approach', 'grind'].forEach(k => {
    const v = state[k + 'Speed'];
    document.getElementById('sl-speed-' + k).value = v;
    document.getElementById('val-speed-' + k).textContent = `${v.toFixed(2)}x`;
  });
}
