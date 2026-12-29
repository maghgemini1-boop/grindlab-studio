// Medidas del parque y de cada obstáculo
import { state } from '../estado/estado.js';

export const SURF_HEX = {
  soul: 0xff2e4c,
  grove_ext: 0x00e5ff,
  hblock: 0xffe600,
  grove_int: 0xb829ff,
  negative: 0x00ff6a,
  air: 0x64748b
};
export const SURF_BTN_ACTIVE = {
  soul: 'bg-[#ff2e4c] text-white border-[#ff2e4c] shadow-[0_0_10px_rgba(255,46,76,0.45)]',
  grove_ext: 'bg-[#00e5ff] text-slate-950 border-[#00e5ff] shadow-[0_0_10px_rgba(0,229,255,0.45)]',
  hblock: 'bg-[#ffe600] text-slate-950 border-[#ffe600] shadow-[0_0_10px_rgba(255,230,0,0.45)]',
  grove_int: 'bg-[#b829ff] text-white border-[#b829ff] shadow-[0_0_10px_rgba(184,41,255,0.45)]',
  negative: 'bg-[#00ff6a] text-slate-950 border-[#00ff6a] shadow-[0_0_10px_rgba(0,255,106,0.45)]',
  air: 'bg-slate-600 text-white border-slate-500'
};

export const LEDGE_TOP_Y = 0.55;
export const COPING_X_ABS = 0.35;
export const LEDGE_WIDTH = 1.10;
export const LEDGE_LEN = 7.4;

// Geometría de la plaza ampliada: zona plana + bajada simple + doble bajada con kink (plano-diagonal-plano-diagonal)
export const DECK_H = 1.48;
export const KINK_MID_H = DECK_H * 0.5; // 0.74m (descanso plano intermedio)
export const SLOPE_Z_START = -3.7;
export const SLOPE_Z_END = 3.7;
export const SLOPE_LEN = SLOPE_Z_END - SLOPE_Z_START;
export const SLOPE_ANGLE = Math.atan2(DECK_H, SLOPE_LEN);
export const SLOPE_HYPOT = Math.hypot(SLOPE_LEN, DECK_H);

// Perfil del doble kink: plano arriba (-5.7..-3.7), bajada 1 (-3.7..-0.8), descanso plano (-0.8..+0.8), bajada 2 (+0.8..+3.7)
export const KINK_Z0 = -5.7;
export const KINK_Z1 = -3.7;
export const KINK_Z2 = -0.8;
export const KINK_Z3 =  0.8;
export const KINK_Z4 =  3.7;
export const KINK_SEGMENTS = [
  { z0: KINK_Z0, z1: KINK_Z1, y0: DECK_H,     y1: DECK_H     },
  { z0: KINK_Z1, z1: KINK_Z2, y0: DECK_H,     y1: KINK_MID_H },
  { z0: KINK_Z2, z1: KINK_Z3, y0: KINK_MID_H, y1: KINK_MID_H },
  { z0: KINK_Z3, z1: KINK_Z4, y0: KINK_MID_H, y1: 0          }
];

export const DECK_EDGE_X = 1.4;
export const KINK_ZONE_MIN_X = 15.8;
export const PARK_MIN_X = -16.5;
export const PARK_MAX_X = 32.0;
export const PARK_CENTER_X = (PARK_MIN_X + PARK_MAX_X) * 0.5;

export const OBSTACLE_META = {
  ledge:      { label: 'Cajón',          short: 'Cajón',        centerX: -10.0, isRail: false, isDown: false, isKink: false },
  rail:       { label: 'Baranda',        short: 'Baranda',      centerX:  -3.2, isRail: true,  isDown: false, isKink: false },
  down_ledge: { label: 'Cajón Bajada',   short: 'Cajón ↓',      centerX:   5.8, isRail: false, isDown: true,  isKink: false },
  down_rail:  { label: 'Baranda Bajada', short: 'Baranda ↓',    centerX:  12.4, isRail: true,  isDown: true,  isKink: false },
  kink_ledge: { label: 'Cajón Kink',     short: 'Cajón Kink',   centerX:  19.4, isRail: false, isDown: true,  isKink: true  },
  kink_rail:  { label: 'Baranda Kink',   short: 'Baranda Kink', centerX:  26.2, isRail: true,  isDown: true,  isKink: true  }
};

/* Lugares sin obstáculo, para los trucos en el piso. Van aparte: OBSTACLE_META la recorren Sorpréndeme, Seguir patinando,
   los choques y los botones del patín, y ahí solo va lo que se grindea. */
export const LUGARES_LIBRES = {
  suelo: { label: 'Piso', short: 'Piso', centerX: -6.4, isRail: false, isDown: false, isKink: false, libre: true }
};
/* Las rampas donde se desliza en el coping (interruptor rampas). También van aparte: por ahora solo las tiene Neon nuevo, y se llega a ellas subiendo
   por la curva (ver patin-agresivo/motor/por-rampa.js). Arriba, el borde calza con el del cajón. Cada botón es una parte de un borde, y el punto
   exacto puede cambiar: state.sitio (ver parque/neon-nuevo/bordes.js). curva: hay muros o esquinas cerca, y la cámara se queda del lado abierto. vuelta: el borde es una vuelta cerrada, y un combo puede recorrerla (ver motor/deslizamiento.js) */
const rampa = (grupo, boton, label, a, curva = false, vuelta = false) => ({ grupo, boton, label, short: label, a, centerX: -10.0, isRail: false, isDown: false, isKink: false, rampa: true, curva, vuelta });
export const RAMPAS_META = {
  q_adelante: rampa('Quarters', 'Adelante', 'Quarter de adelante', 'al quarter de adelante'),
  q_atras: rampa('Quarters', 'Atrás', 'Quarter de atrás', 'al quarter de atrás'),
  q_arriba: rampa('Quarters', 'Arriba', 'Quarter de arriba', 'al quarter de arriba'),
  q_pared: rampa('Quarters', 'Pared', 'Pared', 'a la pared', true),
  q_esquina: rampa('Quarters', 'Esquina', 'Esquina', 'a la esquina', true),
  bowl_curva: rampa('Bowl', 'Curva', 'Curva del bowl', 'a la curva del bowl', true, true),
  bowl_recto: rampa('Bowl', 'Recto', 'Recto del bowl', 'al recto del bowl', true, true)
};
export const infoDe = id => OBSTACLE_META[id] || LUGARES_LIBRES[id] || RAMPAS_META[id];
export function getObstacleInfo(obsId = state.obstacle) {
  return infoDe(obsId) || OBSTACLE_META.ledge;
}
export function getDownGroundY(z) {
  if (z <= SLOPE_Z_START) return DECK_H;
  if (z >= SLOPE_Z_END) return 0;
  return DECK_H * (SLOPE_Z_END - z) / SLOPE_LEN;
}
export function getKinkGroundY(z) {
  if (z <= KINK_Z1) return DECK_H;
  if (z < KINK_Z2)  return DECK_H - (DECK_H - KINK_MID_H) * (z - KINK_Z1) / (KINK_Z2 - KINK_Z1);
  if (z <= KINK_Z3) return KINK_MID_H;
  if (z < KINK_Z4)  return KINK_MID_H * (KINK_Z4 - z) / (KINK_Z4 - KINK_Z3);
  return 0;
}
// Altura del piso en cualquier punto del parque: zona plana, plataforma, escaleras y doble bajada
export function getFloorY(x, z) {
  if (x < DECK_EDGE_X) return 0;
  const y = x < KINK_ZONE_MIN_X ? getDownGroundY(z) : getKinkGroundY(z);
  return y > 0 && y < DECK_H && y !== KINK_MID_H ? y + 0.12 : y; // sobre los escalones, un poco más
}
// Piso del parque que se está viendo (lo cambia parques.js); lo usa la cámara para no atravesarlo
// muros: true = los edificios también cuentan como piso (altísimo), y la cámara se detiene en ellos
export const suelo = { altura: getFloorY, muros: false };
function getKinkSlopeAngle(z, blend = 0.28) {
  const yA = getKinkGroundY(z - blend);
  const yB = getKinkGroundY(z + blend);
  return Math.atan2(yA - yB, blend * 2);
}
export function getActiveGroundY(z, obsId = state.obstacle) {
  const info = getObstacleInfo(obsId);
  if (info.isKink) return getKinkGroundY(z);
  return info.isDown ? getDownGroundY(z) : 0;
}
export function getObstacleSlopeAngle(obsId, z) {
  const info = getObstacleInfo(obsId);
  if (info.isKink) return getKinkSlopeAngle(z);
  return info.isDown ? SLOPE_ANGLE : 0;
}
export function getObstacleCopingY(obsId, z) {
  return getActiveGroundY(z, obsId) + (getObstacleInfo(obsId).libre ? 0 : LEDGE_TOP_Y);
}
export function getActiveCopingX(obsId = state.obstacle, sideSign = getSideSign()) {
  const info = getObstacleInfo(obsId);
  return info.isRail || info.libre ? info.centerX : (info.centerX - sideSign * (LEDGE_WIDTH * 0.5));
}

// Lado del obstáculo por el que se entra: 1 izquierda, -1 derecha
export function getSideSign() {
  return state.ledgeSide === 'left' ? 1 : -1;
}
