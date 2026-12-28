// Trucos > Variar: qué es, dónde va cada pie, Frontside o Backside, Regular o Goofy y en qué obstáculos se puede
import { crearBoton } from '../../../comun/interfaz/iconos.js';
import { state } from '../../../comun/estado/estado.js';
import { CARAS, CUAL_ERES, POSTURAS, TEXTOS } from '../datos/textos.js';
import { sePuedeEn, tieneCaras } from '../estado/lista.js';
import { trucoActivo } from '../motor/dibujar.js';
import { dibujoCara, dibujoPies } from './dibujo-pies.js';
import { cambiarPostura, mostrarTruco } from './index.js';
import { momentosDePies } from './pies-en-palabras.js';

const $ = id => document.getElementById(id);
const LUGARES = { ledge: 'Cajón', rail: 'Baranda', down_ledge: 'Cajón en bajada', down_rail: 'Baranda en bajada', kink_ledge: 'Cajón con quiebre', kink_rail: 'Baranda con quiebre' };
const grupos = {};
const crear = (tipo, texto, clase = '') => { const e = document.createElement(tipo); e.textContent = texto; e.className = clase; return e; };

// Un grupo de botones con su línea de explicación. opciones: [valor, nombre, en pocas palabras, dibujo]
function crearGrupo(id, titulo, opciones, alElegir, dosPorFila = false) {
  const caja = crear('div', '', 'opcion'), h = crear('h3', titulo), fila = crear('div', '', dosPorFila ? 'segmentos de-dos' : 'segmentos'), ayuda = crear('p', '', 'ayuda');
  caja.id = `variar-${id}`;
  h.id = `titulo-${id}`;
  fila.setAttribute('role', 'group');
  fila.setAttribute('aria-labelledby', h.id);
  fila.append(...opciones.map(([val, nombre, corto, dibujo]) => {
    const b = crearBoton('', nombre, dibujo);
    if (corto) b.append(' ', crear('small', corto)); // el espacio es para los lectores de pantalla
    b.dataset.val = val;
    b.addEventListener('click', () => alElegir(val));
    return b;
  }));
  caja.append(h, fila, ayuda);
  return (grupos[id] = { caja, fila, ayuda });
}
function marcar(id, val, texto = '') {
  const { fila, ayuda } = grupos[id];
  [...fila.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === String(val))));
  ayuda.textContent = texto;
}
// Un dibujo y dos líneas por cada momento: en el piso, antes de saltar; en un obstáculo, también arriba
function crearMomento(momento) {
  const caja = crear('div', '', 'momento'), dibujo = crear('div', ''), lista = crear('ul', ''), [adelante, atras] = state.pie === 1 ? ['izquierdo', 'derecho'] : ['derecho', 'izquierdo'];
  dibujo.innerHTML = dibujoPies(momento, state);
  lista.append(...[['delante', `Pie ${adelante}, adelante: `], ['atras', `Pie ${atras}, atrás: `]].map(([cual, quien]) => {
    const li = crear('li', '', cual);
    li.append(crear('b', quien), momento[cual].charAt(0).toLowerCase() + momento[cual].slice(1));
    return li;
  }));
  caja.append(crear('h4', momento.titulo), dibujo, lista, crear('p', momento.nota));
  return caja;
}
/* Siempre a la vista, en chico, el dibujo que más explica: en un obstáculo, arriba; en el piso, antes de saltar. Al pedir la
   explicación lo reemplazan los dibujos grandes con sus frases. */
function pintarAMano(momento) {
  const textos = crear('div', ''), dibujo = crear('div', '');
  textos.append(crear('h3', 'Dónde va cada pie'), crear('p', momento.titulo));
  dibujo.innerHTML = dibujoPies(momento, state);
  $('pies-a-mano').replaceChildren(textos, dibujo);
}
function explicar(ver) {
  $('hud-details-body').classList.toggle('hidden', !ver);
  $('pies-a-mano').classList.toggle('hidden', ver);
  $('btn-toggle-hud-info').setAttribute('aria-expanded', String(ver));
  $('btn-toggle-hud-info').querySelector('span').textContent = ver ? 'Ocultar explicación' : 'Ver explicación de los pies';
}
export function pintarVariar() {
  const truco = trucoActivo(), conCaras = tieneCaras(truco), momentos = momentosDePies(truco, state.obstacle);
  $('trick-note').textContent = TEXTOS[truco.id]?.nota || truco.nota || '';
  pintarAMano(momentos.at(-1));
  $('nota-tecnica').replaceChildren(...momentos.map(crearMomento), crear('p', `Visto desde arriba.${conCaras ? ' Lo naranjo es el borde del obstáculo.' : momentos[0].apoyo ? ' Lo naranjo es el eje que sigue rodando.' : ''}`, 'ayuda'));
  grupos.cara.caja.classList.toggle('hidden', !conCaras);
  grupos.lugar.fila.classList.toggle('hidden', !conCaras);
  marcar('cara', state.cara, CARAS[state.cara][2]);
  marcar('postura', state.pie, CUAL_ERES);
  marcar('lugar', state.obstacle, conCaras ? '' : 'En el piso, en cualquiera de los tres parques.');
  [...grupos.lugar.fila.children].forEach(b => b.classList.toggle('hidden', !sePuedeEn(truco, b.dataset.val))); // nunca un botón muerto
}
export function conectarVariar() {
  // Los dibujos no caben en un párrafo: la nota pasa a ser una caja, con el mismo id
  const nota = crear('div', '');
  nota.id = 'nota-tecnica';
  $('nota-tecnica').replaceWith(nota);
  $('lugar-variaciones').replaceChildren(...[
    crearGrupo('cara', 'Cómo llegas al obstáculo', Object.entries(CARAS).map(([val, [n, corto]]) => [val, n, corto, dibujoCara(val)]), cara => mostrarTruco(state.activeTrickId, { cara })),
    crearGrupo('postura', 'Qué pie va adelante', ['1', '-1'].map(val => [val, ...POSTURAS[val]]), val => cambiarPostura(Number(val))),
    crearGrupo('lugar', 'Dónde se puede', Object.entries(LUGARES), spot => mostrarTruco(state.activeTrickId, { spot }), true)
  ].map(g => g.caja));
  const aMano = crear('div', ''), boton = $('btn-toggle-hud-info'), cambiar = () => explicar(boton.getAttribute('aria-expanded') !== 'true');
  aMano.id = 'pies-a-mano';
  boton.before(aMano);
  [boton, aMano].forEach(e => e.addEventListener('click', cambiar));
  explicar(false);
}
