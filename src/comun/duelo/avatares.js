/* Quién es cada rider en la pantalla. Se elige entre el tuyo, los que guardaste y el elenco; se guarda solo el id.
   Mientras se juega, el patinador va prestado, como en el Free ride: el tuyo no se toca y vuelve al salir. */
import { rebuildAvatar } from '../avatar/armado.js';
import { ELENCO } from '../avatar/elenco.js';
import { listaAvatares, mismoAvatar } from '../avatar/guardados.js';
import { state } from '../estado/estado.js';
import { miniatura } from '../interfaz/miniaturas.js';
import { syncAvatarUI } from '../interfaz/panel-avatar.js';

let propio = null; // el tuyo, mientras se juega
export const elegibles = () => [{ id: 'tuyo', nombre: 'El tuyo', avatar: propio || state.avatar }, ...listaAvatares(), ...ELENCO];
// El de cada rider. Sin elegir, o si ya no existe: el tuyo para el primero, y para el segundo uno del elenco que no sea igual
export function avatarDe(ids, i) {
  const todos = elegibles();
  return todos.find(a => a.id === ids[i]) || (i === 0 ? todos[0] : ELENCO.find(e => !mismoAvatar(e.avatar, avatarDe(ids, 0).avatar)));
}
export function caraDe({ id, avatar }) {
  const i = ELENCO.findIndex(e => e.id === id && mismoAvatar(e.avatar, avatar));
  return miniatura(i >= 0 ? 'elenco' : 'elenco-propio', '', i, ELENCO.length, avatar);
}
function poner(avatar) {
  if (mismoAvatar(avatar, state.avatar)) return;
  state.avatar = { ...avatar };
  rebuildAvatar();
  syncAvatarUI();
}
export function prestar(avatar) {
  if (!propio) propio = state.avatar;
  state.avatarPrestado = true;
  poner(avatar);
}
export function devolver() {
  if (!propio) return;
  poner(propio);
  state.avatar = propio;
  state.avatarPrestado = false;
  propio = null;
}
