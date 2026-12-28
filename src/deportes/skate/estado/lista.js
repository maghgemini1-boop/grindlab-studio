// Qué trucos se ven, cómo se llaman y cuál sigue
import { EN_LABORATORIO } from '../../../comun/base/novedades.js';
import { infoDe } from '../../../comun/parque/medidas.js';
import { TRUCOS } from '../datos/trucos.js';

// Los que todavía no están listos se ven solo en laboratorio, con ?borradores=1 en la dirección. Con el skate ya lanzado, tampoco los ve el público
const BORRADORES = EN_LABORATORIO && new URLSearchParams(window.location.search).get('borradores') === '1';
const visibles = TRUCOS.filter(t => t.listo || BORRADORES);

export const trucosVisibles = () => visibles;
/* Los hechos en Estudio no están en la lista, pero se pueden mostrar igual que los demás: id -> el truco, como lo lee el motor */
export const propios = new Map();
export const trucoPorId = id => TRUCOS.find(t => t.id === id) || propios.get(id);

export const NIVELES = { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado', pro: 'Pro' };
export const FAMILIAS = { saltos: 'Saltos', flips: 'Flips', equilibrio: 'Equilibrio', grinds: 'Grinds', slides: 'Slides' };
export const nivelDe = (truco, cara) => (truco.cara && truco[cara] && truco[cara].nivel) || truco.nivel;

// Los de obstáculo tienen dos caras; en el piso el nombre ya lo dice todo
export const tieneCaras = truco => Boolean(truco.cara);
export const nombreCompleto = (truco, cara) => (tieneCaras(truco) ? `${cara.toUpperCase()} ${truco.nombre}` : truco.nombre);
export const sePuedeEn = (truco, spot) => truco.spots.includes(spot);
export const trucoVecino = (id, paso) => visibles[(Math.max(0, visibles.findIndex(t => t.id === id)) + paso + visibles.length) % visibles.length];
// Al cambiar de lugar, el truco que se ofrece si el de ahora no se puede ahí
export const trucoPara = spot => trucoPorId(infoDe(spot).libre ? 'kickflip' : 'fiftyFifty');
