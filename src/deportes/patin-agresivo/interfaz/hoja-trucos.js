// Hoja Trucos, primer nivel: busca, filtra por tipo y nivel, y elige. Al elegir se cierra y el truco parte desde el principio.
import { state } from '../../../comun/estado/estado.js';
import { crearBoton, mostrarEnTira } from '../../../comun/interfaz/iconos.js';
import { conMarca, explicarLista, pintarListas, pintarTruco } from '../../../comun/rider/index.js';
import { getCategoryLabel, getCategoryOrder, guardado } from '../estado/guardado.js';
import { extractPoseFromEntry, getTrickById } from '../estado/lista-trucos.js';
import { buildDefaultPoseFor, loadPoseForCurrentTrick } from '../estado/pose-activa.js';
import { getGrooveStance } from '../estado/nombres.js';
import { filaEnPantalla, filtro, hayFiltro, NIVELES, nivelDe, trucosDe } from '../estado/tipos.js';
import { updatePlayUI } from './calibrador.js';
import { fraseDe, huella } from './frases.js';
import { LADO, TAMBIEN, TIPOS } from './palabras.js';
import { setSheet } from './paneles.js';
import { getDifficultyMeta } from './selector.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

// Cada nivel: cómo se elige, y cómo se cuenta ("1 truco difícil", "3 trucos difíciles")
const NIVEL = {
  todos: ['Nivel: todos', '', ''], basico: ['Para empezar', ' para empezar', ' para empezar'],
  intermedio: ['Intermedios', ' intermedio', ' intermedios'], avanzado: ['Difíciles', ' difícil', ' difíciles']
};
const ENTRADA = 0.2; // parte un poco antes del salto
const $ = id => document.getElementById(id);
let filas = [], hechas = '', tiposHechos = '';
let nivelBuscado = 'todos'; // el nivel mientras se busca; al borrar lo escrito vuelve el del filtro
const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const cuantos = (n, nivel = 'todos') => `${n} ${n === 1 ? 'truco' : 'trucos'}${NIVEL[nivel][n === 1 ? 1 : 2]}`;

// Lo pone en pantalla, sin tocar la hoja
export function ponerTruco({ t, variacion }) {
  state.switchUpActive = false;
  fichaSU.clave = '';
  Object.assign(state, { activeTrickId: t.id, variation: variacion, studyPose: false, playing: true, progress: ENTRADA });
  loadPoseForCurrentTrick();
  updatePlayUI();
  syncUI();
}
function elegir(f) {
  setSheet('trucos');
  ponerTruco(f);
}
const etiquetas = ({ t, variacion }) => (variacion !== 'normal' ? [variacion] : t.isCustom ? [t.family, 'custom'] : [t.family]).map(getCategoryLabel).join(' ');
// Lo que alguien puede escribir y no se lee en la fila: "negativo", "groove", "difícil", "backside"
const sinonimos = ({ t, variacion }) => {
  const nivel = nivelDe(t), grupo = Object.keys(NIVEL).find(id => id !== 'todos' && NIVELES[id].includes(nivel));
  return [TAMBIEN[variacion === 'normal' ? t.family : variacion], LADO[getGrooveStance(t)], getDifficultyMeta(t).label, ...NIVEL[grupo]].join(' ');
};
function crearFila(f) {
  const { t, variacion, nombre } = f, original = getTrickById(t.id).name, pose = extractPoseFromEntry(guardado.customPoses[f.clave]) || buildDefaultPoseFor(t.id, variacion);
  const b = crearBoton('truco', '', huella(pose)), textos = document.createElement('span'), rotulo = document.createElement('b'), frase = document.createElement('small'), nivel = document.createElement('span');
  b.dataset.truco = t.id;
  b.dataset.variacion = variacion;
  rotulo.textContent = nombre; // lo pudo escribir una persona
  // Una versión con nombre propio, como "Sweatstance", puede no decir de qué truco viene: se cuenta
  const deCual = variacion === 'normal' || nombre.toLowerCase().includes(original.toLowerCase()) ? '' : `${original} en ${getCategoryLabel(variacion)}. `;
  frase.textContent = deCual + fraseDe({ name: nombre }, pose);
  nivel.className = 'nivel';
  nivel.dataset.nivel = nivelDe(t);
  nivel.textContent = getDifficultyMeta(t).label;
  textos.append(rotulo, frase);
  b.append(textos, nivel);
  b.addEventListener('click', () => elegir(f));
  // También se encuentra por su tipo, y una versión, por el nombre de su truco
  const titulo = limpio(variacion === 'normal' ? nombre : `${nombre} ${etiquetas(f)} ${original}`);
  return { ...f, boton: b, titulo, busca: limpio(`${titulo} ${etiquetas(f)} ${frase.textContent} ${sinonimos(f)}`) };
}
// Las filas se arman una vez y se guardan; filtrar solo elige cuáles se ponen
function armarFilas() {
  const todas = trucosDe('all', 'todos'), clave = JSON.stringify(todas.map(f => [f.clave, f.nombre, getTrickById(f.t.id).name, f.t.difficulty, etiquetas(f), guardado.customPoses[f.clave]]));
  if (clave === hechas) return;
  hechas = clave;
  filas = todas.map(crearFila);
}
// Los tipos con el nombre y el orden que tienen en Estudio; "Todos" siempre va primero
function armarTipos() {
  const tipos = ['all', ...getCategoryOrder().filter(id => id !== 'all')].map(id => [id, getCategoryLabel(id)]), clave = JSON.stringify(tipos);
  if (clave === tiposHechos) return;
  tiposHechos = clave;
  $('filtros-truco').replaceChildren(...tipos.map(([id, nombre]) => {
    const b = crearBoton('chip', nombre), cuenta = document.createElement('i');
    b.dataset.tipo = id;
    b.append(' ', cuenta);
    b.addEventListener('click', () => ponerFiltro({ tipo: id, nivel: $('nivel-truco').value })); // con el nivel que se está viendo
    return b;
  }));
}
export function ponerFiltro(cual) {
  Object.assign(filtro, cual);
  $('buscar-truco').value = '';
  $('side-panel-scroll').scrollTop = 0;
  filtrar();
  marcarTruco();
}
// Con algo escrito, el nivel se suma a la búsqueda en vez de borrarla
function ponerNivel(nivel) {
  if (!limpio($('buscar-truco').value)) { ponerFiltro({ nivel }); return; }
  nivelBuscado = nivel;
  $('side-panel-scroll').scrollTop = 0;
  filtrar();
  marcarTruco();
}
function buscar(texto) {
  const palabras = texto.split(/\s+/), hallados = filas.filter(f => palabras.every(p => f.busca.includes(p)));
  const enNombre = f => palabras.every(p => f.titulo.includes(p));
  return [...hallados.filter(enNombre), ...hallados.filter(f => !enNombre(f))];
}
function filtrar() {
  armarFilas();
  // Al buscar se miran todos: el filtro no debe esconder lo que se está escribiendo. Un nivel elegido ahí sí se suma
  const texto = limpio($('buscar-truco').value), { tipo } = filtro;
  if (!texto) nivelBuscado = 'todos';
  const nivel = texto ? nivelBuscado : filtro.nivel;
  const ver = texto ? buscar(texto).filter(f => NIVELES[nivel].includes(nivelDe(f.t))) : trucosDe().map(f => filas.find(x => x.clave === f.clave));
  $('lista-trucos').replaceChildren(...ver.map(f => conMarca(f.boton, [f])));
  pintarListas(texto ? '' : filtro.lista, lista => ponerFiltro({ lista }));

  document.querySelectorAll('#filtros-truco button').forEach(b => {
    const puesto = !texto && b.dataset.tipo === tipo, n = trucosDe(b.dataset.tipo, nivel, texto ? 'todas' : filtro.lista).length;
    b.setAttribute('aria-pressed', String(puesto));
    b.setAttribute('aria-label', `${getCategoryLabel(b.dataset.tipo)} ${cuantos(n)}`); // el número solo no dice qué cuenta
    b.querySelector('i').textContent = n;
    if (puesto) mostrarEnTira(b.parentElement, b);
  });
  $('nivel-truco').value = nivel;
  $('campo-nivel').classList.toggle('puesto', nivel !== 'todos');
  $('btn-quitar-filtros').classList.toggle('hidden', Boolean(texto) || !hayFiltro());

  const cuenta = document.createElement('b');
  cuenta.textContent = `${cuantos(ver.length, nivel)}.`;
  document.querySelector('#resumen-trucos p').replaceChildren(cuenta, texto ? ` Buscando en todos los tipos${nivel === 'todos' ? ' y niveles' : ''}.` : ` ${TIPOS[tipo]}`);
  $('sin-trucos').classList.toggle('hidden', ver.length > 0);
  if (!ver.length) explicarVacio(texto, tipo, nivel);
}
// Una lista vacía dice por qué, y su botón siempre lleva a trucos
function explicarVacio(texto, tipo, nivel) {
  const [p, b] = $('sin-trucos').children;
  if (!texto && filtro.lista !== 'todas') {
    p.textContent = explicarLista(filtro.lista);
    b.textContent = 'Ver todos los trucos';
    b.onclick = e => { ponerFiltro({ tipo: 'all', nivel: 'todos', lista: 'todas' }); if (!e.detail) enfocarTipo(); };
    return;
  }
  const hayEnOtroNivel = nivel !== 'todos' && (texto ? buscar(texto) : trucosDe(tipo, 'todos')).length > 0;
  p.textContent = texto ? `No hay trucos${NIVEL[nivel][2]} con ese nombre.` : hayEnOtroNivel ? `En ${getCategoryLabel(tipo)} no hay trucos${NIVEL[nivel][2]}.` : `Todavía no hay trucos en ${getCategoryLabel(tipo)}.`;
  b.textContent = texto ? (hayEnOtroNivel ? 'Buscar en todos los niveles' : 'Borrar la búsqueda') : hayEnOtroNivel ? `Ver ${getCategoryLabel(tipo)} en todos los niveles` : 'Ver todos los trucos';
  b.onclick = e => { if (texto && hayEnOtroNivel) ponerNivel('todos'); else ponerFiltro(texto ? {} : hayEnOtroNivel ? { nivel: 'todos' } : { tipo: 'all', nivel: 'todos' }); if (!e.detail) enfocarTipo(); };
}
// Con teclado, el foco no se pierde junto con el botón que se acaba de esconder
const enfocarTipo = () => (document.querySelector('#filtros-truco [aria-pressed="true"]') || $('buscar-truco')).focus();

// La fila marcada: si se ve entera o si asoma, sin contar lo que tapa el buscador, y cuánto correr para dejarla al medio
function dondeMarcada() {
  const fila = document.querySelector('#lista-trucos [aria-pressed="true"]');
  if (!fila) return null;
  const caja = $('side-panel-scroll').getBoundingClientRect(), barra = $('trucos-buscar').getBoundingClientRect(), { top, bottom, height } = fila.getBoundingClientRect();
  return { seVe: top >= barra.bottom - 1 && bottom <= caja.bottom + 1, asoma: bottom > barra.bottom && top < caja.bottom, corre: top + height / 2 - (caja.top + barra.height + caja.bottom) / 2 };
}
export function verMarcado() {
  const d = dondeMarcada();
  if (d && !d.seVe) $('side-panel-scroll').scrollTop += d.corre;
}
// Marca el truco en pantalla entre los que se ven
let deslizo = -Infinity;
export function marcarTruco() {
  pintarTruco();
  const vistas = filas.filter(f => f.boton.isConnected), actual = !state.switchUpActive && filaEnPantalla(vistas);
  const cambia = actual && actual.boton.getAttribute('aria-pressed') !== 'true' && state.sheet === 'trucos';
  // Si el truco cambia solo, la lista lo sigue; pero no si la persona está mirando otra parte, deslizando o buscando
  const sigue = cambia && !$('buscar-truco').value && performance.now() - deslizo > 1500 && dondeMarcada()?.asoma;
  vistas.forEach(f => f.boton.setAttribute('aria-pressed', String(f === actual)));
  if (sigue) verMarcado();
}
export function mostrarListaTrucos() {
  armarTipos();
  filtrar();
  marcarTruco();
}
export function conectarHojaTrucos() {
  const campo = $('buscar-truco'), buscarYMarcar = () => { filtrar(); marcarTruco(); };
  $('nivel-truco').append(...Object.entries(NIVEL).map(([id, [nombre]]) => new Option(nombre, id)));
  $('nivel-truco').addEventListener('change', e => ponerNivel(e.target.value));
  $('side-panel-scroll').addEventListener('scroll', () => { deslizo = performance.now(); }, { passive: true });
  $('btn-quitar-filtros').addEventListener('click', e => { ponerFiltro({ tipo: 'all', nivel: 'todos', lista: 'todas' }); if (!e.detail) enfocarTipo(); });
  campo.addEventListener('input', buscarYMarcar);
  campo.addEventListener('keydown', e => {
    if (e.key === 'Escape' && campo.value) { e.stopPropagation(); campo.value = ''; buscarYMarcar(); return; }
    const primero = e.key === 'Enter' && document.querySelector('#lista-trucos .truco');
    if (primero) { campo.blur(); primero.click(); }
  });
}
