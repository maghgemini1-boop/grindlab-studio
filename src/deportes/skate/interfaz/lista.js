// Trucos > Lista: buscador, tipos con su cuenta, nivel y las filas. Al elegir, la hoja se cierra y el truco parte
import { crearBoton } from '../../../comun/interfaz/iconos.js';
import { state } from '../../../comun/estado/estado.js';
import { conMarca, explicarLista, pintarListas, pintarTruco } from '../../../comun/rider/index.js';
import { marcaDe } from '../../../comun/rider/marcas.js';
import { TEXTOS, TIPOS } from '../datos/textos.js';
import { buscar, cuantos, deNivel } from '../estado/buscador.js';
import { FAMILIAS, NIVELES, nombreCompleto, tieneCaras, trucosVisibles } from '../estado/lista.js';
import { mostrarTruco } from './index.js';
import { setSheet } from './paneles.js';

const $ = id => document.getElementById(id);
const filtro = { tipo: 'todos', nivel: 'todos', lista: 'todas' };
const filas = new Map(); // truco -> su botón
let caraBuscada; // si se buscó "frontside boardslide", abre por esa cara

// Lo que se marca en Mi rider: en los de obstáculo, FS y BS por separado
export const marcables = truco => (tieneCaras(truco) ? ['fs', 'bs'] : ['']).map(cara => ({ clave: cara ? `${truco.id}:${cara}` : truco.id, cara: cara.toUpperCase(), nombre: nombreCompleto(truco, cara) }));
const enLista = truco => filtro.lista === 'todas' || marcables(truco).some(m => marcaDe('skate', m.clave) === filtro.lista);

function crearFila(truco) {
  const b = crearBoton('truco'), textos = document.createElement('span'), nombre = document.createElement('b'), frase = document.createElement('small'), nivel = document.createElement('span');
  nombre.textContent = truco.nombre;
  frase.textContent = TEXTOS[truco.id].frase;
  nivel.className = 'nivel';
  nivel.dataset.nivel = truco.nivel;
  nivel.textContent = NIVELES[truco.nivel];
  textos.append(nombre, frase);
  b.append(textos, nivel);
  b.dataset.truco = truco.id;
  b.addEventListener('click', () => { setSheet('trucos'); mostrarTruco(truco.id, { desdeElComienzo: true, cara: tieneCaras(truco) ? caraBuscada : undefined }); });
  return b;
}
function filtrar() {
  const todos = trucosVisibles(), texto = $('buscar-truco').value.trim(), delNivel = deNivel(texto ? todos : todos.filter(enLista), filtro.nivel);
  if (!cuantos(delNivel, filtro.tipo)) filtro.tipo = 'todos'; // nunca un tipo vacío
  const hallado = texto ? buscar(delNivel, texto) : { trucos: delNivel.filter(t => filtro.tipo === 'todos' || t.familia === filtro.tipo) }, ver = hallado.trucos;
  caraBuscada = hallado.cara;
  $('lista-trucos').replaceChildren(...ver.map(t => conMarca(filas.get(t), marcables(t))));
  pintarListas(texto ? '' : filtro.lista, ponerLista);
  document.querySelectorAll('#filtros-truco button').forEach(b => {
    const hay = cuantos(delNivel, b.dataset.tipo);
    b.setAttribute('aria-pressed', String(!texto && b.dataset.tipo === filtro.tipo));
    b.classList.toggle('hidden', !hay && b.dataset.tipo !== 'todos');
    b.querySelector('i').textContent = hay;
  });
  const cuenta = document.createElement('b');
  cuenta.textContent = `${ver.length} ${ver.length === 1 ? 'truco' : 'trucos'}.`;
  document.querySelector('#resumen-trucos p').replaceChildren(cuenta, ` ${texto ? (filtro.nivel === 'todos' ? 'Buscando en todos.' : `Buscando en nivel ${NIVELES[filtro.nivel].toLowerCase()}.`) : TIPOS[filtro.tipo]}`);
  $('btn-quitar-filtros').classList.toggle('hidden', !texto && filtro.tipo === 'todos' && filtro.nivel === 'todos' && filtro.lista === 'todas');
  $('campo-nivel').classList.toggle('puesto', filtro.nivel !== 'todos');
  $('sin-trucos').classList.toggle('hidden', ver.length > 0);
  $('sin-trucos').firstElementChild.textContent = !texto && filtro.lista !== 'todas' ? explicarLista(filtro.lista) : `No encontramos «${texto}»${filtro.nivel === 'todos' ? '' : ` en nivel ${NIVELES[filtro.nivel].toLowerCase()}`}.`;
}
function quitarFiltros() {
  Object.assign(filtro, { tipo: 'todos', nivel: 'todos', lista: 'todas' });
  $('buscar-truco').value = '';
  $('nivel-truco').value = 'todos';
  filtrar();
}
// Muestra una lista de Mi rider, sin otros filtros
export function ponerLista(lista) {
  quitarFiltros();
  filtro.lista = lista;
  filtrar();
}
export function marcarTruco() { pintarTruco(); filas.forEach((boton, truco) => boton.setAttribute('aria-pressed', String(truco.id === state.activeTrickId))); }
export function verMarcado() {
  const fila = document.querySelector('#lista-trucos [aria-pressed="true"]');
  if (fila) fila.scrollIntoView({ block: 'nearest' });
}
export const listaPuesta = () => filtro.lista;
export function mostrarLista() { filtrar(); marcarTruco(); }

export function conectarLista() {
  const todos = trucosVisibles();
  todos.forEach(t => filas.set(t, crearFila(t)));
  $('filtros-truco').replaceChildren(...['todos', ...Object.keys(FAMILIAS)].filter(id => cuantos(todos, id)).map(id => {
    const b = crearBoton('chip', FAMILIAS[id] || 'Todos');
    b.append(document.createElement('i'));
    b.dataset.tipo = id;
    b.addEventListener('click', () => { filtro.tipo = id; $('buscar-truco').value = ''; filtrar(); });
    return b;
  }));
  $('nivel-truco').replaceChildren(new Option('Nivel: todos', 'todos'), ...Object.keys(NIVELES).filter(n => deNivel(todos, n).length).map(n => new Option(NIVELES[n], n)));
  $('nivel-truco').addEventListener('change', e => { filtro.nivel = e.target.value; filtrar(); });
  $('buscar-truco').addEventListener('input', filtrar);
  $('buscar-truco').addEventListener('keydown', e => {
    if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = ''; filtrar(); return; }
    const primero = e.key === 'Enter' && document.querySelector('#lista-trucos .truco');
    if (primero) { e.target.blur(); primero.click(); }
  });
  $('btn-quitar-filtros').addEventListener('click', quitarFiltros);
  const boton = $('sin-trucos').lastElementChild;
  boton.textContent = 'Ver todos los trucos';
  boton.addEventListener('click', quitarFiltros);
}
