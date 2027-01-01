/* Los obstáculos de la hoja Parque, cada uno con su dibujo visto de lado. Solo se dibujan los botones que haya en
   #spot-opciones: los seis de siempre y, si el deporte agregó el suyo antes, el piso. */
import { getObstacleInfo } from '../parque/medidas.js';

// La línea "borde" es por donde se grindea
const PISO = '<path class="linea" d="M2 60h92"/>';
const DIBUJOS = {
  ledge: '<path d="M8 36h80v24H8z"/><path class="linea" d="M34 36v24M62 36v24"/><path class="borde" d="M8 36h80"/>',
  down_ledge: '<path d="M6 18h18l50 28h16v14H6z"/><path class="linea" d="M24 60V18M42 60V28M60 60V38"/><path class="borde" d="M6 18h18l50 28h16"/>',
  kink_ledge: '<path d="M4 12h12l20 16h16l22 18h18v14H4z"/><path class="linea" d="M36 60V28M52 60V28"/><path class="borde" d="M4 12h12l20 16h16l22 18h18"/>',
  rail: '<path class="linea" d="M20 36v24M48 36v24M76 36v24"/><path class="borde" d="M8 36h80"/>',
  down_rail: '<path d="M4 34h16v9h16v9h16v8H4z"/><path class="linea" d="M20 18v16M52 34v18M80 48v12"/><path class="borde" d="M6 18h14l60 30h10"/>',
  kink_rail: '<path d="M4 32h12v7h12v7h24v7h12v7H4z"/><path class="linea" d="M16 14v18M42 30v16M80 50v10"/><path class="borde" d="M4 14h12l20 16h16l22 20h16"/>',
  q_adelante: '<path d="M8 60C40 58 58 40 60 14H88V60z"/><path class="linea" d="M8 60C40 58 58 40 60 14H88v46"/><path class="borde" d="M56 14h12"/>',
  q_atras: '<path d="M88 60C56 58 38 40 36 14H8V60z"/><path class="linea" d="M88 60C56 58 38 40 36 14H8v46"/><path class="borde" d="M28 14h12"/>',
  q_arriba: '<path d="M4 46h36C58 45 68 32 70 12H92V60H4z"/><path class="linea" d="M4 60V46h36C58 45 68 32 70 12H92v48"/><path class="borde" d="M66 12h12"/>',
  q_pared: '<path d="M4 14H16C18 42 32 58 48 58S78 42 80 14H92V60H4z"/><path class="linea" d="M4 14H16C18 42 32 58 48 58S78 42 80 14H92"/><path class="borde" d="M8 14h12"/>',
  q_esquina: '<path d="M8 60C30 58 40 44 40 14H88V60z"/><path class="linea" d="M8 60C30 58 40 44 40 14M8 60C48 60 66 48 74 26"/><path class="borde" d="M40 14C58 12 72 16 74 26"/>',
  bowl_curva: '<path d="M10 24C10 70 86 70 86 24z"/><path class="linea" d="M10 24C10 70 86 70 86 24M2 24h8M86 24h8"/><path class="linea" d="M10 24C10 10 86 10 86 24C86 38 10 38 10 24z"/><path class="borde" d="M48 13.500C72 13.500 86 17 86 24S78 33 66 34"/>',
  bowl_recto: '<path d="M10 24C10 70 86 70 86 24z"/><path class="linea" d="M10 24C10 70 86 70 86 24M2 24h8M86 24h8"/><path class="linea" d="M10 24C10 10 86 10 86 24C86 38 10 38 10 24z"/><path class="borde" d="M28 34.200C40 35 56 35 68 34.200"/>',
  suelo: '<path class="linea" d="M20 44C34 20 62 20 76 44M66 41l10 3 3-10"/><path class="borde" d="M8 56h80"/>'
};
const NOMBRES = { ledge: 'Cajón', down_ledge: 'Cajón en bajada', kink_ledge: 'Cajón con quiebre', rail: 'Baranda', down_rail: 'Baranda en bajada', kink_rail: 'Baranda con quiebre', suelo: 'Piso' };

export function conectarObstaculos() {
  document.querySelectorAll('#spot-opciones .mod-btn').forEach(dibujarSpot);
}
export function dibujarSpot(b) {
  const id = b.dataset.val, nombre = document.createElement('span');
  b.innerHTML = `<svg viewBox="0 0 96 64" aria-hidden="true" focusable="false">${DIBUJOS[id]}${PISO}</svg>`;
  nombre.textContent = NOMBRES[id] || getObstacleInfo(id).boton || getObstacleInfo(id).label;
  b.append(nombre);
}
