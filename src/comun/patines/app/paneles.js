/* La barra de abajo y la hoja de un deporte de patines: Patinador, Cámara, Parque, Estudio y Ajustes. Todavía no hay lista de trucos: los
   crea cada rider en Estudio. Son los mismos elementos de la página que usan el patín y el skate. */
import { distanciaQueCabe } from '../../camara/cabe.js';
import { encuadre, syncCameraModeUI } from '../../camara/camara.js';
import { deporte } from '../../base/deporte.js';
import { state } from '../../estado/estado.js';
import { ponerCapa, quitarCapa } from '../../interfaz/atras.js';
import { encuadreDeRodaje } from '../../rodaje/modo.js';
import { momentosDe } from '../tiempos.js';
import { trucoActivo } from './estado.js';

const $ = id => document.getElementById(id);
const elSidePanel = $('side-panel'), barra = $('time-scrubber'), elTitulo = $('hud-trick-title'), elNivel = $('hud-diff-badge');
const PANTALLA_CHICA = '(max-width: 767px), (pointer: coarse) and (max-height: 500px)', HOJA_ABAJO = window.matchMedia('(max-width: 559px), (max-width: 767px) and (orientation: portrait)');
export const HOJAS = { avatar: ['Patinador', 'panel-avatar-content'], camara: ['Cámara', 'panel-camara-content'], parque: ['Parque', 'panel-parque-content'], ajustes: ['Ajustes', 'panel-ajustes-content'], estudio: ['Estudio', 'panel-estudio-comun'] };
// Lo que hace cada hoja al abrirse y al cerrarse: { avatar: [abrir, cerrar], ... }
export const alAbrir = {};

/* --- El nombre del truco --- */
export function pintarFicha() {
  const t = trucoActivo(), { salto, fin } = momentosDe(t, state.obstacle), gris = 'rgba(244, 240, 228, 0.3)', nivel = { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado', pro: 'Pro' }[t.nivel];
  elTitulo.textContent = t.nombre;
  elNivel.textContent = t.muestra ? 'Muestra' : nivel;
  elNivel.dataset.nivel = t.nivel;
  elNivel.classList.remove('hidden');
  elTitulo.closest('button').setAttribute('aria-label', `${t.nombre}. Abrir Estudio`);
  barra.style.setProperty('--riel', `linear-gradient(90deg, ${gris} 0 ${salto * 100}%, var(--spray) ${salto * 100}% ${fin * 100}%, ${gris} ${fin * 100}%)`);
  ajustarNombre();
}
function ajustarNombre() {
  const sobra = () => elTitulo.scrollWidth / elTitulo.clientWidth;
  elTitulo.style.removeProperty('--achica');
  elTitulo.classList.toggle('largo', elTitulo.textContent.length > 16 || sobra() > 1);
  const queda = sobra();
  if (queda > 1) elTitulo.style.setProperty('--achica', (0.75 / queda).toFixed(2));
}
export const leerFicha = () => ({ nombre: elTitulo.textContent, nivel: { texto: elNivel.textContent, color: getComputedStyle(elNivel).backgroundColor }, cadena: [] });

/* --- Reproducir --- */
const queSigue = v => ({ 1: 0.5, 0.5: 0.25 }[v] || 1);
export function pintarReproduccion() {
  $('svg-icon-pause').classList.toggle('hidden', !state.playing);
  $('svg-icon-play').classList.toggle('hidden', state.playing);
  $('label-play-pause').textContent = state.playing ? 'Pausar' : 'Reproducir';
  document.body.classList.toggle('en-pausa', !state.playing);
}
export function ponerVelocidad(v) {
  const numero = $('btn-velocidad');
  state.speed = v;
  $('sl-velocidad').value = v;
  numero.textContent = `${v}x`;
  numero.setAttribute('aria-label', `Velocidad ${v}x. Toca para pasar a ${queSigue(v)}x`);
  numero.classList.toggle('cambiada', v !== 1);
}

/* --- Dónde queda el patinador en la pantalla --- */
export const controlesOcultos = () => document.body.classList.contains('hud-oculto');
export function acomodar() {
  document.body.classList.toggle('panel-open', state.panelOpen);
  document.body.classList.toggle('panel-closed', !state.panelOpen);
  elSidePanel.inert = !state.panelOpen;
  document.body.style.setProperty('--dock-h', `${$('playback-dock').offsetHeight}px`);
  document.body.style.setProperty('--barra-alto', `${$('dock-barra').offsetHeight}px`);
  document.body.style.setProperty('--hoja-alto', `${elSidePanel.offsetHeight}px`);
  ajustarNombre();
  if (state.sheet === 'avatar') { alAbrir.avatar[2](false); return; }
  if (encuadreDeRodaje(0.55)) return;
  const w = window.innerWidth, h = window.innerHeight, chica = window.matchMedia(PANTALLA_CHICA).matches, limpio = controlesOcultos(), abajo = HOJA_ABAJO.matches;
  const depie = Math.min(1, Math.max(0, (0.9 - w / h) / 0.4)), dock = limpio ? 0 : h - $('dock-barra').getBoundingClientRect().top + 20, hoja = state.panelOpen && abajo ? elSidePanel.offsetHeight : 0;
  const tapado = hoja ? hoja + $('dock-barra').offsetHeight : dock, libre = h - tapado - (hoja ? 42 : chica && w > h ? 34 : chica ? 130 : 80), [cabe, baja] = hoja && state.sheet === 'estudio' ? [0.74, 0.10] : [1, 0];
  Object.assign(encuadre, {
    lejos: !chica ? 1.22 : 1 + 0.55 * depie + (w > h ? 0.12 : 0), cabe: distanciaQueCabe(Math.max(120, libre * cabe), h), escala: hoja ? Math.max(0.34, libre / (h * 0.72)) : 1,
    sube: limpio ? 0 : Math.round((tapado + (hoja ? -10 : -56)) / 2 - libre * baja), piso: !limpio && abajo && !hoja ? h - $('playback-dock').getBoundingClientRect().top + 8 : 0,
    corre: state.panelOpen && !abajo ? Math.round(elSidePanel.offsetWidth / 2) : 0
  });
}
export function mostrarControles(ver) {
  if (!ver && state.sheet) setSheet(state.sheet);
  document.body.classList.toggle('hud-oculto', !ver);
  $('btn-hud').setAttribute('aria-pressed', String(!ver));
  acomodar();
}
// Abre una hoja, o la cierra si ya estaba abierta
export function setSheet(nombre) {
  const antes = state.sheet, cerrar = antes === nombre, volverFoco = cerrar && elSidePanel.contains(document.activeElement);
  if (controlesOcultos() && !cerrar) mostrarControles(true);
  if (antes && alAbrir[antes]) alAbrir[antes][1]();
  state.sheet = cerrar ? null : nombre;
  state.panelOpen = Boolean(state.sheet);
  if (state.sheet) document.body.dataset.sheet = state.sheet; else delete document.body.dataset.sheet;
  Object.entries(HOJAS).forEach(([n, [, panel]]) => $(panel).classList.toggle('hidden', n !== state.sheet));
  if (state.sheet) $('sheet-title').textContent = HOJAS[state.sheet][0];
  $('trucos-vistas').classList.add('hidden');
  $('vestidor-acciones').classList.toggle('hidden', state.sheet !== 'avatar');
  document.querySelectorAll('.sheet-btn').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.sheet === state.sheet)));
  if (!cerrar) $('side-panel-scroll').scrollTop = 0;
  if (state.sheet && alAbrir[state.sheet]) alAbrir[state.sheet][0]();
  if (cerrar) $('toast-msg').classList.remove('visible');
  acomodar();
  if (state.sheet) ponerCapa('hoja', () => { if (state.sheet) setSheet(state.sheet); }); else quitarCapa('hoja');
  if (volverFoco) document.querySelector(`.sheet-btn[data-sheet="${antes}"]`).focus({ preventScroll: true });
}
export function conectarPaneles() {
  deporte.alCambiarTamano = acomodar;
  $('btn-hud').addEventListener('click', () => mostrarControles(controlesOcultos()));
  $('btn-nombre-truco').addEventListener('click', () => { if (controlesOcultos()) mostrarControles(true); else setSheet('estudio'); });
  document.querySelectorAll('.sheet-btn').forEach(b => { if (HOJAS[b.dataset.sheet]) b.addEventListener('click', () => setSheet(b.dataset.sheet)); });
  $('btn-close-sheet').addEventListener('click', () => { if (state.sheet) setSheet(state.sheet); });
  elSidePanel.addEventListener('keydown', e => { // en las filas que se deslizan, las flechas pasan de una ficha a otra
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key], tira = paso && e.target.closest('.tira, .segmentos');
    if (!tira) return;
    const todos = [...tira.querySelectorAll('button:not(:disabled)')], otro = todos[todos.indexOf(e.target) + paso];
    e.preventDefault(); e.stopPropagation();
    if (otro) otro.focus();
  });
  $('btn-play-pause').addEventListener('click', () => { state.playing = !state.playing; pintarReproduccion(); });
  barra.addEventListener('input', () => { state.playing = false; state.progress = Number(barra.value) / 1000; pintarReproduccion(); deporte.dibujar(state.progress); });
  $('sl-velocidad').addEventListener('input', e => ponerVelocidad(parseFloat(e.target.value)));
  $('btn-velocidad').addEventListener('click', () => ponerVelocidad(queSigue(state.speed)));
  [$('sl-velocidad'), barra].forEach(b => b.addEventListener('pointerup', () => b.blur()));
  ponerVelocidad(state.speed);
  syncCameraModeUI();
}
