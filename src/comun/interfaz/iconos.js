// Íconos del trazo común (los dibujos están al comienzo de index.html) y botones que se repiten
export const icono = nombre => `<svg class="icono" aria-hidden="true"><use href="#i-${nombre}" /></svg>`;

export function crearBoton(clase, texto = '', dibujo = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = clase;
  if (dibujo) b.innerHTML = dibujo;
  if (texto) {
    const t = document.createElement('span');
    t.textContent = texto;
    b.append(t);
  }
  return b;
}
// Deja a la vista la ficha elegida de una tira horizontal, sin mover el resto de la hoja
export function mostrarEnTira(tira, hijo) {
  if (!hijo) return;
  const a = tira.getBoundingClientRect(), b = hijo.getBoundingClientRect();
  if (b.left < a.left + 12 || b.right > a.right - 12) tira.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
}
