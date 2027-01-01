// Mi rider en el skate: qué trucos se pueden marcar
import { state } from '../../../comun/estado/estado.js';
import { conectarRider } from '../../../comun/rider/index.js';
import { trucoPorId, trucosVisibles } from '../estado/lista.js';
import { mostrarTruco } from './index.js';
import { listaPuesta, marcables, mostrarLista, ponerLista } from './lista.js';
import { sumarHoja, verTrucos } from './paneles.js';

export function conectarRiderSkate() {
  conectarRider({
    id: 'skate', sumarHoja, filas: () => trucosVisibles().flatMap(marcables),
    actual() { // uno hecho en Estudio no está en la lista
      const truco = trucoPorId(state.activeTrickId);
      return trucosVisibles().includes(truco) ? marcables(truco).find(m => !m.cara || m.cara === state.cara.toUpperCase()) : null;
    },
    verLista(lista) { ponerLista(lista); verTrucos('lista'); },
    // Con una lista puesta, el truco que se acaba de sacar se queda a la vista hasta volver a filtrar: así se puede deshacer
    alMarcar() { if (state.sheet === 'trucos' && listaPuesta() === 'todas') mostrarLista(); },
    verTruco(clave) { const [id, cara] = clave.split(':'); mostrarTruco(id, { cara, desdeElComienzo: true }); }
  });
}
