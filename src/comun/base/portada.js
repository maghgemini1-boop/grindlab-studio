// Portada de carga: la pone construir.mjs (ver src/publico/plantillas/portada.html) y se retira cuando la escena ya se ve
const portada = document.getElementById('portada');

export const alAbrir = []; // lo que espera a que la escena ya se vea; corre una sola vez
export function quitarPortada() {
  alAbrir.splice(0).forEach(f => f());
  if (!portada || portada.classList.contains('lista')) return;
  portada.classList.remove('lenta', 'fallo'); // pudo demorarse más de la cuenta y abrir igual
  portada.classList.add('lista');
  setTimeout(() => portada.remove(), 700); // lo que dura el fundido
}
// Solo para errores de nuestro arranque: uno suelto de una extensión o del navegador no impide abrir
export function falloPortada(error) {
  console.error('[GrindLab] No se pudo abrir:', error);
  if (!portada || portada.classList.contains('lista')) return;
  portada.classList.remove('lenta');
  portada.classList.add('fallo');
}
