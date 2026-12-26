/* Una frase por truco: qué pie va dónde y qué parte del patín toca. Van por nombre, en minúsculas, porque los
   trucos se pueden renombrar o crear en Estudio. Uno que no esté aquí recibe una frase armada desde su pose. */
import { inferFeetMetaFromPose } from '../estado/lista-trucos.js';

const FRASES = {
  'soul': 'Atrás apoyas la suela; adelante, el centro del patín.',
  'neg top soul': 'Un Soul pasado al otro lado y sobre la suela de adentro.',
  'mizou': 'Adelante apoyas la suela; atrás, el centro del patín.',
  'acid': 'Como el Soul, con el pie de adelante girado al revés.',
  'pornstar': 'Suela adelante; atrás, el borde de adentro del patín.',
  'makio': 'Un solo pie, sobre la suela. El otro va en el aire.',
  'mistrial': 'Suela adelante; atrás, el borde de afuera del patín.',
  'soyal': 'Un Soul cruzado: casi de lado y con el peso atrás.',
  'top makio (fish/fishbrain)': 'Un solo pie, sobre su borde. El otro va levantado.',
  'fs grind': 'Los dos pies al centro del patín, de frente al obstáculo.',
  'bs grind': 'Los dos pies al centro del patín, de espaldas al obstáculo.',
  'frontside': 'Los dos pies al centro del patín, de frente al obstáculo.',
  'backside': 'Los dos pies al centro del patín, de espaldas al obstáculo.',
  'fs royale': 'Los dos patines inclinados hacia el mismo lado.',
  'bs royale': 'El Royale, entrando de espaldas al obstáculo.',
  'fs farv': 'Un Royale inclinado hacia el lado contrario.',
  'bs farv': 'El Farv, entrando de espaldas al obstáculo.',
  'fs unity': 'Piernas cruzadas, con los patines inclinados hacia atrás.',
  'bs unity': 'El Unity de espaldas: piernas cruzadas e inclinado atrás.',
  'fs savannah': 'Piernas cruzadas, con los patines inclinados adelante.',
  'bs savannah': 'El Savannah, entrando de espaldas al obstáculo.',
  'fs backslide': 'Solo el pie de atrás, sobre su borde. El otro al aire.',
  'fs torque': 'Solo el pie de adelante, sobre su borde. Atrás, al aire.',
  'fs fastslide': 'Solo el pie de adelante, al centro del patín.',
  'fs ufo': 'Rodillas juntas y botas hacia afuera, al centro del patín.'
};
const PARTE = { soul: 'la suela', negative: 'la suela de adentro', hblock: 'el centro del patín', grove_ext: 'el borde de afuera', grove_int: 'el borde de adentro' };

export function fraseDe(truco, pose) {
  const lista = FRASES[truco.name.trim().toLowerCase()];
  if (lista) return lista;
  const { ledgeFoot: a, outerFoot: b } = inferFeetMetaFromPose(pose), apoya = [a, b].filter(p => p.pos !== 'air').sort((x, y) => (x.pos === 'front' ? -1 : 1) - (y.pos === 'front' ? -1 : 1));
  if (!apoya.length) return 'Los dos patines en el aire.';
  if (apoya.length === 1) return `Solo el pie de ${apoya[0].pos === 'back' ? 'atrás' : 'adelante'}, sobre ${PARTE[apoya[0].surface]}.`;
  if (apoya[0].surface === apoya[1].surface) return `Los dos pies sobre ${PARTE[apoya[0].surface]}.`;
  return `Adelante, sobre ${PARTE[apoya[0].surface]}; atrás, sobre ${PARTE[apoya[1].surface]}.`;
}

/* La huella: los dos patines vistos desde arriba sobre el borde donde se grindea (la línea), con la parte que apoya
   pintada. Adelante es arriba. El pie que va en el aire queda al lado, en líneas cortadas. */
const SUELA = 'M-7-20c0-5 14-5 14 0v13l-1 7 1 7v13c0 5-14 5-14 0V7l1-7-1-7z';
const ZONA = {
  soul: 'M3-20c5 0 6 3 5 6l-1 14 1 14c1 3 0 6-5 6z', negative: 'M-3-20c-5 0-6 3-5 6l1 14-1 14c-1 3 0 6 5 6z', hblock: 'M-7.5-6h15V6h-15z',
  grove_ext: 'M2.5-20H7l1 8-1 12 1 12-1 8H2.5z', grove_int: 'M-2.5-20H-7l-1 8 1 12-1 12 1 8h4.5z'
};
const RUEDAS = [-15, -9, 9, 15].map(y => `<circle cx="0" cy="${y}" r="2.3"/>`).join('');
export function huella(pose) {
  const metas = inferFeetMetaFromPose(pose), solo = metas.ledgeFoot.pos === 'air' || metas.outerFoot.pos === 'air', adelante = pose.ledgeFoot.z >= pose.outerFoot.z;
  const patin = (pie, meta, lado, arriba) => {
    const aire = meta.pos === 'air', giro = -Math.max(-110, Math.min(110, pie.yaw)) * 0.9;
    const x = aire ? 50 : meta.surface === 'soul' || meta.surface === 'negative' ? 32 - lado * 5 : 32, y = solo ? 32 : arriba ? 18 : 46;
    return `<g class="${aire ? 'al-aire' : 'apoya'}" transform="translate(${x} ${y}) rotate(${giro.toFixed(0)}) scale(${lado * (solo ? 0.95 : 0.76)} ${solo ? 0.95 : 0.76})"><path class="suela" d="${SUELA}"/>${aire ? '' : `<path class="zona" d="${ZONA[meta.surface] || ZONA.hblock}"/>`}<g class="ruedas">${RUEDAS}</g></g>`;
  };
  return `<svg class="huella" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path class="borde" d="M32-4v72"/>${patin(pose.ledgeFoot, metas.ledgeFoot, 1, adelante)}${patin(pose.outerFoot, metas.outerFoot, -1, !adelante)}</svg>`;
}
