// El Estudio de un deporte de patines: le cuenta a comun/estudio/panel.js qué se mueve, de dónde se parte y cómo se muestra
import { crearEstudio } from '../../estudio/panel.js';
import { state } from '../../estado/estado.js';
import { ponerToma, tomaPuesta } from '../../interfaz/hoja-camara.js';
import { sePuedeEn, suyo, trucos } from '../app/estado.js';
import { irAlMomento } from '../app/bucle.js';
import { cambiarLado, irA, mostrar, ponerAlDia } from '../app/mostrar.js';
import { pintarReproduccion, ponerVelocidad } from '../app/paneles.js';
import { CONTROLES, LUGARES, ZONAS } from './campos.js';
import { alElegir, filaDe, momentosDe } from './ficha.js';

export const esquemaDe = () => ({ deporte: suyo.id, tipos: suyo.tipos, niveles: suyo.niveles, campos: suyo.campos.campos, controles: CONTROLES, momentos: momentosDe });
const bases = clase => suyo.muestras.filter(m => ({ ...suyo.campos.fabrica, ...m.ficha }).clase === clase).map(m => ({ nombre: m.nombre, detalle: m.detalle, crear: () => ({ ficha: { ...suyo.campos.fabrica, ...m.ficha }, toques: {}, tipo: m.tipo, nivel: 'basico' }) }));
export function conectarEstudio() {
  const caja = document.createElement('div');
  caja.id = 'panel-estudio-comun';
  caja.className = 'hidden';
  document.getElementById('side-panel-scroll').append(caja);
  return crearEstudio({
    nombre: suyo.nombre.toLowerCase(), nombres: { patin: 'patín', skate: 'skate', quads: 'quads', slide: 'slide' }, esquema: esquemaDe(), grupos: suyo.campos.grupos, zonas: ZONAS, clases: suyo.campos.clases, bases, alElegir,
    mostrar(t, desdeElComienzo) { trucos.set(t.id, filaDe(t)); mostrar(t.id, desdeElComienzo); },
    refrescar(t) { trucos.set(t.id, filaDe(t)); if (sePuedeEn(trucos.get(t.id), state.obstacle)) ponerAlDia(false); else mostrar(t.id, false); },
    soltar(id) { mostrar(suyo.muestras[0].id, true); trucos.delete(id); },
    vistas() {
      const { spots } = trucos.get(state.activeTrickId), van = [{ nombre: 'Lado', opciones: trucos.get(state.activeTrickId).clase === 'obstaculo' ? [['left', 'Obstáculo a la izquierda'], ['right', 'A la derecha']] : [['left', 'Normal'], ['right', 'En espejo']], valor: state.ledgeSide, poner: cambiarLado }];
      if (spots.length > 1) van.push({ nombre: 'Lugar', opciones: LUGARES.filter(([l]) => spots.includes(l)), valor: state.obstacle, poner: irA });
      return [...van, { nombre: 'Cámara', opciones: [['34', 'Tres cuartos'], ['feet', 'Pies'], ['front', 'Frente'], ['top', 'Arriba']], valor: tomaPuesta(), poner: ponerToma }];
    },
    reloj: { leer: () => state.progress, ir: irAlMomento, enMarcha: () => state.playing, velocidad: ponerVelocidad, marcha(si) { state.playing = si; pintarReproduccion(); }, alternar: () => document.getElementById('btn-play-pause').click() }
  }, caja);
}
