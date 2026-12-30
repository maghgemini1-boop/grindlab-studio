/* Primera impresión de la página pública: abre en Cine, con el patinador completo, la ciudad detrás y a punto de saltar.
   En la primera visita, un sticker dice qué es esto. En Estudio no pasa nada de esto. */
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { state } from '../../../comun/estado/estado.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { ponerCine } from './cine.js';

const CLAVE = 'grindlab_visita', SE_VE = 3600, PARTE = 0.2;

// La llama base/inicio.js antes de preparar la escena, después de poner la cámara de siempre
export function ponerPrimeraToma() {
  if (!IS_READ_ONLY) return;
  state.progress = PARTE;
  updateSceneForProgress(state.progress);
  ponerCine('ciudad');
}
// La llama mirando.js cuando la escena ya se ve fluida: antes de eso nadie la alcanzaría a leer
export function saludar() {
  let vino = null;
  try { vino = window.localStorage.getItem(CLAVE); window.localStorage.setItem(CLAVE, '1'); } catch (_) {}
  if (vino || state.sheet || state.freeRide || state.duelo) return;
  const sticker = document.getElementById('bienvenida');
  const quitar = () => {
    clearTimeout(reloj);
    window.removeEventListener('pointerdown', quitar, true);
    sticker.classList.remove('visible');
  };
  const reloj = setTimeout(quitar, SE_VE);
  sticker.classList.add('visible');
  window.addEventListener('pointerdown', quitar, true);
}
