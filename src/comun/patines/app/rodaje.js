// Un deporte de patines (quads, slide) para la página Rodaje y los guiones (ver comun/rodaje/motor.js). Sus trucos son las muestras y los de Estudio
import { IS_READ_ONLY } from '../../base/arranque.js';
import { hayNovedad } from '../../base/novedades.js';
import { state } from '../../estado/estado.js';
import { elegir, porNombre } from '../../rodaje/guion.js';
import { conectarMotor } from '../../rodaje/motor.js';
import { filaDe } from '../estudio/ficha.js';
import { detenerBucle, segundosEntre } from './bucle.js';
import { suyo, trucos } from './estado.js';
import { mostrar, ponerAlDia } from './mostrar.js';
import { mostrarControles, setSheet } from './paneles.js';

const LADOS = [['izquierda', 'Obstáculo a la izquierda', 'left'], ['derecha', 'Obstáculo a la derecha', 'right']];
const COMIENZO = 0.05;
export function conectarRodaje(creados) {
  if (IS_READ_ONLY || !hayNovedad('rodaje')) return;
  const todos = () => {
    creados().forEach(t => trucos.set(t.id, filaDe(t)));
    const propios = new Set(creados().map(t => t.id));
    return [...suyo.muestras.map(m => ({ ...trucos.get(m.id), nombre: m.nombre, muestra: true })), ...[...trucos.values()].filter(t => propios.has(t.id))];
  };
  conectarMotor({
    id: suyo.id, congelar: detenerBucle, segundos: () => segundosEntre(0.06, 0.965), caer: null, spots: () => ['suelo', ...[...document.querySelectorAll('#spot-opciones [data-val]')].map(b => b.dataset.val)],
    hojas: { abrir: setSheet, limpiar: () => mostrarControles(false) },
    leer(g) {
      const t = porNombre('un truco', todos().map(x => ({ clave: x.id, nombre: x.nombre, spot: x.spot, spots: x.spots })), g.truco);
      return { ...t, lado: LADOS.find(([id]) => id === elegir('lado', g.lado, LADOS.map(([id]) => id), 'izquierda'))[2] };
    },
    poner({ clave, spot, lado }) {
      Object.assign(state, { ledgeSide: lado, obstacle: spot });
      mostrar(clave, true);
      state.progress = COMIENZO;
      ponerAlDia(true);
    },
    lista: () => ({
      trucos: todos().map(t => ({ clave: t.id, nombre: t.nombre, nivel: t.muestra ? '' : t.nivel, tipo: t.tipo, muestra: Boolean(t.muestra), propio: !t.muestra, spots: t.spots, spot: t.spot })),
      tipos: suyo.tipos.map(([id, nombre]) => ({ id, nombre })), niveles: suyo.niveles.map(([id, nombre]) => ({ id, nombre })), lados: LADOS.map(([id, nombre]) => ({ id, nombre })), seCae: false
    })
  });
}
