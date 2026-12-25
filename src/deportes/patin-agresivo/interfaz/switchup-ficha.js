// Switch-Up: marcas de tiempo, giros y ficha
import * as THREE from 'three';
import { saveSwitchUpConfig } from '../estado/estado-patin.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { getCategoryLabel, getHudFamilyLabel, guardado } from '../estado/guardado.js';
import { getTrickById, inferFeetMetaFromPose } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { getEntrySpinContext, getValidEntrySpinsForTrick, getValidExitSpinsForTrick } from '../estado/giros.js';
import { getObstacleInfo, LABEL_SURF, SURF_CSS } from '../../../comun/parque/medidas.js';
import { getGrooveStance } from '../estado/nombres.js';
import { getResolvedSwitchUpItems, isSwitchUpModeRunning, normalizeTransitionSpin } from '../motor/switchup-giros.js';
import {
  getDefaultSwitchUpCuts, getSwitchUpCutBounds, getSwitchUpCutCenters, isSwitchUpCutsCustom,
  normalizeSwitchUpCuts, SU_GRIND_END
} from '../motor/switchup.js';
import { alMover, updateSceneForProgress } from '../motor/mover.js';
import {
  elHudCalib, elHudDiff, elHudFamily, elHudMod, elHudSide, elHudSubtitle, elHudTitle, elScrubber,
  elTrickDesc, elTrickNote
} from './elementos.js';
import { getDifficultyMeta } from './selector.js';
import { updatePlayUI } from './calibrador.js';

export function resetSwitchUpCuts() {
  const N = state.switchUpQueue.length;
  state.switchUpCuts = getDefaultSwitchUpCuts(N);
  saveSwitchUpConfig();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  syncSwitchUpScrubberTicks();
  updateSceneForProgress(state.progress);
  showToast('Momentos de cambio restablecidos');
}
export const fichaSU = {
  clave: '',
  filaActiva: -1,
  enPantalla: null // truco que se está viendo: { trickId, variation }
};

function getSwitchUpItemLabel(resolvedItem) {
  const t = resolvedItem.trick;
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
    const desc = trSpin > 0
      ? `Cambio ${k}: ${prevItem.trick.name} → ${trSpin}° → ${resolved[k].trick.name} (${Math.round(pct)}%) · Arrastra · Doble clic: reset`
      : `Cambio ${k}: ${prevItem.trick.name} → ${resolved[k].trick.name} (${Math.round(pct)}%) · Arrastra · Doble clic: reset`;
    tick.title = desc;
    tick.setAttribute('aria-label', desc);
    tick.style.left = `${pct.toFixed(2)}%`;
    tick.style.touchAction = 'none';
    const isDraggingThis = state.switchUpDragCutIdx === cutIdx;
    tick.className = 'su-cut-tick pointer-events-auto group absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-6 flex items-center justify-center cursor-ew-resize focus:outline-none ' +
      (isDraggingThis ? 'scale-125 z-30' : 'hover:scale-125 z-20');

    const bar = document.createElement('span');
    if (trSpin > 0) {
      bar.className = 'w-[3px] h-3.5 bg-amber-400 rounded-full shadow-[0_0_8px_rgba(245,158,11,0.95)] group-hover:h-4 transition-all';
    } else {
      bar.className = 'w-[2.5px] h-3 bg-cyan-400 rounded-full shadow-[0_0_7px_rgba(34,211,238,0.9)] group-hover:h-4 transition-all';
    }
    tick.appendChild(bar);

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
      showToast(`Cambio ${k} restablecido`);
    });

    box.appendChild(tick);
  }
}

export function syncSwitchUpHeaderAndBtn() {
  const dot = document.getElementById('switchup-btn-dot');
  const resolved = getResolvedSwitchUpItems();
  const running = state.switchUpActive && resolved.length >= 1;
  if (dot) dot.classList.toggle('hidden', !running || state.sheet === 'switchup');

  const badge = document.getElementById('switchup-count-badge');
  if (badge) badge.textContent = `${resolved.length} ${resolved.length === 1 ? 'truco' : 'trucos'}`;

  const toggleBtn = document.getElementById('btn-switchup-toggle');
  if (toggleBtn) {
    toggleBtn.disabled = resolved.length === 0;
    toggleBtn.textContent = running ? 'Activo' : 'Inactivo';
    toggleBtn.className = 'h-6 px-2 rounded-md border text-[9.5px] font-bold transition ' +
      (resolved.length === 0
        ? 'bg-white/5 border-white/10 text-slate-600 cursor-not-allowed'
        : (running
          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
          : 'bg-white/5 border-white/15 text-slate-300 hover:text-white hover:bg-white/10'));
  }

  const resetCutsBtn = document.getElementById('btn-su-reset-cuts');
  if (resetCutsBtn) resetCutsBtn.classList.toggle('hidden', !isSwitchUpCutsCustom(resolved.length));
  const clearBtn = document.getElementById('btn-switchup-clear');
  if (clearBtn) {
    clearBtn.disabled = resolved.length === 0;
    clearBtn.classList.toggle('opacity-40', resolved.length === 0);
    clearBtn.classList.toggle('cursor-not-allowed', resolved.length === 0);
  }

  document.querySelectorAll('.su-style-btn').forEach(b => {
    const act = b.dataset.suStyle === state.switchUpStyle;
    b.className = 'su-style-btn h-6 rounded-md text-[10px] transition ' +
      (act ? 'font-bold bg-amber-500 text-slate-950' : 'font-semibold text-slate-400 hover:text-white');
  });
  syncSwitchUpSpinControls();
}

function syncSwitchUpSpinControls() {
  const resolved = getResolvedSwitchUpItems();
  const firstTrick = resolved.length > 0 ? resolved[0].trick : getTrickById('soul');
  const lastTrick = resolved.length > 0 ? resolved[resolved.length - 1].trick : getTrickById('soul');

  const firstHint = document.getElementById('su-first-trick-hint');
  if (firstHint) firstHint.textContent = resolved.length > 0 ? `→ ${firstTrick.name}` : '1er truco';
  const lastHint = document.getElementById('su-last-trick-hint');
  if (lastHint) lastHint.textContent = resolved.length > 0 ? `(${lastTrick.name})` : '';

  document.querySelectorAll('.su-start-btn').forEach(b => {
    const act = b.dataset.suStart === state.switchUpStartMode;
    b.className = 'su-start-btn h-6 rounded-md text-[10px] transition ' +
      (act ? 'font-bold bg-white/15 text-white' : 'font-semibold text-slate-400 hover:text-white');
  });
  document.querySelectorAll('.su-entry-btn').forEach(b => {
    const act = b.dataset.suEntry === state.switchUpEntryMode;
    b.className = 'su-entry-btn h-6 rounded-md text-[10px] transition ' +
      (act ? 'font-bold bg-white/15 text-white' : 'font-semibold text-slate-400 hover:text-white');
  });

  const entryRow = document.getElementById('su-entry-spin-row');
  const entryBox = document.getElementById('su-entry-spin-buttons');
  const entryHint = document.getElementById('su-entry-spin-hint');
  const isSpinEntry = state.switchUpEntryMode === 'alleyoop' || state.switchUpEntryMode === 'truespin';
  if (entryRow) entryRow.classList.toggle('hidden', !isSpinEntry);
  if (isSpinEntry && entryBox) {
    const validE = getValidEntrySpinsForTrick(firstTrick);
    if (entryHint) entryHint.textContent = state.switchUpEntryMode === 'alleyoop' ? 'Hacia spot' : 'Entrada ciega';
    entryBox.className = `grid ${validE.length === 3 ? 'grid-cols-3' : 'grid-cols-4'} gap-0.5 bg-white/5 rounded-lg p-0.5`;
    entryBox.textContent = '';
    validE.forEach(deg => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `${deg}°`;
      btn.className = 'h-6 rounded-md text-[10px] transition ' +
        (state.switchUpEntrySpin === deg ? 'font-bold bg-amber-500 text-slate-950' : 'font-semibold text-slate-400 hover:text-white');
      btn.addEventListener('click', () => {
        state.switchUpEntrySpin = deg;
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
        syncSwitchUpHeaderAndBtn();
        updateSceneForProgress(state.progress);
      });
      entryBox.appendChild(btn);
    });
  }

  const exitBox = document.getElementById('su-exit-spin-buttons');
  const exitDirBtn = document.getElementById('btn-su-exit-dir');
  if (exitDirBtn) exitDirBtn.textContent = state.switchUpExitSpinDir === 1 ? 'Sentido ↻' : 'Sentido ↺';
  if (exitBox) {
    const validX = getValidExitSpinsForTrick(lastTrick);
    exitBox.textContent = '';
    validX.forEach(deg => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = deg === 0 ? 'Directa' : `${deg}°`;
      btn.className = 'h-6 rounded-md text-[10px] transition ' +
        (state.switchUpExitSpin === deg ? 'font-bold bg-amber-500 text-slate-950' : 'font-semibold text-slate-400 hover:text-white');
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
    const isAct = state.switchUpActive && idx === activeIdx;
    row.classList.toggle('border-amber-400/70', isAct);
    row.classList.toggle('bg-amber-500/20', isAct);
    row.classList.toggle('border-white/5', !isAct);
    row.classList.toggle('bg-black/35', !isAct);
    const numEl = row.querySelector('[data-su-num]');
    if (numEl) {
      numEl.className = 'w-4 h-4 rounded-full text-[9px] font-mono-tech font-bold flex items-center justify-center shrink-0 ' +
        (isAct ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-400');
    }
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
  const chainParts = [];
  for (let i = 0; i < N; i++) {
    chainParts.push(i === idx ? `[${resolved[i].trick.name}]` : resolved[i].trick.name);
    if (i < N - 1) {
      const sp = normalizeTransitionSpin(resolved[i].trick, resolved[i + 1].trick, resolved[i].spinOut || 0);
      chainParts.push(sp > 0 ? `${sp}°${resolved[i].dirOut === -1 ? '↺' : '↻'}` : '→');
    }
  }
  const chainText = chainParts.join(' ');

  elHudTitle.textContent = displayName;
  const modo = state.freeRide ? 'Free ride' : 'Switch-Up';
  elHudSubtitle.textContent = state.freeRide && N === 1 ? modo : `${modo} ${idx + 1}/${N} · ${chainText}`;
  elHudSubtitle.classList.remove('hidden');

  elHudFamily.textContent = N >= 2 ? `Switch-Up (${N})` : getHudFamilyLabel(t.family || 'custom');
  const dMeta = getDifficultyMeta(t);
  elHudDiff.textContent = dMeta.label;
  elHudDiff.className = `text-[9.5px] font-mono-tech uppercase px-1.5 py-0.5 rounded border ${dMeta.badgeCls}`;
  elHudDiff.classList.remove('hidden');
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

  const obsLabel = getObstacleInfo().label;
  elHudSide.textContent = `${obsLabel} ${state.ledgeSide === 'left' ? 'Izq' : 'Der'}`;

  const elHudEntry = document.getElementById('hud-entry-badge');
  const startLabel = state.switchUpStartMode === 'fakie' ? 'Fakie' : 'De Frente';
  const hudEntryCtx = suFrame.entryCtx || getEntrySpinContext(resolved[0].trick, resolved[0].pose, {
    startMode: state.switchUpStartMode,
    entryMode: state.switchUpEntryMode,
    entrySpin: state.switchUpEntrySpin
  });
  const entryLabel = state.switchUpEntryMode === 'alleyoop'
    ? `AO ${hudEntryCtx.spinDeg}°`
    : (state.switchUpEntryMode === 'truespin' ? `Truespin ${hudEntryCtx.spinDeg}°` : 'Directo');
  if (elHudEntry) elHudEntry.textContent = `${startLabel} · ${entryLabel}`;

  const elHudExit = document.getElementById('hud-exit-badge');
  if (elHudExit) {
    const hasExit = state.switchUpExitSpin > 0;
    elHudExit.classList.toggle('hidden', !hasExit);
    if (hasExit) elHudExit.textContent = `${state.switchUpExitSpin}° Out ${state.switchUpExitSpinDir === 1 ? '↻' : '↺'}`;
  }

  const effSide = suFrame.grind ? suFrame.grind.effSide : (state.ledgeSide === 'left' ? 1 : -1);
  const pies = inferFeetMetaFromPose(pose);
  const fL = effSide === 1 ? pies.ledgeFoot : pies.outerFoot;
  const fR = effSide === 1 ? pies.outerFoot : pies.ledgeFoot;
  const posShort = { front: 'Adel.', back: 'Atrás', crossed: 'Cruz.', air: 'Aire' };
  const angleLabels = { plano: 'Plano', toeup: 'Toe-Up', toedown: 'Toe-Down', backlean: 'Boot Atrás', fwdlean: 'Boot Adel.' };
  const dotL = document.getElementById('hud-dot-left');
  const dotR = document.getElementById('hud-dot-right');
  dotL.style.backgroundColor = SURF_CSS[fL.surface];
  dotL.style.boxShadow = `0 0 8px ${SURF_CSS[fL.surface]}`;
  dotR.style.backgroundColor = SURF_CSS[fR.surface];
  dotR.style.boxShadow = `0 0 8px ${SURF_CSS[fR.surface]}`;
  document.getElementById('hud-support-left').textContent = `${LABEL_SURF[fL.surface]} · ${posShort[fL.pos]}`;
  document.getElementById('hud-support-right').textContent = `${LABEL_SURF[fR.surface]} · ${posShort[fR.pos]}`;
  const elAngL = document.getElementById('hud-angle-left');
  const elAngR = document.getElementById('hud-angle-right');
  if (elAngL) elAngL.textContent = fL.surface === 'air' ? 'Libre en aire' : (angleLabels[fL.angle] || 'Plano');
  if (elAngR) elAngR.textContent = fR.surface === 'air' ? 'Libre en aire' : (angleLabels[fR.angle] || 'Plano');

  const trArrow = suFrame.swSpinDeg > 0 ? ` ${suFrame.swSpinDeg}°${resolved[Math.max(0, suFrame.nextIdx - 1)].dirOut === -1 ? '↺' : '↻'} ` : ' → ';
  elTrickNote.textContent = suFrame.isTransitioning
    ? `Switch-Up: ${resolved[Math.max(0, suFrame.nextIdx - 1)].trick.name}${trArrow}${resolved[suFrame.nextIdx].trick.name}`
    : (t.note || 'Postura dentro de la secuencia Switch-Up.');
  elTrickDesc.textContent = N >= 2 ? `Secuencia completa: ${chainText}` : '';
  elTrickDesc.classList.toggle('hidden', N < 2);
}

alMover.switchUp = (items, cuadro) => {
  syncSwitchUpHUD(items, cuadro);
  syncSwitchUpQueueHighlight(cuadro.activeIdx);
};
