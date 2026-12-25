// Aviso si la pose hace chocar las piernas
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { state } from '../../../comun/estado/estado.js';
import { probeLegGap } from '../motor/esquive.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { withTemporaryState } from './revision.js';

// --- Aviso en vivo: mide la pose que se está calibrando
const POSE_LIMITS = { skatesHit: 0.09, skatesNear: 0.13, legsHit: 0.06, legsNear: 0.1 };
let lastCheckedPose = '';
export function updatePoseWarning() {
  if (state.sheet !== 'estudio' || state.studioTab !== 'pose' || IS_READ_ONLY) return;
  const sig = JSON.stringify([state.activePose, state.ledgeSide, state.obstacle, state.legCollision]);
  if (sig === lastCheckedPose) return;
  lastCheckedPose = sig;
  const gap = withTemporaryState({ switchUpActive: false, studyPose: true, startMode: 'regular', entryMode: 'direct' }, () => {
    const g = probeLegGap(0.60);
    return { skates: g.skates, legs: g.legs };
  });
  const cm = v => `${Math.round(v * 100)} cm`;
  let text = '', level = '';
  if (gap.skates < POSE_LIMITS.skatesHit) { text = `Los patines chocan (${cm(gap.skates)})`; level = 'hit'; }
  else if (gap.legs < POSE_LIMITS.legsHit) { text = `Las piernas se atraviesan (${cm(gap.legs)})`; level = 'hit'; }
  else if (gap.legs < POSE_LIMITS.legsNear) { text = `Piernas muy juntas (${cm(gap.legs)})`; level = 'near'; }
  else if (gap.skates < POSE_LIMITS.skatesNear) { text = `Patines muy juntos (${cm(gap.skates)})`; level = 'near'; }
  const el = document.getElementById('pose-warning');
  el.textContent = text;
  el.classList.toggle('text-rose-300', level === 'hit');
  el.classList.toggle('text-amber-300', level === 'near');
  document.getElementById('pose-actions').classList.toggle('has-warning', Boolean(text));
  updateSceneForProgress(state.progress); // la medición usa los mismos vectores que el dibujo
}
