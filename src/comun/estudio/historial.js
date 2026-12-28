// Deshacer y rehacer: un historial por truco. Todo el arrastre de un control cuenta como un solo paso
const A_LO_MAS = 80, porTruco = new Map();
const de = id => { if (!porTruco.has(id)) porTruco.set(id, { antes: [], despues: [] }); return porTruco.get(id); };
export function anotarPaso(id, estado) {
  const h = de(id);
  if (h.antes.at(-1) === estado) return;
  h.antes.push(estado);
  if (h.antes.length > A_LO_MAS) h.antes.shift();
  h.despues.length = 0;
}
// sentido: -1 deshace, 1 rehace. actual: cómo está ahora. Devuelve a qué volver, o null
export function moverPaso(id, sentido, actual) {
  const { antes, despues } = de(id), [desde, hacia] = sentido < 0 ? [antes, despues] : [despues, antes];
  while (desde.length && desde.at(-1) === actual) desde.pop();
  if (!desde.length) return null;
  hacia.push(actual);
  return desde.pop();
}
export const puede = (id, sentido) => { const h = de(id); return (sentido < 0 ? h.antes : h.despues).length > 0; };
export const olvidar = id => porTruco.delete(id);
