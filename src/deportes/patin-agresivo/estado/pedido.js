/* El truco que pide la dirección: el ▶ de las páginas de contenido abre el visor justo en él.
     /patin#ver=fs-royale                       el nombre de la lista, sin tildes ni mayúsculas y con guiones
     /patin#ver=soul&entrada=alley-oop&giro=180 además, cómo se entra
   Va después del # para que el navegador no baje la app de nuevo por cada truco. Con doble clic en el archivo, después del # va el
   deporte, así que ahí se escribe con ? (index.html?ver=soul#patin). Si el truco no está, se abre como siempre. */
import { trucosDe } from './tipos.js';

export const apodo = nombre => nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ENTRADAS = {
  'de-frente': { startMode: 'regular', entryMode: 'direct' }, fakie: { startMode: 'fakie', entryMode: 'direct' },
  'alley-oop': { startMode: 'regular', entryMode: 'alleyoop' }, truespin: { startMode: 'regular', entryMode: 'truespin' }
};
export function trucoPedido({ hash = '', search = '' }) {
  const pide = [hash.slice(1), search.slice(1)].map(x => new URLSearchParams(x)).find(p => p.get('ver'));
  const fila = pide && trucosDe('all', 'todos').find(f => apodo(f.nombre) === apodo(pide.get('ver')));
  if (!fila) return null;
  const cual = pide.get('entrada'), giro = Number(pide.get('giro'));
  return {
    truco: { activeTrickId: fila.t.id, variation: fila.variacion },
    entrada: Object.hasOwn(ENTRADAS, cual || '') ? { ...ENTRADAS[cual], ...(giro > 0 && { entrySpin: giro }) } : null
  };
}
