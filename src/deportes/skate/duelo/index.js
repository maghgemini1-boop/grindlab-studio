// Modo SKATE en el skate: lo que comun/duelo necesita saber de este deporte
import { hayNovedad } from '../../../comun/base/novedades.js';
import { copiarCamara, setCameraFixed, syncCameraModeUI, volverCamara } from '../../../comun/camara/camara.js';
import { conectarDuelo, tomaDelDuelo } from '../../../comun/duelo/index.js';
import { state } from '../../../comun/estado/estado.js';
import { ponerLado } from '../estado/guardado.js';
import { irA, mostrarTruco, ponerAlDia, queLado } from '../interfaz/index.js';
import { acomodar, setSheet, sumarHoja } from '../interfaz/paneles.js';
import { pararSorpresa } from '../interfaz/sorprendeme.js';
import { armar, EXTRAS_DUELO, FAMILIAS_DUELO, filasDuelo, NIVELES_DUELO, sirve } from './trucos.js';

const DEL_ESTADO = ['activeTrickId', 'cara', 'pie', 'obstacle', 'playing', 'camPreset', 'camFixed'];
let antes = null; // lo que había en pantalla, para devolverlo al salir

function mostrar(truco) {
  if (!sirve(truco)) return false;
  const lado = queLado(), pie = truco.alReves ? -antes.estado.pie : antes.estado.pie, cambia = pie !== state.pie; // Switch: el mismo truco, con la otra postura
  state.pie = pie;
  mostrarTruco(truco.id, { cara: truco.cara, spot: truco.spot, desdeElComienzo: true, sorpresa: true });
  if (cambia) { ponerLado(); ponerAlDia(true); }
  if (cambia || lado !== queLado()) tomaDelDuelo();
  return true;
}
function entrar() {
  antes = { estado: Object.fromEntries(DEL_ESTADO.map(k => [k, state[k]])), camara: copiarCamara() };
  setCameraFixed(false);
  tomaDelDuelo();
  syncCameraModeUI();
}
function salir() {
  setCameraFixed(antes.estado.camFixed);
  Object.assign(state, antes.estado);
  ponerLado();
  ponerAlDia(true);
  volverCamara(antes.camara);
  acomodar();
  antes = null;
}
export function conectarDueloSkate() {
  if (!hayNovedad('duelo')) return;
  conectarDuelo({
    id: 'skate', palabras: ['SKATE'], niveles: NIVELES_DUELO, familias: FAMILIAS_DUELO, extras: EXTRAS_DUELO,
    spots: () => [...document.querySelectorAll('#spot-opciones [data-val]')].map(b => [b.dataset.val, b.textContent]),
    ponerSpot: irA, filas: filasDuelo, armar: (fila, extras) => armar(fila, extras, state.obstacle), mostrar, entrar, salir, alTamano: acomodar,
    hoja(abrir) {
      if (abrir) pararSorpresa();
      if (abrir !== (state.sheet === 'duelo')) setSheet('duelo');
    }
  });
  sumarHoja('duelo', 'Desafío', 'panel-duelo-content');
}
