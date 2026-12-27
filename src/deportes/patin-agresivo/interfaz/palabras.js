// Las palabras del patín, dichas simple: el glosario de Ajustes y la línea bajo cada grupo de "Variar"
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';

// El mismo botón: en la página pública invita; en Estudio se llama por su nombre
export const NOMBRE_FREE_RIDE = IS_READ_ONLY ? 'Sorpréndeme' : 'Free ride';
export const GLOSARIO = [
  ['Grindear', 'Deslizarse con los patines sobre un borde o una baranda.'],
  ['Soul', 'La suela: la parte plana que sobresale al costado de la bota.'],
  ['H-Block', 'El bloque del centro del patín, entre las ruedas.'],
  ['Frame o Groove', 'Trucos que se apoyan en el centro o en los bordes del patín, sin la suela.'],
  ['Frontside y Backside', 'Entrar de frente o de espaldas al obstáculo.'],
  ['Topside', 'El pie pasa por encima y se apoya desde el otro lado.'],
  ['Negative', 'Apoyar la suela de adentro en vez de la de afuera.'],
  ['Fakie', 'Llegar rodando hacia atrás.'],
  ['Alley-Oop', 'Saltar girando hacia el obstáculo.'],
  ['Truespin', 'Saltar girando a ciegas, dándole la espalda.'],
  ['Combo', 'Cambiar de truco sin bajarse. También se dice switch-up.']
];
// Los tipos de truco, bajo los filtros de la lista: con qué parte del patín se apoya cada uno
export const TIPOS = {
  all: 'Cada tipo apoya otra parte del patín.',
  soul: 'Apoyas la suela, la parte plana al costado de la bota.',
  groove: 'Apoyas el centro o los bordes del patín, sin la suela.',
  topside: 'El pie pasa por encima y apoya el borde de afuera.',
  negative: 'Como un Soul, pero sobre la suela de adentro.',
  custom: 'Creados a mano en GrindLab. Están también en su tipo.'
};
// Otros nombres con que se busca un tipo
export const TAMBIEN = { groove: 'groove frame', topside: 'topside top side', negative: 'negative negativo' };
export const LADO = { fs: 'frontside', bs: 'backside' };
// Lo que pasa con cada opción elegida, contado como se ve en pantalla
const EXPLICA = {
  postura: {
    normal: 'El truco tal como es.', topside: 'El pie pasa por encima y se apoya desde el otro lado.', negative: 'Apoya la suela de adentro en vez de la de afuera.',
    fs: 'Entra de frente al obstáculo.', bs: 'Entra de espaldas al obstáculo.'
  },
  llega: { regular: 'Llega rodando hacia adelante.', fakie: 'Llega rodando hacia atrás.' },
  entra: { direct: 'Salta derecho al obstáculo.', alleyoop: 'Salta girando hacia el obstáculo.', truespin: 'Salta girando a ciegas, dándole la espalda.' }
};
export function explicar(elegido) {
  document.querySelectorAll('.que-es').forEach(p => { p.textContent = EXPLICA[p.dataset.explica][elegido[p.dataset.explica]] || ''; });
}
