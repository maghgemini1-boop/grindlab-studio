// Estado general de la app: lo que cualquier deporte necesita.
// Cada deporte agrega lo suyo con Object.assign(state, {...}).
import { BAKED_CONFIG } from '../base/arranque.js';
import { DEFAULT_AVATAR, normalizeAvatarConfig } from '../avatar/opciones.js';
import { clavePropia, escribir, readStorageRecord } from './almacen.js';

const AVATAR_STORAGE_KEY = clavePropia('grindlab_avatar_v1', 'grindlab_avatar_publico_v1');
const propio = readStorageRecord(AVATAR_STORAGE_KEY, 'avatar');
export const hayAvatarGuardado = Object.keys(propio).length > 0;
function cargarAvatar() {
  // Tal cual se guardó: si antes se le suma lo básico, no se nota que venía sin medidas y pierde su contextura
  if (hayAvatarGuardado) return normalizeAvatarConfig(propio);
  return BAKED_CONFIG && BAKED_CONFIG.avatar ? normalizeAvatarConfig(BAKED_CONFIG.avatar) : { ...DEFAULT_AVATAR };
}

export const state = {
  obstacle: 'ledge', // 'ledge' | 'rail'
  ledgeSide: 'left',
  sitio: null, // en una rampa, en qué punto del borde va el truco (metros); null = el de siempre
  playing: true,
  progress: 0.60,
  speed: 1,
  camPreset: '34',
  camFixed: false, // true = la cámara no sigue al patinador
  panelOpen: false,
  sheet: null,
  avatar: cargarAvatar(),
  avatarPrestado: false,
  duelo: false // se está jugando una partida de SKATE (ver comun/duelo)
};

export function saveAvatarConfig() {
  if (state.avatarPrestado) return true; // el Free ride muestra otros avatares sin tocar el tuyo
  return escribir(AVATAR_STORAGE_KEY, state.avatar, 'el avatar');
}
