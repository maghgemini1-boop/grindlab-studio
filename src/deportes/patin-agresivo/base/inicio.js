// Primer dibujo de la app
import { getAllTricksList, getTrickById, getTrickIds } from '../estado/lista-trucos.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { applyCameraPreset } from '../../../comun/camara/camara.js';
import { parque } from '../../../comun/parque/parques.js';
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
  // La página pública abre con el Soul, el truco más básico; si no está, con el de siempre
  const soul = IS_READ_ONLY && getAllTricksList().find(t => t.name.trim().toLowerCase() === 'soul');
  if (soul) state.activeTrickId = soul.id;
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
  applyCameraPreset(parque.id === 'neon' ? '34' : 'ciudad'); // en los otros parques, que se vea el lugar
  applyQuality();
  resizeRenderer();
  updatePlayUI();
  syncUI();
  reloj.ultimo = performance.now();
  requestAnimationFrame(animate);
}
