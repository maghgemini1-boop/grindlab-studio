// Pone toda la interfaz al día con el estado
import { getCategoryLabel, getHudFamilyLabel, guardado } from '../estado/guardado.js';
import { getTrickVersion } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import {
  getEntrySpinContext, normalizeEntrySpinForCurrentTrick, normalizeExitSpinForCurrentTrick
} from '../estado/giros.js';
import { getPoseStorageKey } from '../estado/pose-activa.js';
import { getObstacleInfo } from '../../../comun/parque/medidas.js';
import { composeTrickName, getActiveSoulPosture, getGrooveStance, isGrooveFamily, nombreConPostura } from '../estado/nombres.js';
import { updateSceneForProgress } from '../motor/mover.js';
import {
  elHudCalib, elHudDiff, elHudFamily, elHudMod, elHudSide, elHudSubtitle, elTrickDesc,
  elTrickNote, pintarApoyo, pintarNivel, ponerNombre, textoEntrada, textoLado
} from './elementos.js';
import { renderCategoryFilterButtons } from './categorias.js';
import { getDifficultyMeta, renderTrickPickerList } from './selector.js';
import {
  syncCustomizerControls, syncEntrySpinControls, syncExitSpinControls, syncSpeedSliders
} from './calibrador.js';
import { applyTrickToFeet, syncFamFilterButtons } from './posturas.js';
import { fichaSU, syncSwitchUpHeaderAndBtn, syncSwitchUpScrubberTicks } from './switchup-ficha.js';
import { renderSwitchUpPickerList } from './switchup-cola.js';
import { fraseDe } from './frases.js';
import { marcarTruco } from './hoja-trucos.js';
import { revisarToma } from './cine.js';
import { explicar } from './palabras.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';

export function syncUI() {
  normalizeEntrySpinForCurrentTrick();
  normalizeExitSpinForCurrentTrick();
  applyTrickToFeet();

  const t = getTrickVersion(state.activeTrickId, state.variation);
  const { title, subtitle } = composeTrickName();
  const isSaved = Boolean(guardado.customPoses[getPoseStorageKey()]);

  ponerNombre(title);
  elHudSubtitle.textContent = subtitle;
  elHudSubtitle.classList.toggle('hidden', !subtitle);

  document.getElementById('picker-trigger-name').textContent = title;
  document.getElementById('picker-trigger-saved').classList.toggle('hidden', !isSaved);

  if (t) {
    elHudFamily.textContent = getHudFamilyLabel(t.family || 'custom');
    pintarNivel(t, getDifficultyMeta(t));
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
  elHudSide.textContent = textoLado(getObstacleInfo().label, state.ledgeSide);

  // Cómo entra y cómo sale
  document.getElementById('hud-entry-badge').textContent = textoEntrada(state.startMode, state.entryMode, getEntrySpinContext(t).spinDeg);

  const elHudExit = document.getElementById('hud-exit-badge');
  if (elHudExit) {
    const hasExit = state.exitSpin > 0;
    elHudExit.classList.toggle('hidden', !hasExit);
    if (hasExit) elHudExit.textContent = `Sale con ${state.exitSpin}°`;
  }

  pintarApoyo('left', state.feet.left);
  pintarApoyo('right', state.feet.right);

  document.getElementById('panel-custom-tag').classList.toggle('hidden', state.activeTrickId !== 'custom');

  // Al público se le cuenta con la frase simple; la nota técnica queda dentro de "Qué toca cada patín"
  const nota = (t && t.note) || '', frase = t ? fraseDe({ name: nombreConPostura(t) }, state.activePose) : 'Pose armada a mano.', detalle = document.getElementById('nota-tecnica');
  elTrickNote.textContent = IS_READ_ONLY ? frase : nota || frase;
  detalle.textContent = nota;
  detalle.classList.toggle('hidden', !IS_READ_ONLY || !nota);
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

  explicar({ postura: isGroove ? activeGrooveStance : activeSoulPosture, llega: state.startMode, entra: state.entryMode });
  document.querySelectorAll('.mod-btn').forEach(btn => {
    const mod = btn.dataset.mod, val = btn.dataset.val;
    let active = false;
    if (mod === 'obstacle') active = state.obstacle === val;
    else if (mod === 'ledge') active = state.ledgeSide === val;
    else if (mod === 'start') active = state.startMode === val;
    else if (mod === 'entry') active = state.entryMode === val;
    else if (mod === 'variation') active = !isGroove && activeSoulPosture === val;
    else if (mod === 'grooveStance') active = isGroove && activeGrooveStance === val;

    btn.setAttribute('aria-pressed', String(active));
    if (mod === 'variation' && (val === 'topside' || val === 'negative')) btn.textContent = getCategoryLabel(val);
    if (mod === 'obstacle' && active) document.getElementById('spot-actual').textContent = btn.textContent;
  });
  syncFamFilterButtons();

  syncEntrySpinControls();
  syncExitSpinControls();
  syncSpeedSliders();
  syncCustomizerControls();
  if (state.pickerOpen) renderTrickPickerList();
  marcarTruco();
  fichaSU.clave = '';
  syncSwitchUpHeaderAndBtn();
  syncSwitchUpScrubberTicks();
  if (state.sheet === 'switchup') {
    renderCategoryFilterButtons();
    renderSwitchUpPickerList();
  }
  updateSceneForProgress(state.progress);
  revisarToma();
}
