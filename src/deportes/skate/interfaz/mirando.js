/* Los controles se retiran solos: si nadie toca nada por unos segundos, quedan el truco y su nombre. Vuelven con un toque, moviendo
   el mouse o con cualquier tecla. La primera vez se espera más, y un aviso dice cómo traerlos. */
import { gesto } from '../../../comun/camara/gestos.js';
import { state } from '../../../comun/estado/estado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { saludar } from './bienvenida.js';
import { controlesOcultos, mostrarControles, setSheet } from './paneles.js';

const ESPERA = 4200, PRIMERA = 9000, FLUIDO_MS = 90, SEGUIDOS = 12, A_LO_MAS = 90; // en un equipo muy lento no se espera más que eso
const CON_MOUSE = window.matchMedia('(hover: hover)');
let reloj = null, primera = true, seVe = false;

const mirando = () => document.body.classList.contains('mirando');
const puede = () => state.playing && !state.duelo && !document.body.classList.contains('grabando') && !state.sheet && !controlesOcultos() && !document.querySelector('header :focus-visible, #playback-dock :focus-visible');

export function despertar() {
  document.body.classList.remove('mirando', 'primera-vez');
  clearTimeout(reloj);
  if (seVe) reloj = setTimeout(() => (puede() ? esconder() : despertar()), primera ? PRIMERA : ESPERA);
}
function esconder() {
  clearTimeout(reloj);
  document.body.classList.add('mirando');
  if (!primera) return;
  primera = false;
  document.body.classList.add('primera-vez');
  showToast(CON_MOUSE.matches ? 'Mueve el mouse para ver los botones' : 'Toca la pantalla para ver los botones');
}
// Cuenta cuadros hasta que la escena se vea fluida
function vigilarComienzo() {
  let antes = performance.now(), seguidos = 0, total = 0;
  requestAnimationFrame(function cuadro(ahora) {
    const dt = ahora - antes;
    antes = ahora;
    if (!document.hidden) { total++; seguidos = dt < FLUIDO_MS ? seguidos + 1 : 0; }
    if (seguidos < SEGUIDOS && total < A_LO_MAS) { requestAnimationFrame(cuadro); return; }
    seVe = true;
    saludar();
    despertar();
  });
}
// El toque que trae los botones no aprieta el que quedó bajo el dedo: su click llega recién después, y se descarta
function sinClick() {
  const frena = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('click', frena, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', frena, true), 350);
}
export function conectarMirando() {
  gesto.alTocar = tipo => {
    if (gesto.girar || state.sheet === 'estudio') return; // en el vestidor y en Estudio se trabaja: un toque no cierra nada
    if (tipo !== 'mouse' && (controlesOcultos() || state.sheet || mirando())) sinClick();
    if (controlesOcultos()) mostrarControles(true);
    else if (state.sheet) setSheet(state.sheet);
    else if (mirando()) despertar();
    else if (tipo !== 'mouse' && puede()) esconder();
  };
  window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') despertar(); }, { passive: true });
  window.addEventListener('keydown', despertar, { capture: true });
  ['click', 'input'].forEach(t => window.addEventListener(t, e => { if (e.isTrusted && e.target.id !== 'viewport-canvas') despertar(); }, { capture: true, passive: true }));
  vigilarComienzo();
}
