/* Vestidor: la hoja Patinador. Abre solo con el elenco; al pedir "Cambiar a mi gusto" pasa a las pestañas, con una sola
   característica a la vez. "Elenco", en la cabecera, vuelve al principio.
   Aquí se decide qué se muestra; dónde se para el personaje y desde dónde se lo mira lo pone el deporte (ver `vestidor`).
   La pestaña de equipo son los patines, que van dentro del personaje, salvo que el deporte ponga la suya en
   `deporte.equipo`: esa guarda lo suyo aparte y aquí nunca toca al personaje. */
import { deporte } from '../base/deporte.js';
import { BAKED_CONFIG, IS_READ_ONLY } from '../base/arranque.js';
import { hayNovedad } from '../base/novedades.js';
import {
  AVATAR_OPTIONS, COLORES_PRENDA, DEFAULT_AVATAR, DEFAULT_SKATE_COLORS, normalizeAvatarConfig, normalizeHexColor, SKATE_COLOR_PARTS,
  SKATE_SWATCH_LABELS, TONOS_PRENDA, TONOS_UNAS, VESTIDOR
} from '../avatar/opciones.js';
import { ELENCO, personajeAlAzar } from '../avatar/elenco.js';
import { mismoAvatar } from '../avatar/guardados.js';
import { showToast } from './avisos.js';
import { conectarMedidas, pintarMedidas, soltarMedida } from './medidas-avatar.js';
import { abrirFormulario, conectarMisAvatares, fichasGuardadas, pintarAvatares } from './mis-avatares.js';
import { crearBoton, mostrarEnTira } from './iconos.js';
import { miniatura } from './miniaturas.js';
import { hayAvatarGuardado, saveAvatarConfig, state } from '../estado/estado.js';
import { applyAvatarThemeMaterials, rebuildAvatar } from '../avatar/armado.js';
import { talla } from '../avatar/esqueleto.js';

// Lo reemplaza el deporte: recibe la pestaña abierta, o 'manos' (null = cuerpo entero) y si la persona acaba de cambiarla
export const vestidor = { enfocar() {} };

const LISTAS = {
  figura: [], // no se elige de una lista
  nails: [['auto', 'Natural'], ...Object.entries(TONOS_UNAS)],
  ...Object.fromEntries(AVATAR_OPTIONS.map(o => [o.prop, Object.entries(o.options || o.colors).map(([v, n]) => [v, Array.isArray(n) ? n[0] : n])])),
  ...Object.fromEntries(SKATE_COLOR_PARTS.map(p => [p.prop, p.presets.map(hex => [hex, SKATE_SWATCH_LABELS[hex] || hex])]))
};
const esPatin = prop => prop in DEFAULT_SKATE_COLORS;
let equipo = null; // el del deporte; se lee al conectar
const enEquipo = () => Boolean(equipo) && pestana === 'patines';
const CON_COLORES = hayNovedad('coloresAvatar');
const partesDe = tab => (equipo && tab === 'patines' ? equipo.partes : VESTIDOR[tab].filter(([p]) => p !== 'nails' || CON_COLORES));
// El color propio de la prenda que se está mirando (colorOuter para outerTop…), si la prenda puesta se puede pintar
const PINTA = Object.fromEntries(Object.entries(COLORES_PRENDA).map(([color, { de }]) => [de, color]));
const colorDePrenda = prop => {
  const color = CON_COLORES && !enEquipo() ? PINTA[prop] : null;
  return color && !COLORES_PRENDA[color].menos.includes(state.avatar[prop]) ? color : null;
};
const SIN_PINTAR = Object.fromEntries(Object.keys(COLORES_PRENDA).map(p => [p, 'auto']));
const listaDe = prop => (enEquipo() ? equipo.opciones(prop).map(o => [o.val, o.nombre, o.color]) : LISTAS[prop]);
const valorDe = prop => (enEquipo() ? equipo.leer(prop) : state.avatar[prop]);
// Otro color, fuera de los de la lista: solo donde lo que se elige es un color
const aceptaColorLibre = prop => (enEquipo() ? listaDe(prop).every(([val]) => /^#[0-9a-f]{6}$/i.test(val)) : esPatin(prop) || prop === 'nails' || Boolean(colorDePrenda(prop)));
// Qué se pinta con "Otro color", y de qué color está ahora
const propLibre = () => colorDePrenda(parte[pestana]) || parte[pestana];
const colorPuesto = prop => normalizeHexColor(state.avatar[prop], DEFAULT_SKATE_COLORS[prop] || '#808080');

/* --- Lo que tapa lo que estás eligiendo se esconde solo en la vista previa; tu personaje no cambia
   hasta que toques "Quitar". Cada una: [qué se esconde, con qué valor, nombre, cuándo tapa] */
const conCapucha = av => av.hoodUp && ['parka', 'hoodie'].includes(av.outerTop);
const COSAS = {
  mask: ['none', 'el cubrebocas', av => av.mask !== 'none'],
  glasses: ['none', 'los lentes', av => av.glasses !== 'none'],
  headwear: ['none', 'lo de la cabeza', av => !['none', 'headphones'].includes(av.headwear)],
  hoodUp: [false, 'la capucha', conCapucha],
  outerTop: ['none', 'la chaqueta', av => av.outerTop !== 'none'],
  gloves: ['none', 'los guantes', av => av.gloves === 'full']
};
const TAPAN = {
  mouth: ['mask'], lips: ['mask'], facialHair: ['mask'], faceDetail: ['mask', 'glasses'], jewelry: ['mask', 'hoodUp'],
  eyeShape: ['glasses'], eyes: ['glasses'], eyeType: ['glasses'], brows: ['glasses', 'hoodUp'],
  hair: ['hoodUp', 'headwear'], hairColor: ['hoodUp', 'headwear'], headwear: ['hoodUp'],
  innerTop: ['outerTop'], implant: ['mask', 'glasses', 'hoodUp'], circuit: ['mask'], implantColor: ['mask'], skin: ['mask'], nails: ['gloves']
};

let pestana = 'cuerpo', enElenco = true, abierto = false, armadoCon = '';
const parte = Object.fromEntries(Object.entries(VESTIDOR).map(([t, l]) => [t, l[0][0]]));
const tomaDe = () => (pestana === 'cuerpo' && parte.cuerpo === 'nails' ? 'manos' : pestana); // las uñas se eligen mirando la mano
let historial = [];

const tapando = () => (abierto && !enElenco ? (TAPAN[parte[pestana]] || []).filter(k => COSAS[k][2](state.avatar)) : []);
function vistaPrevia() {
  const ocultas = tapando();
  return ocultas.length ? { ...state.avatar, ...Object.fromEntries(ocultas.map(k => [k, COSAS[k][0]])) } : state.avatar;
}
// Ejecuta fn como si el personaje fuera el de la vista previa
export function conVistaPrevia(fn) {
  const real = state.avatar;
  state.avatar = vistaPrevia();
  try { return fn(); } finally { state.avatar = real; }
}
function rearmar() {
  const clave = JSON.stringify(vistaPrevia());
  if (clave === armadoCon) return;
  const { pierna, tronco, cabeza } = talla;
  conVistaPrevia(rebuildAvatar);
  armadoCon = clave;
  deporte.dibujar(state.progress);
  // Si cambió de estatura con la cámara de cerca, la cámara lo sigue
  if (abierto && (pierna !== talla.pierna || tronco !== talla.tronco || cabeza !== talla.cabeza)) vestidor.enfocar(enElenco ? null : tomaDe());
}

/* Con cuál parte la página pública: el que dejaste la última vez; si es tu primera visita, el primero del elenco. */
function personajeInicial() {
  if (!IS_READ_ONLY || hayAvatarGuardado) return;
  state.avatar = { ...ELENCO[0].avatar };
}

function cambiar(cambios) {
  soltarMedida();
  recordar();
  state.avatar = normalizeAvatarConfig({ ...state.avatar, ...cambios });
  aplicar();
}
// Un cambio en el equipo del deporte: se puede deshacer, y el personaje guardado queda igual
function cambiarEquipo(hacer) {
  soltarMedida();
  recordar();
  hacer();
  syncAvatarUI();
}
function recordar() {
  historial.push({ avatar: { ...state.avatar }, equipo: equipo && equipo.copiar() });
  if (historial.length > 60) historial.shift();
}
function deshacer() {
  soltarMedida();
  if (!historial.length) return;
  const antes = historial.pop();
  if (equipo) equipo.volver(antes.equipo);
  if (equipo && mismoAvatar(antes.avatar, state.avatar)) syncAvatarUI(); // solo cambió el equipo
  else { state.avatar = antes.avatar; aplicar(); }
  if (!enElenco) pintarCarrusel();
}
function aplicar() {
  saveAvatarConfig();
  rearmar();
  syncAvatarUI();
}
export function usarAvatar(avatar) {
  soltarMedida();
  if (abierto) recordar();
  state.avatar = avatar;
  aplicar();
}

// --- El elenco: los que guardaste, los diez listos y el publicado
let filaHecha = '';
function pintarElenco() {
  const fila = document.getElementById('lista-elenco'), donde = fila.scrollLeft, guardados = fichasGuardadas();
  const publicado = IS_READ_ONLY && BAKED_CONFIG.avatar ? [{ nombre: 'Original', avatar: normalizeAvatarConfig(BAKED_CONFIG.avatar) }] : [];
  const listos = [...ELENCO, ...publicado].map(e => ({ ...e, usar: () => usarAvatar({ ...e.avatar }) }));
  const todos = [...guardados, ...listos], clave = JSON.stringify(guardados);
  const marcar = () => fila.querySelectorAll('.ficha').forEach((b, i) => b.setAttribute('aria-pressed', String(mismoAvatar(todos[i].avatar, state.avatar))));
  if (clave === filaHecha) { marcar(); return; } // no se rehace: así el foco del teclado no se pierde
  filaHecha = clave;
  fila.replaceChildren(...todos.map(e => {
    const b = crearBoton('ficha'), i = ELENCO.findIndex(x => x.id === e.id), nombre = document.createElement('span');
    nombre.textContent = e.nombre; // puede ser un nombre escrito por la persona
    b.append(miniatura(i >= 0 ? 'elenco' : 'elenco-propio', '', i, ELENCO.length, e.avatar), nombre);
    b.addEventListener('click', e.usar);
    return b;
  }));
  marcar();
  fila.scrollLeft = donde;
}
// Cambia entre el elenco y las partes; el botón "Elenco" ocupa el lugar del título
function verElenco(ver) {
  soltarMedida();
  enElenco = ver;
  const $ = id => document.getElementById(id);
  $('vista-elenco').classList.toggle('hidden', !ver);
  $('vista-partes').classList.toggle('hidden', ver);
  $('btn-volver-elenco').classList.toggle('hidden', ver);
  $('sheet-title').classList.toggle('sr-only', !ver);
  $('side-panel-scroll').scrollTop = 0;
}
function irAlElenco() {
  if (enElenco) return;
  verElenco(true);
  rearmar();
  vestidor.enfocar(null);
}

// --- Pestañas, características y carrusel
function pintarPartes() {
  document.querySelectorAll('.avatar-tab-btn').forEach(b => {
    const activa = b.dataset.avatarTab === pestana;
    b.setAttribute('aria-selected', String(activa));
    b.tabIndex = activa ? 0 : -1;
    if (activa) mostrarEnTira(b.parentElement, b);
  });
  const caja = document.getElementById('avatar-partes');
  document.getElementById('avatar-caracteristica').setAttribute('aria-labelledby', `avatar-tab-${pestana}`);
  caja.scrollLeft = 0;
  caja.replaceChildren(...partesDe(pestana).map(([prop, nombre]) => {
    const b = crearBoton('parte', nombre);
    b.dataset.parte = prop;
    b.addEventListener('click', () => { soltarMedida(); parte[pestana] = prop; pintarCarrusel(); rearmar(); vestidor.enfocar(tomaDe()); });
    return b;
  }));
  pintarCarrusel();
}
function pintarCarrusel() {
  const prop = parte[pestana], caja = document.getElementById('avatar-carrusel'), lista = listaDe(prop), suyo = enEquipo();
  document.querySelectorAll('#avatar-partes .parte').forEach(b => {
    const activa = b.dataset.parte === prop;
    b.setAttribute('aria-pressed', String(activa));
    if (activa) mostrarEnTira(b.parentElement, b);
  });
  caja.setAttribute('aria-label', partesDe(pestana).find(([p]) => p === prop)[1]);
  document.getElementById('avatar-medidas').classList.toggle('hidden', prop !== 'figura');
  caja.classList.toggle('hidden', prop === 'figura');
  caja.scrollLeft = 0;
  // "No llevar nada" va primero, para quitárselo sin buscar; cada una conserva su lugar en la tira de miniaturas
  const orden = lista.map(([val, nombre, color], i) => [val, nombre, i, color]).sort((a, b) => (b[0] === 'none') - (a[0] === 'none'));
  caja.replaceChildren(...orden.map(([val, nombre, i, color]) => {
    const b = crearBoton('ficha');
    b.dataset.avatarProp = prop;
    b.dataset.avatarVal = val;
    const t = document.createElement('span');
    t.textContent = nombre;
    b.append(suyo ? muestra(color) : prop === 'nails' && val !== 'auto' ? muestra(val) : miniatura(prop, val, i, lista.length, state.avatar), t);
    b.addEventListener('click', () => {
      if (valorDe(prop) === val) return;
      if (suyo) cambiarEquipo(() => equipo.poner(prop, val));
      else cambiar({ [prop]: val, ...(prop === 'outfitTheme' ? SIN_PINTAR : {}) }); // elegir una paleta la pone en toda la ropa
    });
    return b;
  }));
  marcarElegida();
  if (lista.length) mostrarEnTira(caja, caja.querySelector('[aria-pressed="true"]'));
}
// Bajo la prenda, su color: el de la paleta o uno propio
function pintarColores() {
  const caja = document.getElementById('avatar-colores'), prop = colorDePrenda(parte[pestana]);
  caja.classList.toggle('hidden', !prop);
  if (!prop) { caja.dataset.prop = ''; return; }
  if (caja.dataset.prop !== prop) {
    caja.dataset.prop = prop;
    caja.scrollLeft = 0;
    caja.setAttribute('aria-label', `Color: ${COLORES_PRENDA[prop].nombre}`);
    caja.replaceChildren(...[['auto', 'Paleta'], ...Object.entries(TONOS_PRENDA)].map(([val, nombre]) => {
      const b = crearBoton('tono', val === 'auto' ? nombre : '');
      b.dataset.tono = val;
      if (val !== 'auto') { b.setAttribute('aria-label', nombre); b.title = nombre; b.style.setProperty('--tono', val); }
      b.addEventListener('click', () => { if (state.avatar[prop] === val) return; cambiar({ [prop]: val }); pintarCarrusel(); }); // las miniaturas toman el color
      return b;
    }));
  }
  caja.querySelectorAll('.tono').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tono === state.avatar[prop])));
}
// Un color plano, para las fichas del equipo del deporte
function muestra(color) {
  const cuadro = document.createElement('span');
  cuadro.className = 'mini';
  cuadro.style.background = color;
  return cuadro;
}
function marcarElegida() {
  const av = state.avatar, prop = parte[pestana];
  document.querySelectorAll('#avatar-carrusel .ficha').forEach(b => b.setAttribute('aria-pressed', String(String(valorDe(prop)).toLowerCase() === b.dataset.avatarVal.toLowerCase())));
  // Lo que se escondió para que veas
  const ocultas = tapando(), aviso = document.getElementById('avatar-tapado');
  aviso.classList.toggle('hidden', !ocultas.length);
  if (ocultas.length) aviso.firstElementChild.textContent = `Escondimos ${ocultas.map(k => COSAS[k][1]).join(' y ').replace(/ y (?=.* y )/g, ', ')} para que veas bien.`;
  // Extras de cada característica
  const capucha = document.getElementById('btn-avatar-hood'), conCapa = prop === 'outerTop' && ['parka', 'hoodie'].includes(av.outerTop);
  capucha.classList.toggle('hidden', !conCapa);
  capucha.setAttribute('aria-pressed', String(av.hoodUp));
  capucha.textContent = av.hoodUp ? 'Bajar la capucha' : 'Subir la capucha';
  const libre = document.getElementById('color-libre');
  pintarColores();
  libre.classList.toggle('hidden', !aceptaColorLibre(prop));
  if (aceptaColorLibre(prop)) libre.querySelector('input').value = enEquipo() ? valorDe(prop) : colorPuesto(propLibre());
  ['btn-skate-random', 'btn-skate-reset'].forEach(id => document.getElementById(id).classList.toggle('hidden', pestana !== 'patines'));
  // Muchas opciones y nada más que mostrar: dos filas, para verlas casi todas sin deslizar
  document.getElementById('avatar-carrusel').classList.toggle('dos-filas', listaDe(prop).length > 5 && !ocultas.length && !conCapa && !colorDePrenda(prop) && pestana !== 'patines');
}
function abrirPestana(tab, foco = false) {
  pestana = tab;
  verElenco(false);
  pintarPartes();
  rearmar();
  vestidor.enfocar(tomaDe());
  if (foco) document.getElementById(`avatar-tab-${tab}`).focus({ preventScroll: true });
}

// Lo llama el armazón al abrir y al cerrar la hoja
export function mostrarVestidor(ver) {
  abierto = ver;
  if (ver) {
    historial = [];
    armadoCon = JSON.stringify(state.avatar); // al abrir se ve tal cual lo que ya estaba armado
    verElenco(true);
    syncAvatarUI();
    const fila = document.getElementById('lista-elenco');
    mostrarEnTira(fila, fila.querySelector('[aria-pressed="true"]'));
    return;
  }
  abrirFormulario(false);
  verElenco(true);
  rearmar(); // vuelve lo que estaba escondido
}

// Pone la hoja al día. Si está cerrada no gasta: se dibuja al abrirla
export function syncAvatarUI() {
  if (!abierto) { armadoCon = ''; return; }
  pintarElenco();
  pintarAvatares();
  pintarMedidas();
  if (!enElenco) marcarElegida();
  document.getElementById('btn-avatar-deshacer').disabled = !historial.length;
}

export function conectarPanelAvatar() {
  equipo = deporte.equipo;
  if (equipo) {
    parte.patines = equipo.partes[0][0];
    document.getElementById('avatar-tab-patines').textContent = equipo.pestana;
  }
  personajeInicial();
  conectarMisAvatares(usarAvatar, syncAvatarUI);
  conectarMedidas({
    cambiar,
    alEmpezar: recordar,
    alTerminar() {
      if (mismoAvatar(historial[historial.length - 1].avatar, state.avatar)) historial.pop(); // volvió a donde estaba
      aplicar();
    }
  });
  const pestanas = [...document.querySelectorAll('.avatar-tab-btn')];
  pestanas.forEach((b, i) => {
    b.addEventListener('click', () => abrirPestana(b.dataset.avatarTab));
    b.addEventListener('keydown', e => {
      const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!paso) return;
      e.preventDefault(); e.stopPropagation();
      abrirPestana(pestanas[(i + paso + pestanas.length) % pestanas.length].dataset.avatarTab, true);
    });
  });
  document.getElementById('btn-avatar-deshacer').addEventListener('click', deshacer);
  document.getElementById('btn-avatar-random').addEventListener('click', () => usarAvatar(personajeAlAzar()));
  document.getElementById('btn-a-mi-gusto').addEventListener('click', e => abrirPestana(pestana, e.detail === 0));
  document.getElementById('btn-volver-elenco').addEventListener('click', e => { irAlElenco(); if (e.detail === 0) document.getElementById('btn-a-mi-gusto').focus({ preventScroll: true }); });
  document.querySelector('#avatar-tapado button').addEventListener('click', () => cambiar(Object.fromEntries(tapando().map(k => [k, COSAS[k][0]]))));
  document.getElementById('btn-avatar-hood').addEventListener('click', () => cambiar({ hoodUp: !state.avatar.hoodUp }));
  document.getElementById('btn-avatar-reset').addEventListener('click', () => cambiar({ ...DEFAULT_AVATAR, gender: state.avatar.gender }));

  // Color libre: arrastrar por la paleta cuenta como un solo cambio
  const libre = document.querySelector('#color-libre input');
  let eligiendo = false;
  const color = () => {
    if (!eligiendo) recordar();
    eligiendo = true;
    if (enEquipo()) { equipo.vista(parte[pestana], libre.value); return; }
    const prop = propLibre();
    state.avatar = { ...state.avatar, [prop]: normalizeHexColor(libre.value, state.avatar[prop]) };
    conVistaPrevia(prop === 'nails' ? rebuildAvatar : applyAvatarThemeMaterials);
  };
  libre.addEventListener('input', color);
  libre.addEventListener('change', () => {
    color();
    eligiendo = false;
    if (!enEquipo()) { aplicar(); return; }
    equipo.poner(parte[pestana], libre.value);
    syncAvatarUI();
  });

  document.getElementById('btn-skate-random').addEventListener('click', () => {
    if (equipo) cambiarEquipo(() => equipo.azar());
    else cambiar(Object.fromEntries(SKATE_COLOR_PARTS.map(p => [p.prop, p.presets[Math.floor(Math.random() * p.presets.length)]])));
    pintarCarrusel();
  });
  document.getElementById('btn-skate-reset').addEventListener('click', () => {
    if (equipo) cambiarEquipo(() => equipo.fabrica());
    else cambiar(DEFAULT_SKATE_COLORS);
    pintarCarrusel();
    showToast(equipo ? `${equipo.pestana} con los colores de fábrica` : 'Patines como venían');
  });
}
