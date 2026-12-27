// El cartel con el nombre y el nivel, y el tramo naranjo de la línea de tiempo
import { state } from '../../../comun/estado/estado.js';
import { NIVELES, nivelDe, nombreCompleto, trucoVecino } from '../estado/lista.js';
import { momentosDe } from '../motor/cuadro.js';
import { trucoActivo } from '../motor/dibujar.js';
import { mostrarTruco } from './index.js';

export const elScrubber = document.getElementById('time-scrubber');
export const elTitulo = document.getElementById('hud-trick-title'), elNivel = document.getElementById('hud-diff-badge');

const dicho = () => `${elTitulo.textContent.replace(/^FS /, 'Frontside ').replace(/^BS /, 'Backside ')}, nivel ${elNivel.textContent.toLowerCase()}`;
// Al cambiar de truco, un lector de pantalla dice cuál es. En Sorpréndeme no: cambia solo cada pocos segundos
const elDicho = document.createElement('p');
export function decirTruco() { elDicho.textContent = dicho(); }
export function pintarFicha() {
  const truco = trucoActivo(), nivel = nivelDe(truco, state.cara);
  elTitulo.textContent = nombreCompleto(truco, state.cara);
  elNivel.textContent = NIVELES[nivel];
  elNivel.dataset.nivel = nivel;
  elNivel.classList.remove('hidden');
  // FS y BS son abreviaturas: el lector de pantalla dice la palabra entera
  elTitulo.closest('button').setAttribute('aria-label', `${dicho()}. Ver todos los trucos`);
  ajustarNombre();
  // El tramo naranjo: desde que salta hasta que baja, o cae
  const { salto, fin } = momentosDe(truco, state.obstacle), gris = 'rgba(244, 240, 228, 0.3)';
  elScrubber.style.setProperty('--riel', `linear-gradient(90deg, ${gris} 0 ${salto * 100}%, var(--spray) ${salto * 100}% ${fin * 100}%, ${gris} ${fin * 100}%)`);
}
// Un nombre largo va en letra más chica y en dos líneas, para que se lea entero. Se mide de nuevo al cambiar el ancho
export function ajustarNombre() {
  const sobra = () => elTitulo.scrollWidth / elTitulo.clientWidth;
  elTitulo.style.removeProperty('--achica');
  elTitulo.classList.toggle('largo', elTitulo.textContent.length > 16);
  if (sobra() > 1) elTitulo.classList.add('largo');
  const queda = sobra();
  if (queda > 1) elTitulo.style.setProperty('--achica', (0.75 / queda).toFixed(2));
}
export function conectarFicha() {
  elDicho.className = 'sr-only';
  elDicho.setAttribute('role', 'status');
  document.body.append(elDicho);
  document.getElementById('btn-step-prev').addEventListener('click', () => mostrarTruco(trucoVecino(state.activeTrickId, -1).id));
  document.getElementById('btn-step-next').addEventListener('click', () => mostrarTruco(trucoVecino(state.activeTrickId, 1).id));
}
