/* Trabajo pesado por turnos. Entre una pieza y otra se le devuelve el control al navegador: así la portada sigue
   viva y el teléfono no cree que la página se colgó. En una pestaña de fondo no se espera, porque ahí cada pausa
   dura un segundo entero. */
const TURNO = 40; // ms seguidos antes de soltar
let desde = performance.now();

export async function ceder() {
  if (document.hidden || performance.now() - desde < TURNO) return;
  await new Promise(listo => setTimeout(listo));
  desde = performance.now();
}
