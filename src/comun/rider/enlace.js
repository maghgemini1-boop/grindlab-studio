/* El enlace de Mi rider: lleva el apodo, el personaje y los trucos de Me sale y En eso estoy. Algún día no va: eso es de cada uno.
   Todo viaja dentro del propio enlace, después del #, que el navegador no manda a ningún servidor. Por eso es una foto del momento.
   Los enlaces ya mandados tienen que seguir abriendo: si cambia la forma, sube VERSION y se siguen leyendo las anteriores. */
import { DEFAULT_AVATAR, normalizeAvatarConfig } from '../avatar/opciones.js';
import { DEPORTES_RIDER, limpiarRider } from './marcas.js';

const VERSION = 1, MARCA = '#r=', LARGO = 12000, SE_MANDAN = ['sale', 'proceso'];
const aTexto = datos => { let s = ''; new TextEncoder().encode(JSON.stringify(datos)).forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const deTexto = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))));

// Lo que va después de la dirección. Del personaje, solo lo que se aparta del básico
export function colaDeEnlace({ apodo, deportes, marcas }, avatar) {
  const suyos = Object.fromEntries(deportes.map(d => [d, SE_MANDAN.map(l => Object.keys(marcas[d]).filter(k => marcas[d][k].lista === l))]));
  return MARCA + aTexto([VERSION, apodo, suyos, Object.fromEntries(Object.entries(avatar).filter(([k, v]) => DEFAULT_AVATAR[k] !== v))]);
}
// { apodo, avatar, listas: { patin: { sale: [claves], proceso: [claves] } } }, o null si no es uno de estos. Lo pudo escribir cualquiera
export function leerCola(hash) {
  if (typeof hash !== 'string' || !hash.startsWith(MARCA) || hash.length > LARGO) return null;
  try {
    const [version, apodo, suyos, avatar] = deTexto(hash.slice(MARCA.length));
    if (version !== VERSION || !suyos || typeof suyos !== 'object') return null;
    const deportes = DEPORTES_RIDER.map(([id]) => id).filter(d => Array.isArray(suyos[d])), marcas = {};
    deportes.forEach(d => { marcas[d] = Object.fromEntries(SE_MANDAN.flatMap((lista, i) => (Array.isArray(suyos[d][i]) ? suyos[d][i] : []).map(k => [String(k), { lista }]))); });
    if (!deportes.length) return null;
    const sano = limpiarRider({ apodo, deportes, marcas });
    return { apodo: sano.apodo, avatar: normalizeAvatarConfig(avatar), listas: Object.fromEntries(deportes.map(d => [d, Object.fromEntries(SE_MANDAN.map(l => [l, Object.keys(sano.marcas[d]).filter(k => sano.marcas[d][k].lista === l)]))])) };
  } catch (_) { return null; }
}
