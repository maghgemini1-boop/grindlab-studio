// La primera vez que se abre el skate, un sticker dice qué es esto. Lo llama mirando.js cuando la escena ya se ve fluida
import { state } from '../../../comun/estado/estado.js';
import { primeraVisita } from '../estado/guardado.js';

const SE_VE = 3600;
export function saludar() {
  if (!primeraVisita(true) || state.sheet || state.sorpresa) return;
  const sticker = document.getElementById('bienvenida');
  const quitar = () => {
    clearTimeout(reloj);
    window.removeEventListener('pointerdown', quitar, true);
    sticker.classList.remove('visible');
  };
  const reloj = setTimeout(quitar, SE_VE);
  sticker.classList.add('visible');
  window.addEventListener('pointerdown', quitar, true);
}
