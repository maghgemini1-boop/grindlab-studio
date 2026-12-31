/* La barra de abajo y la hoja del skate: Trucos (lista y variar), Patinador, Cámara, Parque y Ajustes. Una sola a la vez.
   Son los mismos elementos de la página que usa el patín; aquí solo se conecta lo que el skate tiene. */
import { distanciaQueCabe } from '../../../comun/camara/cabe.js';
import { encuadre } from '../../../comun/camara/camara.js';
import { encuadreDeRodaje } from '../../../comun/rodaje/modo.js';
import { tapaDuelo, techoDuelo } from '../../../comun/duelo/index.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { deporte } from '../../../comun/base/deporte.js';
import { state } from '../../../comun/estado/estado.js';
import { abrirEstudio, cerrarEstudio } from '../estudio/index.js';
import { ponerCapa, quitarCapa } from '../../../comun/interfaz/atras.js';
import { ajustarNombre } from './ficha.js';
import { mostrarLista, verMarcado } from './lista.js';
import { despertar } from './mirando.js';
import { abrirVestidor, cerrarVestidor, encuadrarVestidor } from './vestidor.js';

export const elSidePanel = document.getElementById('side-panel');
const $ = id => document.getElementById(id);
const PANTALLA_CHICA = '(max-width: 767px), (pointer: coarse) and (max-height: 500px)'; // la misma condición de estilos/
const HOJA_ABAJO = window.matchMedia('(max-width: 559px), (max-width: 767px) and (orientation: portrait)');
const HOJAS = {
  trucos: ['Trucos', 'panel-trucos-content'], avatar: ['Patinador', 'panel-avatar-content'], camara: ['Cámara', 'panel-camara-content'],
  parque: ['Parque', 'panel-parque-content'], ajustes: ['Ajustes', 'panel-ajustes-content'],
  ...(hayNovedad('estudios') ? { estudio: ['Estudio', 'panel-estudio-comun'] } : {})
};
// Una hoja más, de algo que se crea al partir (el modo SKATE)
export const sumarHoja = (nombre, titulo, panel) => { HOJAS[nombre] = [titulo, panel]; };
let vista = 'lista'; // qué se ve en Trucos: la lista o el truco en pantalla

export function acomodar() {
  document.body.classList.toggle('panel-open', state.panelOpen);
  document.body.classList.toggle('panel-closed', !state.panelOpen);
  elSidePanel.inert = !state.panelOpen;
  document.body.style.setProperty('--dock-h', `${$('playback-dock').offsetHeight}px`);
  document.body.style.setProperty('--barra-alto', `${$('dock-barra').offsetHeight}px`);
  document.body.style.setProperty('--hoja-alto', `${elSidePanel.offsetHeight}px`); // los avisos van en su orilla, lejos de la cara
  ajustarNombre();
  if (state.sheet === 'avatar') encuadrarVestidor(false);
  else ajustarEncuadre();
}
// La cámara se aleja y corre la imagen para que el patinador quede al centro de lo que no está tapado
// De pie se aleja más que en el patín: aquí va de lado, con los brazos abiertos, y no cabrían
const AIRE_ABAJO = 16, AIRE_ARRIBA = 26, EN_ESTUDIO = [0.76, 0.10]; // en Estudio, más lejos y más abajo: en lo más alto del salto se ve de la cabeza a la tabla
function ajustarEncuadre() {
  if (encuadreDeRodaje(0.60)) return;
  const w = window.innerWidth, h = window.innerHeight, chica = window.matchMedia(PANTALLA_CHICA).matches;
  const depie = Math.min(1, Math.max(0, (0.9 - w / h) / 0.4)), limpio = controlesOcultos(), abajo = HOJA_ABAJO.matches;
  const dock = limpio ? 0 : tapaDuelo() || h - $('dock-barra').getBoundingClientRect().top + 20, hoja = state.panelOpen && abajo ? elSidePanel.offsetHeight : 0;
  const tapado = hoja ? hoja + $('dock-barra').offsetHeight : dock;
  const techo = techoDuelo(), libre = h - tapado - (techo ? techo + AIRE_ARRIBA : hoja ? AIRE_ABAJO + AIRE_ARRIBA : chica && w > h ? 34 : chica ? 130 : 80), [cabe, baja] = hoja && state.sheet === 'estudio' ? EN_ESTUDIO : [1, 0];
  encuadre.lejos = !chica ? 1.22 : 1 + 0.60 * depie + (w > h ? 0.12 : 0);
  encuadre.cabe = distanciaQueCabe(Math.max(120, libre * cabe), h);
  encuadre.escala = hoja ? Math.max(0.34, libre / (h * 0.72)) : 1;
  encuadre.sube = limpio ? 0 : Math.round((tapado + (techo ? AIRE_ABAJO - techo : hoja ? AIRE_ABAJO - AIRE_ARRIBA : -56)) / 2 - libre * baja);
  encuadre.piso = !limpio && abajo && !hoja ? (tapaDuelo() || h - $('playback-dock').getBoundingClientRect().top) + 8 : 0;
  encuadre.corre = state.panelOpen && !abajo ? Math.round(elSidePanel.offsetWidth / 2) : 0;
}

export const controlesOcultos = () => document.body.classList.contains('hud-oculto');
export function mostrarControles(ver) {
  if (!ver && state.sheet) setSheet(state.sheet);
  document.body.classList.toggle('hud-oculto', !ver);
  $('btn-hud').setAttribute('aria-pressed', String(!ver));
  despertar();
  acomodar();
}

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
  $('trucos-vistas').classList.toggle('hidden', hoja !== 'trucos');
  $('vestidor-acciones').classList.toggle('hidden', hoja !== 'avatar');
  $('trucos-lista').classList.toggle('hidden', vista !== 'lista');
  $('trucos-este').classList.toggle('hidden', vista !== 'este');
  document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === vista)));
  if (hoja === 'trucos' && vista === 'lista') mostrarLista();
}
// Abre una hoja, o la cierra si ya estaba abierta
export function setSheet(name) {
  const antes = state.sheet, cerrar = antes === name, volverFoco = cerrar && elSidePanel.contains(document.activeElement);
  if (controlesOcultos() && !cerrar) mostrarControles(true);
  if (antes === 'avatar') cerrarVestidor();
  if (antes === 'estudio') cerrarEstudio();
  state.sheet = cerrar ? null : name;
  state.panelOpen = Boolean(state.sheet);
  if (state.sheet) document.body.dataset.sheet = state.sheet;
  else delete document.body.dataset.sheet;
  ponerSeccion();
  document.querySelectorAll('.sheet-btn').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.sheet === state.sheet)));
  if (!cerrar) $('side-panel-scroll').scrollTop = 0;
  if (state.sheet === 'avatar') abrirVestidor();
  if (state.sheet === 'estudio') abrirEstudio();
  if (cerrar) $('toast-msg').classList.remove('visible'); // el aviso era de esa hoja, y al cerrarla quedaría sobre la cara
  acomodar();
  if (!cerrar && name === 'trucos' && vista === 'lista') verMarcado();
  despertar();
  if (state.sheet) ponerCapa('hoja', () => { if (state.sheet) setSheet(state.sheet); }); else quitarCapa('hoja');
  if (volverFoco) (document.querySelector(`.sheet-btn[data-sheet="${antes}"]`) || $('btn-duelo')).focus({ preventScroll: true });
}

export function conectarPaneles() {
  document.body.classList.toggle('con-estudio', 'estudio' in HOJAS);
  deporte.alCambiarTamano = acomodar;
  $('btn-hud').addEventListener('click', () => mostrarControles(controlesOcultos()));
  $('btn-nombre-truco').addEventListener('click', () => {
    if (controlesOcultos()) mostrarControles(true);
    else if (state.sheet === 'trucos' && vista === 'lista') setSheet('trucos');
    else verTrucos('lista');
  });
  document.querySelectorAll('.sheet-btn').forEach(b => {
    if (!HOJAS[b.dataset.sheet]) return; // Combos es del patín
    b.addEventListener('click', () => {
      if (b.dataset.sheet === 'trucos' && !state.sheet) vista = 'lista';
      setSheet(b.dataset.sheet);
    });
  });
  document.querySelectorAll('[data-vista="lista"], [data-vista="este"]').forEach(b => b.addEventListener('click', () => verTrucos(b.dataset.vista)));
  $('btn-close-sheet').addEventListener('click', () => { if (state.sheet) setSheet(state.sheet); });
  // En las filas que se deslizan, las flechas pasan de una ficha a otra en vez de mover la cámara
  elSidePanel.addEventListener('keydown', e => {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key], tira = paso && e.target.closest('.tira, .segmentos');
    if (!tira) return;
    const todos = [...tira.querySelectorAll('button:not(:disabled)')], otro = todos[todos.indexOf(e.target) + paso];
    e.preventDefault(); e.stopPropagation();
    if (otro) otro.focus();
  });
}
