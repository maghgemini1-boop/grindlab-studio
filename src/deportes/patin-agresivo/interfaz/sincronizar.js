// Pone toda la interfaz al día con el estado
import { getCategoryLabel, getHudFamilyLabel, guardado } from '../estado/guardado.js';
import { getTrickById } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import {
  getEntrySpinContext, normalizeEntrySpinForCurrentTrick, normalizeExitSpinForCurrentTrick
} from '../estado/giros.js';
import { getPoseStorageKey } from '../estado/pose-activa.js';
import { getObstacleInfo, LABEL_SURF, SURF_CSS } from '../../../comun/parque/medidas.js';
import { composeTrickName, getActiveSoulPosture, getGrooveStance, isGrooveFamily } from '../estado/nombres.js';
import { updateSceneForProgress } from '../motor/mover.js';
import {
  elHudCalib, elHudDiff, elHudFamily, elHudMod, elHudSide, elHudSubtitle, elHudTitle, elTrickDesc,
  elTrickNote
} from './elementos.js';
import { renderCategoryFilterButtons } from './categorias.js';
import { getDifficultyMeta, renderTrickPickerList } from './selector.js';
import {
  syncCustomizerControls, syncEntrySpinControls, syncExitSpinControls, syncSpeedSliders
} from './calibrador.js';
import { applyTrickToFeet, syncFamFilterButtons } from './posturas.js';
import { fichaSU, syncSwitchUpHeaderAndBtn, syncSwitchUpScrubberTicks } from './switchup-ficha.js';
import { renderSwitchUpPickerList } from './switchup-cola.js';

export function syncUI() {
  normalizeEntrySpinForCurrentTrick();
  normalizeExitSpinForCurrentTrick();
  applyTrickToFeet();

  const t = getTrickById(state.activeTrickId);
  const { title, subtitle } = composeTrickName();
  const isSaved = Boolean(guardado.customPoses[getPoseStorageKey()]);

  elHudTitle.textContent = title;
  elHudSubtitle.textContent = subtitle;
  elHudSubtitle.classList.toggle('hidden', !subtitle);

  document.getElementById('picker-trigger-name').textContent = title;
  document.getElementById('picker-trigger-saved').classList.toggle('hidden', !isSaved);

  if (t) {
    elHudFamily.textContent = getHudFamilyLabel(t.family || 'custom');
    const dMeta = getDifficultyMeta(t);
    elHudDiff.textContent = dMeta.label;
    elHudDiff.className = `text-[9.5px] font-mono-tech uppercase px-1.5 py-0.5 rounded border ${dMeta.badgeCls}`;
    elHudDiff.classList.remove('hidden');
  } else {
    elHudFamily.textContent = 'Manual';
    elHudDiff.classList.add('hidden');
  }
  elHudCalib.textContent = isSaved ? 'Guardado' : 'Calibrado';

  let modBadgeText = '';
  if (t && t.family === 'groove') {
    const gs = getGrooveStance(t);
    if (gs === 'fs') modBadgeText = 'Frontside';
    else if (gs === 'bs') modBadgeText = 'Backside';
  } else if (t) {
    const sp = getActiveSoulPosture(t);
    if (sp === 'topside') modBadgeText = getCategoryLabel('topside');
    else if (sp === 'negative') modBadgeText = getCategoryLabel('negative');
  }
  elHudMod.classList.toggle('hidden', !modBadgeText);
  if (modBadgeText) elHudMod.textContent = modBadgeText;
  const obsLabel = getObstacleInfo().label;
  elHudSide.textContent = `${obsLabel} ${state.ledgeSide === 'left' ? 'Izq' : 'Der'}`;

  // Características de entrada y salida en la ficha superior izquierda
  const elHudEntry = document.getElementById('hud-entry-badge');
  const startLabel = state.startMode === 'fakie' ? 'Fakie' : 'De Frente';
  const hudEntryCtx = getEntrySpinContext(t);
  const entryLabel = state.entryMode === 'alleyoop'
    ? `AO ${hudEntryCtx.spinDeg}°`
    : (state.entryMode === 'truespin' ? `Truespin ${hudEntryCtx.spinDeg}°` : 'Directo');
  if (elHudEntry) elHudEntry.textContent = `${startLabel} · ${entryLabel}`;

  const elHudExit = document.getElementById('hud-exit-badge');
  if (elHudExit) {
    const hasExit = state.exitSpin > 0;
    elHudExit.classList.toggle('hidden', !hasExit);
    if (hasExit) elHudExit.textContent = `${state.exitSpin}° Out ${state.exitSpinDir === 1 ? '↻' : '↺'}`;
  }

  // Telemetría L / R con color real de superficie e inclinación
  const posShort = { front: 'Adel.', back: 'Atrás', crossed: 'Cruz.', air: 'Aire' };
  const angleLabels = { plano: 'Plano', toeup: 'Toe-Up', toedown: 'Toe-Down', backlean: 'Boot Atrás', fwdlean: 'Boot Adel.' };
  const dotL = document.getElementById('hud-dot-left');
  const dotR = document.getElementById('hud-dot-right');
  dotL.style.backgroundColor = SURF_CSS[state.feet.left.surface];
  dotL.style.boxShadow = `0 0 8px ${SURF_CSS[state.feet.left.surface]}`;
  dotR.style.backgroundColor = SURF_CSS[state.feet.right.surface];
  dotR.style.boxShadow = `0 0 8px ${SURF_CSS[state.feet.right.surface]}`;
  document.getElementById('hud-support-left').textContent = `${LABEL_SURF[state.feet.left.surface]} · ${posShort[state.feet.left.pos]}`;
  document.getElementById('hud-support-right').textContent = `${LABEL_SURF[state.feet.right.surface]} · ${posShort[state.feet.right.pos]}`;
  const elAngL = document.getElementById('hud-angle-left');
  const elAngR = document.getElementById('hud-angle-right');
  if (elAngL) elAngL.textContent = state.feet.left.surface === 'air' ? 'Libre en aire' : (angleLabels[state.feet.left.angle] || 'Plano');
  if (elAngR) elAngR.textContent = state.feet.right.surface === 'air' ? 'Libre en aire' : (angleLabels[state.feet.right.angle] || 'Plano');

  document.getElementById('panel-custom-tag').classList.toggle('hidden', state.activeTrickId !== 'custom');

  elTrickNote.textContent = (t && t.note) ? t.note : 'Postura manual personalizada sobre el coping.';
  const desc = (t && t.description) ? t.description.trim() : '';
  elTrickDesc.textContent = desc;
  elTrickDesc.classList.toggle('hidden', !desc);

  // Modificadores y menú de Postura contextual (Soul/Topside/Negative vs Frame/H-Block FS/BS)
  const isGroove = isGrooveFamily(t);
  const elPostureSoul = document.getElementById('posture-soul-group');
  const elPostureGroove = document.getElementById('posture-groove-group');
  if (elPostureSoul) elPostureSoul.classList.toggle('hidden', isGroove);
  if (elPostureGroove) elPostureGroove.classList.toggle('hidden', !isGroove);
  const activeSoulPosture = getActiveSoulPosture(t);
  const activeGrooveStance = isGroove ? getGrooveStance(t) : null;

  document.querySelectorAll('.mod-btn').forEach(btn => {
    const mod = btn.dataset.mod, val = btn.dataset.val;
    let active = false;
    if (mod === 'obstacle') active = state.obstacle === val;
    else if (mod === 'ledge') active = state.ledgeSide === val;
    else if (mod === 'start') active = state.startMode === val;
    else if (mod === 'entry') active = state.entryMode === val;
    else if (mod === 'variation') active = !isGroove && activeSoulPosture === val;
    else if (mod === 'grooveStance') active = isGroove && activeGrooveStance === val;

    if (mod === 'variation' || mod === 'grooveStance') {
      btn.disabled = false;
      if (mod === 'variation' && (val === 'topside' || val === 'negative')) {
        const varLbl = getCategoryLabel(val);
        btn.textContent = varLbl;
        btn.title = varLbl;
      }
      btn.className = `mod-btn h-7 px-1 rounded-md text-[10px] truncate transition ${active ? 'font-bold bg-amber-500 text-slate-950' : 'font-semibold text-slate-400 hover:text-white'}`;
    } else if (mod === 'obstacle' && btn.closest('#quick-obstacle-bar')) {
      if (active) document.getElementById('spot-actual').textContent = btn.textContent;
      btn.className = `mod-btn h-7 px-2 rounded-lg text-[10px] whitespace-nowrap transition ${active ? 'font-bold bg-amber-500 text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.35)]' : 'font-semibold text-slate-300 hover:text-white'}`;
    } else {
      btn.className = `mod-btn flex-1 h-7 rounded-md text-[10px] transition ${active ? 'font-bold bg-white/15 text-white' : 'font-semibold text-slate-400 hover:text-white'}`;
    }
  });
  syncFamFilterButtons();

  syncEntrySpinControls();
  syncExitSpinControls();
  syncSpeedSliders();
  syncCustomizerControls();
  if (state.pickerOpen) renderTrickPickerList();
  fichaSU.clave = '';
  syncSwitchUpHeaderAndBtn();
  syncSwitchUpScrubberTicks();
  if (state.sheet === 'switchup') {
    renderCategoryFilterButtons();
    renderSwitchUpPickerList();
  }
  updateSceneForProgress(state.progress);
}
