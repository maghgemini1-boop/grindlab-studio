// Estado general de la app
import { TRICKS } from '../datos/trucos.js';
import { AVATAR_STORAGE_KEY, STORAGE_KEY, SWITCHUP_STORAGE_KEY, VALID_SU_TRANS_SPINS } from '../datos/constantes.js';
import { guardado, writeStorageRecord } from './guardado.js';
import { clonePose } from './lista-trucos.js';

export function saveCustomPoses() {
  return writeStorageRecord(STORAGE_KEY, guardado.customPoses, 'las poses');
}
export function saveAvatarConfig() {
  return writeStorageRecord(AVATAR_STORAGE_KEY, state.avatar, 'el avatar');
}
export function serializeSwitchUpConfig() {
  return {
    style: state.switchUpStyle,
    startMode: state.switchUpStartMode,
    entryMode: state.switchUpEntryMode,
    entrySpin: state.switchUpEntrySpin,
    exitSpin: state.switchUpExitSpin,
    exitSpinDir: state.switchUpExitSpinDir,
    queue: state.switchUpQueue.map(it => ({
      trickId: it.trickId,
      variation: it.variation || 'normal',
      spinOut: VALID_SU_TRANS_SPINS.has(it.spinOut) ? it.spinOut : 0,
      dirOut: it.dirOut === -1 ? -1 : 1
    })),
    cuts: state.switchUpCuts.slice()
  };
}
export function saveSwitchUpConfig() {
  return writeStorageRecord(SWITCHUP_STORAGE_KEY, serializeSwitchUpConfig(), 'la secuencia Switch-Up');
}

export const state = {
  activeTrickId: 'soul',
  obstacle: 'ledge', // 'ledge' | 'rail'
  ledgeSide: 'left',
  startMode: 'regular',
  entryMode: 'direct',
  entrySpin: 180,   // Soul/Topside/Negative/Custom: 180/360/540/720 | Frame/Groove: 270/450/630
  variation: 'normal',
  exitSpin: 0,      // Soul: 0/180/360/540 | Groove: 0/270/450/630
  exitSpinDir: 1,
  approachSpeed: 1.0,
  grindSpeed: 1.0,
  feet: {
    left:  { pos: 'back',  surface: 'soul',   angle: 'plano' },
    right: { pos: 'front', surface: 'hblock', angle: 'toeup' }
  },
  pickerOpen: false,
  pickerFilter: 'all',
  grooveFilter: 'all',
  pickerEditingKey: null,
  pickerConfirmDeleteId: null,
  pickerDragId: null,
  pickerCatEditingId: null,
  pickerCatEditingGrid: null,
  activePose: clonePose(TRICKS.soul.pose),
  manualBasePose: null,
  poseDirty: false,
  legCollision: true,
  calibSection: 'leftFoot',
  playing: true,
  studyPose: false,
  progress: 0.60,
  speed: 1,
  camPreset: '34',
  camFixed: false, // true = la cámara no sigue al patinador
  panelOpen: false,
  sheet: null,
  studioTab: 'truco', // 'truco' | 'pose' | 'mas'
  switchUpActive: false,
  switchUpStyle: guardado.switchUp.style,
  switchUpStartMode: guardado.switchUp.startMode,
  switchUpEntryMode: guardado.switchUp.entryMode,
  switchUpEntrySpin: guardado.switchUp.entrySpin,
  switchUpExitSpin: guardado.switchUp.exitSpin,
  switchUpExitSpinDir: guardado.switchUp.exitSpinDir,
  switchUpQueue: guardado.switchUp.queue.map(it => ({ ...it })),
  switchUpCuts: Array.isArray(guardado.switchUp.cuts) ? guardado.switchUp.cuts.slice() : [],
  switchUpFilter: 'all',
  switchUpGrooveFilter: 'all',
  switchUpDragIdx: null,
  switchUpDragCutIdx: null,
  avatar: { ...guardado.avatar }
};
