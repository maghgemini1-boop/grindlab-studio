// Lo que el skate agrega al estado de la app
import { state } from '../../../comun/estado/estado.js';

Object.assign(state, {
  activeTrickId: 'kickflip', obstacle: 'suelo',
  pie: 1,          // 1 regular, -1 goofy. Se guarda
  cara: 'bs',      // 'fs' o 'bs', lo que eligió la persona. Se guarda. ledgeSide siempre se calcula de cara y pie (ver guardado.js)
  sorpresa: false, // Sorpréndeme
  // Los leen cine, dron, parques y video. Aquí siempre apagados:
  freeRide: false, descanso: false, seguir: false, recorrido: false, studyPose: false, switchUpActive: false, switchUpQueue: []
});
