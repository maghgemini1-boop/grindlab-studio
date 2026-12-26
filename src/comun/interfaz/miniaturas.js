/* Miniaturas del vestidor. Contrato: src/miniaturas/<prop>.webp es una tira horizontal con un cuadro de 96x96 por
   opción, en el orden de avatar/opciones.js (elenco.webp, en el orden de avatar/elenco.js).
   Al construir, este require con patrón mete solo las tiras que existan en la carpeta: agregar una no pide tocar código.
   Si una no está, la ficha usa el dibujo de dibujos.js. */
import { dibujar, retrato } from './dibujos.js';

// "No llevar nada" se ve igual en todas las características, haya tira o no
const QUITAR = '<svg viewBox="0 0 96 96" aria-hidden="true" focusable="false" fill="none" stroke="#0b0813" stroke-width="8" stroke-linecap="round"><circle cx="48" cy="48" r="23"/><path d="M32 64 64 32"/></svg>';
const tiras = {};
function tira(prop) {
  if (prop in tiras) return tiras[prop];
  let url = null;
  try { url = require(`../../miniaturas/${prop}.webp`); } catch (_) { /* todavía no hay tira de esta característica */ }
  if (url && typeof url !== 'string') url = url.default || null;
  return (tiras[prop] = url);
}

/* Cuadro con la miniatura de una opción. `indice` y `total`: su lugar en la tira; `av`: el personaje puesto.
   Los dibujos no llevan nada escrito por el usuario: salen de las tablas de opciones. */
export function miniatura(prop, val, indice, total, av) {
  const cuadro = document.createElement('span');
  cuadro.className = 'mini';
  const url = val === 'none' ? null : tira(prop);
  if (val === 'none') {
    cuadro.classList.add('mini-quitar');
    cuadro.innerHTML = QUITAR;
  } else if (url) {
    cuadro.classList.add('mini-tira');
    cuadro.style.backgroundImage = `url("${url}")`;
    cuadro.style.backgroundSize = `${total * 100}% 100%`;
    cuadro.style.backgroundPosition = `${total > 1 ? (indice / (total - 1)) * 100 : 0}% 0`;
  } else cuadro.innerHTML = prop === 'elenco' ? retrato(av) : dibujar(prop, val, av);
  return cuadro;
}
