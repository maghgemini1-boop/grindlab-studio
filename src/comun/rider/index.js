/* Mi rider (interruptor `rider`): el perfil de quien usa la página, y sus listas de trucos. Aquí va lo que se ve; lo que se guarda está
   en marcas.js, y los nombres, en textos/rider.txt. Lo propio de cada deporte llega en `deporte`:
     { id, filas(): [{ clave, nombre }] todos los trucos que se pueden marcar, actual(): el que está en pantalla o null,
       sumarHoja(id, titulo, panel), verLista(lista): abre Trucos con esa lista puesta, alMarcar(): cambió una marca,
       verTruco(clave): lo pone en pantalla, desde el comienzo } */
import { deporte as enganches } from '../base/deporte.js';
import { triggerDownload } from '../base/descargar.js';
import { normalizeAvatarConfig } from '../avatar/opciones.js';
import { state } from '../estado/estado.js';
import { showToast } from '../interfaz/avisos.js';
import { mostrarEnTira } from '../interfaz/iconos.js';
import { alGuardarAvatar } from '../interfaz/mis-avatares.js';
import { alAbrirVestidor, usarAvatar, vestidor } from '../interfaz/panel-avatar.js';
import { crear } from '../util/crear.js';
import {
  deLista, DEPORTES_RIDER, elRider, guardarPerfil, guardarPose, hacerCopia, hayPerfil, hayRider, marcaDe, marcar, MAX_APODO, ponerAlDia, recuperarCopia, siguiente
} from './marcas.js';
import { LISTAS, nombreDeLista, SECCION } from './nombres.js';
import { abrirTarjeta } from './tarjeta.js';
import { conectarVisita, pintarVisita } from './visita.js';

const $ = id => document.getElementById(id);
let deporte = null;

// --- El dibujo de cada lista: distinto color y distinta forma, para no depender solo del color
const TRAZO = { sale: '<path class="linea" d="M7.500 13.500l3.700 3.700 7.300-8"/>', proceso: '<path d="M14.500 4.500 7.500 14.500h5l-1 7 7-10h-5z"/>', dia: '<path d="M8.500 5.500h9v15L13 16.900 8.500 20.500z"/>', '': '<path class="linea" d="M13 8.500v9M8.500 13h9"/>' };
export function dibujoDe(lista) {
  const i = crear('i', { className: 'marca', datos: { lista }, aria: { hidden: true } });
  i.innerHTML = `<svg viewBox="0 0 26 26" focusable="false"><circle cx="13" cy="13" r="12"/>${TRAZO[lista]}</svg>`;
  return i;
}

// --- En la lista de trucos: cada fila lleva su marca al lado. filas: una, o dos si el truco se cuenta por cara (FS y BS)
const envueltas = new WeakMap(); // el botón de la fila -> { caja, pintar }
export function conMarca(boton, filas) {
  if (!deporte) return boton;
  if (!envueltas.has(boton)) {
    const marcas = filas.map(f => {
      const b = crear('button', { type: 'button', className: 'btn-marca' });
      b.addEventListener('click', () => { poner(f, siguiente(marcaDe(deporte.id, f.clave))); });
      return [f, b];
    });
    envueltas.set(boton, {
      caja: crear('div', { className: 'fila-marcada' }, boton, ...marcas.map(([, b]) => b)),
      pintar: () => marcas.forEach(([f, b]) => {
        const lista = marcaDe(deporte.id, f.clave);
        if (b.dataset.lista !== lista) { b.dataset.lista = lista; b.replaceChildren(dibujoDe(lista), ...(f.cara ? [crear('span', { textContent: f.cara })] : [])); }
        b.setAttribute('aria-label', `${f.nombre}: ${lista ? nombreDeLista(lista) : 'sin marcar'}. Cambiar de lista`);
      })
    });
  }
  const { caja, pintar } = envueltas.get(boton);
  caja.pintar = pintar;
  pintar();
  return caja;
}
function poner(fila, lista) {
  marcar(deporte.id, fila, lista);
  document.querySelectorAll('.fila-marcada').forEach(c => c.pintar());
  pintarTruco();
  deporte.alMarcar();
}

/* La tira para ver una sola lista; tocar la que está puesta la quita. elegida: una lista, 'todas', o '' si se está buscando algo */
export function pintarListas(elegida, alElegir) {
  if (!deporte) return;
  const tira = $('listas-rider'), filas = deporte.filas();
  if (!tira.children.length) {
    tira.append(...LISTAS.map(([id, nombre]) => {
      const b = crear('button', { type: 'button', className: 'chip', datos: { lista: id } }, dibujoDe(id), crear('span', { textContent: nombre }), crear('b'));
      b.addEventListener('click', () => alElegir(b.getAttribute('aria-pressed') === 'true' ? 'todas' : id));
      return b;
    }));
  }
  [...tira.children].forEach(b => {
    const { lista } = b.dataset;
    b.setAttribute('aria-pressed', String(lista === elegida));
    b.lastChild.textContent = deLista(deporte.id, lista, filas).length;
    if (lista === elegida) mostrarEnTira(tira, b);
  });
}
export const explicarLista = lista => `Todavía no hay trucos aquí en ${nombreDeLista(lista)}. Toca el círculo de un truco para sumarlo.`;

// --- El truco en pantalla: el botón junto al ojo, y su hoja
export function pintarTruco() {
  if (!deporte) return;
  pintarVisita();
  const truco = deporte.actual(), b = $('btn-marca-truco'), lista = truco ? marcaDe(deporte.id, truco.clave) : '';
  b.classList.toggle('hidden', !truco);
  if (b.dataset.lista !== lista) { b.dataset.lista = lista; b.replaceChildren(dibujoDe(lista)); }
  const dice = truco ? `¿Cómo vas con ${truco.nombre}?` : 'Elige un truco para marcarlo';
  b.title = dice;
  b.setAttribute('aria-label', `${dice} ${lista ? nombreDeLista(lista) : 'Sin marcar'}`);
  $('marca-pregunta').textContent = dice;
  document.querySelectorAll('#marca-opciones button').forEach(o => { o.disabled = !truco; o.setAttribute('aria-pressed', String(o.dataset.lista === lista)); });
  $('marca-dice').textContent = !truco ? '' : lista ? `${truco.nombre} está en ${nombreDeLista(lista)}. Toca de nuevo para sacarlo.` : 'Toca una para guardarlo en tu lista.';
}
function crearHojaTruco() {
  const b = crear('button', { type: 'button', id: 'btn-marca-truco', className: 'sheet-btn boton-tinta', datos: { sheet: 'marca' }, aria: { expanded: false } });
  $('hud-botones').prepend(b);
  const opciones = LISTAS.map(([id, nombre]) => {
    const o = crear('button', { type: 'button', datos: { lista: id } }, dibujoDe(id), crear('span', { textContent: nombre }));
    o.addEventListener('click', () => { const t = deporte.actual(); if (t) poner(t, marcaDe(deporte.id, t.clave) === id ? '' : id); });
    return o;
  });
  const ver = crear('button', { type: 'button', className: 'boton-spray', id: 'marca-ver', textContent: 'Ver mis listas' });
  ver.addEventListener('click', () => deporte.verLista(marcaDe(deporte.id, deporte.actual()?.clave) || 'todas'));
  $('side-panel-scroll').append(crear('div', { id: 'panel-marca-content', className: 'hidden' },
    crear('h3', { id: 'marca-pregunta' }), crear('div', { id: 'marca-opciones', aria: { role: 'group', labelledby: 'marca-pregunta' } }, ...opciones),
    crear('p', { id: 'marca-dice', className: 'ayuda', aria: { live: 'polite' } }), ver));
}

// --- El perfil: va en la hoja del personaje, que pasa a llamarse como diga textos/rider.txt
/* De pie o en la banca: se elige en el perfil o en Compartir, y se ve en los dos */
const POSES = [['pie', 'De pie'], ['banca', 'En la banca']];
function pintarPose() {
  const junto = $('rider-junto');
  if (junto && vestidor.elegirCompanero) { // el deporte lo pone al conectarse: se arma la primera vez que se ve
    if (!junto.firstChild) junto.append(vestidor.elegirCompanero(() => enganches.alCambiarTamano()));
    junto.hidden = elRider().pose !== 'banca';
  }
  document.querySelectorAll('.rider-pose button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pose === elRider().pose)));
}
function elegirPose(alCambiar = () => {}) {
  const tira = crear('div', { className: 'segmentos rider-pose', aria: { role: 'group', label: 'Cómo se ve tu rider' } }, ...POSES.map(([id, nombre]) => crear('button', { type: 'button', textContent: nombre, datos: { pose: id } })));
  tira.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.dataset.pose === elRider().pose) return;
    guardarPose(b.dataset.pose);
    vestidor.sentar(b.dataset.pose === 'banca');
    enganches.alCambiarTamano();
    pintarPose();
    alCambiar();
  });
  return tira;
}
let viendo = '', editando = false, enPerfil = false; // viendo: de qué deporte son los trucos
const boton = (id, texto, className) => crear('button', { type: 'button', id, className, textContent: texto });
function crearPerfil() {
  document.querySelector('#btn-sheet-avatar span').textContent = SECCION;
  $('btn-sheet-avatar').title = 'Tu perfil y tu personaje (V)';
  const vistas = crear('div', { id: 'rider-vistas', className: 'segmentos', aria: { role: 'group', label: SECCION } }, ...[['perfil', 'Perfil'], ['personaje', 'Personaje']].map(([v, t]) => crear('button', { type: 'button', textContent: t, datos: { rider: v } })));
  vistas.addEventListener('click', e => { const v = e.target.closest('button'); if (v) verPerfil(v.dataset.rider === 'perfil'); });

  const campo = crear('input', { id: 'rider-apodo', type: 'text', maxLength: MAX_APODO, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', placeholder: 'Tu apodo' });
  const form = crear('form', { id: 'rider-form' },
    crear('label', { htmlFor: 'rider-apodo', textContent: '¿Cómo te dicen?' }), campo,
    crear('p', { id: 'rider-patina' }, crear('b', { textContent: '¿Qué patinas?' }), ' Puedes marcar los dos'),
    crear('div', { id: 'rider-deportes', aria: { role: 'group', labelledby: 'rider-patina' } }, ...DEPORTES_RIDER.map(([id, nombre]) => crear('button', { type: 'button', textContent: nombre, datos: { deporte: id } }))),
    crear('button', { type: 'submit', className: 'boton-spray', textContent: 'Guardar mi rider' }),
    crear('p', { className: 'ayuda', textContent: 'Sin cuenta ni correo: queda en este navegador.' }));
  form.addEventListener('submit', e => { e.preventDefault(); campo.blur(); guardarForm(); });
  campo.addEventListener('keydown', e => e.stopPropagation()); // que escribir no mueva la cámara
  form.querySelector('#rider-deportes').addEventListener('click', e => {
    const b = e.target.closest('button'), otros = b && [...b.parentElement.children].some(x => x !== b && x.getAttribute('aria-pressed') === 'true');
    if (b && (otros || b.getAttribute('aria-pressed') !== 'true')) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); // siempre queda uno
  });

  const pose = elegirPose();
  pose.id = 'rider-pose';
  const archivo = crear('input', { type: 'file', id: 'rider-archivo', accept: '.json,application/json', hidden: true });
  const editar = boton('rider-editar', 'Cambiar', 'enlace'), compartir = boton('rider-compartir', 'Compartir', 'boton-spray'), guardar = boton('rider-copia', 'Guardar copia', 'boton-papel'), traer = boton('rider-traer', 'Recuperar copia', 'boton-papel');
  editar.addEventListener('click', () => { editando = true; pintarPerfil(); });
  compartir.addEventListener('click', () => abrirTarjeta(viendo, suyosDe(viendo), Object.fromEntries(LISTAS.map(([id]) => [id, TRAZO[id].match(/ d="([^"]+)"/)[1]])), elegirPose, pintarPose));
  guardar.addEventListener('click', () => triggerDownload('mi-rider-grindlab.json', hacerCopia(state.avatar), 'application/json'));
  traer.addEventListener('click', () => archivo.click());
  archivo.addEventListener('change', async () => { const f = archivo.files[0]; archivo.value = ''; if (f) recuperar(await f.text().catch(() => '')); });
  $('panel-avatar-content').prepend(vistas, crear('section', { id: 'vista-rider', aria: { label: 'Perfil' } }, form, crear('div', { id: 'rider-ficha' },
    crear('div', { id: 'rider-nombre' }, crear('h3'), editar), pose, crear('div', { id: 'rider-junto' }), crear('div', { id: 'rider-cual', className: 'segmentos', aria: { role: 'group', label: 'Deporte' } }),
    crear('p', { id: 'rider-cuenta' }), crear('div', { id: 'rider-barra', aria: { hidden: true } }, ...LISTAS.map(([id]) => crear('i', { datos: { lista: id } }))),
    crear('div', { id: 'rider-listas' }), compartir, crear('p', { id: 'rider-otro', className: 'ayuda' }), crear('div', { id: 'rider-copias' }, guardar)), crear('div', { id: 'rider-otra' }, traer, archivo)));
}
function guardarForm() {
  const deportes = [...$('rider-deportes').children].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.deporte);
  if (!guardarPerfil({ apodo: $('rider-apodo').value, deportes })) return;
  ponerAlDia(deporte.id, deporte.filas());
  editando = false;
  viendo = '';
  pintarPerfil();
  showToast('Tu rider quedó guardado');
}
function recuperar(texto) {
  const copia = recuperarCopia(texto);
  if (!copia) { showToast('Ese archivo no es una copia de tu rider', true); return; }
  if (copia.avatar) usarAvatar(normalizeAvatarConfig(copia.avatar));
  editando = false;
  viendo = '';
  document.querySelectorAll('.fila-marcada').forEach(c => c.pintar());
  pintarPerfil();
  pintarTruco();
  deporte.alMarcar();
  showToast('Tu rider está de vuelta');
}
function pintarPerfil(sugerido = '') {
  const { apodo, deportes, totales } = elRider(), form = editando || !hayPerfil();
  $('rider-form').hidden = !form;
  $('rider-ficha').hidden = form;
  if (form) {
    $('rider-apodo').value = apodo || sugerido;
    const suyos = deportes.length ? deportes : [deporte.id];
    [...$('rider-deportes').children].forEach(b => b.setAttribute('aria-pressed', String(suyos.includes(b.dataset.deporte))));
  } else pintarFicha(deportes, totales, apodo);
  vestidor.sentar(!form && elRider().pose === 'banca');
  pintarPose();
  enganches.alCambiarTamano();
}
const suyosDe = dep => { const filas = dep === deporte.id ? deporte.filas() : null; return Object.fromEntries(LISTAS.map(([id]) => [id, deLista(dep, id, filas)])); };
function pintarFicha(deportes, totales, apodo) {
  if (!deportes.includes(viendo)) viendo = deportes.includes(deporte.id) ? deporte.id : deportes[0];
  $('rider-nombre').firstChild.textContent = apodo || 'Sin apodo';
  const cual = $('rider-cual'), aqui = viendo === deporte.id, total = aqui ? deporte.filas().length : totales[viendo];
  cual.hidden = deportes.length < 2;
  cual.replaceChildren(...DEPORTES_RIDER.filter(([id]) => deportes.includes(id)).map(([id, nombre]) => {
    const b = crear('button', { type: 'button', textContent: nombre, aria: { pressed: id === viendo } });
    b.addEventListener('click', () => { viendo = id; pintarPerfil(); [...$('rider-cual').children].find(x => x.textContent === nombre).focus({ preventScroll: true }); });
    return b;
  }));
  const suyos = suyosDe(viendo), n = suyos.sale.length;
  $('rider-cuenta').replaceChildren(crear('b', { textContent: n }), ` ${total ? `de ${total} trucos` : n === 1 ? 'truco' : 'trucos'} en ${nombreDeLista('sale')}`);
  $('rider-barra').hidden = !total;
  [...$('rider-barra').children].forEach(i => { i.style.width = `${total ? suyos[i.dataset.lista].length / total * 100 : 0}%`; });
  // En la imagen sale el personaje con el equipo de este deporte: la del otro se hace allá
  $('rider-compartir').hidden = !aqui;
  $('rider-otro').textContent = aqui ? '' : `Para compartir tus trucos de ${DEPORTES_RIDER.find(([id]) => id === viendo)[1]}, cambia de deporte con Switch.`;
  // Tocar una lista lleva a esos trucos; las del otro deporte solo se leen
  $('rider-listas').replaceChildren(...LISTAS.map(([id, nombre]) => {
    const son = suyos[id], fila = crear(aqui ? 'button' : 'div', { className: 'rider-lista', ...(aqui ? { type: 'button' } : {}) }, dibujoDe(id),
      crear('span', {}, crear('b', { textContent: `${nombre} · ${son.length}` }), crear('small', { textContent: son.join(', ') || 'Todavía nada' })));
    if (aqui) fila.addEventListener('click', () => deporte.verLista(id));
    return fila;
  }));
}
function verPerfil(ver, sugerido) {
  enPerfil = ver;
  $('side-panel').classList.toggle('en-perfil', ver);
  document.querySelectorAll('#rider-vistas button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.rider === 'perfil') === ver)));
  $('side-panel-scroll').scrollTop = 0;
  editando = false;
  if (ver) pintarPerfil(sugerido); else { vestidor.sentar(false); enganches.alCambiarTamano(); } // para cambiarle algo, de pie
}

// Se llama antes que los paneles del deporte: crea la hoja y el botón que ellos van a conectar
export function conectarRider(suyo) {
  if (!hayRider()) return;
  deporte = suyo;
  crearHojaTruco();
  crearPerfil();
  deporte.sumarHoja('marca', 'Este truco', 'panel-marca-content');
  deporte.sumarHoja('avatar', SECCION, 'panel-avatar-content');
  $('trucos-buscar').before(crear('div', { id: 'listas-rider', className: 'tira', aria: { role: 'group', label: 'Mis listas' } }));
  ponerAlDia(deporte.id, deporte.filas());
  conectarVisita(deporte, dibujoDe); // antes que lo de abajo: al abrir Mi rider, primero vuelve el personaje propio
  // Con perfil, la hoja abre en él; sin perfil, en el personaje, como siempre. Al guardar un personaje se ofrece hacer el perfil
  alAbrirVestidor.push(ver => { if (ver) { viendo = ''; verPerfil(hayPerfil()); } else $('side-panel').classList.remove('en-perfil'); });
  alGuardarAvatar.push(nombre => { if (!hayPerfil()) verPerfil(true, nombre); });
}
