// Hoja Trucos, primer nivel: busca, filtra y elige. Al elegir se cierra y el truco parte desde el principio.
import { state } from '../../../comun/estado/estado.js';
import { crearBoton } from '../../../comun/interfaz/iconos.js';
import { DIFFICULTY_META } from '../datos/trucos.js';
import { guardado } from '../estado/guardado.js';
import { extractPoseFromEntry, getAllTricksList } from '../estado/lista-trucos.js';
import { buildDefaultPoseFor, loadPoseForCurrentTrick } from '../estado/pose-activa.js';
import { updatePlayUI } from './calibrador.js';
import { DIFF_ORDER } from './elementos.js';
import { fraseDe, huella } from './frases.js';
import { setSheet } from './paneles.js';
import { getDifficultyMeta } from './selector.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

const nivelDe = t => (DIFFICULTY_META[t.difficulty] ? t.difficulty : 'intermedio');
const FILTROS = [
  ['todos', 'Todos', () => true], ['basico', 'Para empezar', t => nivelDe(t) === 'basico'], ['intermedio', 'Intermedios', t => nivelDe(t) === 'intermedio'],
  ['avanzado', 'Difíciles', t => ['avanzado', 'pro'].includes(nivelDe(t))], ['suela', 'Con la suela', t => t.family !== 'groove'], ['centro', 'Con el centro', t => t.family === 'groove']
];
const ENTRADA = 0.2; // parte un poco antes del salto
let filtro = 'todos', hecha = '';
const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const poseDe = t => extractPoseFromEntry(guardado.customPoses[`${t.id}:normal`]) || buildDefaultPoseFor(t.id);

function elegir(id) {
  state.switchUpActive = false;
  fichaSU.clave = '';
  Object.assign(state, { activeTrickId: id, variation: 'normal', studyPose: false, playing: true, progress: ENTRADA });
  loadPoseForCurrentTrick();
  updatePlayUI();
  setSheet('trucos');
  syncUI();
}
function pintarLista() {
  const trucos = getAllTricksList(), clave = JSON.stringify(trucos.map(t => [t.id, t.name, t.difficulty, t.family, guardado.customPoses[`${t.id}:normal`]]));
  if (clave === hecha) return;
  hecha = clave;
  const orden = [...trucos].sort((a, b) => DIFF_ORDER.indexOf(nivelDe(a)) - DIFF_ORDER.indexOf(nivelDe(b)));
  document.getElementById('lista-trucos').replaceChildren(...orden.map(t => {
    const b = crearBoton('truco', '', huella(poseDe(t))), textos = document.createElement('span'), nombre = document.createElement('b'), frase = document.createElement('small'), nivel = document.createElement('span');
    b.dataset.truco = t.id;
    nombre.textContent = t.name; // lo pudo escribir una persona
    frase.textContent = fraseDe(t, poseDe(t));
    nivel.className = 'nivel';
    nivel.dataset.nivel = nivelDe(t);
    nivel.textContent = getDifficultyMeta(t).label;
    textos.append(nombre, frase);
    b.append(textos, nivel);
    b.busca = limpio(`${t.name} ${frase.textContent}`);
    b.truco = t;
    b.addEventListener('click', () => elegir(t.id));
    return b;
  }));
}
function filtrar() {
  const texto = limpio(document.getElementById('buscar-truco').value), pasa = FILTROS.find(([id]) => id === filtro)[2];
  let quedan = 0;
  document.querySelectorAll('#lista-trucos .truco').forEach(b => {
    // Al buscar se miran todos: el filtro no debe esconder lo que se está escribiendo
    const ver = texto ? texto.split(/\s+/).every(p => b.busca.includes(p)) : pasa(b.truco);
    b.classList.toggle('hidden', !ver);
    quedan += ver ? 1 : 0;
  });
  document.getElementById('sin-trucos').classList.toggle('hidden', quedan > 0);
  document.querySelectorAll('#filtros-truco button').forEach(b => b.setAttribute('aria-pressed', String(!texto && b.dataset.filtro === filtro)));
}
export function marcarTruco() {
  document.querySelectorAll('#lista-trucos .truco').forEach(b => b.setAttribute('aria-pressed', String(!state.switchUpActive && b.dataset.truco === state.activeTrickId)));
}
export function mostrarListaTrucos() {
  pintarLista();
  filtrar();
  marcarTruco();
}
export function conectarHojaTrucos() {
  const campo = document.getElementById('buscar-truco');
  document.getElementById('filtros-truco').append(...FILTROS.map(([id, nombre]) => {
    const b = crearBoton('chip', nombre);
    b.dataset.filtro = id;
    b.addEventListener('click', () => { filtro = id; campo.value = ''; filtrar(); });
    return b;
  }));
  campo.addEventListener('input', filtrar);
  campo.addEventListener('keydown', e => {
    if (e.key === 'Escape' && campo.value) { e.stopPropagation(); campo.value = ''; filtrar(); return; }
    const primero = e.key === 'Enter' && document.querySelector('#lista-trucos .truco:not(.hidden)');
    if (primero) { campo.blur(); primero.click(); }
  });
}
