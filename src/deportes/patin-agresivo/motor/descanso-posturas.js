/* Posturas y acciones del modo descanso. Aquí van solo los datos; los mueve motor/descanso.js.
   Medidas en metros desde el centro de la banca (x: hacia su izquierda, z: hacia adelante); ángulos en grados. */
import { BANCA } from '../../../comun/parque/banca.js';

// pie: abre = punta hacia afuera, punta = punta hacia arriba, rodilla = cuánto se abre la rodilla
export const pie = (x, z, abre, punta = 0, rodilla = 0.10) => [x, z, abre, punta, rodilla];
/* mano: donde va la muñeca. apoyo 1 = el codo descansa en el muslo y `en` es hacia dónde apunta el antebrazo.
   dedos y palma = hacia dónde miran; suelta 1 = cuelga sola. muslo 1 = va apoyada sobre el pantalón.
   afuera 1 = se separa hacia el costado si el pantalón es ancho (-1: hacia adentro).
   guarda 1 = dentro del bolsillo: la muñeca entra al pantalón y la mano no se ve.
   forma = cómo van los dedos (ver descanso-gestos.js).
   sigue = con qué se mueve si cambia la talla: el cuerpo, el patín o la banca (ahí espera la botella, y no se corre). */
export const mano = (en, { apoyo = 0, codo = [0, 0, 0], dedos = [0, -0.5, 0.8], palma = [0, -1, 0], suelta = 0, muslo = 0, boca = 0, afuera = 0, guarda = 0, sigue = 'cuerpo', forma = muslo ? 'apoyada' : 'relajada' } = {}) =>
  ({ v: [apoyo, ...en, ...codo, suelta, muslo, boca, afuera, guarda], dedos, palma, sigue, forma });

/* gesto: lo que se mueve solo mientras dura la postura, de 0 a 1. risa = se sacude; compas = cabeza, manos y pie al ritmo;
   saluda = agita la mano levantada (1 la izquierda, -1 la derecha) */
export const gesto = ({ risa = 0, compas = 0, saluda = 0 } = {}) => [risa, compas, saluda];

export const ADELANTE = {
  tronco: [0, BANCA.alto + 0.125, 0.02, 12, 38, 0, 0], // cadera x y z, inclina cadera, inclina torso, gira torso, ladea torso
  cabeza: [-34, 0, 1],                                  // sube o baja, gira, cuánto mira alrededor
  pieI: pie(0.215, 0.50, 13), pieD: pie(0.205, 0.40, 17),
  manoI: mano([0.030, 0.60, 0.66], { apoyo: 1, suelta: 1 }),
  manoD: mano([-0.045, 0.56, 0.62], { apoyo: 1, suelta: 1 }),
  tira: 0, gesto: gesto()
};
// Espalda en el muro y piernas estiradas
export const ATRAS = {
  tronco: [0, BANCA.alto + 0.120, 0.125, -19, 1, 0, 0],
  cabeza: [15, 0, 1],
  pieI: pie(0.175, 0.86, 16, 20, 0.07), pieD: pie(0.165, 0.77, 20, 9, 0.09),
  manoI: mano([0.155, 0.672, 0.27], { codo: [0.52, 0.72, 0.02], dedos: [-0.22, -0.10, 1], palma: [-0.1, -1, 0], muslo: 1 }),
  manoD: mano([-0.135, 0.672, 0.21], { codo: [-0.52, 0.72, 0.0], dedos: [0.30, -0.10, 1], palma: [0.1, -1, 0], muslo: 1 }),
  tira: 0, gesto: gesto()
};
// Ajustarse el patín izquierdo (el derecho es su espejo)
const PATIN = {
  tronco: [0.03, BANCA.alto + 0.125, 0.05, 20, 52, 20, 0],
  cabeza: [-16, 0, 0.12],
  pieI: pie(0.27, 0.46, 20, 0, 0.30), pieD: pie(0.25, 0.36, 20, 0, 0.24),
  manoI: mano([0.405, 0.40, 0.47], { sigue: 'patin', afuera: 1, codo: [0.85, 0.72, 0.36], dedos: [-0.35, -0.90, 0.10], palma: [-1, 0.2, 0.1], forma: 'agarra' }),
  manoD: mano([0.150, 0.40, 0.56], { sigue: 'patin', afuera: 1, codo: [-0.20, 0.62, 0.72], dedos: [0.35, -0.90, 0.0], palma: [1, 0.2, -0.2], forma: 'agarra' }),
  tira: 1, gesto: gesto()
};
const BOLSILLO = {
  ...ADELANTE, tronco: [0.01, BANCA.alto + 0.125, 0.03, 6, 22, 0, 4], cabeza: [-8, -12, 0.2],
  manoD: mano([-0.245, 0.66, 0.06], { codo: [-0.62, 0.80, -0.10], dedos: [0.15, -0.55, 0.8], palma: [1, 0, -0.1] })
};
const CELULAR = {
  ...ADELANTE, tronco: [0, BANCA.alto + 0.125, 0.02, 9, 27, 0, 0], cabeza: [-2, -6, 0.10],
  manoD: mano([-0.05, 0.90, 0.62], { apoyo: 1, dedos: [0.15, 0.72, 0.62], palma: [0.10, 0.62, -0.72], forma: 'celular' })
};
// Dónde espera la botella, y cómo se toma con la mano izquierda
export const LUGAR_BOTELLA = [0.37, BANCA.alto, 0.03];
const tomando = { dedos: [0, 0, 1], palma: [-1, 0, 0], sigue: 'banca' };
const ALCANZAR = {
  ...ADELANTE, tronco: [0.02, BANCA.alto + 0.125, 0.03, 8, 20, 14, -9], cabeza: [-6, 26, 0.1],
  manoI: mano([LUGAR_BOTELLA[0] + 0.035, BANCA.alto + 0.105, LUGAR_BOTELLA[2] - 0.07], { codo: [0.62, 0.86, -0.12], ...tomando, forma: 'botella' })
};
const SOLTAR_CERCA = { ...ALCANZAR, manoI: mano([LUGAR_BOTELLA[0] + 0.12, BANCA.alto + 0.20, 0.0], { codo: [0.62, 0.90, -0.12], ...tomando, forma: 'ofrece' }) };
const BOTELLA_ARRIBA = {
  ...ADELANTE, tronco: [0, BANCA.alto + 0.125, 0.03, 4, 14, 0, 0], cabeza: [-12, 0, 0.6],
  manoI: mano([0.20, 0.88, 0.40], { codo: [0.50, 0.74, 0.12], dedos: [-0.25, 0.1, 1], palma: [-1, 0, -0.25], forma: 'botella' })
};
const BEBER = {
  ...BOTELLA_ARRIBA, tronco: [0, BANCA.alto + 0.125, 0.03, 2, 6, 0, 0], cabeza: [-20, 0, 0],
  manoI: mano([0.06, 1.25, 0.35], { boca: 1, codo: [0.52, 0.95, 0.25], dedos: [0, 0.92, -0.35], palma: [-1, 0, 0], forma: 'botella' })
};

const alReves = ([x, y, z]) => [-x, y, z];
export function manoEspejo(m) {
  const v = [...m.v];
  v[1] *= -1; v[4] *= -1;
  return { ...m, v, dedos: alReves(m.dedos), palma: alReves(m.palma) };
}
export function espejo(p) {
  const t = [...p.tronco], c = [...p.cabeza];
  t[0] *= -1; t[5] *= -1; t[6] *= -1; t[7] = -(t[7] || 0); c[1] *= -1;
  const [risa, compas, saluda] = p.gesto;
  return { ...p, gesto: [risa, compas, -saluda], tronco: t, cabeza: c, pieI: p.pieD, pieD: p.pieI, manoI: manoEspejo(p.manoD), manoD: manoEspejo(p.manoI) };
}

// Conversar con quien está a su izquierda (para el otro lado, su espejo): lo mira, abre la mano, la baja y asiente
const ESCUCHA = { ...ADELANTE, tronco: [0.01, BANCA.alto + 0.125, 0.02, 10, 30, 8, 0], cabeza: [-26, 42, 0.12] };
const ASIENTE = { ...ESCUCHA, cabeza: [-13, 42, 0.12] };
const HABLA = {
  ...ESCUCHA, tronco: [0.01, BANCA.alto + 0.125, 0.03, 7, 18, 12, 0], cabeza: [-14, 40, 0.12],
  manoI: mano([0.27, 0.83, 0.44], { codo: [0.50, 0.66, 0.06], dedos: [0.25, 0.25, 1], palma: [-0.35, 0.9, -0.1], forma: 'ofrece' })
};
const HABLA_BAJO = { ...HABLA, cabeza: [-17, 36, 0.12], manoI: mano([0.20, 0.74, 0.50], { codo: [0.48, 0.64, 0.10], dedos: [0.10, 0.05, 1], palma: [-0.6, 0.7, -0.1], forma: 'suave' }) };

// --- Más cosas para hacer solo. Con un lado: están escritas para quien tiene al otro a su izquierda
const Y = BANCA.alto + 0.125, EN_MUSLOS = { manoI: ATRAS.manoI, manoD: ATRAS.manoD };
const EN_LA_GUATA = mano([0.15, 0.80, 0.22], { codo: [0.52, 0.76, -0.05], dedos: [-1, -0.05, 0.15], palma: [0, 0, -1], forma: 'apoyada' });
const RIE = { ...ADELANTE, ...EN_MUSLOS, tronco: [0, Y, 0.04, -3, 5, 5, 0], cabeza: [-15, 14, 0.1], manoI: EN_LA_GUATA, gesto: gesto({ risa: 1 }) };
const RIE_BAJO = { ...RIE, tronco: [0, Y, 0.02, 12, 30, 5, 0], cabeza: [-12, 10, 0.1] };
const SALUDA = {
  ...ADELANTE, ...EN_MUSLOS, tronco: [0, Y, 0.03, 2, 8, -5, 0], cabeza: [-8, -4, 0.15], gesto: gesto({ saluda: -1 }),
  manoD: mano([-0.36, 1.17, 0.27], { codo: [-0.52, 0.78, 0.12], dedos: [-0.12, 1, 0.05], palma: [0.05, 0, 1], forma: 'abierta' })
};
/* Señas con la mano de afuera. en: dónde va la muñeca, desde el hombro derecho; de pie y sentado es la misma */
export const senasDesde = (base, y) => {
  const con = (en, o) => ({ ...base, manoD: mano([en[0], y + en[1], en[2]], { codo: [-0.38, y - 0.50, -0.02], ...o }) });
  return {
    paz: con([-0.285, 0.005, 0.33], { dedos: [-0.08, 1, 0.12], palma: [0.10, 0, 1], forma: 'paz' }),
    shaka: con([-0.270, -0.010, 0.35], { dedos: [0.35, 1, 0.10], palma: [0.10, 0.05, -1], forma: 'shaka' }),
    pulgar: con([-0.255, -0.090, 0.36], { dedos: [0.90, 0.05, 0.40], palma: [0.40, 0, -0.90], forma: 'pulgar' })
  };
};
// La sube, la muestra con un par de golpecitos y la baja
export const accionDeSena = pose => ({
  nueva: true, aPedido: true,
  pasos: hacia => {
    const p = q => (hacia < 0 ? espejo(q) : q), v = [...pose.manoD.v], toque = { ...pose, cabeza: [pose.cabeza[0] + 5, ...pose.cabeza.slice(1)], manoD: { ...pose.manoD, v: v.map((x, i) => (i === 2 ? x - 0.025 : i === 3 ? x + 0.035 : x)) } };
    return [{ pose: p(pose), dura: 0.95, espera: [0.25, 0.5] }, { pose: p(toque), dura: 0.22, espera: [0, 0] }, { pose: p(pose), dura: 0.26, espera: [1.3, 2] }];
  }
});
const dos = (x, y, z, o) => ({ manoI: mano([x, y, z], o), manoD: manoEspejo(mano([x, y, z], o)) });
const BRAZOS_AFUERA = { ...ADELANTE, tronco: [0, Y, 0.05, 0, 8, 0, 0], cabeza: [-8, 0, 0.2], ...dos(0.38, 1.02, 0.42, { codo: [0.60, 0.80, 0.10], dedos: [0.3, 0.5, 0.8], palma: [0, -0.6, 0.6], forma: 'suave' }) };
const ESTIRA = {
  ...BRAZOS_AFUERA, tronco: [0, Y, 0.09, -9, -5, 0, 0], cabeza: [-13, 0, 0], pieI: pie(0.175, 0.80, 16, 14, 0.07), pieD: pie(0.165, 0.74, 20, 10, 0.09),
  ...dos(0.17, 1.62, 0.08, { codo: [0.55, 1.35, -0.02], dedos: [-0.25, 1, 0], palma: [0, 0.1, 1], forma: 'abierta' })
};
const ESTIRA_AL_LADO = { ...ESTIRA, tronco: [0, Y, 0.09, -7, -3, 0, 9] };
const AL_RITMO = { ...ADELANTE, ...EN_MUSLOS, tronco: [0, Y, 0.03, 4, 17, 0, 0], cabeza: [-14, 0, 0.35], gesto: gesto({ compas: 1 }) };
const RUEDA_A = { ...ADELANTE, ...EN_MUSLOS, tronco: [0, Y, 0.03, 5, 20, 4, 0], cabeza: [4, 0, 0.1], pieI: pie(0.20, 0.64, 9), pieD: pie(0.19, 0.33, 9) };
const RUEDA_B = { ...RUEDA_A, tronco: [0, Y, 0.03, 5, 20, -4, 0], pieI: pie(0.20, 0.35, 9), pieD: pie(0.19, 0.62, 9) };
const CELEBRA = { ...ADELANTE, tronco: [0, Y, 0.05, -4, 0, 0, 0], cabeza: [-12, 0, 0.1], ...dos(0.30, 1.50, 0.16, { codo: [0.58, 1.15, 0.05], dedos: [0.12, 1, 0], palma: [0, 0, 1], forma: 'puno' }) };
const CELEBRA_BAJO = { ...CELEBRA, tronco: [0, Y, 0.05, 1, 6, 0, 0], ...dos(0.34, 1.30, 0.24, { codo: [0.60, 0.92, 0.08], dedos: [0.12, 1, 0], palma: [0, 0, 1], forma: 'puno' }) };

// --- Entre los dos. Se tocan justo al medio, así que esas manos no cambian con la talla (sigue: 'banca')
export const SEPARA = 0.52; // metros del centro de la banca a cada uno
const MIRANDOSE = { ...ESCUCHA, tronco: [0.01, Y, 0.02, 6, 17, 12, 0], cabeza: [-15, 42, 0.1] };
const palmada = (x, z) => mano([x, 1.15, z], { codo: [0.42, 0.86, 0.02], dedos: [0, 1, 0.08], palma: [1, 0, 0], sigue: 'banca', forma: 'plana' });
export const NUDILLOS = 0.081; // de la muñeca al frente del puño
const punetazo = (x, z) => mano([x, 1.02, z], { codo: [0.14, 0.55, 0.0], dedos: [1, 0.04, 0.05], palma: [0, -1, 0], sigue: 'banca', forma: 'puno' });
const CARGA = { ...MIRANDOSE, tronco: [0.01, Y, 0.02, 4, 12, 6, 0], manoI: palmada(SEPARA - 0.17, 0.30) };
const CHOCA = { ...CARGA, tronco: [0.03, Y, 0.03, 4, 13, 15, -4], manoI: palmada(SEPARA - 0.019, 0.42) };
const CARGA_PUNO = { ...CARGA, manoI: punetazo(SEPARA - 0.26, 0.34) }, CHOCA_PUNO = { ...CHOCA, manoI: punetazo(SEPARA - NUDILLOS, 0.42) };
const AL_BOLSILLO = espejo(BOLSILLO); // con la mano del lado del otro
const MUESTRA = {
  ...ADELANTE, tronco: [0.03, Y, 0.02, 8, 24, 10, -5], cabeza: [-4, 14, 0.05],
  manoI: mano([0.36, 0.88, 0.50], { codo: [0.50, 0.62, 0.10], dedos: [0.05, 0.75, 0.60], palma: [0, 0.60, -0.75], sigue: 'banca', forma: 'celular' })
};
const SE_ASOMA = { ...ADELANTE, tronco: [0.05, Y, 0.02, 11, 33, 12, -10], cabeza: [-10, 26, 0.05] };
const riendo = pose => ({ ...pose, gesto: gesto({ risa: 1 }) });
const RIE_JUNTO = { ...RIE, tronco: [0, Y, 0.04, -2, 6, 10, 0], cabeza: [-12, 34, 0.05] }, RIE_JUNTO_BAJO = { ...RIE_BAJO, tronco: [0, Y, 0.02, 11, 28, 8, -3], cabeza: [-12, 26, 0.05] };

/* Pasos de a dos: [segundos en llegar, segundos que se queda, lo de uno, lo del otro, opciones]. Los tiempos son los mismos para
   ambos y sin azar: así llegan juntos. celular = de quién es (0 el primero) */
const deADos = lista => (hacia, rol) => lista.map(([dura, espera, uno, otro, { celular } = {}]) => {
  const pose = rol ? otro : uno;
  return { pose: hacia < 0 ? espejo(pose) : pose, dura, espera: [espera, espera], celular: celular === rol ? 1 : 0, zurda: hacia > 0 };
});
const turno = (habla, escucha) => habla.map((p, i) => [[0.9, 0.3], [0.6, 0.2], [0.6, 0.4], [0.7, 0.2], [0.6, 0.5]][i].concat([p, escucha[i]]));
const alReves2 = lista => lista.map(([a, b, uno, otro, o]) => [a, b, otro, uno, o]);
// p: las posturas, sentados o de pie. Lo que hacen es lo mismo
export function armarJuntos(p) {
  const dice = [p.HABLA, p.HABLA_BAJO, p.HABLA, p.HABLA_BAJO, p.HABLA], oye = [p.ESCUCHA, p.ASIENTE, p.ESCUCHA, p.ESCUCHA, p.ASIENTE];
  const reirse = [[0.8, 1.1, p.RIE, p.RIE_BAJO], [0.9, 1.2, p.RIE_BAJO, p.RIE], [0.9, 0.9, p.RIE, p.RIE]];
  return {
    charla: deADos([[1.4, 0.3, p.ESCUCHA, p.ESCUCHA], ...turno(dice, oye), ...alReves2(turno(dice, oye)), ...reirse, [1.2, 0.8, p.ESCUCHA, p.ESCUCHA]]),
    choque: deADos([[1.1, 0.3, p.MIRANDOSE, p.MIRANDOSE], [0.75, 0.05, p.CARGA, p.CARGA], [0.26, 0.16, p.CHOCA, p.CHOCA], [0.45, 0, p.CARGA, p.CARGA], [1.1, 1.3, riendo(p.MIRANDOSE), p.MIRANDOSE], [1.6, 1.4, p.BASE, p.BASE]]),
    punos: deADos([[1.0, 0.25, p.MIRANDOSE, p.MIRANDOSE], [0.7, 0.08, p.CARGA_PUNO, p.CARGA_PUNO], [0.28, 0.22, p.CHOCA_PUNO, p.CHOCA_PUNO], [0.45, 0.1, p.CARGA_PUNO, p.CARGA_PUNO], [1.1, 1.2, p.MIRANDOSE, riendo(p.MIRANDOSE)], [1.6, 1.4, p.BASE, p.BASE]]),
    celular: deADos([
      [1.6, 0.25, p.AL_BOLSILLO, p.BASE], [1.6, 0.9, p.MUESTRA, p.MIRANDOSE, { celular: 0 }], [1.2, 2.2, p.MUESTRA, p.SE_ASOMA, { celular: 0 }],
      [0.7, 1.8, riendo(p.MUESTRA), riendo(p.SE_ASOMA), { celular: 0 }], [0.8, 1.2, p.MUESTRA, p.SE_ASOMA, { celular: 0 }], [1.8, 0.3, p.AL_BOLSILLO, p.MIRANDOSE, { celular: 0 }], [1.8, 1.2, p.BASE, p.BASE]
    ]),
    risa: deADos([[1.0, 0.2, p.MIRANDOSE, p.MIRANDOSE], ...reirse, ...reirse, [1.2, 0.8, p.MIRANDOSE, p.MIRANDOSE]])
  };
}
export const JUNTOS = armarJuntos({ BASE: ADELANTE, ESCUCHA, ASIENTE, HABLA, HABLA_BAJO, MIRANDOSE, CARGA, CHOCA, CARGA_PUNO, CHOCA_PUNO, AL_BOLSILLO, MUESTRA, SE_ASOMA, RIE: RIE_JUNTO, RIE_BAJO: RIE_JUNTO_BAJO });

export const repetir = (n, ...pasos) => Array.from({ length: n }, () => pasos).flat();
/* Acciones: pasos en orden. dura = segundos en llegar, espera = [mínimo, máximo] que se queda.
   botella / celular = 1 mientras lo tiene en la mano (parte al comenzar el paso).
   nueva: va con el interruptor `banca`. aPedido: en automático no sale sola. */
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
  risa: {
    nueva: true,
    pasos: hacia => {
      const p = pose => (hacia < 0 ? espejo(pose) : pose);
      return [{ pose: p(RIE), dura: 1.1, espera: [0.9, 1.5] }, { pose: p(RIE_BAJO), dura: 0.9, espera: [0.8, 1.6] }, { pose: p(RIE), dura: 0.9, espera: [0.6, 1.2] }];
    }
  },
  saludo: { nueva: true, pasos: hacia => [{ pose: hacia < 0 ? espejo(SALUDA) : SALUDA, dura: 1.2, espera: [1.8, 2.6] }] }, // con la mano de afuera
  ...Object.fromEntries(Object.entries(senasDesde(SALUDA, 1.145)).map(([k, pose]) => [k, accionDeSena({ ...pose, gesto: gesto() })])),
  estirarse: {
    nueva: true,
    pasos: () => [
      { pose: BRAZOS_AFUERA, dura: 0.9, espera: [0, 0] }, { pose: ESTIRA, dura: 1.2, espera: [0.7, 1.2] }, { pose: ESTIRA_AL_LADO, dura: 1.0, espera: [0.5, 0.9] },
      { pose: espejo(ESTIRA_AL_LADO), dura: 1.5, espera: [0.5, 0.9] }, { pose: ESTIRA, dura: 0.9, espera: [0, 0.2] }, { pose: BRAZOS_AFUERA, dura: 0.9, espera: [0, 0] }
    ]
  },
  ritmo: { nueva: true, pasos: () => [{ pose: AL_RITMO, dura: 1.6, espera: [7, 11] }] },
  rodar: { nueva: true, pasos: () => [{ pose: RUEDA_A, dura: 1.5, espera: [0, 0] }, ...repetir(3, { pose: RUEDA_B, dura: 1.1, espera: [0, 0.1] }, { pose: RUEDA_A, dura: 1.1, espera: [0, 0.1] })] },
  celebrar: {
    nueva: true, aPedido: true,
    pasos: () => [{ pose: CELEBRA_BAJO, dura: 0.7, espera: [0, 0] }, ...repetir(4, { pose: CELEBRA, dura: 0.34, espera: [0.04, 0.1] }, { pose: CELEBRA_BAJO, dura: 0.34, espera: [0, 0.05] }), { pose: CELEBRA, dura: 0.4, espera: [0.9, 1.4] }]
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
