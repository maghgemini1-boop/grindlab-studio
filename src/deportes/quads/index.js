/* Quads: patines de cuatro ruedas, dos adelante y dos atrás. El motor, el Estudio y las pantallas son los de comun/patines; aquí va solo lo
   suyo: el patín, sus colores y de dónde se parte. */
import { iniciarPatines, prepararPatines } from '../../comun/patines/app/index.js';
import { MUESTRAS } from './datos/muestras.js';
import { DE_FABRICA, opciones, PARTES } from './equipo/colores.js';
import { modeloQuad, pintarPatines } from './equipo/patin.js';

export const QUADS = {
  id: 'quads', nombre: 'Quads', clases: ['obstaculo', 'piso'], modelo: modeloQuad, partes: PARTES, opciones, fabrica: DE_FABRICA, pintar: pintarPatines, muestras: MUESTRAS,
  tipos: [['grinds', 'Grinds'], ['slides', 'Slides'], ['saltos', 'Saltos'], ['otros', 'Otros']],
  palabras: [['Placa', 'La base de metal o plástico que une la bota con los ejes'], ['Ejes', 'Los dos fierros donde van las ruedas, también llamados trucks'], ['Taco', 'El bloque entre los ejes, para deslizar atravesado'], ['Freno', 'La goma de la punta, o toe stop'], ['Borde', 'El canto del cajón o el tubo de la baranda']]
};
export const prepararQuads = () => prepararPatines(QUADS);
export const iniciarQuads = iniciarPatines;
