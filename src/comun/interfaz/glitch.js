/* El golpe de glitch en los títulos: cuando cambia el truco o la hoja, el nombre entra cortado un instante (0,34 s) y queda quieto.
   La animación está en estilos/tema-rayo.css. Con "reducir movimiento" no se ve (ver app.css). */
import { hayNovedad } from '../base/novedades.js';
import { IS_READ_ONLY } from '../base/arranque.js';

export function conectarGlitch(ids = ['hud-trick-title', 'sheet-title']) {
  if (!IS_READ_ONLY || !hayNovedad('colores')) return;
  ids.forEach(id => {
    const titulo = document.getElementById(id);
    let antes = titulo.textContent;
    titulo.addEventListener('animationend', () => titulo.classList.remove('falla'));
    new MutationObserver(() => {
      if (titulo.textContent === antes) return;
      antes = titulo.textContent;
      titulo.classList.remove('falla');
      void titulo.offsetWidth; // vuelve a partir aunque la anterior no haya terminado
      titulo.classList.add('falla');
    }).observe(titulo, { childList: true, characterData: true, subtree: true });
  });
}
