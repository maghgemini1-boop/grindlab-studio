// Lo que se ve del modo SKATE: la hoja para prepararlo y el marcador para jugarlo. Se crea aquí, así con el interruptor apagado no hay nada en la página
import { PARQUES } from '../parque/parques.js';
import { caraDe } from './avatares.js';

const $ = id => document.getElementById(id);
export function crear(tipo, props = {}, ...hijos) {
  const { datos, ...resto } = props, e = Object.assign(document.createElement(tipo), resto);
  if (datos) Object.assign(e.dataset, datos);
  e.append(...hijos);
  return e;
}
const icono = cual => { const i = crear('span'); i.innerHTML = `<svg class="icono" aria-hidden="true"><use href="#i-${cual}" /></svg>`; return i.firstChild; };
const boton = (id, texto, className) => crear('button', { type: 'button', id, className, textContent: texto });
const grupo = (id, titulo, className, ayuda) => {
  const g = crear('div', { id, className });
  g.setAttribute('role', 'group'); g.setAttribute('aria-label', titulo);
  return crear('div', { className: 'opcion' }, crear('h3', { textContent: titulo }), g, ...(ayuda ? [crear('p', { className: 'ayuda', textContent: ayuda })] : []));
};

export function crearPantalla(palabras) {
  $('fila-sorpresa').prepend(boton('btn-duelo', ''));
  $('btn-duelo').title = 'Desafía a otro rider: la app elige el truco, y el que cae gana una letra';

  const nombre = i => { const c = crear('input', { id: `duelo-nombre-${i}`, type: 'text', maxLength: 14, placeholder: `Rider ${i + 1}`, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' }); c.setAttribute('aria-label', `Nombre del rider ${i + 1}`); return crear('div', { className: 'duelo-quien' }, crear('button', { type: 'button', className: 'duelo-cara', datos: { rider: i } }), crear('label', { className: 'buscador' }, c)); };
  const ultima = boton('duelo-ultima', '', 'fila-interruptor'), punto = crear('span', { className: 'interruptor' });
  ultima.setAttribute('role', 'switch'); punto.setAttribute('aria-hidden', 'true');
  ultima.append(crear('span', { textContent: 'Última oportunidad' }), punto);
  const seguir = crear('div', { id: 'duelo-seguir', hidden: true }, crear('p'), boton('duelo-continuar', 'Seguir esa partida', 'boton-papel'));
  $('side-panel-scroll').append(crear('div', { id: 'panel-duelo-content', className: 'hidden' },
    seguir,
    crear('p', { className: 'ayuda', textContent: 'Para jugar de a dos, patinando de verdad. La app elige el truco, cada uno tiene un intento, y el que cae gana una letra. Pierde el primero que completa la palabra.' }),
    ...(palabras.length > 1 ? [grupo('duelo-palabra', 'Palabra', 'segmentos')] : []),
    crear('div', { className: 'opcion' }, crear('h3', { textContent: 'Riders' }), crear('div', { id: 'duelo-nombres' }, nombre(0), nombre(1)),
      crear('p', { id: 'duelo-de-quien' }), crear('div', { id: 'duelo-avatares', className: 'tira fichas' })),
    grupo('duelo-parque', 'Parque', 'duelo-fichas'), grupo('duelo-spot', 'Spot', 'duelo-fichas'),
    grupo('duelo-niveles', 'Dificultad', 'duelo-fichas'), grupo('duelo-familias', 'Familias', 'duelo-fichas'),
    grupo('duelo-extras', 'Más difícil', 'duelo-fichas', 'A veces el truco sale con uno de estos.'),
    ultima,
    crear('div', { id: 'duelo-partir' }, crear('p', { id: 'duelo-cuantos' }), boton('duelo-empezar', 'Empezar', 'boton-spray'))
  ));
  $('duelo-cuantos').setAttribute('aria-live', 'polite');
  $('duelo-avatares').setAttribute('role', 'group'); $('duelo-avatares').setAttribute('aria-labelledby', 'duelo-de-quien');

  const rider = i => crear('div', { className: 'duelo-rider', id: `duelo-rider-${i}` }, crear('div', { className: 'duelo-nombre' }, crear('span', { className: 'duelo-mini' }), crear('b')), crear('div', { className: 'duelo-letras' }));
  const mas = (id, texto, cual) => { const b = boton(id, '', ''); b.append(icono(cual), crear('span', { textContent: texto })); return b; };
  const juego = crear('section', { id: 'duelo', hidden: true },
    crear('div', { id: 'duelo-arriba' }, crear('div', { id: 'duelo-riders' }, rider(0), rider(1)), crear('div', { id: 'duelo-truco' }, crear('b'), crear('small'))),
    crear('div', { id: 'duelo-abajo' }, crear('p', { id: 'duelo-aviso' }, crear('span'), crear('b')),
      crear('div', { id: 'duelo-marcar' }, boton('duelo-hizo', 'La hizo', ''), boton('duelo-cayo', 'Cayó', '')),
      crear('div', { id: 'duelo-final', hidden: true }, boton('duelo-revancha', 'Revancha', ''), boton('duelo-cambiar', 'Cambiar reglas', '')),
      crear('div', { id: 'duelo-mas' }, mas('duelo-deshacer', 'Deshacer', 'deshacer'), mas('duelo-otro', 'Otro truco', 'dado'), mas('duelo-salir', 'Salir', 'cerrar'))));
  juego.setAttribute('aria-label', 'Partida');
  document.body.append(juego);
  $('duelo-aviso').setAttribute('aria-live', 'polite');
  $('duelo-truco').setAttribute('aria-live', 'polite');
}

/* Una fila de fichas. elegidas: las encendidas. Se repinta solo si cambian las opciones: así el foco del teclado no se pierde */
export function pintarFichas(id, opciones, elegidas) {
  const g = $(id), clase = g.classList.contains('segmentos') ? '' : 'chip';
  if (g.dataset.son !== opciones.join()) {
    g.replaceChildren(...opciones.map(([val, texto]) => crear('button', { type: 'button', className: clase, textContent: texto, datos: { val } })));
    g.dataset.son = opciones.join();
  }
  [...g.children].forEach(b => b.setAttribute('aria-pressed', String(elegidas.includes(b.dataset.val))));
}
export const parques = () => Object.entries(PARQUES).map(([id, p]) => [id, p.nombre]);

// S.K.A.T.E: entre letra y letra va un punto de neón, siempre prendido
const conPuntos = palabra => [...palabra].flatMap((l, i) => [...(i ? [crear('u')] : []), crear('i', { textContent: l })]);
export function pintarBoton(palabra) {
  $('btn-duelo').replaceChildren(...conPuntos(palabra));
  $('btn-duelo').setAttribute('aria-label', palabra);
}
// Pone la cara solo si cambió: dibujarla de nuevo parpadea
function pintarCara(donde, quien) {
  const son = JSON.stringify([quien.id, quien.avatar]);
  if (donde.dataset.son === son) return;
  donde.dataset.son = son;
  donde.replaceChildren(caraDe(quien));
}
/* Los avatares de la hoja. todos: los que se pueden elegir. suyos: el de cada rider. cual: a quién se le está eligiendo. nombres: como se escribieron */
export function pintarAvatares(todos, suyos, cual, nombres) {
  document.querySelectorAll('.duelo-cara').forEach((b, i) => {
    pintarCara(b, suyos[i]);
    b.setAttribute('aria-pressed', String(i === cual));
    b.setAttribute('aria-label', `Elegir el avatar de ${nombres[i]}. Ahora: ${suyos[i].nombre}`);
  });
  $('duelo-de-quien').textContent = `Avatar de ${nombres[cual]}`;
  const tira = $('duelo-avatares'), son = JSON.stringify(todos);
  if (tira.dataset.son !== son) {
    tira.dataset.son = son;
    tira.replaceChildren(...todos.map(a => crear('button', { type: 'button', className: 'ficha', datos: { val: a.id } }, caraDe(a), crear('span', { textContent: a.nombre }))));
  }
  [...tira.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === suyos[cual].id)));
}
// Quién está haciendo el truco en la pantalla
export const marcarEnPantalla = i => [0, 1].forEach(k => $(`duelo-rider-${k}`).classList.toggle('en-pantalla', k === i));

function pintarLetras(caja, palabra, cuantas) {
  if (caja.dataset.palabra !== palabra) { caja.dataset.palabra = palabra; caja.replaceChildren(...conPuntos(palabra)); caja.setAttribute('role', 'img'); }
  caja.querySelectorAll('i').forEach((l, i) => l.classList.toggle('prendida', i < cuantas));
  caja.setAttribute('aria-label', cuantas ? `${cuantas} de ${palabra.length} letras: ${palabra.slice(0, cuantas)}` : 'Sin letras');
}
// toca: 0, 1 o null si ya terminó. dice: [qué pasó, a quién le toca]
// cae: quién se está cayendo, o null. Hasta que termina no se anuncia al ganador
export function pintarJuego({ partida, avatares, cae, truco, toca, dice, lugar, puedeDeshacer }) {
  const fin = partida.pierde !== null && cae === null, deQuien = fin ? 1 - partida.pierde : cae ?? toca;
  [0, 1].forEach(i => {
    const r = $(`duelo-rider-${i}`);
    pintarCara(r.querySelector('.duelo-mini'), avatares[i]);
    r.querySelector('b').textContent = partida.nombres[i];
    r.classList.toggle('toca', toca === i);
    r.classList.toggle('gana', fin && partida.pierde === 1 - i);
    pintarLetras(r.lastChild, partida.palabra, partida.letras[i]);
  });
  const [nombre, detalle] = $('duelo-truco').children;
  if (nombre.textContent !== truco.nombre) nombre.textContent = truco.nombre;
  nombre.dataset.largo = truco.nombre.length > 30 ? '2' : truco.nombre.length > 17 ? '1' : '0';
  detalle.textContent = [truco.nivel, lugar].filter(Boolean).join(' · ');
  const [paso, turno] = $('duelo-aviso').children;
  paso.textContent = dice[0]; turno.textContent = dice[1];
  $('duelo-aviso').dataset.rider = deQuien;
  $('duelo').classList.toggle('cayendo', cae !== null);
  $('duelo').classList.toggle('termino', fin);
  $('duelo').classList.toggle('ultima', partida.salva !== null);
  $('duelo-marcar').hidden = fin; $('duelo-final').hidden = !fin; $('duelo-otro').hidden = fin;
  $('duelo-deshacer').disabled = !puedeDeshacer;
}
