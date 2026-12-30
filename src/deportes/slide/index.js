/* Slide: derrapes con patines en línea de cuatro ruedas. El motor, el Estudio y las pantallas son los de comun/patines; aquí va solo lo suyo:
   el patín, sus colores y de dónde se parte. */
import { iniciarPatines, prepararPatines } from '../../comun/patines/app/index.js';
import { MUESTRAS } from './datos/muestras.js';
import { DE_FABRICA, opciones, PARTES } from './equipo/colores.js';
import { modeloSlide, pintarPatines } from './equipo/patin.js';

export const SLIDE = {
  id: 'slide', nombre: 'Slide', clases: ['derrape'], modelo: modeloSlide, partes: PARTES, opciones, fabrica: DE_FABRICA, pintar: pintarPatines, muestras: MUESTRAS,
  tipos: [['dosPies', 'Con los dos pies'], ['unPie', 'Con un pie'], ['otros', 'Otros']],
  palabras: [['Derrape', 'Deslizar con las ruedas atravesadas hasta frenar. También se le dice slide'], ['Cruzar', 'El momento en que los patines pasan de rodar a ir atravesados'], ['De canto', 'Cuánto se echa el patín hacia un lado: mientras más, menos agarre'], ['Chasis', 'La pieza que une la bota con las ruedas']]
};
export const prepararSlide = () => prepararPatines(SLIDE);
export const iniciarSlide = iniciarPatines;
