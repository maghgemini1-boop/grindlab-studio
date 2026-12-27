/* El botón Atrás del teléfono cierra lo que está abierto (una hoja, o Grabar) en vez de salir a la página de inicio. Cada cosa abierta
   es una entrada más en el historial, con la misma dirección. `capa`, en su estado, dice cuántas nuestras hay hasta ahí. */
const abiertas = [];   // de abajo hacia arriba: [nombre, cómo se cierra]
let espera = false;    // ya se pidió retroceder y el navegador todavía no lo hace
let alTerminar = null; // lo que quedó para cuando no haya ninguna

const cuantas = () => (window.history.state && window.history.state.capa) || 0;
// Deja en el historial tantas entradas nuestras como cosas abiertas
function calzar() {
  if (espera) return;
  try {
    while (cuantas() < abiertas.length) window.history.pushState({ ...window.history.state, capa: cuantas() + 1 }, '');
  } catch (_) { return; } // el navegador puede negarse si son demasiadas seguidas: Atrás saldrá, como sin esto
  if (cuantas() > abiertas.length) { espera = true; window.history.go(abiertas.length - cuantas()); return; }
  if (!abiertas.length && alTerminar) { const sigue = alTerminar; alTerminar = null; sigue(); }
}
export function ponerCapa(nombre, cerrar) {
  if (abiertas.some(([n]) => n === nombre)) return;
  abiertas.push([nombre, cerrar]);
  calzar();
}
export function quitarCapa(nombre) {
  const i = abiertas.findIndex(([n]) => n === nombre);
  if (i < 0) return;
  abiertas.splice(i, 1);
  calzar();
}
const cerrarHasta = n => { while (abiertas.length > n) abiertas.pop()[1](); };

export function conectarAtras() {
  window.addEventListener('popstate', () => {
    if (!espera) cerrarHasta(cuantas()); // Atrás. Con Adelante no se vuelve a abrir nada: calzar() regresa
    espera = false;
    calzar();
  });
  /* "Deporte" vuelve al inicio con una sola entrada hacia atrás (ver publico/plantillas/inicio.html): si hay algo abierto se cierra
     primero, y el toque se repite */
  document.addEventListener('click', e => {
    const enlace = e.target.closest && e.target.closest('a[data-ir-inicio]');
    if (!enlace || !(cuantas() || espera) || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    alTerminar = () => enlace.click();
    cerrarHasta(0);
    calzar();
  }, true);
  calzar(); // si se recargó con algo abierto, su entrada quedó suelta
}
