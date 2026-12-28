// Cambio de postura en Soul y Groove; aplicar un truco a los pies
import { showToast } from '../../../comun/interfaz/avisos.js';
import { getCategoryLabel } from '../estado/guardado.js';
import { getAllTricksList, getTrickById, inferFeetMetaFromPose, todosLosIds, versionDisponible } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { caeAlOtroLado, getEffectiveSideSign, usarGradosDeSuFamilia } from '../estado/giros.js';
import { loadPoseForCurrentTrick } from '../estado/pose-activa.js';
import {
  getGrooveStance, getSoulBaseKey, isGrooveFamily, isSoulGroupFamily, normalizeGrooveBaseName
} from '../estado/nombres.js';
import { otraVersion } from '../motor/switchup-giros.js';
import { clearDeleteConfirm } from './acciones-truco.js';
import { categoryButtonClass } from './categorias.js';

export function syncFamFilterButtons() {
  document.querySelectorAll('#trick-cat-grid [data-fam-filter]').forEach(b => {
    b.className = categoryButtonClass(b.dataset.famFilter === state.pickerFilter);
  });
  const grooveRow = document.getElementById('groove-stance-filter-row');
  if (grooveRow) grooveRow.classList.toggle('hidden', state.pickerFilter !== 'groove');
  document.querySelectorAll('.groove-filter-btn').forEach(b => {
    const act = b.dataset.grooveFilter === state.grooveFilter;
    b.className = 'groove-filter-btn h-5 rounded-md transition ' + (act ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-white font-semibold');
  });
}
export function switchSoulPosture(targetVar) {
  const current = getTrickById(state.activeTrickId);
  if (!current) return;
  if (current.family === 'custom') {
    state.variation = targetVar;
    loadPoseForCurrentTrick();
    return;
  }
  if (!isSoulGroupFamily(current)) return;
  const conEsaVersion = () => todosLosIds().filter(id => versionDisponible(id, targetVar)).map(getTrickById).filter(cand => cand.family === 'soul');
  // Quitada en Estudio y sin otro truco con ese nombre: no hay a dónde ir
  if (current.family === 'soul' && !versionDisponible(current.id, targetVar)) {
    const fam = targetVar === 'normal' ? 'soul' : targetVar, clave = getSoulBaseKey(current);
    if (!getAllTricksList().some(cand => cand.id !== current.id && cand.family === fam && getSoulBaseKey(cand) === clave)) {
      showToast(`${current.name} no está en ${getCategoryLabel(fam)}`, true);
      return;
    }
  }

  const targetFam = targetVar === 'normal' ? 'soul' : targetVar;
  const targetFilter = targetFam;
  state.pickerEditingKey = null;
  clearDeleteConfirm(false);
  state.pickerFilter = targetFilter;
  syncFamFilterButtons();

  const baseKey = getSoulBaseKey(current);
  const allTricks = getAllTricksList();
  const famLabel = getCategoryLabel(targetFam);

  // 1) Si ya está en la categoría objetivo, mantener el mismo truco
  if (current.family === targetFam && versionDisponible(current.id)) {
    state.variation = 'normal';
    loadPoseForCurrentTrick();
    return;
  }

  // 2) Priorizar un truco explícito en la categoría destino con el mismo nombre base
  const explicitMatch = allTricks.find(cand => cand.family === targetFam && getSoulBaseKey(cand) === baseKey);
  if (explicitMatch) {
    state.activeTrickId = explicitMatch.id;
    state.variation = 'normal';
    loadPoseForCurrentTrick();
    return;
  }

  // 3) Si el destino es Topside/Negative, usar la variación sobre el truco Soul equivalente
  if (targetVar === 'topside' || targetVar === 'negative') {
    if (current.family === 'soul' && versionDisponible(current.id, targetVar)) {
      state.variation = targetVar;
      loadPoseForCurrentTrick();
      return;
    }
    const soulMatch = conEsaVersion().find(cand => getSoulBaseKey(cand) === baseKey);
    if (soulMatch) {
      state.activeTrickId = soulMatch.id;
      state.variation = targetVar;
      loadPoseForCurrentTrick();
      return;
    }
  }

  // 4) Respaldo: seleccionar el primer truco disponible en la categoría destino
  const fallback = allTricks.find(cand => cand.family === targetFam)
    || ((targetVar === 'topside' || targetVar === 'negative') ? conEsaVersion()[0] : null);
  if (fallback) {
    state.activeTrickId = fallback.id;
    state.variation = (fallback.family === 'soul') ? targetVar : 'normal';
    loadPoseForCurrentTrick();
    showToast(`Sin equivalente en ${famLabel} · mostrando "${fallback.name}"`);
  } else {
    showToast(`No hay trucos disponibles en ${famLabel}`, true);
  }
}
export function switchGrooveStance(targetStance) {
  const current = getTrickById(state.activeTrickId);
  if (!isGrooveFamily(current)) return;

  state.pickerEditingKey = null;
  clearDeleteConfirm(false);
  state.pickerFilter = 'groove';
  state.grooveFilter = targetStance;
  syncFamFilterButtons();

  const stanceLabel = targetStance === 'bs' ? 'BS' : 'FS';
  const curStance = getGrooveStance(current);
  if (curStance === targetStance) {
    return;
  }

  const baseKey = normalizeGrooveBaseName(current.name);
  const allGrooveTarget = getAllTricksList().filter(cand => cand.family === 'groove' && getGrooveStance(cand) === targetStance);
  const exactMatch = baseKey ? allGrooveTarget.find(cand => normalizeGrooveBaseName(cand.name) === baseKey) : null;
  if (exactMatch) {
    state.activeTrickId = exactMatch.id;
    state.variation = 'normal';
    loadPoseForCurrentTrick();
    return;
  }
  if (allGrooveTarget.length > 0) {
    const fallback = allGrooveTarget[0];
    state.activeTrickId = fallback.id;
    state.variation = 'normal';
    loadPoseForCurrentTrick();
    showToast(`Sin equivalente ${stanceLabel} para "${current.name}" · mostrando "${fallback.name}"`);
  } else {
    showToast(`No hay trucos ${stanceLabel} en Frame/H-Block`, true);
  }
}

/* Al elegir cómo entra el truco solo: si queda mirando al otro lado, pasa a su otra versión (FS Royale a BS Royale). Si no la
   tiene, o hay una pose sin guardar, el truco se queda y se acomodan los grados. */
export function cambiarPorEntrada() {
  const t = getTrickById(state.activeTrickId);
  usarGradosDeSuFamilia(t);
  const otro = !state.poseDirty && caeAlOtroLado(t, state.activePose) && otraVersion({ trick: t, pose: state.activePose });
  if (!otro) return;
  const { startMode, entryMode, entrySpin } = state;
  Object.assign(state, { activeTrickId: otro.id, variation: 'normal' });
  loadPoseForCurrentTrick();
  Object.assign(state, { startMode, entryMode, entrySpin });
  showToast(`${t.name} ahora es ${otro.name}`);
}

export function applyTrickToFeet() {
  const { ledgeFoot: ledgeF, outerFoot: outerF } = inferFeetMetaFromPose(state.activePose);
  const t = getTrickById(state.activeTrickId);
  if (t && (t.id === 'unity' || t.id === 'savannah')) ledgeF.pos = 'crossed';
  if (getEffectiveSideSign() === 1) {
    state.feet.left = { ...ledgeF };
    state.feet.right = { ...outerF };
  } else {
    state.feet.right = { ...ledgeF };
    state.feet.left = { ...outerF };
  }
}
