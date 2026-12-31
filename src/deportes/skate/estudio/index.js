/* El Estudio del skate: le cuenta a comun/estudio/panel.js qué se puede mover, de dónde se parte y cómo se muestra. */
import { crearEstudio } from '../../../comun/estudio/panel.js';
import { state } from '../../../comun/estado/estado.js';
import { irAlMomento } from '../base/bucle.js';
import { olvidarTruco } from '../motor/dibujar.js';
import { FAMILIAS, NIVELES, propios, sePuedeEn, trucosVisibles } from '../estado/lista.js';
import { ponerToma, tomaPuesta } from '../../../comun/interfaz/hoja-camara.js';
import { cambiarPostura, mostrarTruco, ponerAlDia } from '../interfaz/index.js';
import { pintarReproduccion, ponerVelocidad } from '../interfaz/reproduccion.js';
import { CLASES, GRUPOS, LUGARES, ZONAS } from './campos.js';
import { ESQUEMA_SKATE } from './esquema.js';
import { deLaPostura, delGesto, FABRICA, fichaDe, filaDe } from './ficha.js';

const claseDe = t => (!t.apoyo ? 'piso' : t.apoyo.en === 'ruedasTras' ? 'manual' : 'obstaculo');
const TIPO = { piso: 'saltos', obstaculo: 'grinds', manual: 'equilibrio' };
const CERO = { piso: ['Un salto simple, sin giros', {}], obstaculo: ['La tabla derecha sobre el borde', deLaPostura('centro')], manual: ['La nariz arriba, sobre las ruedas de atrás', deLaPostura('manual')] };
function bases(clase) {
  const [detalle, cambios] = CERO[clase];
  return [{ nombre: 'Desde cero', detalle, crear: () => ({ ficha: { ...FABRICA, ...cambios, clase }, toques: {}, tipo: TIPO[clase], nivel: 'basico' }) },
    ...trucosVisibles().filter(t => claseDe(t) === clase).map(t => ({
      nombre: `Copiar ${t.nombre}`, llamado: `${t.nombre} mío`, detalle: `${FAMILIAS[t.familia]} · ${NIVELES[t.nivel]}`,
      crear: () => ({ ficha: fichaDe(t, sePuedeEn(t, state.obstacle) ? state.obstacle : t.spot), toques: {}, tipo: t.familia, nivel: t.nivel })
    }))];
}
// Lo que cambia junto con lo elegido, para que nunca quede algo a medias
function alElegir(clave, v, ficha) {
  if (clave === 'gesto') return delGesto(v);
  if (clave === 'puesta') return deLaPostura(v);
  if (clave === 'clase' && v !== ficha.clase) return v === 'manual' ? deLaPostura('manual') : v === 'obstaculo' ? deLaPostura('centro') : null;
  // Un flip necesita que un pie patee y un shove que el otro barra: si no lo hacían, lo hacen
  const hacia = (cual, signo, cuanto) => (Math.sign(ficha[cual]) === signo ? null : { [cual]: signo * (Math.abs(ficha[cual]) || cuanto) });
  if (clave === 'flip' && v) return hacia('patea', -Math.sign(v), v > 0 ? 11 : 15);
  if (clave === 'shove' && v) return hacia('barre', Math.sign(v), 8);
  return null;
}
function poner(truco) { propios.set(truco.id, filaDe(truco)); olvidarTruco(); }
const taller = {
  nombre: 'skate', nombres: { patin: 'patín', skate: 'skate' }, esquema: ESQUEMA_SKATE, grupos: GRUPOS, zonas: ZONAS, clases: CLASES, bases, alElegir,
  mostrar(truco, desdeElComienzo) { poner(truco); mostrarTruco(truco.id, { desdeElComienzo, deEstudio: true }); },
  refrescar(truco) {
    poner(truco);
    if (sePuedeEn(propios.get(truco.id), state.obstacle)) ponerAlDia(false); else mostrarTruco(truco.id, { deEstudio: true });
  },
  soltar(id) { propios.delete(id); mostrarTruco(trucosVisibles()[0].id, { deEstudio: true }); },
  vistas() {
    const truco = propios.get(state.activeTrickId), van = [{ nombre: 'Postura', opciones: [[1, 'Regular'], [-1, 'Goofy']], valor: state.pie, poner: cambiarPostura }];
    if (truco && truco.cara) van.push(
      { nombre: 'Cómo llega', opciones: [['fs', 'Frontside'], ['bs', 'Backside']], valor: state.cara, poner: cara => mostrarTruco(truco.id, { cara, deEstudio: true }) },
      { nombre: 'Lugar', opciones: LUGARES.filter(([l]) => truco.spots.includes(l)), valor: state.obstacle, poner: spot => mostrarTruco(truco.id, { spot, deEstudio: true }) });
    return [...van, { nombre: 'Cámara', opciones: [['34', 'Tres cuartos'], ['feet', 'Pies'], ['front', 'Frente'], ['top', 'Arriba']], valor: tomaPuesta(), poner: ponerToma }];
  },
  reloj: {
    leer: () => state.progress, ir: irAlMomento, enMarcha: () => state.playing, velocidad: ponerVelocidad,
    marcha(si) { state.playing = si; pintarReproduccion(); },
    alternar: () => document.getElementById('btn-play-pause').click()
  }
};
let estudio = null;
export const abrirEstudio = () => estudio.abrir(), cerrarEstudio = () => estudio.cerrar(), avisarEstudio = id => { if (estudio) estudio.seVe(id); };
// Los creados, listos para mostrarse como cualquiera (para Rodaje)
export const trucosDeEstudio = () => (estudio ? estudio.trucos() : []).map(t => { poner(t); return propios.get(t.id); });
export function conectarEstudio() {
  const caja = document.createElement('div');
  caja.id = 'panel-estudio-comun';
  caja.className = 'hidden';
  document.getElementById('side-panel-scroll').append(caja);
  estudio = crearEstudio(taller, caja);
}
