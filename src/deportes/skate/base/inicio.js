// Primer dibujo: abre con el último truco visto, o con un kickflip a punto de saltar, y recién entonces se va la portada
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { applyQuality, resizeRenderer } from '../../../comun/base/calidad.js';
import { deporte } from '../../../comun/base/deporte.js';
import { quitarPortada } from '../../../comun/base/portada.js';
import { ceder } from '../../../comun/base/turnos.js';
import { applyCameraPreset, updateCamera } from '../../../comun/camara/camara.js';
import { ponerCine } from '../../../comun/camara/cine.js';
import { state } from '../../../comun/estado/estado.js';
import { syncAvatarUI } from '../../../comun/interfaz/panel-avatar.js';
import { encenderReflejos } from '../../../comun/parque/ambientes.js';
import { prepararEscena } from '../../../comun/parque/escena.js';
import { infoDe } from '../../../comun/parque/medidas.js';
import { primeraVisita } from '../estado/guardado.js';
import { acomodar } from '../interfaz/paneles.js';
import { PARTIDA } from '../motor/fases.js';
import { arrancarBucle } from './bucle.js';

const CUADROS = 4; // dibujados bajo la portada antes de levantarla
export async function abrir() {
  const partida = infoDe(state.obstacle).libre ? PARTIDA : 0.22;
  state.progress = partida;
  state.playing = true;
  await ceder();
  rebuildAvatar();
  syncAvatarUI();
  await ceder();
  deporte.dibujar(state.progress);
  applyQuality();
  resizeRenderer();
  acomodar(); // antes de la toma: cuánto se aleja la cámara depende de la pantalla
  // La primera vez, como en un video: desde el suelo, con la ciudad detrás, y después Cine va cambiando de toma
  if (primeraVisita()) ponerCine('piso'); else applyCameraPreset('34');
  updateCamera(0); // prepararEscena() sube las texturas que se ven desde aquí
  await ceder();
  await prepararEscena();
  encenderReflejos();
  await ceder();
  arrancarBucle();
  await new Promise(listo => {
    let faltan = CUADROS;
    requestAnimationFrame(function contar() {
      state.progress = partida; // tapado por la portada, el truco espera
      if (--faltan > 0) requestAnimationFrame(contar); else listo();
    });
  });
  quitarPortada();
}
