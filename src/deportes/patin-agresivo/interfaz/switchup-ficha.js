// Switch-Up: marcas de tiempo, giros y ficha
import * as THREE from 'three';
import { saveSwitchUpConfig } from '../estado/estado-patin.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { getCategoryLabel, getHudFamilyLabel, guardado } from '../estado/guardado.js';
import { getTrickById, inferFeetMetaFromPose } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { getEntrySpinContext, getValidEntrySpinsForTrick, getValidExitSpinsForTrick } from '../estado/giros.js';
import { getObstacleInfo } from '../../../comun/parque/medidas.js';
import { getGrooveStance } from '../estado/nombres.js';
import { getResolvedSwitchUpItems, isSwitchUpModeRunning, normalizeTransitionSpin } from '../motor/switchup-giros.js';
import {
  getDefaultSwitchUpCuts, getSwitchUpCutBounds, getSwitchUpCutCenters, isSwitchUpCutsCustom,
  normalizeSwitchUpCuts, SU_GRIND_END
} from '../motor/switchup.js';
import { alMover, updateSceneForProgress } from '../motor/mover.js';
import {
  elHudCalib, elHudFamily, elHudMod, elHudSide, elHudSubtitle, elScrubber,
  elTrickDesc, elTrickNote, pintarApoyo, pintarNivel, ponerNombre, textoEntrada, textoLado
} from './elementos.js';
import { fraseDe } from './frases.js';
import { getDifficultyMeta } from './selector.js';
import { updatePlayUI } from './calibrador.js';
import { ajustarEntrada, renderSwitchUpQueue, sinEsaEntrada } from './switchup-cola.js';

export function resetSwitchUpCuts() {
  const N = state.switchUpQueue.length;
  state.switchUpCuts = getDefaultSwitchUpCuts(N);
  saveSwitchUpConfig();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  syncSwitchUpScrubberTicks();
  updateSceneForProgress(state.progress);
  showToast('Marcas en su lugar');
}
export const fichaSU = {
  clave: '',
  filaActiva: -1,
  enPantalla: null // truco que se está viendo: { trickId, variation }
};

function getSwitchUpItemLabel(resolvedItem) {
  const t = resolvedItem.trick;
  if (t.nombrePropio) return t.name;
  if (t.family === 'soul' && resolvedItem.variation === 'topside') {
    return `${t.name} · ${getCategoryLabel('topside')}`;
  }
  if (t.family === 'soul' && resolvedItem.variation === 'negative') {
    return `${t.name} · ${getCategoryLabel('negative')}`;
  }
  return t.name;
}

export function getSwitchUpItemTag(resolvedItem) {
  const t = resolvedItem.trick;
  if (t.family === 'soul' && (resolvedItem.variation === 'topside' || resolvedItem.variation === 'negative')) {
    return getCategoryLabel(resolvedItem.variation);
  }
  return getCategoryLabel(t.family || (t.isCustom ? 'custom' : 'soul'));
}

export function syncSwitchUpScrubberTicks() {
  const box = document.getElementById('switchup-scrubber-ticks');
  if (!box) return;
  const resolved = isSwitchUpModeRunning() ? getResolvedSwitchUpItems() : [];
  if (resolved.length < 2) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = '';
  const N = resolved.length;
  const cuts = normalizeSwitchUpCuts(N);
  for (let k = 1; k < N; k++) {
    const cutIdx = k - 1;
    const prevItem = resolved[cutIdx];
    const trSpin = normalizeTransitionSpin(prevItem.trick, resolved[k].trick, prevItem.spinOut || 0);
    const cutP = cuts[cutIdx];
    const pct = cutP * 100;

    const tick = document.createElement('button');
    tick.type = 'button';
    tick.dataset.suCutIdx = String(cutIdx);
    const desc = `Cambio ${k}: ${prevItem.trick.name} → ${trSpin > 0 ? `${trSpin}° → ` : ''}${resolved[k].trick.name}. Arrastra para moverlo; doble clic lo devuelve`;
    tick.title = desc;
    tick.setAttribute('aria-label', desc);
    tick.style.left = `${pct.toFixed(2)}%`;
    tick.style.touchAction = 'none';
    tick.className = `su-cut-tick${trSpin > 0 ? ' con-giro' : ''}${state.switchUpDragCutIdx === cutIdx ? ' moviendo' : ''}`;

    tick.appendChild(document.createElement('span'));

    tick.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      const scrubberEl = document.getElementById('time-scrubber');
      if (!scrubberEl) return;
      state.switchUpDragCutIdx = cutIdx;
      state.studyPose = false;
      state.playing = false;
      updatePlayUI();
      try { tick.setPointerCapture(e.pointerId); } catch (_) {}
      syncSwitchUpScrubberTicks();
    });

    tick.addEventListener('pointermove', e => {
      if (state.switchUpDragCutIdx !== cutIdx) return;
      const scrubberEl = document.getElementById('time-scrubber');
      if (!scrubberEl) return;
      const rect = scrubberEl.getBoundingClientRect();
      if (rect.width <= 1) return;
      const ratio = THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const [minC, maxC] = getSwitchUpCutBounds(N, cutIdx);
      const nextCut = THREE.MathUtils.clamp(ratio, minC, maxC);
      state.switchUpCuts[cutIdx] = nextCut;
      normalizeSwitchUpCuts(N);
      const effCut = state.switchUpCuts[cutIdx];
      tick.style.left = `${(effCut * 100).toFixed(2)}%`;
      state.progress = effCut;
      elScrubber.value = Math.round(effCut * 1000);
      fichaSU.clave = '';
      fichaSU.filaActiva = -1;
      updateSceneForProgress(effCut);
    });

    const finishCutDrag = e => {
      if (state.switchUpDragCutIdx !== cutIdx) return;
      state.switchUpDragCutIdx = null;
      try { if (tick.hasPointerCapture(e.pointerId)) tick.releasePointerCapture(e.pointerId); } catch (_) {}
      normalizeSwitchUpCuts(N);
      saveSwitchUpConfig();
      syncSwitchUpScrubberTicks();
    };
    tick.addEventListener('pointerup', finishCutDrag);
    tick.addEventListener('pointercancel', finishCutDrag);
    tick.addEventListener('lostpointercapture', () => {
      if (state.switchUpDragCutIdx === cutIdx) {
        state.switchUpDragCutIdx = null;
        normalizeSwitchUpCuts(N);
        saveSwitchUpConfig();
        syncSwitchUpScrubberTicks();
      }
    });

    tick.addEventListener('dblclick', e => {
      e.preventDefault();
      e.stopPropagation();
      const defs = getDefaultSwitchUpCuts(N);
      state.switchUpCuts[cutIdx] = defs[cutIdx];
      normalizeSwitchUpCuts(N);
      saveSwitchUpConfig();
      fichaSU.clave = '';
      fichaSU.filaActiva = -1;
      syncSwitchUpScrubberTicks();
      updateSceneForProgress(state.progress);
      showToast(`Cambio ${k} en su lugar`);
    });

    box.appendChild(tick);
  }
}

export function syncSwitchUpHeaderAndBtn() {
  const dot = document.getElementById('switchup-btn-dot');
  const resolved = getResolvedSwitchUpItems();
  const running = state.switchUpActive && resolved.length >= 1;
  if (dot) dot.classList.toggle('hidden', !running || state.freeRide || state.duelo);

  const badge = document.getElementById('switchup-count-badge');
  if (badge) badge.textContent = `${resolved.length} ${resolved.length === 1 ? 'truco' : 'trucos'}`;

  const toggleBtn = document.getElementById('btn-switchup-toggle');
  if (toggleBtn) toggleBtn.classList.toggle('hidden', !running); // vuelve al truco suelto

  const resetCutsBtn = document.getElementById('btn-su-reset-cuts');
  if (resetCutsBtn) resetCutsBtn.classList.toggle('hidden', !isSwitchUpCutsCustom(resolved.length));
  const clearBtn = document.getElementById('btn-switchup-clear');
  if (clearBtn) {
    clearBtn.disabled = resolved.length === 0;
  }

  document.querySelectorAll('.su-style-btn').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.suStyle === (state.switchUpStyle === 'smooth' ? 'smooth' : 'pop')));
  });
  syncSwitchUpSpinControls();
}

function syncSwitchUpSpinControls() {
  const resolved = getResolvedSwitchUpItems();
  const firstTrick = resolved.length > 0 ? resolved[0].trick : getTrickById('soul');
  const lastTrick = resolved.length > 0 ? resolved[resolved.length - 1].trick : getTrickById('soul');

  const firstHint = document.getElementById('su-first-trick-hint');
  if (firstHint) firstHint.textContent = resolved.length > 0 ? firstTrick.name : '';
  const lastHint = document.getElementById('su-last-trick-hint');
  if (lastHint) lastHint.textContent = resolved.length > 0 ? lastTrick.name : '';

  document.querySelectorAll('.su-start-btn').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.suStart === state.switchUpStartMode));
  });
  document.querySelectorAll('.su-entry-btn').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.suEntry === state.switchUpEntryMode));
  });

  const entryRow = document.getElementById('su-entry-spin-row');
  const entryBox = document.getElementById('su-entry-spin-buttons');
  const entryHint = document.getElementById('su-entry-spin-hint');
  const isSpinEntry = state.switchUpEntryMode === 'alleyoop' || state.switchUpEntryMode === 'truespin';
  if (entryRow) entryRow.classList.toggle('hidden', !isSpinEntry);
  if (isSpinEntry && entryBox) {
    const validE = getValidEntrySpinsForTrick(firstTrick);
    if (entryHint) entryHint.textContent = state.switchUpEntryMode === 'alleyoop' ? 'Gira hacia el obstáculo' : 'Gira a ciegas';
    entryBox.textContent = '';
    validE.forEach(deg => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `${deg}°`;
      btn.setAttribute('aria-pressed', String(state.switchUpEntrySpin === deg));
      if (resolved.length > 0 && sinEsaEntrada(resolved[0], deg)) {
        btn.disabled = true;
        btn.title = `${firstTrick.name} no tiene versión hacia el otro lado`;
      }
      btn.addEventListener('click', () => {
        state.switchUpEntrySpin = deg;
        ajustarEntrada(true);
        saveSwitchUpConfig();
        if (getResolvedSwitchUpItems().length > 0) {
          state.switchUpActive = true;
          state.studyPose = false;
          state.playing = true;
          state.progress = 0.25;
          elScrubber.value = 250;
          updatePlayUI();
        }
        fichaSU.clave = '';
        renderSwitchUpQueue();
        updateSceneForProgress(state.progress);
      });
      entryBox.appendChild(btn);
    });
  }

  const exitBox = document.getElementById('su-exit-spin-buttons');
  const exitDirBtn = document.getElementById('btn-su-exit-dir');
  if (exitDirBtn) exitDirBtn.textContent = state.switchUpExitSpinDir === 1 ? 'Hacia la izquierda' : 'Hacia la derecha';
  if (exitBox) {
    const validX = getValidExitSpinsForTrick(lastTrick);
    exitBox.textContent = '';
    validX.forEach(deg => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = deg === 0 ? 'Sin giro' : `${deg}°`;
      btn.setAttribute('aria-pressed', String(state.switchUpExitSpin === deg));
      btn.addEventListener('click', () => {
        state.switchUpExitSpin = deg;
        saveSwitchUpConfig();
        const res = getResolvedSwitchUpItems();
        if (res.length > 0 && deg > 0) {
          state.switchUpActive = true;
          state.studyPose = false;
          state.playing = true;
          state.progress = Math.max(0.72, SU_GRIND_END - (SU_GRIND_END - getSwitchUpCutCenters(res.length)[res.length - 1]) * 0.45);
          elScrubber.value = Math.round(state.progress * 1000);
          updatePlayUI();
        }
        fichaSU.clave = '';
        syncSwitchUpHeaderAndBtn();
        updateSceneForProgress(state.progress);
      });
      exitBox.appendChild(btn);
    });
  }
}

export function syncSwitchUpQueueHighlight(activeIdx) {
  if (activeIdx === fichaSU.filaActiva) return;
  fichaSU.filaActiva = activeIdx;
  const list = document.getElementById('switchup-queue-list');
  if (!list) return;
  list.querySelectorAll('[data-su-idx]').forEach(row => {
    const idx = parseInt(row.dataset.suIdx, 10);
    row.classList.toggle('en-pantalla', state.switchUpActive && idx === activeIdx);
  });
}

export function syncSwitchUpHUD(resolved, suFrame) {
  const idx = suFrame.activeIdx;
  const transKey = resolved.slice(0, -1).map((it, i) => `${normalizeTransitionSpin(it.trick, resolved[i + 1].trick, it.spinOut || 0)}${it.dirOut === -1 ? 'L' : 'R'}`).join(',');
  const hudKey = `${idx}|${suFrame.isTransitioning ? 1 : 0}|${suFrame.nextIdx}|${suFrame.swSpinDeg}|${state.ledgeSide}|${state.obstacle}|${state.switchUpStartMode}|${state.switchUpEntryMode}|${state.switchUpEntrySpin}|${state.switchUpExitSpin}|${state.switchUpExitSpinDir}|${transKey}`;
  fichaSU.enPantalla = { trickId: resolved[idx].trick.id, variation: state.switchUpQueue[idx].variation };
  if (hudKey === fichaSU.clave) return;
  fichaSU.clave = hudKey;

  const cur = resolved[idx];
  const t = cur.trick;
  const pose = cur.pose;
  const N = resolved.length;
  const displayName = getSwitchUpItemLabel(cur);
  /* La cadena, con el que se ve destacado. Si es larga se muestran solo los vecinos. */
  const partes = [];
  for (let i = N > 3 ? Math.max(0, Math.min(idx - 1, N - 3)) : 0; i < N && partes.length < 3; i++) {
    const parte = document.createElement(i === idx ? 'b' : 'span'), giro = i > 0 && partes.length ? normalizeTransitionSpin(resolved[i - 1].trick, resolved[i].trick, resolved[i - 1].spinOut || 0) : 0;
    parte.textContent = resolved[i].trick.name;
    if (giro) parte.dataset.giro = `${giro}°`;
    partes.push(parte);
  }

  ponerNombre(displayName);
  elHudSubtitle.replaceChildren(...partes);
  elHudSubtitle.classList.toggle('hidden', N < 2);

  elHudFamily.textContent = N >= 2 ? `Combo de ${N}` : getHudFamilyLabel(t.family || 'custom');
  pintarNivel(t, getDifficultyMeta(t));
  elHudCalib.textContent = Boolean(guardado.customPoses[cur.key]) ? 'Guardado' : 'Calibrado';

  let modBadgeText = '';
  if (t.family === 'groove') {
    const gs = getGrooveStance(t);
    if (gs === 'fs') modBadgeText = 'Frontside';
    else if (gs === 'bs') modBadgeText = 'Backside';
  } else if (cur.variation === 'topside' || cur.variation === 'negative') {
    modBadgeText = getCategoryLabel(cur.variation);
  }
  elHudMod.classList.toggle('hidden', !modBadgeText);
  if (modBadgeText) elHudMod.textContent = modBadgeText;

  elHudSide.textContent = textoLado(getObstacleInfo().label, state.ledgeSide);

  const hudEntryCtx = suFrame.entryCtx || getEntrySpinContext(resolved[0].trick, resolved[0].pose, {
    startMode: state.switchUpStartMode,
    entryMode: state.switchUpEntryMode,
    entrySpin: state.switchUpEntrySpin
  });
  document.getElementById('hud-entry-badge').textContent = textoEntrada(state.switchUpStartMode, state.switchUpEntryMode, hudEntryCtx.spinDeg);

  const elHudExit = document.getElementById('hud-exit-badge');
  if (elHudExit) {
    const hasExit = state.switchUpExitSpin > 0;
    elHudExit.classList.toggle('hidden', !hasExit);
    if (hasExit) elHudExit.textContent = `Sale con ${state.switchUpExitSpin}°`;
  }

  const effSide = suFrame.grind ? suFrame.grind.effSide : (state.ledgeSide === 'left' ? 1 : -1);
  const pies = inferFeetMetaFromPose(pose);
  const fL = effSide === 1 ? pies.ledgeFoot : pies.outerFoot;
  const fR = effSide === 1 ? pies.outerFoot : pies.ledgeFoot;
  pintarApoyo('left', fL);
  pintarApoyo('right', fR);

  elTrickNote.textContent = t.note || fraseDe(t, pose);
  elTrickDesc.classList.add('hidden');
}

alMover.switchUp = (items, cuadro) => {
  syncSwitchUpHUD(items, cuadro);
  syncSwitchUpQueueHighlight(cuadro.activeIdx);
};
