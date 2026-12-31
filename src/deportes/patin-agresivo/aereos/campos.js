/* Todo lo que se puede ajustar de un aéreo en Estudio, y cómo pasa al motor. Un campo es como en el skate (deportes/skate/estudio/campos.js):
   centímetros y grados. Las claves no cambian nunca: están en los archivos ya guardados. i = izquierda, d = derecha, las del patinador.
   No toca la pantalla: también lo usan construir.mjs y las pruebas. */
import { curvasDe, sanear } from '../../../comun/estudio/formato.js';

const num = (clave, nombre, base, min, max, paso, unidad, puntas, mas) => ({ clave, nombre, base, min, max, paso, unidad, puntas, ...mas });
const op = (clave, nombre, base, opciones, mas = {}) => ({ tipo: 'opciones', clave, nombre, base, opciones, ...mas });
export const CAMPO_ALTURA = num('altura', 'Altura sobre el canto', 100, 40, 220, 10, 'cm');
const TOMA = [['no', 'Libre'], ['i', 'Toma el patín izquierdo'], ['d', 'Toma el patín derecho']], agarra = f => f.manoI !== 'no' || f.manoD !== 'no';
export const GRUPOS = [
  { id: 'que', titulo: 'El salto', campos: [
    CAMPO_ALTURA,
    num('giro', 'Giro', 180, -900, 900, 180, '°', ['a la derecha', 'a la izquierda'], { ayuda: 'Con 180, 540 o 900 cae de frente. Con 0, 360 o 720 cae en fakie.' }),
    num('mortal', 'Mortales', 0, 0, 3, 1, ''),
    op('hacia', 'El mortal va hacia', 'atras', [['adelante', 'Adelante'], ['atras', 'Atrás'], ['izquierda', 'La izquierda'], ['derecha', 'La derecha'], ['adelanteIzq', 'Adelante, en diagonal a la izquierda'], ['adelanteDer', 'Adelante, en diagonal a la derecha'], ['atrasIzq', 'Atrás, en diagonal a la izquierda'], ['atrasDer', 'Atrás, en diagonal a la derecha']], { si: f => f.mortal > 0 })
  ] },
  { id: 'cuerpo', titulo: 'El cuerpo en el aire', campos: [
    num('recoge', 'Recoge las piernas', 6, 0, 26, 1, 'cm'), num('abre', 'Separa los patines', 0, -12, 40, 1, 'cm', ['juntos', 'separados']), num('tijera', 'Abre las piernas', 0, -40, 40, 1, 'cm', ['derecho adelante', 'izquierdo adelante']),
    num('torso', 'Pecho: se inclina', 0, -40, 50, 1, '°', ['atrás', 'adelante'])
  ] },
  { id: 'agarre', titulo: 'Agarres', campos: [
    op('manoI', 'Mano izquierda', 'no', TOMA), op('manoD', 'Mano derecha', 'no', TOMA),
    op('donde', 'Dónde lo toma', 'medio', [['punta', 'De la punta'], ['medio', 'Del costado'], ['taco', 'De atrás']], { si: agarra, ayuda: 'Si la mano no alcanza, el pie sube a buscarla.' })
  ] }
];
const CAMPOS = GRUPOS.flatMap(g => g.campos);
export const FABRICA = Object.fromEntries(CAMPOS.map(c => [c.clave, c.base]));

// Lo que se corrige a mano en un solo momento, sumado a lo que el salto hace solo. Visto desde el cuerpo
const t = (clave, nombre, tope, paso, unidad, puntas) => ({ clave, nombre, base: 0, min: -tope, max: tope, paso, unidad, puntas });
const patin = (l, nombre) => ({ id: `z-patin-${l}`, titulo: `Patín ${nombre}`, campos: [
  t(`${l}X`, 'Hacia los lados', 45, 0.5, 'cm', ['adentro', 'afuera']), t(`${l}Z`, 'Adelante y atrás', 50, 0.5, 'cm', ['atrás', 'adelante']), t(`${l}Y`, 'Altura', 50, 0.5, 'cm', ['baja', 'sube']),
  t(`${l}Giro`, 'Hacia dónde apunta', 110, 1, '°', ['adentro', 'afuera']), t(`${l}Punta`, 'Punta', 70, 1, '°', ['baja', 'sube']), t(`${l}Ladea`, 'De canto', 60, 1, '°', ['carga adentro', 'carga afuera'])
] });
const mano = (l, nombre) => ({ id: `z-mano-${l}`, titulo: `Mano ${nombre}`, campos: [t(`m${l}X`, 'Hacia afuera', 60, 1, 'cm', ['adentro', 'afuera']), t(`m${l}Y`, 'Altura', 80, 1, 'cm', ['baja', 'sube']), t(`m${l}Z`, 'Hacia el frente', 60, 1, 'cm', ['atrás', 'adelante'])] });
export const ZONAS = [
  patin('i', 'izquierdo'), patin('d', 'derecho'),
  { id: 'z-cadera', titulo: 'Cadera', campos: [t('cAlto', 'Altura', 40, 0.5, 'cm', ['agacha', 'sube']), t('cX', 'Hacia los lados', 30, 0.5, 'cm', ['derecha', 'izquierda']), t('cZ', 'Adelante y atrás', 40, 0.5, 'cm', ['atrás', 'adelante']), t('cGira', 'Gira', 80, 1, '°', ['derecha', 'izquierda']), t('cInclina', 'Se inclina', 60, 1, '°', ['atrás', 'adelante']), t('cLadea', 'Se ladea', 40, 1, '°', ['izquierda', 'derecha'])] },
  { id: 'z-torso', titulo: 'Torso y cabeza', campos: [t('tInclina', 'Pecho: se inclina', 60, 1, '°', ['atrás', 'adelante']), t('tGira', 'Pecho: gira', 70, 1, '°', ['derecha', 'izquierda']), t('kGira', 'Mirada: gira', 80, 1, '°', ['derecha', 'izquierda']), t('kBaja', 'Mirada: baja', 50, 1, '°', ['arriba', 'abajo'])] },
  mano('i', 'izquierda'), mano('d', 'derecha')
];

/* La línea de tiempo del Estudio, de 0 a 1: el vuelo siempre va de SALE a CAE, dure lo que dure, así un momento no se corre al cambiar la altura */
export const SALE = 0.35, CAE = 0.65;
const enVuelo = u => SALE + (CAE - SALE) * u;
export const MOMENTOS = [{ id: 'sale', nombre: 'Al salir', p: enVuelo(0.22) }, { id: 'arriba', nombre: 'Arriba', p: enVuelo(0.5) }, { id: 'baja', nombre: 'Al bajar', p: enVuelo(0.78) }];

export const ESQUEMA_AEREOS = {
  deporte: 'patin-aereo', tipos: [['giros', 'Giros'], ['mortales', 'Mortales'], ['agarres', 'Agarres'], ['mezclas', 'Mezclas']],
  niveles: [['basico', 'Básico'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado'], ['pro', 'Pro']],
  campos: CAMPOS, controles: ZONAS.flatMap(z => z.campos), momentos: () => MOMENTOS
};
const A_LO_MAS = 500;
export const normalizarAereos = raw => (Array.isArray(raw) ? raw : []).slice(0, A_LO_MAS).map(x => sanear(x, ESQUEMA_AEREOS)).filter(Boolean);
// Como lo usa el motor: la ficha, y las curvas de lo corregido a mano
export const paraElMotor = ({ ficha, toques }) => ({ ...FABRICA, ...ficha, curvas: curvasDe(toques || {}, MOMENTOS, [enVuelo(0.03), enVuelo(0.97)]) });
