/* Cuando alguien abre el enlace de un amigo: su personaje patina prestado (el de quien mira no se toca) y una hoja muestra lo que le sale.
   Termina al ir a lo propio: Mi rider, el modo SKATE o Sorpréndeme. */
import { alAbrir } from '../base/portada.js';
import { deporte as enganches } from '../base/deporte.js';
import { devolver, prestar } from '../duelo/avatares.js';
import { state } from '../estado/estado.js';
import { alAbrirVestidor } from '../interfaz/panel-avatar.js';
import { crear } from '../util/crear.js';
import { leerCola } from './enlace.js';
import { DEPORTES_RIDER, hayPerfil } from './marcas.js';
import { nombreDeLista } from './nombres.js';

const $ = id => document.getElementById(id), LO_PROPIO = '#btn-sheet-avatar, #btn-duelo, #btn-free-ride';
let quien = null, deporte = null;

export const deVisita = () => Boolean(quien);
export function terminarVisita() {
  if (!quien) return;
  quien = null;
  document.body.classList.remove('de-visita');
  devolver();
  if (state.sheet !== 'avatar') enganches.dibujar(state.progress);
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); // al recargar, ya es lo propio
}
export function pintarVisita() {
  if (!quien) return;
  const clave = deporte.actual()?.clave;
  document.querySelectorAll('#amigo-trucos button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.clave === clave)));
}
function crearHoja(dibujoDe) {
  const { apodo, listas } = quien, todas = deporte.filas(), suyas = listas[deporte.id] || { sale: [], proceso: [] };
  const [sale, proceso] = ['sale', 'proceso'].map(l => todas.filter(f => suyas[l].includes(f.clave))); // en el orden de la lista; uno que ya no existe no sale
  const otro = DEPORTES_RIDER.find(([d]) => d !== deporte.id && listas[d] && (listas[d].sale.length || listas[d].proceso.length));
  const de = apodo || 'tu amigo', botones = sale.map(f => {
    const b = crear('button', { type: 'button', textContent: f.nombre, datos: { clave: f.clave } });
    b.addEventListener('click', () => deporte.verTruco(f.clave));
    return b;
  });
  const linea = (lista, texto) => crear('p', { className: 'amigo-linea' }, dibujoDe(lista), crear('span', { textContent: texto }));
  const mio = crear('button', { type: 'button', id: 'amigo-mio', className: 'boton-spray', textContent: hayPerfil() ? 'Ir a mi rider' : 'Crear mi rider' });
  mio.addEventListener('click', () => $('btn-sheet-avatar').click());
  $('side-panel-scroll').append(crear('div', { id: 'panel-amigo-content', className: 'hidden' },
    crear('h3', { textContent: sale.length ? `Esto le sale a ${de}` : `Este es el rider de ${de}` }),
    ...(sale.length ? [crear('div', { id: 'amigo-trucos', aria: { role: 'group', label: nombreDeLista('sale') } }, ...botones)] : []),
    ...(proceso.length ? [linea('proceso', `${nombreDeLista('proceso')}: ${proceso.map(f => f.nombre).join(', ')}`)] : []),
    ...(!sale.length && !proceso.length ? [crear('p', { className: 'ayuda', textContent: `Todavía no marca trucos de ${DEPORTES_RIDER.find(([d]) => d === deporte.id)[1].toLowerCase()}.` })] : []),
    ...(otro && /^https?:$/.test(window.location.protocol) ? [crear('a', { id: 'amigo-otro', className: 'enlace', href: `/${otro[0]}/${window.location.hash}`, textContent: `Ver lo suyo en ${otro[1]}` })] : []), mio));
  return sale[0];
}

// Antes de armar los paneles: ellos conectan el botón y la hoja. dibujoDe: el dibujo de cada lista
export function conectarVisita(suyo, dibujoDe) {
  const { hash } = window.location;
  // Pegar otro enlace en la misma pestaña no recarga la página: aquí sí
  window.addEventListener('hashchange', () => { if (window.location.hash !== hash && leerCola(window.location.hash)) window.location.reload(); });
  quien = leerCola(hash);
  if (!quien) return;
  deporte = suyo;
  const primero = crearHoja(dibujoDe), b = crear('button', { type: 'button', id: 'btn-amigo', className: 'sheet-btn boton-tinta', title: 'El rider de tu amigo', datos: { sheet: 'amigo' }, aria: { expanded: false, label: 'El rider de tu amigo' } });
  b.innerHTML = '<svg class="icono" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="11" r="5.500"/><path d="M5.500 27c.6-6 4.800-9 10.500-9s9.900 3 10.500 9"/></svg>';
  $('hud-botones').prepend(b);
  deporte.sumarHoja('amigo', quien.apodo || 'Tu amigo', 'panel-amigo-content');
  document.body.classList.add('de-visita');
  prestar(quien.avatar);
  document.addEventListener('click', e => { if (quien && e.target.closest?.(LO_PROPIO)) terminarVisita(); }, true);
  alAbrirVestidor.push(ver => { if (ver) terminarVisita(); });
  alAbrir.push(() => {
    if (!quien) return;
    if (primero) deporte.verTruco(primero.clave);
    if (!state.sheet) b.click();
    pintarVisita();
  });
}
