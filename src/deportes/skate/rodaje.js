// El skate para la página Rodaje y los guiones (ver comun/rodaje/motor.js). Nunca cambia ni guarda un truco
import { IS_READ_ONLY } from '../../comun/base/arranque.js';
import { hayNovedad } from '../../comun/base/novedades.js';
import { state } from '../../comun/estado/estado.js';
import { elegir, porNombre } from '../../comun/rodaje/guion.js';
import { conectarMotor } from '../../comun/rodaje/motor.js';
import { detenerBucle, segundosEntre } from './base/bucle.js';
import { noPedirCaida, pedirCaida } from './cuerpo/caida.js';
import { ponerLado } from './estado/guardado.js';
import { FAMILIAS, NIVELES, nivelDe, tieneCaras, trucosVisibles } from './estado/lista.js';
import { trucosDeEstudio } from './estudio/index.js';
import { mostrarTruco, ponerAlDia } from './interfaz/index.js';
import { mostrarControles, setSheet } from './interfaz/paneles.js';
import { pararSorpresa } from './interfaz/sorprendeme.js';

const PIES = [['regular', 'Regular', 1], ['goofy', 'Goofy', -1]], CARAS = [['fs', 'Frontside'], ['bs', 'Backside']];
const ficha = (t, propio = false) => ({ clave: t.id, nombre: t.nombre, nivel: nivelDe(t), tipo: t.familia, propio, spots: t.spots, spot: t.spot, caras: tieneCaras(t) ? CARAS.map(([id]) => id) : [], cara: t.cara });
const todos = () => { const suyos = trucosDeEstudio(); return [...trucosVisibles().map(t => ficha(t)), ...suyos.map(t => ficha(t, true))]; };

function leer(g) {
  const t = porNombre('un truco', todos(), g.truco), pie = PIES.find(([id]) => id === elegir('pies', g.pies, PIES.map(([id]) => id), 'regular'));
  return { id: t.clave, cara: t.caras.length ? elegir('cara', g.cara, t.caras, t.cara) : undefined, pie: pie[2], spot: t.spot, spots: t.spots };
}
function poner({ id, cara, pie, spot }) {
  noPedirCaida();
  state.pie = pie;
  mostrarTruco(id, { cara, spot, desdeElComienzo: true, sorpresa: true }); // sorpresa: no lo guarda como el último visto
  state.progress = 0.05;
  ponerLado();
  ponerAlDia(true);
}
export function conectarRodajeSkate() {
  if (IS_READ_ONLY || !hayNovedad('rodaje')) return;
  conectarMotor({
    id: 'skate', leer, poner, antes: pararSorpresa, congelar: detenerBucle, segundos: () => segundosEntre(0.06, 0.965), caer: hayNovedad('caidaSkate') ? () => pedirCaida(0.5) : null,
    spots: () => [...document.querySelectorAll('#spot-opciones [data-val]')].map(b => b.dataset.val), hojas: { abrir: setSheet, limpiar: () => mostrarControles(false) },
    lista: () => ({
      trucos: todos(), tipos: Object.entries(FAMILIAS).map(([id, nombre]) => ({ id, nombre })), niveles: Object.entries(NIVELES).map(([id, nombre]) => ({ id, nombre })),
      pies: PIES.map(([id, nombre]) => ({ id, nombre })), caras: CARAS.map(([id, nombre]) => ({ id, nombre })), seCae: hayNovedad('caidaSkate')
    })
  });
}
