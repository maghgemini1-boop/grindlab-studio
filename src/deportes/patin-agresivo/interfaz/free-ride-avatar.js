// Quién patina en cada línea del Free ride: el tuyo, uno de tu lista o uno al azar
import { avatarAlAzar, listaAvatares, mismoAvatar } from '../../../comun/avatar/guardados.js';
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { guardarAvatarActual } from '../../../comun/interfaz/mis-avatares.js';
import { syncAvatarUI } from '../../../comun/interfaz/panel-avatar.js';
import { state } from '../../../comun/estado/estado.js';
import { updateSceneForProgress } from '../motor/mover.js';

const CLAVE = 'grindlab_freeride_avatar', MODOS = ['mismo', 'lista', 'azar'];
let modo = 'mismo', propio = null, porMostrar = [];
try { const m = window.localStorage.getItem(CLAVE); if (MODOS.includes(m)) modo = m; } catch (_) {}

function poner(avatar, prestado) {
  state.avatar = avatar;
  state.avatarPrestado = prestado;
  rebuildAvatar();
  syncAvatarUI();
}
// Devuelve tu avatar a la pantalla
export function devolverAvatar() {
  if (!state.avatarPrestado) return;
  poner(propio, false);
  propio = null;
  mostrarModo();
}
// Recorre toda la lista, en orden al azar, antes de repetir
function siguienteDeLista() {
  const lista = listaAvatares();
  porMostrar = porMostrar.filter(id => lista.some(a => a.id === id));
  if (!porMostrar.length) porMostrar = lista.map(a => a.id).sort(() => Math.random() - 0.5);
  if (porMostrar.length > 1 && mismoAvatar(lista.find(a => a.id === porMostrar[0]).avatar, state.avatar)) porMostrar.push(porMostrar.shift());
  return lista.find(a => a.id === porMostrar.shift()).avatar;
}
export function cambiarAvatarDeLinea() {
  // Con el panel Avatar abierto se queda el tuyo, para que puedas editarlo tranquilo
  if (modo === 'mismo' || state.sheet === 'avatar' || (modo === 'lista' && !listaAvatares().length)) { devolverAvatar(); return; }
  if (!state.avatarPrestado) propio = state.avatar;
  poner(modo === 'azar' ? avatarAlAzar() : { ...siguienteDeLista() }, true);
  mostrarModo();
}
export function mostrarModo() {
  document.querySelectorAll('.fr-avatar-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.frAvatar === modo)));
  // Si te gusta uno al azar, lo puedes guardar
  document.getElementById('btn-fr-guardar').classList.toggle('hidden', !(state.avatarPrestado && modo === 'azar') || listaAvatares().some(a => mismoAvatar(a.avatar, state.avatar)));
}
export function conectarFreeRideAvatar() {
  document.querySelectorAll('.fr-avatar-btn').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.frAvatar === 'lista' && !listaAvatares().length) { showToast('Tu lista está vacía: guarda un avatar en el panel Avatar', true); return; }
    modo = b.dataset.frAvatar;
    try { window.localStorage.setItem(CLAVE, modo); } catch (_) {}
    cambiarAvatarDeLinea();
    mostrarModo();
    updateSceneForProgress(state.progress);
    b.blur();
  }));
  document.getElementById('btn-fr-guardar').addEventListener('click', e => { guardarAvatarActual(); mostrarModo(); e.currentTarget.blur(); });
  // Abrir el panel Avatar trae de vuelta el tuyo antes de editar
  document.addEventListener('click', e => {
    if (state.avatarPrestado && e.target.closest && e.target.closest('[data-sheet="avatar"]')) { devolverAvatar(); updateSceneForProgress(state.progress); }
  }, true);
}
