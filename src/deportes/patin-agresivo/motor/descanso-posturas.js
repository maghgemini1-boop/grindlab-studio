/* Posturas y acciones del modo descanso. Aquí van solo los datos; los mueve motor/descanso.js.
   Medidas en metros desde el centro de la banca (x: hacia su izquierda, z: hacia adelante); ángulos en grados. */
import { BANCA } from '../../../comun/parque/banca.js';

// pie: abre = punta hacia afuera, punta = punta hacia arriba, rodilla = cuánto se abre la rodilla
const pie = (x, z, abre, punta = 0, rodilla = 0.10) => [x, z, abre, punta, rodilla];
/* mano: donde va la muñeca. apoyo 1 = el codo descansa en el muslo y `en` es hacia dónde apunta el antebrazo.
   dedos y palma = hacia dónde miran; suelta 1 = cuelga sola. muslo 1 = va apoyada sobre el pantalón.
   afuera 1 = se separa hacia el costado si el pantalón es ancho (-1: hacia adentro).
   sigue = con qué se mueve si cambia la talla: el cuerpo, el patín o la banca (ahí espera la botella, y no se corre). */
const mano = (en, { apoyo = 0, codo = [0, 0, 0], dedos = [0, -0.5, 0.8], palma = [0, -1, 0], suelta = 0, muslo = 0, boca = 0, afuera = 0, sigue = 'cuerpo' } = {}) =>
  ({ v: [apoyo, ...en, ...codo, suelta, muslo, boca, afuera], dedos, palma, sigue });

export const ADELANTE = {
  tronco: [0, BANCA.alto + 0.125, 0.02, 12, 38, 0, 0], // cadera x y z, inclina cadera, inclina torso, gira torso, ladea torso
  cabeza: [-34, 0, 1],                                  // sube o baja, gira, cuánto mira alrededor
  pieI: pie(0.215, 0.50, 13), pieD: pie(0.205, 0.40, 17),
  manoI: mano([0.030, 0.60, 0.66], { apoyo: 1, suelta: 1 }),
  manoD: mano([-0.045, 0.56, 0.62], { apoyo: 1, suelta: 1 }),
  tira: 0
};
// Espalda en el muro y piernas estiradas
export const ATRAS = {
  tronco: [0, BANCA.alto + 0.120, 0.125, -19, 1, 0, 0],
  cabeza: [15, 0, 1],
  pieI: pie(0.175, 0.86, 16, 20, 0.07), pieD: pie(0.165, 0.77, 20, 9, 0.09),
  manoI: mano([0.155, 0.672, 0.27], { codo: [0.52, 0.72, 0.02], dedos: [-0.22, -0.10, 1], palma: [-0.1, -1, 0], muslo: 1 }),
  manoD: mano([-0.135, 0.672, 0.21], { codo: [-0.52, 0.72, 0.0], dedos: [0.30, -0.10, 1], palma: [0.1, -1, 0], muslo: 1 }),
  tira: 0
};
// Ajustarse el patín izquierdo (el derecho es su espejo)
const PATIN = {
  tronco: [0.03, BANCA.alto + 0.125, 0.05, 20, 52, 20, 0],
  cabeza: [-16, 0, 0.12],
  pieI: pie(0.27, 0.46, 20, 0, 0.30), pieD: pie(0.25, 0.36, 20, 0, 0.24),
  manoI: mano([0.405, 0.40, 0.47], { sigue: 'patin', afuera: 1, codo: [0.85, 0.72, 0.36], dedos: [-0.35, -0.90, 0.10], palma: [-1, 0.2, 0.1] }),
  manoD: mano([0.150, 0.40, 0.56], { sigue: 'patin', afuera: 1, codo: [-0.20, 0.62, 0.72], dedos: [0.35, -0.90, 0.0], palma: [1, 0.2, -0.2] }),
  tira: 1
};
const BOLSILLO = {
  ...ADELANTE, tronco: [0.01, BANCA.alto + 0.125, 0.03, 6, 22, 0, 4], cabeza: [-8, -12, 0.2],
  manoD: mano([-0.245, 0.66, 0.06], { codo: [-0.62, 0.80, -0.10], dedos: [0.15, -0.55, 0.8], palma: [1, 0, -0.1] })
};
const CELULAR = {
  ...ADELANTE, tronco: [0, BANCA.alto + 0.125, 0.02, 9, 27, 0, 0], cabeza: [-2, -6, 0.10],
  manoD: mano([-0.05, 0.90, 0.62], { apoyo: 1, dedos: [0.15, 0.72, 0.62], palma: [0.10, 0.62, -0.72] })
};
// Dónde espera la botella, y cómo se toma con la mano izquierda
export const LUGAR_BOTELLA = [0.37, BANCA.alto, 0.03];
const tomando = { dedos: [0, 0, 1], palma: [-1, 0, 0], sigue: 'banca' };
const ALCANZAR = {
  ...ADELANTE, tronco: [0.02, BANCA.alto + 0.125, 0.03, 8, 20, 14, -9], cabeza: [-6, 26, 0.1],
  manoI: mano([LUGAR_BOTELLA[0] + 0.035, BANCA.alto + 0.105, LUGAR_BOTELLA[2] - 0.07], { codo: [0.62, 0.86, -0.12], ...tomando })
};
const SOLTAR_CERCA = { ...ALCANZAR, manoI: mano([LUGAR_BOTELLA[0] + 0.12, BANCA.alto + 0.20, 0.0], { codo: [0.62, 0.90, -0.12], ...tomando }) };
const BOTELLA_ARRIBA = {
  ...ADELANTE, tronco: [0, BANCA.alto + 0.125, 0.03, 4, 14, 0, 0], cabeza: [-12, 0, 0.6],
  manoI: mano([0.20, 0.88, 0.40], { codo: [0.50, 0.74, 0.12], dedos: [-0.25, 0.1, 1], palma: [-1, 0, -0.25] })
};
const BEBER = {
  ...BOTELLA_ARRIBA, tronco: [0, BANCA.alto + 0.125, 0.03, 2, 6, 0, 0], cabeza: [-20, 0, 0],
  manoI: mano([0.06, 1.25, 0.35], { boca: 1, codo: [0.52, 0.95, 0.25], dedos: [0, 0.92, -0.35], palma: [-1, 0, 0] })
};

const alReves = ([x, y, z]) => [-x, y, z];
function manoEspejo(m) {
  const v = [...m.v];
  v[1] *= -1; v[4] *= -1;
  return { ...m, v, dedos: alReves(m.dedos), palma: alReves(m.palma) };
}
function espejo(p) {
  const t = [...p.tronco], c = [...p.cabeza];
  t[0] *= -1; t[5] *= -1; t[6] *= -1; c[1] *= -1;
  return { ...p, tronco: t, cabeza: c, pieI: p.pieD, pieD: p.pieI, manoI: manoEspejo(p.manoD), manoD: manoEspejo(p.manoI) };
}

// Conversar con quien está a su izquierda (para el otro lado, su espejo): lo mira, abre la mano, la baja y asiente
const ESCUCHA = { ...ADELANTE, tronco: [0.01, BANCA.alto + 0.125, 0.02, 10, 30, 8, 0], cabeza: [-26, 42, 0.12] };
const ASIENTE = { ...ESCUCHA, cabeza: [-13, 42, 0.12] };
const HABLA = {
  ...ESCUCHA, tronco: [0.01, BANCA.alto + 0.125, 0.03, 7, 18, 12, 0], cabeza: [-14, 40, 0.12],
  manoI: mano([0.27, 0.83, 0.44], { codo: [0.50, 0.66, 0.06], dedos: [0.25, 0.25, 1], palma: [-0.35, 0.9, -0.1] })
};
const HABLA_BAJO = { ...HABLA, cabeza: [-17, 36, 0.12], manoI: mano([0.20, 0.74, 0.50], { codo: [0.48, 0.64, 0.10], dedos: [0.10, 0.05, 1], palma: [-0.6, 0.7, -0.1] }) };

/* Acciones: pasos en orden. dura = segundos en llegar, espera = [mínimo, máximo] que se queda.
   botella / celular = 1 mientras lo tiene en la mano (parte al comenzar el paso). */
export const ACCIONES = {
  conversar: {
    puede: (_, hacia) => Boolean(hacia), // por su cuenta, solo si hay alguien al lado
    pasos: hacia => {
      const p = pose => (hacia < 0 ? espejo(pose) : pose);
      return [
        { pose: p(ESCUCHA), dura: 1.7, espera: [0.6, 2.4] },
        { pose: p(HABLA), dura: 0.9, espera: [0.2, 0.5] }, { pose: p(HABLA_BAJO), dura: 0.6, espera: [0.1, 0.4] }, { pose: p(HABLA), dura: 0.6, espera: [0.3, 0.8] },
        { pose: p(ESCUCHA), dura: 1.3, espera: [1.2, 2.6] },
        { pose: p(ASIENTE), dura: 0.32, espera: [0, 0] }, { pose: p(ESCUCHA), dura: 0.32, espera: [0, 0] }, { pose: p(ASIENTE), dura: 0.32, espera: [0, 0] }, { pose: p(ESCUCHA), dura: 0.4, espera: [0.8, 1.8] }
      ];
    }
  },
  patines: {
    pasos: () => {
      const primero = Math.random() < 0.5 ? PATIN : espejo(PATIN), segundo = primero === PATIN ? espejo(PATIN) : PATIN;
      return [
        { pose: primero, dura: 2.4, espera: [3, 4.5] },
        ...(Math.random() < 0.6 ? [{ pose: segundo, dura: 2.4, espera: [2.6, 4] }] : [])
      ];
    }
  },
  celular: {
    pasos: () => [
      { pose: BOLSILLO, dura: 2.3, espera: [0.25, 0.4] },
      { pose: CELULAR, dura: 2.3, espera: [6, 10], celular: 1 },
      { pose: BOLSILLO, dura: 2.2, espera: [0.3, 0.4], celular: 1 }
    ]
  },
  agua: {
    puede: avatar => avatar.mask === 'none', // con cubrebocas no se puede beber
    pasos: () => {
      const sorbo = () => [
        { pose: BEBER, dura: 1.4, espera: [1.4, 2.2], botella: 1 },
        { pose: BOTELLA_ARRIBA, dura: 1.3, espera: [1.2, 2.4], botella: 1 }
      ];
      return [
        { pose: SOLTAR_CERCA, dura: 2.0, espera: [0, 0] },
        { pose: ALCANZAR, dura: 0.6, espera: [0.2, 0.3] },
        { pose: BOTELLA_ARRIBA, dura: 1.3, espera: [0.5, 1], botella: 1 },
        ...sorbo(), ...(Math.random() < 0.5 ? sorbo() : []),
        { pose: ALCANZAR, dura: 1.4, espera: [0.2, 0.3], botella: 1 },
        { pose: SOLTAR_CERCA, dura: 0.6, espera: [0, 0] }
      ];
    }
  }
};
