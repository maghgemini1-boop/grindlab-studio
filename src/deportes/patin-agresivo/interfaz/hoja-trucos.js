// Hoja Trucos, primer nivel: busca, filtra por grupo y por dificultad, y elige. Al elegir se cierra y el truco parte desde el principio.
import { state } from '../../../comun/estado/estado.js';
import { crearBoton } from '../../../comun/interfaz/iconos.js';
import { DIFFICULTY_META } from '../datos/trucos.js';
import { getCategoryLabel, getCategoryOrder, guardado } from '../estado/guardado.js';
import { esVersion, extractPoseFromEntry, getTrickById, trucosParaElegir } from '../estado/lista-trucos.js';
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
  ['todos', 'Todas', () => true], ['basico', 'Para empezar', t => nivelDe(t) === 'basico'], ['intermedio', 'Intermedios', t => nivelDe(t) === 'intermedio'],
  ['avanzado', 'Difíciles', t => ['avanzado', 'pro'].includes(nivelDe(t))]
];
// Los grupos son las categorías de Estudio, con su nombre y su orden. Una versión Topside o Negative va en el suyo
const enGrupo = ({ t, variacion }, g) => g === 'all' || (g === 'custom' ? variacion === 'normal' && (t.isCustom || t.family === 'custom') : g === (variacion === 'normal' ? t.family : variacion));
const ENTRADA = 0.2; // parte un poco antes del salto
let filtro = 'todos', grupo = 'all', hecha = '';
const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const poseDe = ({ t, variacion }) => extractPoseFromEntry(guardado.customPoses[`${t.id}:${variacion}`]) || buildDefaultPoseFor(t.id, variacion);

function elegir({ t, variacion }) {
  state.switchUpActive = false;
  fichaSU.clave = '';
  Object.assign(state, { activeTrickId: t.id, variation: variacion, studyPose: false, playing: true, progress: ENTRADA });
  loadPoseForCurrentTrick();
  updatePlayUI();
  setSheet('trucos');
  syncUI();
}
function pintarLista() {
  const trucos = trucosParaElegir(), clave = JSON.stringify(trucos.map(({ t, variacion }) => [t.id, variacion, t.name, t.difficulty, t.family, guardado.customPoses[`${t.id}:${variacion}`]]));
  if (clave === hecha) return;
  hecha = clave;
  const orden = [...trucos].sort((a, b) => DIFF_ORDER.indexOf(nivelDe(a.t)) - DIFF_ORDER.indexOf(nivelDe(b.t)));
  document.getElementById('lista-trucos').replaceChildren(...orden.map(item => {
    const { t, variacion } = item, b = crearBoton('truco', '', huella(poseDe(item))), textos = document.createElement('span'), nombre = document.createElement('b'), frase = document.createElement('small'), nivel = document.createElement('span');
    b.dataset.truco = t.id;
    b.dataset.variacion = variacion;
    nombre.textContent = variacion === 'normal' || t.nombrePropio ? t.name : `${getCategoryLabel(variacion)} ${t.name}`; // lo pudo escribir una persona
    frase.textContent = fraseDe({ ...t, name: nombre.textContent }, poseDe(item));
    nivel.className = 'nivel';
    nivel.dataset.nivel = nivelDe(t);
    nivel.textContent = getDifficultyMeta(t).label;
    textos.append(nombre, frase);
    b.append(textos, nivel);
    b.busca = limpio(`${nombre.textContent} ${frase.textContent}`);
    b.item = item;
    b.addEventListener('click', () => elegir(item));
    return b;
  }));
}
// Se rehace cada vez que se abre: en Estudio los grupos cambian de nombre y de lugar
function pintarGrupos() {
  document.getElementById('grupos-truco').replaceChildren(...getCategoryOrder().map(id => {
    const b = crearBoton('', getCategoryLabel(id));
    b.dataset.grupo = id;
    b.addEventListener('click', () => { grupo = id; document.getElementById('buscar-truco').value = ''; filtrar(); });
    return b;
  }));
}
function filtrar() {
  const texto = limpio(document.getElementById('buscar-truco').value), pasa = FILTROS.find(([id]) => id === filtro)[2];
  let quedan = 0;
  document.querySelectorAll('#lista-trucos .truco').forEach(b => {
    // Al buscar se miran todos: el filtro no debe esconder lo que se está escribiendo
    const ver = texto ? texto.split(/\s+/).every(p => b.busca.includes(p)) : enGrupo(b.item, grupo) && pasa(b.item.t);
    b.classList.toggle('hidden', !ver);
    quedan += ver ? 1 : 0;
  });
  document.getElementById('sin-trucos').classList.toggle('hidden', quedan > 0);
  document.querySelectorAll('#filtros-truco button').forEach(b => b.setAttribute('aria-pressed', String(!texto && b.dataset.filtro === filtro)));
  document.querySelectorAll('#grupos-truco button').forEach(b => b.setAttribute('aria-pressed', String(!texto && b.dataset.grupo === grupo)));
  document.getElementById('sin-trucos').textContent = texto ? 'No hay trucos con ese nombre.' : 'No hay trucos así. Prueba otro grupo u otra dificultad.';
}
export function marcarTruco() {
  const t = getTrickById(state.activeTrickId), variacion = esVersion(t, state.variation) ? state.variation : 'normal';
  document.querySelectorAll('#lista-trucos .truco').forEach(b => b.setAttribute('aria-pressed', String(!state.switchUpActive && b.dataset.truco === state.activeTrickId && b.dataset.variacion === variacion)));
}
export function mostrarListaTrucos() {
  pintarGrupos();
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
