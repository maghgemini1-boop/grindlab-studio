// Paneles y pestañas
import { deporte } from '../../../comun/base/deporte.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { state } from '../../../comun/estado/estado.js';
import { encuadre } from '../../../comun/camara/camara.js';
import { updatePickerOpenState } from './selector.js';
import { syncSwitchUpHeaderAndBtn } from './switchup-ficha.js';
import { refreshSwitchUpPanel } from './switchup-cola.js';

export const elSidePanel = document.getElementById('side-panel');
export function updatePanelVisibility() {
  const isDesktop = window.innerWidth >= 1024;
  elSidePanel.classList.remove('panel-collapsed-desktop', 'panel-collapsed-mobile');
  document.body.classList.toggle('panel-open', state.panelOpen);
  document.body.classList.toggle('panel-closed', !state.panelOpen);
  if (!state.panelOpen) {
    elSidePanel.classList.add(isDesktop ? 'panel-collapsed-desktop' : 'panel-collapsed-mobile');
  }
  // En móvil el panel se apoya sobre el dock, sea cual sea su altura
  const dockH = document.getElementById('playback-dock').offsetHeight;
  elSidePanel.style.bottom = isDesktop ? '' : `${dockH + 20}px`;
  elSidePanel.style.maxHeight = isDesktop ? '' : `${Math.max(160, Math.min(window.innerHeight * 0.56, window.innerHeight - dockH - 180))}px`;
  if (IS_READ_ONLY) {
    const compactReadOnly = state.sheet === 'estudio';
    elSidePanel.classList.toggle('lg:bottom-auto', compactReadOnly);
    elSidePanel.classList.toggle('lg:bottom-3', !compactReadOnly);
  }
  const quickObsBar = document.getElementById('quick-obstacle-bar');
  if (quickObsBar) quickObsBar.style.bottom = window.innerWidth >= 768 ? '' : `${dockH + 20}px`;
  ajustarEncuadre(dockH);
}

// En celular la cámara se aleja y centra al patinador en la parte libre de la pantalla
function ajustarEncuadre(dockH) {
  const w = window.innerWidth, h = window.innerHeight;
  const chica = window.matchMedia(PANTALLA_CHICA).matches;
  const vertical = Math.min(1, Math.max(0, (0.9 - w / h) / 0.4)); // 0 = cuadrada, 1 = celular de pie
  const sinControles = document.body.classList.contains('hud-oculto');
  const panelAbajo = state.panelOpen && w < 640 ? elSidePanel.offsetHeight + 8 : 0;
  encuadre.lejos = !chica ? 1 : 1 + 0.42 * vertical + (panelAbajo ? 1.1 : 0) + (w > h && !sinControles ? 0.28 : 0);
  encuadre.sube = chica && !sinControles ? Math.round((dockH + 12 + panelAbajo - 56) / 2) : 0;
}

/* Oculta o muestra los controles. Queda solo la ficha del truco, con el botón para volver. */
export function mostrarControles(ver) {
  if (!ver && state.panelOpen) setSheet(state.sheet);
  document.body.classList.toggle('hud-oculto', !ver);
  const btn = document.getElementById('btn-hud');
  btn.setAttribute('aria-pressed', String(!ver));
  btn.title = ver ? 'Ocultar controles (H)' : 'Mostrar controles (H)';
  btn.setAttribute('aria-label', btn.title);
  updatePanelVisibility();
}
export const controlesOcultos = () => document.body.classList.contains('hud-oculto');

// Menús: solo uno abierto a la vez (Cámara, Avatar, Estudio o Switch-Up)
function syncStudioTabs() {
  const inStudio = state.sheet === 'estudio';
  document.getElementById('studio-tabs').classList.toggle('hidden', !inStudio || IS_READ_ONLY);
  document.getElementById('sheet-title').classList.toggle('hidden', inStudio && !IS_READ_ONLY);
  document.getElementById('pose-actions').classList.toggle('hidden', !inStudio || state.studioTab !== 'pose');
  document.getElementById('panel-trick-selector').classList.toggle('hidden', state.studioTab === 'mas');
  ['truco', 'pose', 'mas'].forEach(t => {
    document.getElementById(`studio-tab-${t}`).classList.toggle('hidden', state.studioTab !== t);
  });
  document.querySelectorAll('.studio-tab-btn').forEach(b => {
    const active = b.dataset.studioTab === state.studioTab;
    b.setAttribute('aria-selected', String(active));
    b.className = 'studio-tab-btn h-8 rounded-lg text-[11px] font-bold transition ' +
      (active ? 'bg-amber-500 text-slate-950' : 'bg-white/5 text-slate-300 hover:text-white');
  });
}
export function setStudioTab(tab) {
  if (state.studioTab === tab) return;
  state.studioTab = tab;
  if (state.pickerOpen) {
    state.pickerOpen = false;
    updatePickerOpenState();
  }
  syncStudioTabs();
  document.getElementById('side-panel-scroll').scrollTop = 0;
}

export function setSheet(name) {
  if (controlesOcultos() && state.sheet !== name) mostrarControles(true); // abrir un panel trae de vuelta los controles
  state.sheet = state.sheet === name ? null : name;
  state.panelOpen = state.sheet === 'estudio' || state.sheet === 'avatar' || state.sheet === 'switchup';
  if (state.sheet !== 'estudio' && state.pickerOpen) {
    state.pickerOpen = false;
    updatePickerOpenState();
  }
  if (state.sheet) document.body.dataset.sheet = state.sheet;
  else delete document.body.dataset.sheet;
  document.getElementById('panel-avatar-content').classList.toggle('hidden', state.sheet !== 'avatar');
  document.getElementById('panel-switchup-content').classList.toggle('hidden', state.sheet !== 'switchup');
  document.getElementById('panel-studio-content').classList.toggle('hidden', state.sheet !== 'estudio');
  document.getElementById('sheet-title').textContent = state.sheet === 'avatar'
    ? 'Avatar'
    : (state.sheet === 'switchup' ? 'Switch-Up' : (IS_READ_ONLY ? 'Opciones' : 'Estudio'));
  document.querySelectorAll('.sheet-btn').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.sheet === state.sheet)));
  if (state.sheet === 'switchup') refreshSwitchUpPanel();
  syncStudioTabs();
  syncSwitchUpHeaderAndBtn();
  updatePanelVisibility();
}

// Celular: la ficha y el spot parten contraídos (misma condición que en estilos/app.css)
export const PANTALLA_CHICA = '(max-width: 767px), (pointer: coarse) and (max-height: 500px)';

function abrirSpot(abrir) {
  document.getElementById('quick-obstacle-bar').classList.toggle('abierto', abrir);
  document.getElementById('btn-spot').setAttribute('aria-expanded', String(abrir));
}

export function conectarPaneles() {
  deporte.alCambiarTamano = updatePanelVisibility;
  const barraSpot = document.getElementById('quick-obstacle-bar');
  document.getElementById('btn-spot').addEventListener('click', () => abrirSpot(!barraSpot.classList.contains('abierto')));
  document.getElementById('btn-hud').addEventListener('click', e => { mostrarControles(controlesOcultos()); e.currentTarget.blur(); });
  // Se cierra al elegir un spot o al tocar cualquier otra parte
  ['spot-opciones', 'parque-opciones'].forEach(id => document.getElementById(id).addEventListener('click', () => abrirSpot(false)));
  document.addEventListener('pointerdown', e => { if (!barraSpot.contains(e.target)) abrirSpot(false); });
  // En celular también se abre la ficha tocando el nombre
  document.getElementById('hud-trick-title').addEventListener('click', () => {
    if (window.matchMedia(PANTALLA_CHICA).matches && !state.panelOpen) document.getElementById('btn-toggle-hud-info').click();
  });

  document.querySelectorAll('.studio-tab-btn').forEach(b => {
    b.addEventListener('click', () => setStudioTab(b.dataset.studioTab));
  });

  // Colapsar / expandir detalles de la ficha informativa superior izquierda
  document.getElementById('btn-toggle-hud-info').addEventListener('click', () => {
    const body = document.getElementById('hud-details-body');
    const btn = document.getElementById('btn-toggle-hud-info');
    const chev = document.getElementById('hud-info-chevron');
    const willHide = !body.classList.contains('hidden');
    body.classList.toggle('hidden', willHide);
    btn.setAttribute('aria-expanded', String(!willHide));
    chev.style.transform = willHide ? 'rotate(0deg)' : 'rotate(180deg)';
  });
  document.querySelectorAll('.sheet-btn').forEach(b => b.addEventListener('click', () => setSheet(b.dataset.sheet)));
  document.getElementById('btn-close-sheet').addEventListener('click', () => setSheet(state.sheet));
  document.addEventListener('pointerdown', e => {
    if (!state.pickerOpen) return;
    const pop = document.getElementById('trick-picker-popover');
    const trigger = document.getElementById('btn-open-trick-picker');
    if (pop && trigger && !pop.contains(e.target) && !trigger.contains(e.target)) {
      state.pickerOpen = false;
      updatePickerOpenState();
    }
  });
}
