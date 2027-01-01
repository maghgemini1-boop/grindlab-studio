/* La interfaz del skate. mostrarTruco() es la única puerta para cambiar de truco, de cara o de lugar: así la ficha, la lista, la
   cámara y lo guardado nunca quedan distintos. */
import { deporte } from '../../../comun/base/deporte.js';
import { revisarToma } from '../../../comun/camara/cine.js';
import { ladoDeCamara } from '../../../comun/camara/lado.js';
import { infoDe } from '../../../comun/parque/medidas.js';
import { state } from '../../../comun/estado/estado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { conectarObstaculos } from '../../../comun/interfaz/obstaculos.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { conectarDueloSkate } from '../duelo/index.js';
import { avisarEstudio, conectarEstudio } from '../estudio/index.js';
import { guardarSkate, ponerLado } from '../estado/guardado.js';
import { nombreCompleto, sePuedeEn, tieneCaras, trucoPara, trucoPorId } from '../estado/lista.js';
import { conectarAjustes } from './ajustes.js';
import { conectarAtras } from '../../../comun/interfaz/atras.js';
import { conectarFicha, decirTruco, pintarFicha } from './ficha.js';
import { conectarHojaCamara, repetirToma } from '../../../comun/interfaz/hoja-camara.js';
import { conectarLista, marcarTruco } from './lista.js';
import { conectarMirando } from './mirando.js';
import { conectarPaneles } from './paneles.js';
import { conectarRiderSkate } from './rider.js';
import { conectarReproduccion, pintarReproduccion } from './reproduccion.js';
import { rotular } from './rotulos.js';
import { conectarSorprendeme, pararSorpresa } from './sorprendeme.js';
import { conectarTeclado } from './teclado.js';
import { conectarVariar, pintarVariar } from './variar.js';
import { conectarVideo } from './video.js';

const NOMBRES = { suelo: 'el piso', ledge: 'el cajón', rail: 'la baranda', down_ledge: 'el cajón en bajada', down_rail: 'la baranda en bajada', kink_ledge: 'el cajón con quiebre', kink_rail: 'la baranda con quiebre' };
const COMIENZO = { suelo: 0.30, obstaculo: 0.18 }; // un poco antes de agacharse

// Lo que decide desde qué lado se mira. También el truco: los que cuelgan del cajón se ven por el otro lado
export const queLado = () => `${state.obstacle}${state.cara}${ladoDeCamara()}${deporte.tresCuartos()}`;
/* Muestra un truco. Sin cara ni spot, se queda donde está si ahí se puede; si no, va al lugar y la cara en que abre, y lo avisa.
   desdeElComienzo: parte un poco antes del salto, reproduciendo. sorpresa: lo pide Sorpréndeme (si no, Sorpréndeme se apaga).
   deEstudio: es uno que se está editando; al volver a abrir la página se parte con el último del catálogo. */
export function mostrarTruco(id, { cara, spot, desdeElComienzo = false, sorpresa = false, deEstudio = false } = {}) {
  const truco = trucoPorId(id);
  if (!truco) return;
  if (!sorpresa) pararSorpresa();
  const antes = queLado(), donde = spot || state.obstacle, queda = sePuedeEn(truco, donde);
  if (tieneCaras(truco)) state.cara = cara || (queda ? state.cara : truco.cara);
  if (!queda && !sorpresa) showToast(`${nombreCompleto(truco, state.cara)} se hace en ${NOMBRES[truco.spot]}`);
  state.activeTrickId = id;
  state.obstacle = queda ? donde : truco.spot;
  ponerLado();
  if (desdeElComienzo) Object.assign(state, { playing: true, progress: infoDe(state.obstacle).libre ? COMIENZO.suelo : COMIENZO.obstaculo });
  ponerAlDia(antes !== queLado());
  avisarEstudio(id);
  if (sorpresa) return;
  if (queda) decirTruco(); // si cambió de lugar, el aviso ya lo nombra
  if (!deEstudio) guardarSkate();
}
// Regular o Goofy: el mismo truco en espejo, con el mismo nombre
export function cambiarPostura(pie) {
  if (state.pie === pie) return;
  state.pie = pie;
  ponerLado();
  ponerAlDia(true);
  guardarSkate();
}
function pintar() {
  pintarFicha();
  pintarVariar();
  marcarTruco();
  pintarReproduccion();
  document.querySelectorAll('#spot-opciones .mod-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === state.obstacle)));
  document.getElementById('spot-actual').textContent = `: ahora, ${NOMBRES[state.obstacle]}`;
}
export function ponerAlDia(cambioElLado) {
  pintar();
  if (state.sheet !== 'avatar') deporte.dibujar(state.progress);
  if (cambioElLado) repetirToma();
  revisarToma(); // Cine y "Dejar quieta"
}
// En la hoja Parque. Si el truco puesto no se puede ahí, se cambia a uno que sí, y se avisa
export function irA(spot) {
  const actual = trucoPorId(state.activeTrickId), truco = sePuedeEn(actual, spot) ? actual : trucoPara(spot);
  mostrarTruco(truco.id, { spot });
  if (truco !== actual) showToast(`${actual.nombre} no se puede aquí: va un ${truco.nombre}`);
}

export function conectarInterfaz() {
  rotular();
  conectarObstaculos();
  document.querySelectorAll('#spot-opciones .mod-btn').forEach(b => b.addEventListener('click', () => irA(b.dataset.val)));
  if (hayNovedad('estudios')) conectarEstudio(); // antes que los paneles: su hoja es una más
  conectarDueloSkate();
  conectarRiderSkate();
  conectarPaneles();
  conectarFicha();
  conectarLista();
  conectarVariar();
  conectarReproduccion();
  conectarHojaCamara();
  conectarSorprendeme();
  conectarTeclado();
  conectarAjustes();
  conectarMirando();
  conectarVideo();
  conectarAtras();
  pintar(); // sin dibujar: el personaje se arma recién en base/inicio.js
}
