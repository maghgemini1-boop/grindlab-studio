/* "Grabar": un video del truco en pantalla, listo para compartir. Un toque basta y empieza de inmediato, en vertical.
   Todo pasa dentro de un diálogo que tapa la app; mientras está abierto, la escena no avanza sola: la detiene el deporte (ver conectarGrabar).
   Hasta que alguien toca el botón, aquí no se calcula nada. */
import { calidadBaja } from '../base/calidad.js';
import { triggerDownload } from '../base/descargar.js';
import { showToast } from '../interfaz/avisos.js';
import { state } from '../estado/estado.js';
import { canvas, renderer } from '../parque/escena.js';
import { grabarLienzo, puedeGrabar } from './grabador.js';
import { FORMATOS } from './rotulo.js';
import { copiarPantalla, enVideo, tomarBanca, tomarEscena } from './toma-video.js';

const $ = id => document.getElementById(id);
const QUIETO = window.matchMedia('(prefers-reduced-motion: reduce)');
const LIVIANO = 720 / 1080;
const SIN_GRAFICA = 'La imagen se cortó. Espera a que vuelva y prueba de nuevo';

const opciones = { formato: 'vertical', lenta: false };
let tomas = {};       // las tomas de Cine de la primera grabación: al cambiar de formato se repiten
let video = null;     // { archivo, url, ...opciones con que se grabó }
let control = null;   // para cancelar la grabación en curso
let listoDesde = 0;   // cuándo apareció "Tu video"
let tarea = Promise.resolve(); // termina cuando la escena ya está devuelta

let detenerBucle = () => () => {}, soltarBucle = () => {}; // deja quieta la escena mientras se graba, y la suelta

const grabando = () => $('grabadora').open;
const hayGrafica = () => !renderer.getContext().isContextLost();

const enLaBanca = () => Boolean(enVideo.banca && enVideo.banca.activa());
const nombreArchivo = tipo => {
  const truco = enLaBanca() ? 'en-la-banca' : $('hud-trick-title').textContent.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `grindlab-${truco || 'truco'}.${tipo.includes('webm') ? 'webm' : 'mp4'}`;
};
const sePuedeCompartir = archivo => {
  try { return Boolean(navigator.share && navigator.canShare && navigator.canShare({ files: [archivo] })); } catch (_) { return false; }
};

function mostrar(paso) {
  const listo = paso === 'listo', compartir = listo && sePuedeCompartir(video.archivo);
  $('grabadora').dataset.paso = paso;
  $('grabadora-titulo').textContent = listo ? 'Tu video' : 'Grabando';
  $('video-hecho').hidden = $('btn-cerrar-video').hidden = $('video-listo').hidden = !listo;
  $('video-lienzo').hidden = $('video-grabando').hidden = listo;
  document.querySelectorAll('[data-formato]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.formato === opciones.formato)));
  $('btn-video-lento').setAttribute('aria-checked', String(opciones.lenta));
  // Sin la hoja de compartir del equipo, guardar pasa a ser lo principal
  $('btn-compartir-video').hidden = !compartir;
  $('btn-guardar-video').className = compartir ? 'boton-papel' : 'boton-spray';
  if (listo) listoDesde = performance.now();
  $('grabadora-titulo').focus({ preventScroll: true });
}
let ultimoPorcentaje = -1;
function mostrarAvance(parte) {
  const n = Math.round(parte * 100);
  if (n === ultimoPorcentaje) return;
  ultimoPorcentaje = n;
  $('video-porcentaje').textContent = `${n} %`;
  $('video-avance').setAttribute('aria-valuenow', n);
  $('video-avance').firstElementChild.style.transform = `scaleX(${n / 100})`;
}
function soltarVideo() {
  const el = $('video-hecho');
  el.pause();
  el.removeAttribute('src');
  el.load(); // suelta el archivo: sin esto el teléfono lo deja en memoria
  if (video) URL.revokeObjectURL(video.url);
  video = null;
}
// Lo deja puesto y espera un momento a que tenga imagen, para que al mostrarlo no parpadee
async function ponerVideo(blob, senal) {
  soltarVideo();
  const archivo = new File([blob], nombreArchivo(blob.type), { type: blob.type }), el = $('video-hecho');
  video = { archivo, url: URL.createObjectURL(archivo), ...opciones };
  el.controls = QUIETO.matches;
  await new Promise(sigue => {
    el.addEventListener('loadeddata', sigue, { once: true });
    senal.addEventListener('abort', sigue, { once: true });
    setTimeout(sigue, 800);
    el.src = video.url;
  });
}
// En ahorro de batería el teléfono puede no dejarlo partir solo: ahí salen sus controles
function reproducir() {
  const el = $('video-hecho');
  if (!el.controls) el.play().catch(error => { if (error.name !== 'AbortError') el.controls = true; });
}
function pausarOSeguir() {
  const el = $('video-hecho');
  if (el.controls) return; // de eso se encargan sus controles
  if (el.paused) reproducir(); else el.pause();
}

// Si el parque se está cambiando, se espera a que llegue
async function esperarParque(senal) {
  while ($('telon').classList.contains('visible') && !senal.aborted) await new Promise(listo => setTimeout(listo, 60));
}
// Que la pantalla no se apague a la mitad: en un teléfono lento toma más de medio minuto
const pantallaDespierta = () => (navigator.wakeLock ? navigator.wakeLock.request('screen').catch(() => null) : Promise.resolve(null));

async function hacerVideo() {
  const { formato, lenta } = opciones, { medida } = FORMATOS[formato], liviana = medida.map(n => Math.round(n * LIVIANO));
  const propio = control = new AbortController(), { signal: senal } = propio, lienzo = $('video-lienzo');
  const sinGrafica = () => propio.abort(new Error('grafica'));
  const despierta = pantallaDespierta();
  canvas.addEventListener('webglcontextlost', sinGrafica);
  try {
    if (!hayGrafica()) throw new Error('grafica');
    copiarPantalla(lienzo, ...liviana);
    mostrarAvance(0);
    mostrar('grabando');
    $('video-hecho').pause();
    await esperarParque(senal);
    const blob = await grabarLienzo({
      lienzo, senal, tamanos: calidadBaja() ? [liviana] : [medida, liviana],
      preparar: (ancho, alto) => (enLaBanca() ? tomarBanca : tomarEscena)({ lienzo, formato, ancho, alto, lenta, tomas, alAvanzar: mostrarAvance })
    });
    if (senal.aborted) throw senal.reason;
    await ponerVideo(blob, senal);
    if (senal.reason === 'cerrar') throw senal.reason;
    mostrar('listo');
    reproducir();
  } catch (error) {
    if (error !== 'cancelar' && error !== 'cerrar') {
      console.error('[GrindLab] No se pudo grabar el video:', error);
      showToast(error.message === 'grafica' ? SIN_GRAFICA : 'No se pudo grabar el video. Cierra otras apps o pestañas y prueba de nuevo', true);
    }
    // Si ya había un video, se vuelve a él; si no, a la app
    if (error !== 'cerrar' && video) {
      Object.assign(opciones, { formato: video.formato, lenta: video.lenta });
      mostrar('listo');
      reproducir();
    } else if ($('grabadora').open) $('grabadora').close();
  } finally {
    canvas.removeEventListener('webglcontextlost', sinGrafica);
    lienzo.width = lienzo.height = 0; // un lienzo así de grande pesa unos 8 MB
    if (control === propio) control = null;
    despierta.then(d => d && d.release()).catch(() => {});
  }
}
const grabarOtraVez = () => { if (!control) tarea = hacerVideo().catch(error => console.error('[GrindLab]', error)); };

// formato: con cuál parte; si no se dice, en vertical
export function abrirGrabadora(formato = 'vertical') {
  // En la banca no hay truco que grabar (en Estudio sí se graban tomas: ver enVideo.banca), y en el vestidor la escena es otra
  if (grabando() || (state.descanso && !enLaBanca()) || state.sheet === 'avatar' || !puedeGrabar()) return;
  if (!hayGrafica()) { showToast(SIN_GRAFICA, true); return; }
  Object.assign(opciones, { formato, lenta: state.speed < 1 && !enLaBanca() });
  tomas = {};
  soltarBucle = detenerBucle();
  $('grabadora').append($('toast-msg')); // el diálogo tapa todo lo demás, también los avisos
  $('grabadora').showModal();
  document.body.classList.add('grabando');
  grabarOtraVez();
}
// Pase lo que pase para que se cierre (botón, Escape, "atrás" del teléfono), se ordena aquí
function alCerrar() {
  if (control) control.abort('cerrar');
  soltarVideo();
  document.body.append($('toast-msg'));
  document.body.classList.remove('grabando');
  tarea.then(() => {
    if (grabando()) return;
    soltarBucle();
  });
}

/* detener(): deja la escena lista y quieta, y devuelve la función que la suelta. Lo demás que pone el deporte está en enVideo,
   en toma-video.js: pasoEscena, segundosEntre, leerFicha y prestar. */
export function conectarGrabar({ detener, ...resto }) {
  detenerBucle = detener;
  Object.assign(enVideo, resto);
  const boton = $('btn-grabar'), dialogo = $('grabadora');
  if (!puedeGrabar() || !dialogo.showModal) return; // el botón parte escondido
  boton.hidden = false;
  boton.addEventListener('click', e => { if (e.detail > 0) boton.blur(); abrirGrabadora(); });
  dialogo.addEventListener('close', alCerrar);
  // Escape cancela la grabación y, ya con el video a la vista, cierra
  dialogo.addEventListener('cancel', e => {
    if (!control) return;
    e.preventDefault();
    control.abort('cancelar');
  });
  $('btn-cancelar-video').addEventListener('click', () => { if (control) control.abort('cancelar'); });
  $('btn-cerrar-video').addEventListener('click', () => dialogo.close());
  $('video-hecho').addEventListener('click', pausarOSeguir);
  $('video-hecho').addEventListener('keydown', e => { if ((e.key !== ' ' && e.key !== 'Enter') || e.currentTarget.controls) return; e.preventDefault(); if (!e.repeat) pausarOSeguir(); });
  // iPhone solo abre la hoja de compartir si se pide en el mismo toque: aquí no se espera nada antes
  $('btn-compartir-video').addEventListener('click', () => {
    if (!video) return;
    navigator.share({ files: [video.archivo] }).catch(error => {
      // AbortError: la persona cerró la hoja. InvalidStateError: tocó dos veces y la hoja ya viene
      if (!['AbortError', 'InvalidStateError'].includes(error.name)) showToast('No se pudo compartir. Guárdalo y súbelo desde tus videos', true);
    });
  });
  $('btn-guardar-video').addEventListener('click', () => { if (video) triggerDownload(video.archivo.name, video.archivo, video.archivo.type); });
  // Estas opciones aparecen donde estaba "Cancelar": un toque que llega tarde no debe grabar todo de nuevo
  const seAtiende = () => !control && performance.now() - listoDesde > 700;
  document.querySelectorAll('[data-formato]').forEach(b => b.addEventListener('click', () => {
    if (opciones.formato === b.dataset.formato || !seAtiende()) return;
    opciones.formato = b.dataset.formato;
    grabarOtraVez();
  }));
  $('btn-video-lento').addEventListener('click', () => { if (!seAtiende()) return; opciones.lenta = !opciones.lenta; grabarOtraVez(); });
}
