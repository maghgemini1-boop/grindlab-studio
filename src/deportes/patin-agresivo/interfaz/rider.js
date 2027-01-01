// Mi rider en el patín: qué trucos se pueden marcar. Cada versión (Soul, Topside, Negative) y cada lado (FS, BS) se marca por su cuenta
import { state } from '../../../comun/estado/estado.js';
import { conectarRider } from '../../../comun/rider/index.js';
import { filaEnPantalla, filtro, trucosDe } from '../estado/tipos.js';
import { mostrarListaTrucos, ponerFiltro, ponerTruco } from './hoja-trucos.js';
import { sumarHoja, verTrucos } from './paneles.js';

export function conectarRiderPatin() {
  conectarRider({
    id: 'patin', sumarHoja, filas: () => trucosDe('all', 'todos'),
    actual: () => (state.switchUpActive ? null : filaEnPantalla(trucosDe('all', 'todos'))), // un combo no es un truco
    verLista(lista) { Object.assign(filtro, { tipo: 'all', nivel: 'todos' }); ponerFiltro({ lista }); verTrucos('lista'); },
    // Con una lista puesta, el truco que se acaba de sacar se queda a la vista hasta volver a filtrar: así se puede deshacer
    alMarcar() { if (state.sheet === 'trucos' && filtro.lista === 'todas') mostrarListaTrucos(); },
    verTruco(clave) { const f = trucosDe('all', 'todos').find(x => x.clave === clave); if (f) ponerTruco(f); }
  });
}
