// Qué truco sale: uno al azar de los que dejan los filtros, sin repetir hasta que hayan salido todos. `vistos` son las claves que ya salieron
export function sortear(filas, vistos, azar = Math.random) {
  let quedan = filas.filter(f => !vistos.includes(f.clave)), ya = vistos;
  if (!quedan.length) { // salieron todos: se empieza de nuevo, sin repetir el último
    ya = vistos.slice(-1);
    quedan = filas.filter(f => !ya.includes(f.clave));
    if (!quedan.length) { quedan = filas; ya = []; }
  }
  const fila = quedan[Math.floor(azar() * quedan.length)];
  return [fila, fila ? [...ya, fila.clave] : ya];
}
// Las filas que pasan los filtros. niveles: los elegidos. sin: las familias apagadas
export const filtrar = (filas, { niveles, sin }) => filas.filter(f => niveles.includes(f.nivel) && !sin.includes(f.familia));

/* Los adornos que lleva este truco (fakie, giros, cambio…), de los que se permitieron. A veces ninguno, y nunca más de dos: con todos
   encendidos saldría cualquier cosa */
const VECES = 0.38, A_LO_MAS = 2;
export function adornos(extras, azar = Math.random) {
  const orden = extras.map(e => [azar(), e]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return orden.filter(() => azar() < VECES).slice(0, A_LO_MAS);
}
