/* Todo lo que se puede ajustar de un truco sobre dos patines. Sirve igual a los quads, a los derrapes y a los que vengan:
   cada deporte dice qué clases de truco tiene, y con eso salen sus campos. Un campo es como en el skate (ver
   deportes/skate/estudio/campos.js): centímetros y grados, y una clave no cambia nunca, porque está en los archivos ya enviados.
   i = el patín o la mano izquierda con el obstáculo a la izquierda; d = los derechos. En espejo se cambian, y el panel dice el que se ve. */
import { getSideSign } from '../../parque/medidas.js';

export const CLASES = { obstaculo: 'En un obstáculo', piso: 'En el piso', derrape: 'Derrape' };
const conPostura = f => f.clase !== 'piso', arriba = f => f.clase === 'obstaculo', enPiso = f => f.clase === 'piso', desliza = f => f.clase === 'derrape';
const num = (clave, nombre, base, min, max, paso, unidad, puntas, mas) => ({ clave, nombre, base, min, max, paso, unidad, puntas, ...mas });
const op = (clave, nombre, base, opciones, mas = {}) => ({ tipo: 'opciones', clave, nombre, base, opciones, ...mas });
export const LUGARES = [['ledge', 'Cajón'], ['rail', 'Baranda'], ['down_ledge', 'Cajón en bajada'], ['down_rail', 'Baranda en bajada'], ['kink_ledge', 'Cajón con quiebre'], ['kink_rail', 'Baranda con quiebre']];
// Cuál es ese lado ahora, en la pantalla
const lado = (que, i) => () => `${que} ${(getSideSign() === 1) === (i === 'i') ? (que === 'Mano' ? 'izquierda' : 'izquierdo') : que === 'Mano' ? 'derecha' : 'derecho'}`;

/* clases: las que tiene el deporte; la primera es donde se parte. Devuelve { grupos, campos, fabrica } */
export function camposDe(clases) {
  const enElPiso = clases[0] === 'derrape', LADOS = enElPiso ? ['a un lado', 'al otro'] : ['hacia afuera', 'hacia el borde'], LADOS_X = enElPiso ? LADOS : ['hacia afuera', 'sobre el obstáculo'];
  const patin = (l, z) => ({
    id: `patin-${l}`, titulo: lado('Patín', l), si: conPostura, campos: [
      op(`${l}Apoya`, 'Este patín', 'si', [['si', 'Va apoyado'], ['no', 'Va en el aire']], { ayuda: enElPiso ? 'Apoyado, baja solo hasta tocar el piso.' : 'Apoyado, baja solo hasta tocar el borde.' }),
      num(`${l}Z`, enElPiso ? 'A lo largo del avance' : 'A lo largo del borde', z, -70, 70, 1, 'cm', ['atrás', 'adelante']), num(`${l}X`, 'A lo ancho', 0, -40, 40, 0.5, 'cm', LADOS_X),
      num(`${l}Giro`, 'Hacia dónde apunta', 0, -100, 120, 1, '°', ['adentro', 'afuera']), num(`${l}Punta`, 'Punta', 0, -60, 60, 1, '°', ['baja', 'sube']), num(`${l}Ladea`, 'De canto', 0, -45, 45, 1, '°', ['carga adentro', 'carga afuera']),
      num(`${l}Y`, 'Altura', 0, -10, 60, 0.5, 'cm', ['baja', 'sube'])
    ]
  });
  const mano = (l, base) => ({
    id: `mano-${l}`, titulo: lado('Mano', l), si: conPostura, campos: [
      num(`m${l}X`, 'Hacia afuera', base[0], -20, 56, 1, 'cm'), num(`m${l}Y`, 'Altura, desde el hombro', base[1], -56, 56, 1, 'cm', ['baja', 'sube']), num(`m${l}Z`, 'Hacia el frente', base[2], -45, 56, 1, 'cm', ['atrás', 'adelante'])
    ]
  });
  const grupos = [
    { id: 'que', titulo: 'El truco', campos: [
      op('clase', 'Dónde pasa', clases[0], clases.map(c => [c, CLASES[c]]), { si: () => clases.length > 1 }),
      num('giro', 'Hacia dónde queda el cuerpo', 90, -180, 180, 5, '°', enElPiso ? LADOS : ['de espaldas al borde', 'de frente al borde'], { si: conPostura }),
      num('largo', 'Cuánto desliza', 5, 2, 7, 0.5, ' m', null, { si: desliza }),
      num('entra', 'Vueltas enteras al entrar', 0, -2, 2, 1, '', LADOS, { si: conPostura }),
      num('sale', 'Cómo sale', 0, -360, 360, 180, '°', LADOS, { si: conPostura, ayuda: 'En 0 sale de frente; en 180, de espaldas.' }),
      num('giroAire', 'Giro en el aire', 0, -720, 720, 180, '°', ['a un lado', 'al otro'], { si: enPiso }),
      num('recoge', 'Recoge las piernas', 6, 0, 40, 1, 'cm', null, { si: enPiso }), num('tijera', 'Abre las piernas', 0, -40, 40, 1, 'cm', ['derecho adelante', 'izquierdo adelante'], { si: enPiso }),
      num('sube', 'Altura del salto', 100, 60, 170, 5, '%', null, { si: f => !desliza(f) }), num('agacha', 'Cuánto se agacha', 100, 60, 140, 5, '%'),
      { tipo: 'varias', clave: 'spots', nombre: 'Dónde se puede', base: ['rail', 'ledge'], opciones: LUGARES, si: arriba }
    ] },
    patin('i', -20), patin('d', 20),
    { id: 'peso', titulo: 'Cadera y rodillas', si: conPostura, campos: [
      num('cadAlto', 'Altura de la cadera', 80, 34, 104, 1, 'cm', ['agachado', 'de pie']), num('cadX', 'Peso a lo ancho', -8, -45, 45, 1, 'cm', LADOS_X), num('cadZ', 'Peso a lo largo', 0, -45, 45, 1, 'cm', ['atrás', 'adelante']),
      num('cadInclina', 'Cadera: se inclina', 22, -20, 60, 1, '°', ['atrás', 'adelante']), num('cadLadea', 'Cadera: se ladea', 0, -30, 30, 1, '°'),
      num('iRod', 'Rodilla de un lado', 0, -45, 60, 1, '°', ['cierra', 'abre'], { nombre: () => `Rodilla ${getSideSign() === 1 ? 'izquierda' : 'derecha'}` }), num('dRod', 'Rodilla del otro', 0, -45, 60, 1, '°', ['cierra', 'abre'], { nombre: () => `Rodilla ${getSideSign() === 1 ? 'derecha' : 'izquierda'}` })
    ] },
    { id: 'torso', titulo: 'Torso y cabeza', si: conPostura, campos: [
      num('torInclina', 'Pecho: se inclina', 18, -30, 70, 1, '°', ['atrás', 'adelante']), num('torGira', 'Pecho: gira', 0, -60, 60, 1, '°', LADOS), num('torLadea', 'Pecho: se ladea', 0, -35, 35, 1, '°'),
      num('cabGira', 'Mirada: gira', 0, -90, 90, 1, '°', LADOS), num('cabBaja', 'Mirada: baja', 20, -30, 60, 1, '°', ['arriba', 'abajo'])
    ] },
    mano('i', [44, 2, 14]), mano('d', [44, 4, 10])
  ];
  const campos = grupos.flatMap(g => g.campos);
  return { clases: clases.map(c => [c, CLASES[c]]), grupos, campos, fabrica: Object.fromEntries(campos.map(c => [c.clave, c.base])) };
}

/* Lo que se corrige a mano en un solo momento, sumado a lo que el truco hace solo. Visto desde el cuerpo. `por` pasa de lo que se ve a lo que
   usa el motor. */
const t = (clave, nombre, tope, paso, unidad, puntas) => ({ clave, nombre, base: 0, min: -tope, max: tope, paso, unidad, puntas, por: unidad === 'cm' ? 0.01 : 1 });
const pie = l => ({ id: `z-patin-${l}`, titulo: lado('Patín', l), campos: [t(`${l}X`, 'Hacia los lados', 45, 0.5, 'cm', ['adentro', 'afuera']), t(`${l}Z`, 'Adelante y atrás', 50, 0.5, 'cm', ['atrás', 'adelante']), t(`${l}Y`, 'Altura', 50, 0.5, 'cm', ['baja', 'sube']),
  t(`${l}Giro`, 'Hacia dónde apunta', 110, 1, '°', ['adentro', 'afuera']), t(`${l}Punta`, 'Punta', 70, 1, '°', ['baja', 'sube']), t(`${l}Ladea`, 'De canto', 50, 1, '°', ['carga adentro', 'carga afuera']), t(`${l}Rodilla`, 'Rodilla', 60, 1, '°', ['cierra', 'abre'])] });
const brazo = l => ({ id: `z-mano-${l}`, titulo: lado('Mano', l), campos: [t(`m${l}X`, 'Hacia afuera', 60, 1, 'cm', ['adentro', 'afuera']), t(`m${l}Y`, 'Altura', 80, 1, 'cm', ['baja', 'sube']), t(`m${l}Z`, 'Hacia el frente', 60, 1, 'cm', ['atrás', 'adelante'])] });
export const ZONAS = [
  pie('i'), pie('d'),
  { id: 'z-cadera', titulo: 'Cadera', campos: [t('cAlto', 'Altura', 45, 0.5, 'cm', ['agacha', 'sube']), t('cX', 'Hacia los lados', 40, 0.5, 'cm'), t('cZ', 'Adelante y atrás', 40, 0.5, 'cm', ['atrás', 'adelante']), t('cGira', 'Gira', 90, 1, '°'), t('cInclina', 'Se inclina', 50, 1, '°', ['atrás', 'adelante'])] },
  { id: 'z-torso', titulo: 'Torso y cabeza', campos: [t('tInclina', 'Pecho: se inclina', 60, 1, '°', ['atrás', 'adelante']), t('tGira', 'Pecho: gira', 70, 1, '°'), t('tLadea', 'Pecho: se ladea', 40, 1, '°'), t('kGira', 'Mirada: gira', 90, 1, '°'), t('kBaja', 'Mirada: baja', 45, 1, '°', ['arriba', 'abajo'])] },
  brazo('i'), brazo('d')
];
export const CONTROLES = ZONAS.flatMap(z => z.campos);
