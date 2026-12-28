// De la ficha de Estudio (centímetros y nombres) al truco que lee ../cuadro.js
import { curvasDe } from '../../estudio/formato.js';
import { CONTROLES } from './campos.js';

const MOMENTOS = {
  piso: [['carga', 'Cargar', 0.470], ['salta', 'Saltar', 0.504], ['aire', 'Arriba', 0.555], ['baja', 'Bajar', 0.605], ['cae', 'Caer', 0.650]],
  obstaculo: [['carga', 'Cargar', 0.290], ['salta', 'Saltar', 0.324], ['aire', 'Subir', 0.380], ['llega', 'Llegar', 0.444], ['apoyo', 'Apoyar', 0.60, 0.49, 0.76], ['sale', 'Salir', 0.815], ['cae', 'Caer', 0.918]],
  derrape: [['entra', 'Entrar', 0.400], ['cruza', 'Cruzar', 0.455], ['desliza', 'Deslizar', 0.56, 0.50, 0.66], ['frena', 'Frenar', 0.755], ['sale', 'Salir', 0.840]]
};
const TRAMO = { piso: [0.40, 0.735], obstaculo: [0.23, 0.985], derrape: [0.34, 0.94] };
export const momentosDe = f => MOMENTOS[f.clase].map(([id, nombre, p, desde, hasta]) => ({ id, nombre, p, ...(desde ? { desde, hasta } : {}) }));
const POR = Object.fromEntries(CONTROLES.map(c => [c.clave, c.por]));

export function filaDe({ id, nombre, nota, nivel, tipo, ficha: f, toques }) {
  const m = k => f[k] / 100, van = Object.fromEntries(Object.entries(toques).map(([cual, suyos]) => [cual, Object.fromEntries(Object.entries(suyos).map(([k, v]) => [k, v * POR[k]]))]));
  return {
    id, nombre, nota, nivel, tipo, clase: f.clase, spots: f.clase === 'obstaculo' ? f.spots : ['suelo'], spot: f.clase === 'obstaculo' ? f.spots[0] : 'suelo',
    giro: f.giro, entra: f.entra, sale: f.sale, sube: m('sube'), agacha: m('agacha'), giroAire: f.giroAire, largo: f.largo, recoge: m('recoge'), tijera: m('tijera'),
    pies: ['i', 'd'].map(l => ({ apoya: f[`${l}Apoya`] === 'si', x: m(`${l}X`), z: m(`${l}Z`), y: m(`${l}Y`), giro: f[`${l}Giro`], punta: f[`${l}Punta`], ladea: f[`${l}Ladea`] })),
    cadera: { alto: m('cadAlto'), x: m('cadX'), z: m('cadZ'), inclina: f.cadInclina, ladea: f.cadLadea }, rodillas: [f.iRod, f.dRod],
    torso: { inclina: f.torInclina, gira: f.torGira, ladea: f.torLadea }, cabeza: { gira: f.cabGira, baja: f.cabBaja },
    manos: ['i', 'd'].map(l => [m(`m${l}X`), m(`m${l}Y`), m(`m${l}Z`)]),
    toques: curvasDe(van, momentosDe(f), TRAMO[f.clase])
  };
}
/* Al girar el cuerpo para el otro lado, el pie que iba adelante pasa a ir atrás: si no, las piernas quedarían cruzadas */
export function alElegir(clave, v, ficha) {
  if (clave !== 'giro') return null;
  const cruza = Math.sin(v * Math.PI / 180) * (ficha.dZ - ficha.iZ);
  return Math.abs(Math.sin(v * Math.PI / 180)) > 0.35 && cruza < 0 ? { iZ: ficha.dZ, dZ: ficha.iZ } : null;
}
