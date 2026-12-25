// Oculta la edición en el HTML de solo lectura
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { elSidePanel } from './paneles.js';

export function applyReadOnlyModeIfNeeded() {
  if (!IS_READ_ONLY) return;
  document.body.classList.add('is-readonly');
  document.title = 'GrindLab — Visor 3D de Trucos';
  document.getElementById('hud-brand-badge').innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]"></span>GrindLab · Visor';
  document.getElementById('btn-sheet-studio').textContent = 'Opciones';
  document.getElementById('sheet-title').textContent = 'Opciones';
  document.getElementById('studio-trick-meta').classList.add('hidden');
  document.getElementById('trick-picker-footer').classList.add('hidden');
  document.getElementById('btn-reset-categories').classList.add('hidden');
  // En modo Solo Lectura, el panel lateral se ajusta compacto a los controles de visualización
  elSidePanel.classList.remove('lg:bottom-3');
  elSidePanel.classList.add('lg:bottom-auto');
}
