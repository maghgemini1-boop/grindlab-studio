/* Armazón: la barra de abajo y la hoja. Hay una sola hoja, y muestra una sección a la vez:
   Trucos (lista, variar y combos), Patinador, Cámara, Parque, Ajustes y, en /estudio, Estudio. */
import { deporte } from '../../../comun/base/deporte.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { state } from '../../../comun/estado/estado.js';
import { distanciaQueCabe } from '../../../comun/camara/cabe.js';
import { encuadre } from '../../../comun/camara/camara.js';
import { encuadreDeRodaje } from '../../../comun/rodaje/modo.js';
import { tapaDuelo, techoDuelo } from '../../../comun/duelo/index.js';
import { updatePickerOpenState } from './selector.js';
import { syncSwitchUpHeaderAndBtn } from './switchup-ficha.js';
import { refreshSwitchUpPanel } from './switchup-cola.js';
import { pintarCombos } from './combos.js';
import { abrirVestidor, cerrarVestidor, encuadrarVestidor } from './vestidor.js';
import { ajustarNombre } from './elementos.js';
import { mostrarListaTrucos, verMarcado } from './hoja-trucos.js';
import { despertar } from './mirando.js';

export const elSidePanel = document.getElementById('side-panel');
const $ = id => document.getElementById(id);

// Celular (misma condición que en estilos/): de pie la hoja sube desde abajo; en lo demás va a la derecha
export const PANTALLA_CHICA = '(max-width: 767px), (pointer: coarse) and (max-height: 500px)';
const HOJA_ABAJO = window.matchMedia('(max-width: 559px), (max-width: 767px) and (orientation: portrait)');

const HOJAS = {
  trucos: ['Trucos', 'panel-trucos-content'], switchup: ['Trucos', 'panel-switchup-content'], avatar: ['Patinador', 'panel-avatar-content'],
  camara: ['Cámara', 'panel-camara-content'], parque: ['Parque', 'panel-parque-content'], ajustes: ['Ajustes', 'panel-ajustes-content'],
  estudio: ['Estudio', 'panel-studio-content']
};
// Una hoja más, de algo que se crea al partir (el modo SKATE)
export const sumarHoja = (nombre, titulo, panel) => { HOJAS[nombre] = [titulo, panel]; };
const seccion = hoja => (hoja === 'switchup' ? 'trucos' : hoja); // los combos son parte de Trucos
let vista = 'lista'; // qué se ve en Trucos: la lista o el truco en pantalla

export function updatePanelVisibility() {
  document.body.classList.toggle('panel-open', state.panelOpen);
  document.body.classList.toggle('panel-closed', !state.panelOpen);
  elSidePanel.inert = !state.panelOpen;
  document.body.style.setProperty('--dock-h', `${$('playback-dock').offsetHeight}px`);
  document.body.style.setProperty('--barra-alto', `${$('dock-barra').offsetHeight}px`); // lo que bajan Grabar y Sorpréndeme al quedarse solos
  ajustarNombre();
  if (state.sheet === 'avatar') encuadrarVestidor(false);
  else ajustarEncuadre();
}

/* La cámara se aleja y corre la imagen para que el patinador quede al centro de lo que no está tapado.
   Con una hoja abajo queda poca escena: ahí tiene que entrar completo, de la cabeza a las ruedas, sin tocar el borde rasgado. */
const AIRE_ABAJO = 16, AIRE_ARRIBA = 26; // píxeles libres
function ajustarEncuadre() {
  if (encuadreDeRodaje(0.42, state.descanso)) return;
  const w = window.innerWidth, h = window.innerHeight, chica = window.matchMedia(PANTALLA_CHICA).matches;
  const depie = Math.min(1, Math.max(0, (0.9 - w / h) / 0.4)); // 0 = cuadrada, 1 = celular de pie
  const limpio = document.body.classList.contains('hud-oculto'), abajo = HOJA_ABAJO.matches;
  const dock = limpio ? 0 : tapaDuelo() || h - $('dock-barra').getBoundingClientRect().top + 20, hoja = state.panelOpen && abajo ? elSidePanel.offsetHeight : 0;
  const tapado = hoja ? hoja + $('dock-barra').offsetHeight : dock;
  // Sin hoja, abajo ya hay aire (56) y arriba está el nombre del truco
  const techo = techoDuelo(), libre = h - tapado - (techo ? techo + AIRE_ARRIBA : hoja ? AIRE_ABAJO + AIRE_ARRIBA : chica && w > h ? 34 : chica ? 130 : 80);
  encuadre.lejos = !chica ? 1.22 : 1 + 0.42 * depie + (w > h ? 0.12 : 0);
  encuadre.cabe = distanciaQueCabe(Math.max(120, libre), h);
  encuadre.escala = hoja ? Math.max(0.34, libre / (h * 0.72)) : 1;
  encuadre.sube = limpio ? 0 : Math.round((tapado + (techo ? AIRE_ABAJO - techo : hoja ? AIRE_ABAJO - AIRE_ARRIBA : -56)) / 2);
  encuadre.piso = !limpio && abajo && !hoja ? (tapaDuelo() || h - $('playback-dock').getBoundingClientRect().top) + 8 : 0; // lo primero ahí son Grabar y Sorpréndeme; 8: están inclinados y con orilla
  encuadre.corre = state.panelOpen && !abajo ? Math.round(elSidePanel.offsetWidth / 2) : 0;
}

/* Oculta o muestra los controles. Queda solo el nombre del truco; un toque los trae de vuelta. */
export const controlesOcultos = () => document.body.classList.contains('hud-oculto');
export function mostrarControles(ver) {
  if (!ver && state.sheet) setSheet(state.sheet);
  document.body.classList.toggle('hud-oculto', !ver);
  $('btn-hud').setAttribute('aria-pressed', String(!ver));
  despertar();
  updatePanelVisibility();
}

// Pestañas de Estudio
function syncStudioTabs() {
  const inStudio = state.sheet === 'estudio';
  $('studio-tabs').classList.toggle('hidden', !inStudio);
  $('sheet-title').classList.toggle('sr-only', inStudio);
  $('pose-actions').classList.toggle('hidden', !inStudio || state.studioTab !== 'pose');
  $('panel-trick-selector').classList.toggle('hidden', state.studioTab === 'mas' || state.studioTab === 'aereos');
  ['truco', 'pose', 'aereos', 'mas'].forEach(t => $(`studio-tab-${t}`).classList.toggle('hidden', state.studioTab !== t));
  document.querySelectorAll('.studio-tab-btn').forEach(b => b.setAttribute('aria-selected', String(b.dataset.studioTab === state.studioTab)));
}
export const alCambiarHoja = []; // funciones que se enteran al abrir o cerrar una hoja, y al cambiar de pestaña en Estudio
function cerrarSelector() {
  if (!state.pickerOpen) return;
  state.pickerOpen = false;
  updatePickerOpenState();
}
export function setStudioTab(tab) {
  if (state.studioTab === tab) return;
  state.studioTab = tab;
  cerrarSelector();
  syncStudioTabs();
  $('side-panel-scroll').scrollTop = 0;
  alCambiarHoja.forEach(f => f());
}

// Dentro de Trucos: la lista o "Variar". Las variaciones son las mismas de Estudio, que se mudan a esta hoja.
export function verTrucos(cual) {
  vista = cual;
  if (state.sheet === 'trucos') ponerSeccion(); else setSheet('trucos');
  $('side-panel-scroll').scrollTop = 0;
  if (vista === 'lista') verMarcado();
}

function ponerSeccion() {
  const hoja = state.sheet;
  Object.entries(HOJAS).forEach(([n, [, panel]]) => $(panel).classList.toggle('hidden', n !== hoja));
  if (!hoja) return;
  $('sheet-title').textContent = HOJAS[hoja][0];
  $('trucos-vistas').classList.toggle('hidden', seccion(hoja) !== 'trucos');
  $('vestidor-acciones').classList.toggle('hidden', hoja !== 'avatar');
  $('trucos-lista').classList.toggle('hidden', vista !== 'lista');
  $('trucos-este').classList.toggle('hidden', vista !== 'este');
  const activa = hoja === 'switchup' ? 'combos' : vista;
  document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === activa)));
  $(hoja === 'estudio' ? 'studio-tab-truco' : 'lugar-variaciones').prepend($('opciones-truco'));
  if (hoja === 'trucos' && vista === 'lista') mostrarListaTrucos();
  if (hoja === 'switchup') { pintarCombos(); refreshSwitchUpPanel(); }
}

/* Abre una hoja, o la cierra si ya estaba abierta. En la página pública no hay Estudio: ese atajo lleva a "Variar". */
export function setSheet(name) {
  if (name === 'estudio' && IS_READ_ONLY) { name = 'trucos'; if (state.sheet !== 'trucos') vista = 'este'; }
  const antes = state.sheet, cerrar = antes === name, volverFoco = cerrar && elSidePanel.contains(document.activeElement);
  if (controlesOcultos() && !cerrar) mostrarControles(true);
  if (antes === 'avatar') cerrarVestidor();
  state.sheet = cerrar ? null : name;
  state.panelOpen = Boolean(state.sheet);
  if (state.sheet !== 'estudio') cerrarSelector();
  if (state.sheet) document.body.dataset.sheet = state.sheet;
  else delete document.body.dataset.sheet;
  ponerSeccion();
  document.querySelectorAll('.sheet-btn').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.sheet === seccion(state.sheet))));
  if (!cerrar) $('side-panel-scroll').scrollTop = 0;
  syncStudioTabs();
  syncSwitchUpHeaderAndBtn();
  if (state.sheet === 'avatar') abrirVestidor();
  updatePanelVisibility();
  alCambiarHoja.forEach(f => f());
  if (!cerrar && name === 'trucos' && vista === 'lista') verMarcado();
  despertar();
  if (volverFoco) (document.querySelector(`.sheet-btn[data-sheet="${seccion(antes)}"]`) || $('btn-duelo')).focus({ preventScroll: true });
}
// El botón de una sección la cierra también si se está viendo una de sus partes
export const alternarSeccion = name => setSheet(name === seccion(state.sheet) ? state.sheet : name);

export function conectarPaneles() {
  deporte.alCambiarTamano = updatePanelVisibility;
  $('btn-hud').addEventListener('click', () => mostrarControles(controlesOcultos()));
  $('btn-nombre-truco').addEventListener('click', () => {
    if (controlesOcultos()) { mostrarControles(true); return; }
    if (state.sheet === 'trucos' && vista === 'lista') setSheet('trucos'); else verTrucos('lista');
  });
  document.querySelectorAll('.sheet-btn').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.sheet === 'trucos' && !state.sheet) vista = 'lista';
    alternarSeccion(b.dataset.sheet);
  }));
  document.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.vista !== 'combos') verTrucos(b.dataset.vista);
    else if (state.sheet !== 'switchup') setSheet('switchup');
  }));
  $('btn-close-sheet').addEventListener('click', () => { if (state.sheet) setSheet(state.sheet); });
  document.querySelectorAll('.studio-tab-btn').forEach(b => b.addEventListener('click', () => setStudioTab(b.dataset.studioTab)));

  // Detalle de qué toca cada patín
  $('btn-toggle-hud-info').addEventListener('click', e => {
    const cerrado = $('hud-details-body').classList.toggle('hidden');
    e.currentTarget.setAttribute('aria-expanded', String(!cerrado));
  });
  // En las filas que se deslizan, las flechas pasan de una ficha a otra en vez de mover la cámara
  elSidePanel.addEventListener('keydown', e => {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key], tira = paso && e.target.closest('.tira, .segmentos');
    if (!tira) return;
    const todos = [...tira.querySelectorAll('button:not(:disabled)')], otro = todos[todos.indexOf(e.target) + paso];
    e.preventDefault(); e.stopPropagation();
    if (otro) otro.focus();
  });
  document.addEventListener('pointerdown', e => {
    if (!state.pickerOpen) return;
    const pop = $('trick-picker-popover'), trigger = $('btn-open-trick-picker');
    if (!pop.contains(e.target) && !trigger.contains(e.target)) cerrarSelector();
  });
}
