// Hoja del engranaje: gráficos, palabras del patín y atajos del teclado
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { GLOSARIO, NOMBRE_FREE_RIDE } from './palabras.js';

const ATAJOS = [
  ['Espacio', 'Reproducir o pausar'], ['F', NOMBRE_FREE_RIDE], ['V', 'Patinador'], ['U', 'Combos'], ['P', 'Otro lugar'], ['B', 'Descansar en la banca'],
  ['1 a 7', 'Cambiar la cámara'], ['C', 'Dejar quieta la cámara'], ['R', 'Centrar al patinador'], ['Flechas', 'Mover la cámara'], ['H', 'Ver sin botones']
];
export function conectarAjustes() {
  const llenar = (dl, pares) => dl.append(...pares.map(([a, b]) => {
    const fila = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = a;
    dd.textContent = b;
    fila.append(dt, dd);
    return fila;
  }));
  llenar(document.getElementById('glosario'), GLOSARIO);
  llenar(document.querySelector('#atajos dl'), IS_READ_ONLY ? ATAJOS : [...ATAJOS, ['M', 'Estudio']]);
}
