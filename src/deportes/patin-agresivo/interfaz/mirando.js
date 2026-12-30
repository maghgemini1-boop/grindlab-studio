/* Los controles se retiran solos: si nadie toca nada por unos segundos, queda el truco y su nombre, y "Grabar" y
   "Sorpréndeme" bajan al borde de la pantalla.
   Vuelven con un toque, moviendo el mouse o con cualquier tecla. La cámara no se mueve cuando se van.
   La primera vez se espera más: hasta que la escena se vea fluida y la persona toque algo o vea una vuelta entera del
   truco. Esa vez un aviso dice cómo traer los botones. */
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { gesto } from '../../../comun/camara/gestos.js';
import { state } from '../../../comun/estado/estado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { saludar } from './bienvenida.js';
import { controlesOcultos, mostrarControles, setSheet } from './paneles.js';

const ESPERA = 4200, PRIMERA = 8000;
const FLUIDO_MS = 90, SEGUIDOS = 12, A_LO_MAS = 90; // cuadros seguidos sin tirones; en un equipo muy lento no se espera más que eso
const CON_MOUSE = window.matchMedia('(hover: hover)');
let reloj = null, primera = true;
let seVe = false, toco = false, recorrido = 0; // recorrido: vueltas del truco vistas desde que se ve fluido

const mirando = () => document.body.classList.contains('mirando');
// Con una hoja abierta, en pausa o con el teclado puesto en un botón, no se van
const puede = () => state.playing && !state.duelo && !document.body.classList.contains('grabando') && !state.studyPose && !state.sheet && !controlesOcultos() && !document.querySelector('header :focus-visible, #playback-dock :focus-visible');

export function despertar() {
  document.body.classList.remove('mirando', 'primera-vez');
  clearTimeout(reloj);
  if (!IS_READ_ONLY || !seVe) return; // en Estudio se trabaja con todo a la vista
  reloj = setTimeout(dormir, primera ? PRIMERA : ESPERA);
}
function dormir() {
  if (!puede()) { despertar(); return; }
  if (primera && !toco && recorrido < 1) { reloj = setTimeout(dormir, 400); return; }
  esconder();
}
function esconder() {
  clearTimeout(reloj);
  document.body.classList.add('mirando');
  if (!primera) return;
  primera = false;
  document.body.classList.add('primera-vez');
  showToast(CON_MOUSE.matches ? 'Mueve el mouse para ver los botones' : 'Toca la pantalla para ver los botones');
}
// Cuenta cuadros hasta que la escena se vea fluida, y después cuánto truco se ha visto
function vigilarComienzo() {
  let antes = performance.now(), seguidos = 0, total = 0, p = state.progress;
  const cuadro = ahora => {
    if (!primera || toco && seVe) return;
    requestAnimationFrame(cuadro);
    const dt = ahora - antes;
    antes = ahora;
    if (document.hidden) return;
    if (!seVe) {
      total++;
      seguidos = dt < FLUIDO_MS ? seguidos + 1 : 0;
      if (seguidos < SEGUIDOS && total < A_LO_MAS) return;
      seVe = true;
      saludar();
      despertar();
    } else {
      const avanzo = (state.progress - p + 1) % 1;
      if (avanzo < 0.5) recorrido += avanzo;
    }
    p = state.progress;
  };
  requestAnimationFrame(cuadro);
}

/* El toque que trae los botones no aprieta el que quedó bajo el dedo: su click llega recién después, y se descarta */
function sinClick() {
  const frena = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('click', frena, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', frena, true), 350);
}

export function conectarMirando() {
  gesto.alTocar = tipo => {
    if (gesto.girar) return; // en el vestidor un toque no hace nada: la hoja se cierra con su botón
    toco = true;
    if (tipo !== 'mouse' && (controlesOcultos() || state.sheet || mirando())) sinClick();
    if (controlesOcultos()) mostrarControles(true);
    else if (state.sheet && state.sheet !== 'estudio') setSheet(state.sheet);
    else if (mirando()) despertar();
    else if (tipo !== 'mouse' && IS_READ_ONLY && puede()) esconder();
  };
  const actuo = () => { toco = true; despertar(); };
  window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') despertar(); }, { passive: true });
  window.addEventListener('keydown', actuo, { capture: true });
  // Los clics que hace el propio código (al partir contrae la ficha) no cuentan como de la persona
  ['click', 'input'].forEach(t => window.addEventListener(t, e => { if (e.isTrusted && e.target.id !== 'viewport-canvas') actuo(); }, { capture: true, passive: true }));
  if (IS_READ_ONLY) vigilarComienzo();
}
