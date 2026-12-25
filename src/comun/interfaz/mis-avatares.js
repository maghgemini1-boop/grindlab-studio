// Lista "Mis avatares" del panel Avatar: guardar, usar, renombrar, actualizar y borrar
import {
  agregarAvatar, borrarAvatar, cambiarAvatar, listaAvatares, MAX_AVATARES, mismoAvatar, nombreLibre
} from '../avatar/guardados.js';
import { AVATAR_OPTIONS } from '../avatar/opciones.js';
import { saveAvatarConfig, state } from '../estado/estado.js';
import { showToast } from './avisos.js';

const ICONOS = {
  editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  borrar: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'
};
const color = (prop, val) => { const o = AVATAR_OPTIONS.find(x => x.prop === prop); return (o.colors[val] || Object.values(o.colors)[0])[1]; };
let editando = null, porBorrar = null, enUso = null;
let alUsar = () => {};

function boton(titulo, dibujo, accion, clase = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.title = titulo;
  b.setAttribute('aria-label', titulo);
  b.className = 'w-7 h-7 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition ' + clase;
  b.innerHTML = dibujo.startsWith('<') ? `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dibujo}</svg>` : dibujo;
  b.addEventListener('click', accion);
  return b;
}
function fila(a) {
  const el = document.createElement('div'), activo = mismoAvatar(a.avatar, state.avatar);
  el.className = 'flex items-center gap-1 rounded-lg border pr-1 ' + (activo ? 'border-amber-500/50 bg-amber-500/10' : 'border-white/5 bg-white/5');
  if (editando === a.id) {
    const campo = document.createElement('input');
    campo.type = 'text'; campo.maxLength = 24; campo.value = a.nombre;
    campo.setAttribute('aria-label', 'Nuevo nombre');
    campo.className = 'flex-1 min-w-0 h-8 bg-transparent px-2.5 text-[11px] text-white outline-none';
    const listo = () => {
      if (editando !== a.id) return;
      editando = null;
      if (campo.value.trim()) cambiarAvatar(a.id, { nombre: campo.value });
      pintarAvatares();
    };
    campo.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') listo();
      if (e.key === 'Escape') { editando = null; pintarAvatares(); }
    });
    campo.addEventListener('blur', listo);
    el.append(campo);
    return el;
  }
  const usar = document.createElement('button');
  usar.type = 'button';
  usar.dataset.avatarGuardado = a.id;
  usar.title = `Usar ${a.nombre}`;
  usar.setAttribute('aria-pressed', String(activo));
  usar.className = 'flex-1 min-w-0 h-8 px-2.5 flex items-center gap-2 text-left text-[11px] font-semibold text-slate-100';
  const muestras = document.createElement('span');
  muestras.className = 'flex shrink-0';
  [color('outfitTheme', a.avatar.outfitTheme), color('hairColor', a.avatar.hairColor), a.avatar.skateFrame].forEach((c, i) => {
    const p = document.createElement('span');
    p.className = 'w-3.5 h-3.5 rounded-full border border-black/60' + (i ? ' -ml-1' : '');
    p.style.background = c;
    muestras.append(p);
  });
  const nombre = document.createElement('span');
  nombre.className = 'truncate';
  nombre.textContent = a.nombre;
  usar.append(muestras, nombre);
  usar.addEventListener('click', () => { enUso = a.id; porBorrar = null; alUsar({ ...a.avatar }); });
  el.append(usar);
  if (a.fijo) return el;
  el.append(boton('Cambiar nombre', ICONOS.editar, () => { editando = a.id; porBorrar = null; pintarAvatares(); }));
  el.append(porBorrar === a.id
    ? boton('Toca otra vez para borrar', '¿Borrar?', () => { porBorrar = null; if (enUso === a.id) enUso = null; borrarAvatar(a.id); pintarAvatares(); showToast(`"${a.nombre}" borrado`); }, '!w-auto px-2 text-[10px] font-bold !text-rose-300 bg-rose-500/20')
    : boton('Borrar', ICONOS.borrar, () => { porBorrar = a.id; pintarAvatares(); }));
  return el;
}
export function pintarAvatares() {
  const lista = listaAvatares(), caja = document.getElementById('lista-avatares');
  caja.replaceChildren(...lista.map(fila));
  caja.classList.toggle('hidden', !lista.length);
  document.getElementById('sin-avatares').classList.toggle('hidden', lista.length > 0);
  document.getElementById('nombre-avatar').placeholder = nombreLibre();
  // Si se cambió el que estaba en uso, ofrece guardar esos cambios
  const actual = lista.find(a => a.id === enUso && !a.fijo), btn = document.getElementById('btn-actualizar-avatar');
  const cambiado = Boolean(actual) && !mismoAvatar(actual.avatar, state.avatar);
  btn.classList.toggle('hidden', !cambiado);
  if (cambiado) btn.textContent = `Guardar cambios en "${actual.nombre}"`;
  const campo = caja.querySelector('input');
  if (campo) { campo.focus(); campo.select(); }
}
export function guardarAvatarActual(nombre = '') {
  const id = agregarAvatar(nombre, { ...state.avatar });
  if (!id) { showToast(`No se pudo guardar. El máximo es ${MAX_AVATARES} avatares`, true); return false; }
  enUso = id;
  pintarAvatares();
  showToast(`"${listaAvatares().find(a => a.id === id).nombre}" guardado en Mis avatares`);
  return true;
}
// usar: función que pone ese avatar en pantalla
export function conectarMisAvatares(usar) {
  alUsar = usar;
  const campo = document.getElementById('nombre-avatar');
  document.getElementById('form-avatar').addEventListener('submit', e => {
    e.preventDefault();
    if (guardarAvatarActual(campo.value)) { campo.value = ''; campo.blur(); }
  });
  document.getElementById('btn-actualizar-avatar').addEventListener('click', () => {
    cambiarAvatar(enUso, { avatar: { ...state.avatar } });
    saveAvatarConfig();
    pintarAvatares();
    showToast('Cambios guardados');
  });
}
