/* Parque > En la banca: quién más se sienta (para todos) y, solo en Estudio, qué hace cada uno, de qué lado va y grabar la toma. */
import { ELENCO } from '../../../comun/avatar/elenco.js';
import { listaAvatares } from '../../../comun/avatar/guardados.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { isPlainRecord, escribir, readStorageRecord } from '../../../comun/estado/almacen.js';
import { state } from '../../../comun/estado/estado.js';
import { caraDe } from '../../../comun/duelo/avatares.js';
import { miniatura } from '../../../comun/interfaz/miniaturas.js';
import { alAbrirVestidor, vestidor } from '../../../comun/interfaz/panel-avatar.js';
import { crear } from '../../../comun/util/crear.js';
import { abrirGrabadora } from '../../../comun/video/grabar.js';
import { ponerCompanero } from '../motor/companero.js';
import { EN_PAREJA, empezarDescanso, MODOS, ponerModo } from '../motor/descanso.js';
import { iniciarDescanso, reencuadrar } from './descanso.js';

const CLAVE = 'grindlab_banca_v1', SEGUNDOS = [6, 10, 20, 30], FORMAS = [['vertical', 'Vertical'], ['cuadrado', 'Cuadrado'], ['horizontal', 'Horizontal']], $ = id => document.getElementById(id);
const ENTRE_DOS = [['', 'Cada uno lo suyo'], ['charla', 'Conversar por turnos'], ['choque', 'Chocar las manos'], ['muestra', 'Le muestras el celular'], ['muestran', 'Te muestra el celular'], ['risa', 'Reírse juntos']];
const deEstudio = !IS_READ_ONLY;
const esModo = m => MODOS.some(([id]) => id === m);
// Lo elegido. En la página de todos, lo de Estudio no cuenta: cada uno hace lo suyo
const leido = readStorageRecord(CLAVE, 'la banca'), modos = isPlainRecord(leido.modos) ? leido.modos : {};
const banca = {
  quien: typeof leido.quien === 'string' ? leido.quien : '',
  modos: { yo: deEstudio && esModo(modos.yo) ? modos.yo : 'auto', otro: deEstudio && esModo(modos.otro) ? modos.otro : 'auto' },
  juntos: deEstudio && Object.hasOwn(EN_PAREJA, leido.juntos) ? leido.juntos : '',
  lado: deEstudio && leido.lado === 1 ? 1 : -1, segundos: SEGUNDOS.includes(leido.segundos) ? leido.segundos : 10,
  formato: FORMAS.some(([id]) => id === leido.formato) ? leido.formato : 'vertical'
};
export const segundosDeToma = () => banca.segundos;
const elegibles = () => [...listaAvatares(), ...ELENCO], elOtro = () => elegibles().find(a => a.id === banca.quien) || null;
// Con cubrebocas no se puede beber
const puede = (modo, avatar) => modo !== 'agua' || !avatar || avatar.mask === 'none';
const queHace = (modo, avatar) => (puede(modo, avatar) ? modo : 'adelante');

const tiras = []; // la de Parque y la del perfil: muestran lo mismo
function pintar() {
  const todos = elegibles(), son = JSON.stringify(todos), otro = elOtro();
  tiras.forEach(t => {
    if (t.dataset.son !== son) {
      t.dataset.son = son;
      const ficha = (id, cara, nombre) => crear('button', { type: 'button', className: 'ficha', datos: { val: id } }, cara, crear('span', { textContent: nombre }));
      t.replaceChildren(ficha('', miniatura('elenco', 'none', 0, 1, null), 'Nadie'), ...todos.map(a => ficha(a.id, caraDe(a), a.nombre)));
    }
    [...t.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === (otro ? otro.id : ''))));
  });
  if (!deEstudio || !$('banca-estudio')) return;
  $('banca-modo-otro').parentElement.hidden = $('banca-juntos').parentElement.hidden = $('btn-banca-lado').hidden = !otro;
  $('banca-juntos').value = banca.juntos;
  [['yo', state.avatar], ['otro', otro && otro.avatar]].forEach(([quien, avatar]) => {
    const s = $(`banca-modo-${quien}`);
    [...s.options].forEach(o => { o.disabled = !puede(o.value, avatar); if (o.value === 'agua') o.textContent = o.disabled ? 'Tomar agua (sin cubrebocas)' : 'Tomar agua'; });
    s.value = queHace(banca.modos[quien], avatar);
    s.disabled = Boolean(otro && banca.juntos); // lo de los dos manda
  });
  $('banca-otro-nombre').textContent = otro ? otro.nombre : '';
  $('banca-segundos').value = banca.segundos;
  $('banca-formato').value = banca.formato;
}
// Lleva lo elegido a la escena, sin sentar a nadie
function aplicar() {
  const otro = elOtro();
  return ponerCompanero({ avatar: otro && otro.avatar, modo: queHace(banca.modos.otro, otro && otro.avatar), juntos: banca.juntos, lado: banca.lado });
}
const guardar = () => escribir(CLAVE, banca, 'la banca', true);
function elegir(id, alCambiar) {
  banca.quien = id;
  guardar();
  pintar();
  aplicar().then(alCambiar).catch(error => console.error('[GrindLab] No se pudo sentar al otro rider:', error));
}
function tira(alCambiar) {
  const t = crear('div', { className: 'tira banca-quien', aria: { role: 'group', label: 'Quién más se sienta' } });
  t.addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegir(b.dataset.val, alCambiar); });
  tiras.push(t);
  pintar();
  return t;
}

const fila = (texto, id, opciones) => crear('label', { className: 'banca-fila' }, texto, crear('select', { id }, ...opciones.map(([v, n]) => new Option(n, v))));
function crearEstudio() {
  const otroNombre = crear('span', { id: 'banca-otro-nombre' });
  const lado = crear('button', { type: 'button', id: 'btn-banca-lado', className: 'boton-papel', textContent: 'Cambiar de lado' });
  const denuevo = crear('button', { type: 'button', className: 'boton-papel', textContent: 'Partir de nuevo' });
  const toma = crear('button', { type: 'button', className: 'boton-spray', textContent: 'Grabar toma' });
  const caja = crear('div', { id: 'banca-estudio' }, fila(crear('span', { textContent: 'Entre los dos' }), 'banca-juntos', ENTRE_DOS),
    fila(crear('span', { textContent: 'Tu personaje' }), 'banca-modo-yo', MODOS), fila(otroNombre, 'banca-modo-otro', MODOS),
    crear('div', { className: 'banca-botones' }, lado, denuevo),
    fila(crear('span', { textContent: 'Duración de la toma' }), 'banca-segundos', SEGUNDOS.map(s => [String(s), `${s} segundos`])),
    fila(crear('span', { textContent: 'Formato' }), 'banca-formato', FORMAS), toma,
    crear('p', { className: 'ayuda', textContent: 'La toma sale sin letras y con el encuadre que ves. Muévelo con el dedo o el mouse antes de grabar.' }));
  const sentar = () => { if (!state.descanso) iniciarDescanso(); };
  caja.addEventListener('change', e => {
    const { id, value } = e.target;
    if (id === 'banca-segundos') banca.segundos = Number(value);
    if (id === 'banca-formato') banca.formato = value;
    if (id === 'banca-juntos') { banca.juntos = value; pintar(); aplicar(); sentar(); }
    if (id === 'banca-modo-yo') { banca.modos.yo = value; ponerModo(value); sentar(); }
    if (id === 'banca-modo-otro') { banca.modos.otro = value; aplicar(); sentar(); }
    guardar();
  });
  lado.addEventListener('click', () => { banca.lado = -banca.lado; guardar(); aplicar().then(reencuadrar); sentar(); });
  denuevo.addEventListener('click', () => { if (state.descanso) empezarDescanso(); else iniciarDescanso(); });
  toma.addEventListener('click', () => { sentar(); aplicar().then(() => abrirGrabadora(banca.formato)); });
  return caja;
}

export function conectarBanca() {
  if (!hayNovedad('banca')) return;
  $('btn-descanso').after(crear('div', { id: 'banca-opciones' }, crear('h3', { textContent: '¿Quién más se sienta?' }),
    tira(() => { if (state.descanso) reencuadrar(); else iniciarDescanso(); }), ...(deEstudio ? [crearEstudio()] : [])));
  vestidor.elegirCompanero = alCambiar => crear('div', {}, crear('h3', { textContent: '¿Quién más se sienta?' }), tira(alCambiar));
  document.querySelectorAll('.sheet-btn').forEach(b => b.addEventListener('click', pintar)); // pudo guardar o borrar un personaje
  alAbrirVestidor.push(ver => { if (ver) pintar(); });
  ponerModo(queHace(banca.modos.yo, state.avatar));
  pintar();
  aplicar();
}
