// "Grabar" vive en comun/video/grabar.js. Aquí va lo que el skate le presta: su bucle y lo que dice la ficha
import { conectarGrabar } from '../../../comun/video/grabar.js';
import { detenerBucle, pasoEscena, segundosEntre } from '../base/bucle.js';
import { state } from '../../../comun/estado/estado.js';
import { ponerCapa, quitarCapa } from '../../../comun/interfaz/atras.js';
import { elNivel, elTitulo } from './ficha.js';
import { despertar } from './mirando.js';

const leerFicha = () => ({ nombre: elTitulo.textContent, nivel: { texto: elNivel.textContent, color: getComputedStyle(elNivel).backgroundColor }, cadena: [] });
// El video es una vuelta de este truco: mientras se graba, Sorpréndeme no lo cambia
function prestar() {
  const { sorpresa } = state;
  state.sorpresa = false;
  return () => { state.sorpresa = sorpresa; };
}
function detener() {
  const seguir = detenerBucle();
  ponerCapa('grabar', () => document.getElementById('grabadora').close());
  return () => { seguir(); despertar(); };
}
export function conectarVideo() {
  const dialogo = document.getElementById('grabadora');
  conectarGrabar({ detener, pasoEscena, segundosEntre, leerFicha, prestar });
  dialogo.addEventListener('close', () => quitarCapa('grabar'));
}
