// Tus personajes guardados: van en la fila "Elenco" del vestidor, después de los personajes listos
import {
  agregarAvatar, borrarAvatar, cambiarAvatar, listaAvatares, MAX_AVATARES, mismoAvatar, nombreLibre
} from '../avatar/guardados.js';
import { saveAvatarConfig, state } from '../estado/estado.js';
import { showToast } from './avisos.js';
import { crearBoton, icono } from './iconos.js';

let enUso = null, porBorrar = false, cambiandoNombre = false;
export const alGuardarAvatar = []; // se enteran cuando la persona guarda uno desde la hoja; reciben el nombre que escribió
let alUsar = () => {}, alCambiar = () => {};
const actual = () => listaAvatares().find(a => a.id === enUso && !a.fijo);

// Fichas para la fila: { id, nombre, avatar, usar }
export function fichasGuardadas() {
  return listaAvatares().map(a => ({ ...a, usar() { enUso = a.id; porBorrar = false; alUsar({ ...a.avatar }); } }));
}
export function abrirFormulario(abrir, renombrar = false) {
  const form = document.getElementById('form-avatar'), campo = document.getElementById('nombre-avatar'), a = actual();
  cambiandoNombre = abrir && renombrar && Boolean(a);
  form.classList.toggle('hidden', !abrir);
  document.getElementById('btn-avatar-guardar').setAttribute('aria-expanded', String(abrir));
  if (!abrir) return;
  campo.value = cambiandoNombre ? a.nombre : '';
  campo.placeholder = nombreLibre();
  form.querySelector('[type="submit"]').textContent = cambiandoNombre ? 'Cambiar' : 'Guardar';
  // Si se cambió uno guardado, ofrece actualizar ese mismo
  const btn = document.getElementById('btn-actualizar-avatar'), cambiado = !cambiandoNombre && Boolean(a) && !mismoAvatar(a.avatar, state.avatar);
  btn.classList.toggle('hidden', !cambiado);
  if (cambiado) btn.textContent = `Guardar los cambios en "${a.nombre}"`;
  document.getElementById('side-panel-scroll').scrollTop = 0;
  campo.focus({ preventScroll: true });
}
const formularioAbierto = () => !document.getElementById('form-avatar').classList.contains('hidden');

// Línea con el nombre del guardado que tienes puesto, para renombrarlo o borrarlo
export function pintarAvatares() {
  const caja = document.getElementById('lista-avatares'), a = actual();
  const ver = Boolean(a) && mismoAvatar(a.avatar, state.avatar);
  caja.classList.toggle('hidden', !ver);
  caja.replaceChildren();
  if (!ver) { porBorrar = false; return; }
  const nombre = document.createElement('span');
  nombre.textContent = a.nombre;
  const editar = crearBoton('boton-papel', 'Renombrar', icono('lapiz')), borrar = crearBoton('boton-papel', porBorrar ? 'Toca otra vez' : 'Borrar', icono('basura'));
  borrar.classList.toggle('peligro', porBorrar);
  editar.addEventListener('click', () => abrirFormulario(true, true));
  borrar.addEventListener('click', () => {
    if (!porBorrar) { porBorrar = true; pintarAvatares(); return; }
    porBorrar = false;
    enUso = null;
    borrarAvatar(a.id);
    showToast(`"${a.nombre}" borrado`);
    alCambiar();
  });
  caja.append(nombre, editar, borrar);
}
export function guardarAvatarActual(nombre = '') {
  const id = agregarAvatar(nombre, { ...state.avatar });
  if (!id) { showToast(`No se pudo guardar. Caben ${MAX_AVATARES} personajes`, true); return false; }
  enUso = id;
  alCambiar();
  showToast('Guardado en tu elenco');
  return true;
}
// usar: pone ese personaje en pantalla. cambio: la lista cambió y hay que volver a dibujar la fila
export function conectarMisAvatares(usar, cambio) {
  alUsar = usar;
  alCambiar = cambio;
  const campo = document.getElementById('nombre-avatar');
  document.getElementById('btn-avatar-guardar').addEventListener('click', () => abrirFormulario(!formularioAbierto()));
  document.getElementById('form-avatar').addEventListener('submit', e => {
    e.preventDefault();
    const a = actual();
    if (cambiandoNombre && a) {
      if (campo.value.trim()) cambiarAvatar(a.id, { nombre: campo.value });
      alCambiar();
    } else if (!guardarAvatarActual(campo.value)) return;
    const nuevo = !cambiandoNombre;
    campo.blur();
    abrirFormulario(false);
    if (nuevo) alGuardarAvatar.forEach(f => f(campo.value.trim()));
  });
  campo.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    abrirFormulario(false);
  });
  document.getElementById('btn-actualizar-avatar').addEventListener('click', () => {
    cambiarAvatar(enUso, { avatar: { ...state.avatar } });
    saveAvatarConfig();
    abrirFormulario(false);
    alCambiar();
    showToast('Cambios guardados');
  });
}
