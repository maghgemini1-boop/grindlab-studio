// La página pública: solo mirar y personalizar, sin herramientas de edición
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';

export function applyReadOnlyModeIfNeeded() {
  if (!IS_READ_ONLY) return;
  document.body.classList.add('is-readonly');
  document.title = 'GrindLab: trucos de patín en 3D';
  ['btn-sheet-studio', 'studio-trick-meta', 'trick-picker-footer', 'btn-reset-categories', 'btn-ajustar-truco', 'hud-calib-badge', 'hud-family-badge'].forEach(id => document.getElementById(id).classList.add('hidden'));
}
