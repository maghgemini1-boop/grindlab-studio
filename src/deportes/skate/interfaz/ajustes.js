// Hoja del engranaje: palabras del skate y atajos del teclado. Gráficos lo conecta lo común
import { hayNovedad } from '../../../comun/base/novedades.js';
import { puedeGrabar } from '../../../comun/video/grabador.js';
import { GLOSARIO } from '../datos/textos.js';

const ATAJOS = [
  ['Espacio', 'Reproducir o pausar'], ['F', 'Sorpréndeme'], ...(puedeGrabar() ? [['G', 'Grabar un video']] : []), ['V', 'Patinador'], ['P', 'Otro lugar'],
  [`1 a ${hayNovedad('dron') ? 7 : 6}`, 'Cambiar la cámara'], ['C', 'Dejar quieta la cámara'], ['R', 'Centrar al personaje'], ['Flechas', 'Mover la cámara'], ['H', 'Ver sin botones']
];
export function conectarAjustes() {
  const llenar = (dl, pares) => dl.replaceChildren(...pares.map(([a, b]) => {
    const fila = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = a;
    dd.textContent = b;
    fila.append(dt, dd);
    return fila;
  }));
  llenar(document.getElementById('glosario'), GLOSARIO);
  llenar(document.querySelector('#atajos dl'), ATAJOS);
}
