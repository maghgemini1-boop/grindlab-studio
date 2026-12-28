// Sorpréndeme: en cada vuelta, otro truco al azar y otro corte de cámara. Cuál sigue lo decide estado/sorteo.js
import { copiarCamara, setCameraFixed, syncCameraModeUI, volverCamara } from '../../../comun/camara/camara.js';
import { ponerCine } from '../../../comun/camara/cine.js';
import { state } from '../../../comun/estado/estado.js';
import { guardarSkate } from '../estado/guardado.js';
import { trucosVisibles } from '../estado/lista.js';
import { crearSorteo } from '../estado/sorteo.js';
import { trucoActivo } from '../motor/dibujar.js';
import { mostrarTruco } from './index.js';
import { acomodar, setSheet } from './paneles.js';
import { pintarReproduccion } from './reproduccion.js';

let antes = null, sortear = null;

function otroTruco() {
  const { truco, cara, spot } = sortear(trucoActivo());
  mostrarTruco(truco.id, { cara, spot, desdeElComienzo: true, sorpresa: true });
  if (state.camPreset === 'cine' && !state.camFixed) ponerCine(); // un solo corte, y otro en el salto
}
// La llama el bucle al terminar cada vuelta. true = ya puso otro truco
export function sorpresaAlDarLaVuelta() {
  if (state.sorpresa) otroTruco();
  return state.sorpresa;
}
export function iniciarSorpresa() {
  if (state.sorpresa) return;
  if (state.sheet) setSheet(state.sheet);
  antes = { camara: copiarCamara(), camPreset: state.camPreset, camFixed: state.camFixed };
  setCameraFixed(false);
  Object.assign(state, { sorpresa: true, playing: true, camPreset: state.camPreset === 'dron' && !antes.camFixed ? 'dron' : 'cine' });
  sortear = crearSorteo(trucosVisibles());
  otroTruco();
  mostrarEstado();
  syncCameraModeUI();
}
// Se queda en el truco que se está viendo; vuelve la cámara de antes, salvo que la persona haya elegido otra
export function pararSorpresa() {
  if (!state.sorpresa) return;
  state.sorpresa = false;
  if (!state.camFixed && ['cine', 'dron'].includes(state.camPreset) && state.camPreset !== antes.camPreset) {
    Object.assign(state, { camPreset: antes.camPreset, camFixed: antes.camFixed });
    volverCamara(antes.camara);
  }
  guardarSkate(); // al volver, abre con ese truco
  mostrarEstado();
  syncCameraModeUI();
}
function mostrarEstado() {
  const b = document.getElementById('btn-free-ride');
  b.setAttribute('aria-pressed', String(state.sorpresa));
  b.querySelector('use').setAttribute('href', state.sorpresa ? '#i-parar' : '#i-dado');
  document.getElementById('texto-sorpresa').textContent = state.sorpresa ? 'Parar' : 'Sorpréndeme';
  pintarReproduccion();
  acomodar();
}
export const alternarSorpresa = () => (state.sorpresa ? pararSorpresa() : iniciarSorpresa());
export function conectarSorprendeme() { document.getElementById('btn-free-ride').addEventListener('click', alternarSorpresa); }
