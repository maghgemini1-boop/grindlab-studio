/* Ya está el parque y se sabe con qué luces se verá: se le encargan sus materiales a la gráfica, que los prepara
   mientras aquí se arma el personaje. Va en main.js justo después de los ambientes. */
import { applyQuality } from '../base/calidad.js';
import { adelantarMateriales } from './escena.js';

applyQuality(); // apaga las luces que no usa la calidad baja: cambian cómo se prepara cada material
adelantarMateriales();
