/* "Grabar" vive en comun/video/grabar.js. Aquí va lo propio del patín: el combo en la ficha, el empalme entre vueltas y Seguir patinando. */
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { state } from '../../../comun/estado/estado.js';
import { conectarGrabar as conectar } from '../../../comun/video/grabar.js';
import { bucle, pasoEscena, reloj } from '../base/bucle.js';
import { empalme } from '../motor/cuadro.js';
import { hayCompanero } from '../motor/companero.js';
import { empezarDescanso } from '../motor/descanso.js';
import { segundosEntre } from '../motor/ritmo.js';
import { segundosDeToma } from './banca.js';
import { elHudDiff, elHudSubtitle, elHudTitle } from './elementos.js';
import { despertar } from './mirando.js';
import { llegarParaGrabar, seguir } from './seguir.js';

// Lo que dice la ficha de la app en este momento: en un combo cambia con cada truco
function leerFicha() {
  const combo = state.switchUpActive && !elHudSubtitle.classList.contains('hidden');
  return {
    nombre: elHudTitle.textContent,
    nivel: elHudDiff.classList.contains('hidden') ? null : { texto: elHudDiff.textContent, color: getComputedStyle(elHudDiff).backgroundColor },
    cadena: combo ? [...elHudSubtitle.children].map(p => ({ texto: p.textContent, giro: p.dataset.giro || '', actual: p.tagName === 'B' })) : []
  };
}
// El video es una vuelta de este truco: mientras se graba no sale a recorrer el parque
function prestar() {
  const antes = { empalme: { ...empalme }, seguir: seguir.activo };
  seguir.activo = empalme.sale = empalme.llega = false;
  return () => {
    Object.assign(empalme, antes.empalme);
    seguir.activo = antes.seguir;
  };
}
function detener() {
  if (!state.descanso) llegarParaGrabar();
  bucle.detenido = true;
  return () => {
    reloj.ultimo = performance.now();
    bucle.detenido = false;
    despertar();
  };
}
// En Estudio, sentado en la banca, se graban tomas sueltas
const tomas = IS_READ_ONLY || !hayNovedad('banca') ? null : { activa: () => state.descanso, empezar: empezarDescanso, segundos: segundosDeToma, ancho: () => (hayCompanero() ? 2.2 : 1.25) };
export const conectarGrabar = () => conectar({ detener, pasoEscena, segundosEntre, leerFicha, prestar, banca: tomas });
