/* La lista de trucos por tipo (Soul, Frame, Topside, Negative, Custom) y por nivel. Qué trucos y qué versiones hay lo dice
   trucosParaElegir(); aquí se reparten en su tipo, reciben el nombre que se lee y se ordenan. */
import { state } from '../../../comun/estado/estado.js';
import { marcaDe } from '../../../comun/rider/marcas.js';
import { DIFFICULTY_META } from '../datos/trucos.js';
import { esCategoriaDeVersion, esVersion, getTrickById, idsEnOrden, sePuedeElegir, trucosParaElegir } from './lista-trucos.js';
import { nombreConPostura } from './nombres.js';

const ORDEN_NIVEL = Object.keys(DIFFICULTY_META);
export const NIVELES = { todos: ORDEN_NIVEL, basico: ['basico'], intermedio: ['intermedio'], avanzado: ['avanzado', 'pro'] };
export const filtro = { tipo: 'all', nivel: 'todos', lista: 'todas' }; // lista: una de Mi rider; lo que está elegido en la hoja Trucos
export const hayFiltro = () => filtro.tipo !== 'all' || filtro.nivel !== 'todos' || filtro.lista !== 'todas';
export const nivelDe = t => (DIFFICULTY_META[t.difficulty] ? t.difficulty : 'intermedio');

const fila = ({ t, variacion }) => ({ t, variacion, clave: `${t.id}:${variacion}`, nombre: nombreConPostura(t, variacion) });
// Una versión Topside o Negative va en ese tipo, no en Soul. Custom repite los creados a mano, que están también en el suyo
function esDelTipo({ t, variacion }, tipo) {
  if (tipo === 'all') return true;
  if (tipo === 'custom') return variacion === 'normal' && (t.isCustom || t.family === 'custom');
  return tipo === (variacion === 'normal' ? t.family : variacion);
}
function delTipo(tipo) {
  const filas = trucosParaElegir().filter(x => esDelTipo(x, tipo)).map(fila);
  if (!esCategoriaDeVersion(tipo)) return filas;
  const orden = idsEnOrden(tipo); // en Estudio, Topside y Negative se ordenan por su cuenta
  return filas.sort((a, b) => orden.indexOf(a.t.id) - orden.indexOf(b.t.id));
}
// Lo que dejan ver los filtros, del más fácil al más difícil. Al pedir un tipo, la lista de Mi rider cuenta solo si también se pide
export const trucosDe = (tipo, nivel = filtro.nivel, lista = tipo === undefined ? filtro.lista : 'todas') => delTipo(tipo ?? filtro.tipo)
  .filter(f => NIVELES[nivel].includes(nivelDe(f.t)) && (lista === 'todas' || marcaDe('patin', f.clave) === lista))
  .sort((a, b) => ORDEN_NIVEL.indexOf(nivelDe(a.t)) - ORDEN_NIVEL.indexOf(nivelDe(b.t)));

/* La fila del truco en pantalla: la que se marca, y desde donde parten anterior y siguiente. Una versión que todavía no
   tiene pose guardada no está en ninguna lista: ahí es la de su truco base, salvo en Soul, donde ya no es de los que se ven. */
export function filaEnPantalla(filas) {
  const id = state.activeTrickId, variacion = esVersion(getTrickById(id), state.variation) ? state.variation : 'normal';
  const la = v => filas.find(f => f.t.id === id && f.variacion === v) || null;
  return la(variacion) || (variacion !== 'normal' && filtro.tipo !== 'soul' && !sePuedeElegir(id, variacion) ? la('normal') : null);
}
/* Anterior y siguiente: con un filtro puesto se recorre lo filtrado, en el orden en que se ve. Si el truco en pantalla no
   es de esa lista, siguiente entra por el primero y anterior por el último. Devuelve null si no hay filtro o la lista está
   vacía; ahí se pasa por todos, como siempre. */
export function vecinoFiltrado(delta) {
  const filas = hayFiltro() ? trucosDe() : [], i = filas.indexOf(filaEnPantalla(filas));
  if (!filas.length) return null;
  return i < 0 ? filas.at(delta > 0 ? 0 : -1) : filas[(i + delta + filas.length) % filas.length];
}
