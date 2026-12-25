// "Ajustar este truco": del Free ride en pausa a la pestaña Pose, con el mismo truco, spot y lado (solo en Estudio)
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { applyCameraPreset } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { getTrickById } from '../estado/lista-trucos.js';
import { loadPoseForCurrentTrick } from '../estado/pose-activa.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { snapToGrindStudyPose } from './calibrador.js';
import { pararFreeRide } from './free-ride.js';
import { setSheet, setStudioTab } from './paneles.js';
import { createBackup } from './respaldos.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

function ajustarTruco() {
  const { trickId, variation } = fichaSU.enPantalla, { obstacle, ledgeSide } = state;
  pararFreeRide(); // vuelve lo que estabas editando antes
  const esElMismo = state.activeTrickId === trickId && state.variation === variation;
  const pendiente = state.poseDirty && !esElMismo ? getTrickById(state.activeTrickId).name : '';
  if (pendiente) createBackup(`Antes de ajustar otro truco`); // guarda también la pose sin guardar
  Object.assign(state, { obstacle, ledgeSide, switchUpActive: false });
  if (!esElMismo) {
    Object.assign(state, { activeTrickId: trickId, variation });
    loadPoseForCurrentTrick();
  }
  setStudioTab('pose');
  if (state.sheet !== 'estudio') setSheet('estudio');
  snapToGrindStudyPose();
  syncUI();
  updateSceneForProgress(state.progress);
  applyCameraPreset('34');
  if (pendiente) showToast(`"${pendiente}" tenía cambios sin guardar: quedaron en Respaldos`);
}
export function conectarAjustarTruco() {
  if (IS_READ_ONLY) return;
  document.getElementById('btn-ajustar-truco').addEventListener('click', ajustarTruco);
}
