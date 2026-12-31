// "Descansar en la banca": sienta al personaje en la banca y, al salir, deja todo como estaba
import { copiarCamara, encuadrar, frente, setCameraFixed, volverCamara } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { BANCA } from '../../../comun/parque/banca.js';
import { hayCompanero, pararse, sentarse } from '../motor/companero.js';
import { banca, terminarDescanso } from '../motor/descanso.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { elHudDiff, elHudSubtitle, ponerNombre } from './elementos.js';
import { conectarBanca } from './banca.js';
import { dejarEscena, nombreDelLugar, prepararEscena, tomaDeEscena } from './escena.js';
import { DE_TRUCOS, pararFreeRide } from './free-ride.js';
import { setSheet, updatePanelVisibility } from './paneles.js';
import { syncUI } from './sincronizar.js';

const TOMA = { theta: BANCA.mira + 0.62, phi: 1.46, radius: 3.4, yOffset: -0.10 }; // baja y de tres cuartos
const conEscena = !IS_READ_ONLY && hayNovedad('escena');
const LEJOS = 4.4; // con dos sentados
let camaraAntes = null;
const toma = () => (conEscena ? tomaDeEscena() : hayCompanero() ? { ...TOMA, theta: BANCA.mira + 0.38, radius: LEJOS } : TOMA);
// Al cambiar con quién está sentado: que quepan
export const reencuadrar = () => { if (state.descanso) { encuadrar(toma()); updateSceneForProgress(state.progress); } };

function mostrarEstado() {
  document.body.classList.toggle('descanso', state.descanso);
  document.getElementById('btn-descanso').setAttribute('aria-checked', String(state.descanso));
  updatePanelVisibility(); // la barra de abajo cambia de alto
}
export const nombrarLugar = () => ponerNombre(conEscena ? nombreDelLugar() : 'En la banca');
export function iniciarDescanso() {
  if (state.descanso) return;
  pararFreeRide();
  if (state.sheet && (IS_READ_ONLY || !hayNovedad('banca') || state.sheet !== 'parque')) setSheet(state.sheet); // en Estudio, Parque queda abierto: ahí se elige qué hace cada uno
  camaraAntes = copiarCamara();
  if (state.camFixed) setCameraFixed(false);
  state.descanso = true;
  if (conEscena) prepararEscena();
  sentarse(() => updateSceneForProgress(state.progress));
  updateSceneForProgress(state.progress); // con state.descanso dibuja la banca
  frente.giro = banca.sitio.mira;
  encuadrar(toma());
  nombrarLugar();
  elHudDiff.classList.add('hidden');
  elHudSubtitle.classList.add('hidden');
  mostrarEstado();
}
export function pararDescanso() {
  if (!state.descanso) return;
  state.descanso = false;
  frente.giro = null;
  pararse();
  terminarDescanso();
  if (conEscena) dejarEscena();
  syncUI(); // vuelve el truco y su ficha
  volverCamara(camaraAntes);
  camaraAntes = null;
  mostrarEstado();
}

export function conectarDescanso() {
  conectarBanca();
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
