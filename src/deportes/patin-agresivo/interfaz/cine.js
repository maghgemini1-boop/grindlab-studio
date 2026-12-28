// Cine se movió a comun: lo usan todos los deportes. Aquí solo se le dice qué truco, o qué combo, está en pantalla
import { deporte } from '../../../comun/base/deporte.js';
import { state } from '../../../comun/estado/estado.js';
export * from '../../../comun/camara/cine.js';

deporte.queSeVe = () => String(state.switchUpActive ? state.switchUpQueue.map(i => i.trickId) : state.activeTrickId);
