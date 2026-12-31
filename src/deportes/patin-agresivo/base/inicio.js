// Primer dibujo de la app
import { getAllTricksList, getTrickById, getTrickIds } from '../estado/lista-trucos.js';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { state } from '../../../comun/estado/estado.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { normalizeEntrySpinForCurrentTrick } from '../estado/giros.js';
import { trucoPedido } from '../estado/pedido.js';
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { applyCameraPreset, updateCamera } from '../../../comun/camara/camara.js';
import { parque } from '../../../comun/parque/parques.js';
import { populateTrickFamilySelect, renderCategoryFilterButtons } from '../interfaz/categorias.js';
import { populateCopyPoseSelect, updatePlayUI } from '../interfaz/calibrador.js';
import { syncUI } from '../interfaz/sincronizar.js';
import { ponerPrimeraToma } from '../interfaz/bienvenida.js';
import { PANTALLA_CHICA } from '../interfaz/paneles.js';
import { pruneSwitchUpQueue } from '../interfaz/switchup-cola.js';
import { syncAvatarUI } from '../../../comun/interfaz/panel-avatar.js';
import { recordPoseStep } from '../interfaz/deshacer.js';
import { applyReadOnlyModeIfNeeded } from '../interfaz/solo-lectura.js';
import { applyQuality, resizeRenderer } from '../../../comun/base/calidad.js';
import { falloPortada, quitarPortada } from '../../../comun/base/portada.js';
import { ceder } from '../../../comun/base/turnos.js';
import { encenderReflejos } from '../../../comun/parque/ambientes.js';
import { prepararEscena } from '../../../comun/parque/escena.js';
import { animate, reloj } from './bucle.js';

// Por dónde va el truco cuando se levanta la portada: el impulso, para que se vea completo el salto y el grind
const PARTIDA = 0.2;

export function init() {
  return abrir().catch(falloPortada);
}
async function abrir() {
  const titulo = document.title;
  applyReadOnlyModeIfNeeded();
  if (document.documentElement.dataset.publico !== undefined) document.title = titulo; // la página pública trae el suyo
  // En celular la ficha parte contraída, para ver el parque
  if (window.matchMedia(PANTALLA_CHICA).matches) document.getElementById('btn-toggle-hud-info').click();
  // La página pública abre con el Soul, el truco más básico; si no está, con el de siempre
  const soul = IS_READ_ONLY && getAllTricksList().find(t => t.name.trim().toLowerCase() === 'soul');
  if (soul) state.activeTrickId = soul.id;
  // Salvo que la dirección pida uno: es lo que hace el ▶ de las páginas de contenido
  const pedido = IS_READ_ONLY && hayNovedad('paginas') ? trucoPedido(window.location) : null;
  if (pedido) Object.assign(state, pedido.truco);
  if (IS_READ_ONLY) state.progress = PARTIDA;
  const initialIds = getTrickIds();
  if (!initialIds.includes(state.activeTrickId)) {
    state.activeTrickId = initialIds[0];
    if (!trickSupportsVariation(getTrickById(state.activeTrickId))) state.variation = 'normal';
  }
  pruneSwitchUpQueue();
  renderCategoryFilterButtons();
  populateTrickFamilySelect();
  await ceder();
  rebuildAvatar();
  syncAvatarUI();
  loadPoseForCurrentTrick();
  if (pedido && pedido.entrada) { // después de la pose, que trae su propia entrada
    Object.assign(state, pedido.entrada);
    normalizeEntrySpinForCurrentTrick();
  }
  await ceder();
  recordPoseStep();
  populateCopyPoseSelect();
  applyCameraPreset(parque.id === 'neon' ? '34' : 'ciudad'); // en los otros parques, que se vea el lugar
  applyQuality();
  resizeRenderer();
  updatePlayUI();
  syncUI();
  ponerPrimeraToma();
  updateCamera(0); // prepararEscena() sube las texturas que se ven desde aquí
  await ceder();
  await prepararEscena();
  encenderReflejos(); // al final: ya está listo todo lo que necesita
  await ceder();
  requestAnimationFrame(primerCuadro);
}
// La portada se va recién cuando ya hay unos cuadros dibujados debajo
function primerCuadro(ahora) {
  reloj.ultimo = ahora; // la hora del propio cuadro: con otra, el primer paso de tiempo saldría negativo
  try {
    animate(ahora);
  } catch (error) {
    falloPortada(error);
    return;
  }
  let faltan = 4;
  requestAnimationFrame(function contar() {
    if (IS_READ_ONLY) state.progress = PARTIDA; // tapado por la portada, el truco espera
    if (--faltan > 0) requestAnimationFrame(contar);
    else quitarPortada();
  });
}
