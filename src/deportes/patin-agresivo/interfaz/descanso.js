// "Descansar en la banca": sienta al personaje en la banca y, al salir, deja todo como estaba
import { copiarCamara, encuadrar, frente, setCameraFixed, volverCamara } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { BANCA } from '../../../comun/parque/banca.js';
import { empezarDescanso, terminarDescanso } from '../motor/descanso.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { elHudDiff, elHudSubtitle, ponerNombre } from './elementos.js';
import { DE_TRUCOS, pararFreeRide } from './free-ride.js';
import { setSheet, updatePanelVisibility } from './paneles.js';
import { syncUI } from './sincronizar.js';

const TOMA = { theta: BANCA.mira + 0.62, phi: 1.46, radius: 3.4, yOffset: -0.10 }; // baja y de tres cuartos
let camaraAntes = null;

function mostrarEstado() {
  document.body.classList.toggle('descanso', state.descanso);
  document.getElementById('btn-descanso').setAttribute('aria-checked', String(state.descanso));
  updatePanelVisibility(); // la barra de abajo cambia de alto
}
export function iniciarDescanso() {
  if (state.descanso) return;
  pararFreeRide();
  if (state.sheet) setSheet(state.sheet);
  camaraAntes = copiarCamara();
  if (state.camFixed) setCameraFixed(false);
  state.descanso = true;
  empezarDescanso();
  updateSceneForProgress(state.progress); // con state.descanso dibuja la banca
  frente.giro = BANCA.mira;
  encuadrar(TOMA);
  ponerNombre('En la banca');
  elHudDiff.classList.add('hidden');
  elHudSubtitle.classList.add('hidden');
  mostrarEstado();
}
export function pararDescanso() {
  if (!state.descanso) return;
  state.descanso = false;
  frente.giro = null;
  terminarDescanso();
  syncUI(); // vuelve el truco y su ficha
  volverCamara(camaraAntes);
  camaraAntes = null;
  mostrarEstado();
}

export function conectarDescanso() {
  document.getElementById('btn-descanso').addEventListener('click', () => {
    if (state.descanso) pararDescanso(); else iniciarDescanso();
  });
  // Lo que es de trucos termina el descanso antes de hacer lo pedido
  document.addEventListener('click', e => {
    if (!state.descanso || !e.target.closest) return;
    if (e.target.closest('#btn-play-pause')) e.stopPropagation(); // Espacio: aquí no hay nada que pausar
    else if (e.target.closest(`${DE_TRUCOS}, #btn-free-ride`)) pararDescanso();
  }, true);
}
