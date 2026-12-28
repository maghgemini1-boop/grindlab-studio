// Las piezas del panel: un control por cada campo, y grupos que se abren y se cierran. No saben de qué deporte son
import { crearBoton } from '../interfaz/iconos.js';

export const crear = (tipo, clase = '', texto = '') => { const e = document.createElement(tipo); e.className = clase; if (texto) e.textContent = texto; return e; };
export const boton = (clase, texto, alTocar, dibujo = '') => { const b = crearBoton(clase, texto, dibujo); b.addEventListener('click', alTocar); return b; };
let cuenta = 0;
const conSigno = c => c.min < 0;
const escrito = (c, v) => `${conSigno(c) && v > 0 ? '+' : ''}${String(v).replace('.', ',')}${c.unidad === 'cm' ? ' cm' : c.unidad || ''}`;

/* Un número: barra, un toque menos y un toque más. alMover(valor, soltó): soltó = terminó el gesto, y es un paso de Deshacer.
   conCero: al tocar el número vuelve a 0 */
function numero(c, leer, alMover, conCero) {
  const caja = crear('div', 'est-control'), id = `est-${++cuenta}`, nombre = crear('label', '', c.nombre), valor = crear(conCero ? 'button' : 'output', 'est-valor'), fila = crear('div', 'est-fila'), barra = crear('input', 'scrubber');
  nombre.htmlFor = id;
  Object.assign(barra, { id, type: 'range', min: c.min, max: c.max, step: c.paso });
  const mover = d => { const v = Math.min(c.max, Math.max(c.min, Number((leer() + d * c.paso).toFixed(4)))); if (v !== leer()) alMover(v, true); };
  const [menos, mas] = [[-1, '−', 'menos'], [1, '+', 'más']].map(([d, signo, dicho]) => { const b = boton('est-paso', signo, () => mover(d)); b.setAttribute('aria-label', `${c.nombre}: un poco ${dicho}`); return b; });
  barra.addEventListener('input', () => alMover(Number(barra.value), false));
  barra.addEventListener('change', () => alMover(Number(barra.value), true));
  if (conCero) { valor.type = 'button'; valor.title = 'Volver a 0'; valor.addEventListener('click', () => { if (leer()) alMover(0, true); }); }
  fila.append(menos, barra, mas);
  caja.append(nombre, valor, fila);
  if (c.puntas) { const p = crear('div', 'est-puntas'); p.setAttribute('aria-hidden', 'true'); p.append(crear('span', '', c.puntas[0]), crear('span', '', c.puntas[1])); caja.append(p); }
  const poner = () => { const v = leer(); if (Number(barra.value) !== v) barra.value = v; valor.textContent = escrito(c, v); barra.setAttribute('aria-valuetext', escrito(c, v)); caja.classList.toggle('movido', conCero && v !== 0); };
  return { caja, poner };
}
function opciones(c, leer, alMover) {
  const caja = crear('div', 'est-control'), id = `est-${++cuenta}`, nombre = crear('label', '', c.nombre), lista = crear('select', 'est-lista');
  nombre.htmlFor = lista.id = id;
  lista.replaceChildren(...c.opciones.map(([v, n]) => new Option(n, v)));
  lista.addEventListener('change', () => alMover(lista.value, true));
  caja.append(nombre, lista);
  return { caja, poner: () => { lista.value = leer(); } };
}
// Varias a la vez. Nunca ninguna: la última que queda no se puede apagar
function varias(c, leer, alMover) {
  const caja = crear('div', 'est-control'), tira = crear('div', 'est-varias');
  tira.setAttribute('role', 'group'); tira.setAttribute('aria-label', c.nombre);
  c.opciones.forEach(([v, n]) => { const b = boton('chip', n, () => { const van = leer().includes(v) ? leer().filter(x => x !== v) : [...leer(), v]; if (van.length) alMover(van, true); }); b.dataset.val = v; tira.append(b); });
  caja.append(crear('span', 'est-nombre', c.nombre), tira);
  return { caja, poner: () => [...tira.children].forEach(b => b.setAttribute('aria-pressed', String(leer().includes(b.dataset.val)))) };
}
export function control(campo, leer, alMover, conCero = false) {
  const hecho = (campo.tipo === 'opciones' ? opciones : campo.tipo === 'varias' ? varias : numero)(campo, leer, alMover, conCero);
  if (campo.ayuda) hecho.caja.append(crear('p', 'ayuda', campo.ayuda));
  hecho.poner();
  return hecho;
}
export function texto(nombre, valor, tope, alEscribir, largo = false) {
  const caja = crear('div', 'est-control'), id = `est-${++cuenta}`, l = crear('label', '', nombre), e = crear(largo ? 'textarea' : 'input', 'est-texto');
  l.htmlFor = e.id = id;
  e.maxLength = tope; e.value = valor; e.autocomplete = 'off';
  if (!largo) e.addEventListener('keydown', ev => { if (ev.key === 'Enter') e.blur(); });
  e.addEventListener('change', () => alEscribir(e.value));
  caja.append(l, e);
  return { caja, campo: e, poner: v => { if (document.activeElement !== e) e.value = v; } };
}
// Un grupo que se abre. abiertos recuerda cuáles, para que no se cierren al volver a dibujar
export function grupo(id, titulo, controles, abiertos) {
  const d = crear('details', 'est-grupo'), s = crear('summary', '', titulo), punto = crear('i', 'est-punto');
  s.append(punto);
  d.open = abiertos.has(id);
  d.addEventListener('toggle', () => (d.open ? abiertos.add(id) : abiertos.delete(id)));
  d.append(s, ...controles.map(c => c.caja));
  return { caja: d, marcar: si => { punto.classList.toggle('puesto', si); punto.title = si ? 'Aquí hay algo corregido' : ''; } };
}
// Una fila de botones donde manda uno
export function segmentos(nombre, opciones, valor, alElegir) {
  const caja = crear('div', 'est-control'), fila = crear('div', 'segmentos');
  fila.setAttribute('role', 'group'); fila.setAttribute('aria-label', nombre);
  opciones.forEach(([v, n]) => { const b = boton('', n, () => alElegir(v)); b.setAttribute('aria-pressed', String(v === valor)); fila.append(b); });
  caja.append(crear('span', 'est-nombre', nombre), fila);
  return { caja };
}
