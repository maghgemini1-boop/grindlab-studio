// Primer dibujo de la app
import { getTrickById, getTrickIds } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { applyCameraPreset } from '../../../comun/camara/camara.js';
import { populateTrickFamilySelect, renderCategoryFilterButtons } from '../interfaz/categorias.js';
import { populateCopyPoseSelect, updatePlayUI } from '../interfaz/calibrador.js';
import { syncUI } from '../interfaz/sincronizar.js';
import { PANTALLA_CHICA } from '../interfaz/paneles.js';
import { pruneSwitchUpQueue } from '../interfaz/switchup-cola.js';
import { renderSkateColorControls, syncAvatarUI } from '../../../comun/interfaz/panel-avatar.js';
import { recordPoseStep } from '../interfaz/deshacer.js';
import { applyReadOnlyModeIfNeeded } from '../interfaz/solo-lectura.js';
import { applyQuality, resizeRenderer } from '../../../comun/base/calidad.js';
import { animate, reloj } from './bucle.js';

export function init() {
  applyReadOnlyModeIfNeeded();
  // En celular la ficha parte contraída, para ver el parque
  if (window.matchMedia(PANTALLA_CHICA).matches) document.getElementById('btn-toggle-hud-info').click();
  const initialIds = getTrickIds();
  if (!initialIds.includes(state.activeTrickId)) {
    state.activeTrickId = initialIds[0];
    if (!trickSupportsVariation(getTrickById(state.activeTrickId))) state.variation = 'normal';
  }
  pruneSwitchUpQueue();
  renderCategoryFilterButtons();
  populateTrickFamilySelect();
  renderSkateColorControls();
  rebuildAvatar();
  syncAvatarUI();
  loadPoseForCurrentTrick();
  recordPoseStep();
  populateCopyPoseSelect();
  applyCameraPreset('34');
  applyQuality();
  resizeRenderer();
  updatePlayUI();
  syncUI();
  reloj.ultimo = performance.now();
  requestAnimationFrame(animate);
}
