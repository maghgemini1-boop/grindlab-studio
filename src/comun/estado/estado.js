// Estado general de la app: lo que cualquier deporte necesita.
// Cada deporte agrega lo suyo con Object.assign(state, {...}).
import { BAKED_CONFIG, IS_READ_ONLY } from '../base/arranque.js';
import { DEFAULT_AVATAR, normalizeAvatarConfig } from '../avatar/opciones.js';
import { readStorageRecord, writeStorageRecord } from './almacen.js';

const AVATAR_STORAGE_KEY = 'grindlab_avatar_v1';
function cargarAvatar() {
  const propio = IS_READ_ONLY ? {} : readStorageRecord(AVATAR_STORAGE_KEY, 'avatar');
  if (Object.keys(propio).length > 0) return normalizeAvatarConfig({ ...DEFAULT_AVATAR, ...propio });
  return BAKED_CONFIG && BAKED_CONFIG.avatar ? normalizeAvatarConfig(BAKED_CONFIG.avatar) : { ...DEFAULT_AVATAR };
}

export const state = {
  obstacle: 'ledge', // 'ledge' | 'rail'
  ledgeSide: 'left',
  playing: true,
  progress: 0.60,
  speed: 1,
  camPreset: '34',
  camFixed: false, // true = la cámara no sigue al patinador
  panelOpen: false,
  sheet: null,
  avatar: cargarAvatar(),
  avatarPrestado: false
};

export function saveAvatarConfig() {
  if (state.avatarPrestado) return true; // el Free ride muestra otros avatares sin tocar el tuyo
  return writeStorageRecord(AVATAR_STORAGE_KEY, state.avatar, 'el avatar');
}
