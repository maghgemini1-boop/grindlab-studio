// Estado propio del patín agresivo; se suma al estado general
import { state } from '../../../comun/estado/estado.js';
import { clavePropia, escribir, writeStorageRecord } from '../../../comun/estado/almacen.js';
import { TRICKS } from '../datos/trucos.js';
import { STORAGE_KEY, SWITCHUP_PUBLICO_KEY, SWITCHUP_STORAGE_KEY, VALID_SU_TRANS_SPINS } from '../datos/constantes.js';
import { guardado } from './guardado.js';
import { clonePose } from './lista-trucos.js';

Object.assign(state, {
  activeTrickId: 'soul',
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
  studyPose: false,
  freeRide: false,
  descanso: false, // sentado en la banca
  seguir: false,    // al terminar el truco: false = repetirlo, true = seguir patinando
  recorrido: false, // va por el parque, camino al truco que viene
  studioTab: 'truco', // 'truco' | 'pose' | 'aereos' | 'mas'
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
  switchUpDragCutIdx: null
});

export function saveCustomPoses() {
  return writeStorageRecord(STORAGE_KEY, guardado.customPoses, 'las poses');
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
      dirOut: it.dirOut === -1 ? -1 : 1,
      ...(it.ladoDelTruco && { ladoDelTruco: true })
    })),
    cuts: state.switchUpCuts.slice()
  };
}
/* Mirar un combo listo no guarda nada: el que armó la persona queda aquí, y es el que se exporta y se respalda.
   Al cambiarle algo al listo, pasa a ser suyo y se guarda como cualquiera. */
export const comboDeAntes = { config: null, visto: '' };
const comboEnPantalla = () => JSON.stringify(serializeSwitchUpConfig());
export function mirarCombo(poner) {
  if (comboEnPantalla() !== comboDeAntes.visto) comboDeAntes.config = serializeSwitchUpConfig();
  poner();
  comboDeAntes.visto = comboEnPantalla();
}
export const comboPropio = () => (comboDeAntes.config && comboEnPantalla() === comboDeAntes.visto ? comboDeAntes.config : serializeSwitchUpConfig());
export function saveSwitchUpConfig() {
  if (state.freeRide || state.duelo) return true; // las líneas al azar no reemplazan tu secuencia
  return escribir(clavePropia(SWITCHUP_STORAGE_KEY, SWITCHUP_PUBLICO_KEY), serializeSwitchUpConfig(), 'la secuencia Switch-Up');
}
