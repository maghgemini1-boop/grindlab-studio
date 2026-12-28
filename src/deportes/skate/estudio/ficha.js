/* De la ficha de Estudio (centímetros y nombres) a la fila que lee el motor, igual a las de datos/trucos.js, y al revés: copiar un truco
   del catálogo es escribir su ficha. Sin pantalla: lo revisa pruebas/skate-estudio.test.mjs. */
import { curvasDe } from '../../../comun/estudio/formato.js';
import { infoDe } from '../../../comun/parque/medidas.js';
import { CADERAS } from '../cuerpo/caderas.js';
import { estiloDe } from '../cuerpo/estilo.js';
import { PUESTAS } from '../datos/puestas.js';
import { apoyoDe, PUNTO } from '../motor/apoyos.js';
import { RAD } from '../motor/signos.js';
import { CAMPOS, CONTROLES } from './campos.js';

export const FABRICA = Object.fromEntries(CAMPOS.map(c => [c.clave, c.base]));
const cm = m => Math.round(m * 1000) / 10;

/* --- Los momentos: dónde se detiene cada uno, en la vuelta de motor/fases.js --- */
const m = (id, nombre, p, mas) => ({ id, nombre, p, ...mas });
const MOMENTOS = {
  piso: f => [m('carga', 'Cargar', 0.468), m('pop', 'Pop', 0.504), m('aire', f.flip || f.shove || f.cuerpo ? 'Giro' : 'Arriba', 0.548), m('atrapa', 'Atrapar', 0.50 + 0.0012 * f.atrapa), m('cae', 'Caer', 0.646)],
  obstaculo: () => [m('carga', 'Cargar', 0.290), m('pop', 'Pop', 0.324), m('aire', 'Subir', 0.38), m('llega', 'Llegar', 0.444), m('apoyo', 'Sobre el borde', 0.60, { desde: 0.49, hasta: 0.76 }), m('sale', 'Salir', 0.815), m('cae', 'Caer', 0.916)],
  manual: () => [m('carga', 'Cargar', 0.40), m('sube', 'Levantar', 0.44), m('apoyo', 'Equilibrio', 0.60, { desde: 0.49, hasta: 0.71 }), m('baja', 'Bajar', 0.80)]
};
const TRAMO = { piso: [0.40, 0.735], obstaculo: [0.23, 0.985], manual: [0.33, 0.90] }; // antes y después de esto no se corrige nada
export const momentosDe = f => MOMENTOS[f.clase](f);
export const tramoDe = f => TRAMO[f.clase];

/* --- Qué pone al elegir un gesto o una postura: los pies y la cadera de ese truco --- */
export function delGesto(id) {
  const { delante: d, atras: a, raspa, patea, barre } = PUESTAS[id];
  return { gesto: id, dA: cm(d.a), dC: cm(d.c), dG: d.gira, aA: cm(a.a), aC: cm(a.c), aG: a.gira, raspa: raspa ? cm(raspa.a) : 0, patea: patea ? cm(patea.c) : 0, barre: barre ? cm(barre) : 0 };
}
export function deLaPostura(id) {
  const { delante: d, atras: a } = PUESTAS[id], { alto, largo, talones } = CADERAS[id];
  return { puesta: id, DA: cm(d.a), DC: cm(d.c), DG: d.gira, TA: cm(a.a), TC: cm(a.c), TG: a.gira, cadAlto: cm(alto), cadLargo: cm(largo), cadTalones: cm(talones) };
}

/* A qué altura va el centro de la tabla para que lo que toca quede justo en el borde: el fierro cuelga más que la madera. La baranda es
   redonda, y ahí todo baja 1,2 cm. */
const CUELGA = { ejes: 0.069, ejeTras: 0.069, ejeDel: 0.069, ejeDelNariz: 0.069, vientre: 0.004, nariz: 0.002, cola: 0.002 }, BARANDA = 0.012;
const alturaSola = (en, cabeceo) => CUELGA[en] * Math.cos(cabeceo * RAD) - PUNTO[en] * Math.sin(cabeceo * RAD);

/* --- De la ficha al motor --- */
const POR = Object.fromEntries(CONTROLES.map(c => [c.clave, c.por]));
function toquesDe(toques, ficha) {
  const van = Object.fromEntries(Object.entries(toques).map(([id, suyos]) => [id, Object.fromEntries(Object.entries(suyos).map(([k, v]) => [k, v * POR[k]]))]));
  return curvasDe(van, momentosDe(ficha), tramoDe(ficha));
}
const pieDe = (f, l, base) => ({ ...base, a: f[`${l}A`] / 100, c: f[`${l}C`] / 100, gira: f[`${l}G`] });
function puestaDelSalto(f) {
  const P = PUESTAS[f.gesto], raspa = P.raspa || PUESTAS.ollie.raspa, conPatada = P.patea || PUESTAS[f.patea > 0 ? 'heel' : 'kick'].patea;
  return { nombre: f.gesto, delante: pieDe(f, 'd', P.delante), atras: pieDe(f, 'a', P.atras), raspa: f.raspa ? { ...raspa, a: f.raspa / 100 } : null, patea: f.patea ? { ...conPatada, c: f.patea / 100 } : null, barre: f.barre / 100 };
}
// guardado: como en comun/estudio/formato.js, ya saneado. Devuelve un objeto nuevo cada vez: el motor recuerda lo que calcula por objeto
export function filaDe({ id, nombre, nota, nivel, tipo, ficha: f, toques }) {
  const salta = f.clase !== 'manual', arriba = f.clase === 'obstaculo', cadera = { alto: f.cadAlto / 100, largo: f.cadLargo / 100, talones: f.cadTalones / 100, suave: CADERAS[f.puesta].suave };
  const puesta = { nombre: f.puesta, delante: pieDe(f, 'D', PUESTAS[f.puesta].delante), atras: pieDe(f, 'T', PUESTAS[f.puesta].atras) };
  const y = alturaSola(f.en, f.cabeceo) + f.altura / 100, colgada = f.en === 'ejeTras' && f.giro < 0 && f.cabeceo < -12;
  return {
    id, nombre, nota, nivel, familia: tipo, listo: true, pies: salta ? puestaDelSalto(f) : puesta, // en el manual no hay salto: los pies van una sola vez
    flip: salta ? f.flip : 0, shove: salta ? f.shove : 0, cuerpo: f.clase === 'piso' ? f.cuerpo : 0, sube: f.sube / 100, atrapa: f.atrapa === FABRICA.atrapa ? 0 : f.atrapa / 100, libra: f.libra / 100,
    ...(arriba ? { apoyo: { en: f.en, puesta, cadera, giro: f.giro, cabeceo: f.cabeceo, ladea: f.ladea, pasa: f.pasa, mece: f.mece, vira: f.vira, cuelga: Math.abs(f.giro) >= 60 || colgada, miraNariz: colgada, cajon: { y }, baranda: { y: y - BARANDA } }, cara: 'bs' } : {}),
    ...(f.clase === 'manual' ? { apoyo: { en: 'ruedasTras', puesta, cadera, cabeceo: f.manual } } : {}),
    spots: arriba ? f.spots : ['suelo'], spot: arriba ? f.spots[0] : 'suelo',
    estilo: { agacha: f.agacha / 100, abre: f.abre, inclina: f.inclina, ladea: f.lado, cierra: f.cierra, brazos: f.brazos / 100, nariz: [f.nX / 100, f.nY / 100, f.nZ / 100], cola: [f.cX / 100, f.cY / 100, f.cZ / 100] },
    toques: toquesDe(toques, f)
  };
}
// Del catálogo a una ficha, tal como se ve en `spot`
export function fichaDe(truco, spot) {
  const f = { ...FABRICA, ...(truco.pies === 'manual' ? {} : delGesto(truco.pies)), flip: truco.flip || 0, shove: truco.shove || 0, cuerpo: truco.cuerpo || 0 }, apoyo = apoyoDe(truco, spot), e = estiloDe(truco);
  if (!truco.flip && truco.shove) f.libra = 15;
  Object.assign(f, { agacha: Math.round(e.agacha * 100), abre: e.abre, inclina: e.inclina, lado: e.ladea, cierra: e.cierra, brazos: Math.round(e.brazos * 100) }, Object.fromEntries(['nX', 'nY', 'nZ'].map((k, i) => [k, cm(e.nariz[i])])), Object.fromEntries(['cX', 'cY', 'cZ'].map((k, i) => [k, cm(e.cola[i])])));
  if (!apoyo) return f;
  Object.assign(f, deLaPostura(apoyo.puesta));
  if (apoyo.en === 'ruedasTras') return { ...f, clase: 'manual', manual: apoyo.cabeceo };
  const { en, giro, cabeceo, ladea, pasa, mece, vira, y } = apoyo;
  return { ...f, clase: 'obstaculo', en, giro, cabeceo, ladea, pasa, mece, vira, altura: cm(y + (infoDe(spot).isRail ? BARANDA : 0) - alturaSola(en, cabeceo)), spots: [...truco.spots] };
}
