/* Parque > En la banca: quién más se sienta (para todos). Lo que es solo de Estudio (qué hace cada uno, dónde, la cámara y las tomas)
   está en escena.js. */
import { ELENCO } from '../../../comun/avatar/elenco.js';
import { listaAvatares } from '../../../comun/avatar/guardados.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { escribir, readStorageRecord } from '../../../comun/estado/almacen.js';
import { state } from '../../../comun/estado/estado.js';
import { caraDe } from '../../../comun/duelo/avatares.js';
import { miniatura } from '../../../comun/interfaz/miniaturas.js';
import { alAbrirVestidor, vestidor } from '../../../comun/interfaz/panel-avatar.js';
import { crear } from '../../../comun/util/crear.js';
import { ponerCompanero } from '../motor/companero.js';
import { iniciarDescanso, reencuadrar } from './descanso.js';
import { conectarEscena, deEscena, escena, leerEscena, pintarEscena } from './escena.js';

const CLAVE = 'grindlab_banca_v1', deEstudio = !IS_READ_ONLY;
const leido = readStorageRecord(CLAVE, 'la banca');
let quien = typeof leido.quien === 'string' ? leido.quien : '';
if (deEstudio) leerEscena(leido); // en la página de todos lo de Estudio no cuenta: cada uno hace lo suyo

export const elegibles = () => [...listaAvatares(), ...ELENCO];
export const elOtro = () => (escena.guion ? escena.otro : elegibles().find(a => a.id === quien) || null); // un guion trae el suyo
export const guardar = () => { if (!escena.guion) escribir(CLAVE, { ...escena, quien }, 'la banca', true); };

const tiras = []; // la de Parque y la del perfil: muestran lo mismo
export function pintar() {
  const todos = elegibles(), son = JSON.stringify(todos), otro = elOtro();
  tiras.forEach(t => {
    if (t.dataset.son !== son) {
      t.dataset.son = son;
      const ficha = (id, cara, nombre) => crear('button', { type: 'button', className: 'ficha', datos: { val: id } }, cara, crear('span', { textContent: nombre }));
      t.replaceChildren(ficha('', miniatura('elenco', 'none', 0, 1, null), 'Nadie'), ...todos.map(a => ficha(a.id, caraDe(a), a.nombre)));
    }
    [...t.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === (otro ? otro.id : ''))));
  });
  if (deEstudio) pintarEscena(otro);
}
// Lleva lo elegido a la escena, sin sentar a nadie
export function aplicar() {
  const otro = elOtro();
  return ponerCompanero({ avatar: otro && otro.avatar, ...(deEstudio ? deEscena(otro) : {}) });
}
export function elegirOtro(id, alCambiar) {
  quien = id;
  if (escena.guion) { escena.guion = null; escena.otro = null; } // desde aquí manda lo que se toca
  guardar();
  pintar();
  return aplicar().then(alCambiar).catch(error => console.error('[GrindLab] No se pudo sentar al otro rider:', error));
}
function tira(alCambiar) {
  const t = crear('div', { className: 'tira banca-quien', aria: { role: 'group', label: 'Quién más se sienta' } });
  t.addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegirOtro(b.dataset.val, alCambiar); });
  tiras.push(t);
  pintar();
  return t;
}

export function conectarBanca() {
  if (!hayNovedad('banca')) return;
  const titulo = deEstudio && hayNovedad('escena') ? '¿Quién más sale?' : '¿Quién más se sienta?';
  const caja = crear('div', { id: 'banca-opciones' }, crear('h3', { textContent: titulo }), tira(() => { if (state.descanso) reencuadrar(); else iniciarDescanso(); }));
  document.getElementById('btn-descanso').after(caja);
  if (deEstudio) conectarEscena(caja);
  vestidor.elegirCompanero = alCambiar => crear('div', {}, crear('h3', { textContent: '¿Quién más se sienta?' }), tira(alCambiar));
  document.querySelectorAll('.sheet-btn').forEach(b => b.addEventListener('click', pintar)); // pudo guardar o borrar un personaje
  alAbrirVestidor.push(ver => { if (ver) pintar(); });
  pintar();
  aplicar();
}
