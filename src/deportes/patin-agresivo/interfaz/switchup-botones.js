// Botones de Switch-Up
import { saveSwitchUpConfig } from '../estado/estado-patin.js';
import { VALID_SU_ENTRY_SET } from '../datos/constantes.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { state } from '../../../comun/estado/estado.js';
import { getResolvedSwitchUpItems, normalizeSwitchUpSpins } from '../motor/switchup-giros.js';
import { getSwitchUpCutCenters, SU_GRIND_END } from '../motor/switchup.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { elScrubber } from './elementos.js';
import { renderCategoryFilterButtons, resetCategoriesToDefault } from './categorias.js';
import { updatePlayUI } from './calibrador.js';
import { syncUI } from './sincronizar.js';
import { fichaSU, syncSwitchUpHeaderAndBtn, syncSwitchUpScrubberTicks } from './switchup-ficha.js';
import { addTrickToSwitchUp, ajustarEntrada, renderSwitchUpPickerList, renderSwitchUpQueue } from './switchup-cola.js';



export function conectarSwitchupBotones() {
  document.getElementById('btn-su-reset-categories').addEventListener('click', resetCategoriesToDefault);

  // Eventos del modo Switch-Up
  document.getElementById('btn-switchup-toggle').addEventListener('click', () => {
    if (getResolvedSwitchUpItems().length === 0) return;
    state.switchUpActive = !state.switchUpActive;
    fichaSU.clave = '';
    fichaSU.filaActiva = -1;
    syncSwitchUpHeaderAndBtn();
    syncSwitchUpScrubberTicks();
    if (state.switchUpActive) {
      state.studyPose = false;
      state.playing = true;
      updatePlayUI();
      updateSceneForProgress(state.progress);
      showToast('Combo en marcha');
    } else {
      syncUI();
      showToast('De vuelta al truco suelto');
    }
  });
  document.getElementById('btn-switchup-play').addEventListener('click', () => {
    const resolved = getResolvedSwitchUpItems();
    if (resolved.length === 0) {
      showToast('Suma al menos un truco primero', true);
      return;
    }
    state.switchUpActive = true;
    state.studyPose = false;
    state.playing = true;
    const startAt = state.switchUpEntryMode === 'direct' ? 0.32 : 0.22;
    state.progress = startAt;
    elScrubber.value = Math.round(startAt * 1000);
    fichaSU.clave = '';
    fichaSU.filaActiva = -1;
    updatePlayUI();
    syncSwitchUpHeaderAndBtn();
    syncSwitchUpScrubberTicks();
    updateSceneForProgress(state.progress);
  });
  document.getElementById('btn-switchup-add-current').addEventListener('click', () => {
    if (state.activeTrickId === 'custom') {
      showToast('Guarda primero el truco para usarlo en un combo', true);
      return;
    }
    addTrickToSwitchUp(state.activeTrickId, state.variation);
  });
  document.getElementById('btn-switchup-clear').addEventListener('click', () => {
    if (state.switchUpQueue.length === 0) return;
    state.switchUpQueue = [];
    state.switchUpCuts = [];
    state.switchUpActive = false;
    saveSwitchUpConfig();
    fichaSU.clave = '';
    fichaSU.filaActiva = -1;
    renderSwitchUpQueue();
    syncSwitchUpScrubberTicks();
    syncUI();
    showToast('Combo vacío');
  });
  document.querySelectorAll('.su-style-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.switchUpStyle = btn.dataset.suStyle === 'smooth' ? 'smooth' : 'pop';
      saveSwitchUpConfig();
      syncSwitchUpHeaderAndBtn();
      updateSceneForProgress(state.progress);
    });
  });
  document.querySelectorAll('.su-start-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.switchUpStartMode = btn.dataset.suStart === 'fakie' ? 'fakie' : 'regular';
      ajustarEntrada(true);
      saveSwitchUpConfig();
      if (getResolvedSwitchUpItems().length > 0) {
        state.switchUpActive = true;
        state.studyPose = false;
        state.playing = true;
        state.progress = 0.20;
        elScrubber.value = 200;
        updatePlayUI();
      }
      fichaSU.clave = '';
      renderSwitchUpQueue();
      updateSceneForProgress(state.progress);
    });
  });
  document.querySelectorAll('.su-entry-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.suEntry;
      state.switchUpEntryMode = VALID_SU_ENTRY_SET.has(val) ? val : 'direct';
      normalizeSwitchUpSpins();
      ajustarEntrada(true);
      saveSwitchUpConfig();
      if (getResolvedSwitchUpItems().length > 0 && (val === 'alleyoop' || val === 'truespin')) {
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
  });
  document.getElementById('btn-su-exit-dir').addEventListener('click', () => {
    state.switchUpExitSpinDir *= -1;
    saveSwitchUpConfig();
    const res = getResolvedSwitchUpItems();
    if (res.length > 0 && state.switchUpExitSpin > 0) {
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
  document.querySelectorAll('.su-groove-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.switchUpGrooveFilter = btn.dataset.suGrooveFilter;
      renderCategoryFilterButtons();
      renderSwitchUpPickerList();
    });
  });
}
