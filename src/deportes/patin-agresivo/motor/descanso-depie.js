/* Posturas y acciones de pie, para el Modo escena de Estudio. Solo datos, con las mismas reglas que descanso-posturas.js.
   Medidas en metros desde el punto donde está parado (x: su izquierda, z: hacia adelante, y: desde el piso), para el cuerpo de siempre
   con patines: con otra talla o con zapatillas lo ajusta descanso.js. Apoyado, el muro está en z = 0. */
import { accionDeSena, armarJuntos, espejo, gesto, mano, manoEspejo, pie, repetir, NUDILLOS, senasDesde, SEPARA } from './descanso-posturas.js';

export const CADERA = 1.075;
const dos = (en, o) => ({ manoI: mano(en, o), manoD: manoEspejo(mano(en, o)) });
const COLGANDO = dos([0.325, 1.115, 0.075], { codo: [0.36, 1.15, -0.55], suelta: 1 });
const BOLSILLOS_ = dos([0.158, 1.005, 0.045], { codo: [0.48, 1.20, -0.42], dedos: [-0.20, -1, 0.10], palma: [-1, 0.2, 0], guarda: 1 });
const EN_BOLSILLO = BOLSILLOS_.manoI, OTRO_BOLSILLO = BOLSILLOS_.manoD;

// tronco: cadera x y z, inclina cadera, inclina torso, gira torso, ladea torso, ladea cadera
export const PARADO = {
  depie: true, tronco: [0.022, CADERA, 0, 3, -2, 0, -3.5, 2.2], cabeza: [-1, 0, 1],
  pieI: pie(0.150, 0.05, 12, 0, 0.12), pieD: pie(0.165, -0.06, 20, 0, 0.14), ...COLGANDO, tira: 0, gesto: gesto()
};
const DERECHO = { ...PARADO, tronco: [0, CADERA, 0, 3, 0, 0, 0, 0], pieI: pie(0.155, 0.02, 13, 0, 0.12), pieD: pie(0.155, -0.03, 15, 0, 0.12) };
export const BOLSILLOS = { ...PARADO, ...BOLSILLOS_, tronco: [0.022, CADERA, 0, 2, 3, 0, -3.5, 2.2] };
const CINTURA = { ...DERECHO, ...dos([0.225, 1.170, 0.055], { codo: [0.62, 1.32, -0.16], dedos: [-0.50, -0.45, 0.70], palma: [-0.75, 0.1, -0.5], forma: 'apoyada' }), tronco: [0, CADERA, 0, 3, -3, 0, 0, 0] };
const BRAZOS = {
  ...PARADO, tronco: [0.015, CADERA, 0, 2, -2, 0, -2.5, 1.6],
  manoI: mano([-0.055, 1.345, 0.225], { codo: [0.40, 1.18, 0.16], dedos: [-1, 0.10, -0.25], palma: [0, -0.1, -1], forma: 'apoyada' }),
  manoD: mano([0.075, 1.405, 0.250], { codo: [-0.40, 1.20, 0.18], dedos: [1, 0.15, -0.30], palma: [0, -0.1, -1], forma: 'apoyada' })
};
const AL_BOLSILLO_D = { ...PARADO, manoI: EN_BOLSILLO, manoD: OTRO_BOLSILLO, cabeza: [6, -10, 0.2] };
const CELULAR = {
  ...PARADO, tronco: [0.022, CADERA, 0, 2, 6, 0, -3, 2.2], cabeza: [16, -5, 0.08], manoI: EN_BOLSILLO,
  manoD: mano([-0.085, 1.345, 0.345], { codo: [-0.32, 1.05, -0.15], dedos: [0.15, 0.72, 0.62], palma: [0.10, 0.62, -0.72], forma: 'celular' })
};

// --- Hablarle a la cámara: manos que acompañan, para contar o enseñar algo
const ABRE = { codo: [0.36, 1.05, -0.20], dedos: [0.12, 0.25, 1], palma: [-0.35, 0.9, -0.1], forma: 'suave' };
const CUENTA = { ...DERECHO, cabeza: [-3, 0, 0.12], tronco: [0, CADERA, 0, 3, 2, 0, 0, 0], ...dos([0.215, 1.365, 0.300], ABRE) };
const CUENTA_ABIERTO = { ...CUENTA, cabeza: [-5, 5, 0.12], tronco: [0, CADERA, 0, 3, 0, 4, 0, 0], ...dos([0.345, 1.385, 0.265], { ...ABRE, dedos: [0.45, 0.20, 1], forma: 'ofrece' }) };
const INDICA = {
  ...CUENTA, cabeza: [-1, -6, 0.12], tronco: [0, CADERA, 0, 3, 4, -6, 0, 0], manoI: mano([0.22, 1.340, 0.295], ABRE),
  manoD: mano([-0.215, 1.425, 0.345], { codo: [-0.36, 1.05, -0.10], dedos: [-0.05, 1, 0.35], palma: [0.55, 0, -0.6], forma: 'indica' })
};
// Algo chico y exacto: el pulgar con el índice
const PRECISA = { ...INDICA, cabeza: [1, -4, 0.12], manoD: mano([-0.190, 1.345, 0.385], { codo: [-0.36, 1.05, -0.12], dedos: [0.20, 0.55, 0.85], palma: [0.75, 0.10, -0.45], forma: 'pinza' }) };
const JUNTA = { ...CUENTA, cabeza: [2, 0, 0.12], tronco: [0, CADERA, 0, 3, 5, 0, 0, 0], ...dos([0.105, 1.335, 0.300], { codo: [0.42, 1.05, -0.10], dedos: [-0.30, 0.15, 1], palma: [-1, 0, 0.1] }) };

const ANDANDO = { ...DERECHO, cabeza: [-3, 0, 0.25] };
const HABLA_ANDANDO = { ...ANDANDO, cabeza: [-4, 6, 0.15], manoI: mano([0.265, 1.370, 0.290], ABRE) };
const PRECISA_ANDANDO = { ...ANDANDO, cabeza: [0, -4, 0.15], manoD: PRECISA.manoD };
const INDICA_ANDANDO = { ...ANDANDO, cabeza: [-2, -5, 0.15], manoD: INDICA.manoD };
const EN_LA_GUATA = mano([0.150, 1.285, 0.215], { codo: [0.50, 1.15, -0.18], dedos: [-1, -0.05, 0.15], palma: [0, 0, -1], forma: 'apoyada' });
const RIE = { ...DERECHO, tronco: [0, CADERA, 0, 0, -6, 6, 0, 0], cabeza: [-10, 12, 0.1], manoI: EN_LA_GUATA, gesto: gesto({ risa: 1 }) };
const RIE_BAJO = { ...RIE, tronco: [0, CADERA - 0.03, -0.05, 14, 20, 5, 0, 0], cabeza: [-14, 10, 0.1] };
const SALUDA = {
  ...PARADO, manoI: EN_BOLSILLO, cabeza: [-3, -4, 0.15], gesto: gesto({ saluda: -1 }),
  manoD: mano([-0.37, 1.665, 0.235], { codo: [-0.46, 1.15, 0.05], dedos: [-0.12, 1, 0.05], palma: [0.05, 0, 1], forma: 'abierta' })
};
const AFUERA = { ...DERECHO, cabeza: [-4, 0, 0.2], ...dos([0.40, 1.50, 0.36], { codo: [0.62, 1.28, 0.08], dedos: [0.3, 0.5, 0.8], palma: [0, -0.6, 0.6], forma: 'suave' }) };
const ESTIRA = { ...DERECHO, tronco: [0, CADERA, 0.02, 0, -9, 0, 0, 0], cabeza: [-12, 0, 0], ...dos([0.17, 2.12, 0.0], { codo: [0.55, 1.85, -0.02], dedos: [-0.25, 1, 0], palma: [0, 0.1, 1], forma: 'abierta' }) };
const ESTIRA_AL_LADO = { ...ESTIRA, tronco: [-0.02, CADERA, 0.02, 0, -6, 0, 11, 0] };
const AL_RITMO = { ...BOLSILLOS, tronco: [0.015, CADERA - 0.01, 0, 2, 5, 0, -2, 1.5], cabeza: [3, 0, 0.35], gesto: gesto({ compas: 1 }) };
const CELEBRA = { ...DERECHO, tronco: [0, CADERA, 0, 1, -5, 0, 0, 0], cabeza: [-10, 0, 0.1], ...dos([0.30, 2.00, 0.10], { codo: [0.58, 1.65, 0.05], dedos: [0.12, 1, 0], palma: [0, 0, 1], forma: 'puno' }) };
const CELEBRA_BAJO = { ...CELEBRA, tronco: [0, CADERA - 0.045, -0.01, 4, 2, 0, 0, 0], ...dos([0.35, 1.80, 0.18], { codo: [0.60, 1.42, 0.08], dedos: [0.12, 1, 0], palma: [0, 0, 1], forma: 'puno' }) };

// --- Con otro a su izquierda
const ESCUCHA = { ...BOLSILLOS, tronco: [0.022, CADERA, 0, 2, 2, 14, -3, 2.2], cabeza: [0, 42, 0.12] };
const ASIENTE = { ...ESCUCHA, cabeza: [12, 42, 0.12] };
const HABLA = { ...ESCUCHA, tronco: [0.022, CADERA, 0, 2, 1, 18, -3, 2.2], cabeza: [-2, 38, 0.12], manoI: mano([0.300, 1.390, 0.285], { codo: [0.38, 1.05, -0.18], dedos: [0.30, 0.25, 1], palma: [-0.35, 0.9, -0.1], forma: 'ofrece' }) };
const HABLA_BAJO = { ...HABLA, cabeza: [-4, 34, 0.12], manoI: mano([0.240, 1.320, 0.310], { codo: [0.38, 1.05, -0.15], dedos: [0.10, 0.05, 1], palma: [-0.6, 0.7, -0.1], forma: 'suave' }) };
const MIRANDOSE = { ...PARADO, tronco: [0.022, CADERA, 0, 2, 0, 14, -3, 2.2], cabeza: [-2, 42, 0.1] };
const palmada = (x, z) => mano([x, 1.60, z], { codo: [0.44, 1.30, 0.02], dedos: [0, 1, 0.08], palma: [1, 0, 0], sigue: 'banca', forma: 'plana' });
const punetazo = (x, z) => mano([x, 1.40, z], { codo: [0.12, 0.95, -0.20], dedos: [1, 0.04, 0.05], palma: [0, -1, 0], sigue: 'banca', forma: 'puno' });
const CARGA = { ...MIRANDOSE, tronco: [0.02, CADERA, 0, 2, 0, 6, -2, 1], manoI: palmada(SEPARA - 0.17, 0.26) };
const CHOCA = { ...CARGA, tronco: [0.045, CADERA, 0.01, 3, 3, 16, -4, 0], manoI: palmada(SEPARA - 0.019, 0.40) };
const CARGA_PUNO = { ...CARGA, manoI: punetazo(SEPARA - 0.26, 0.32) }, CHOCA_PUNO = { ...CHOCA, manoI: punetazo(SEPARA - NUDILLOS, 0.40) };
const MUESTRA = {
  ...PARADO, tronco: [0.03, CADERA, 0, 2, 6, 12, -4, 1.5], cabeza: [13, 12, 0.05], manoD: OTRO_BOLSILLO,
  manoI: mano([0.340, 1.345, 0.390], { codo: [0.42, 1.05, -0.10], dedos: [0.05, 0.75, 0.60], palma: [0, 0.60, -0.75], forma: 'celular' })
};
const SE_ASOMA = { ...BOLSILLOS, tronco: [0.05, CADERA - 0.01, 0, 6, 12, 14, -9, 0], cabeza: [10, 24, 0.05] };

export const JUNTOS_DEPIE = armarJuntos({
  BASE: PARADO, ESCUCHA, ASIENTE, HABLA, HABLA_BAJO, MIRANDOSE, CARGA, CHOCA, CARGA_PUNO, CHOCA_PUNO, AL_BOLSILLO: espejo(AL_BOLSILLO_D), MUESTRA, SE_ASOMA,
  RIE: { ...RIE, tronco: [0, CADERA, 0, 0, -5, 14, 0, 0], cabeza: [-6, 32, 0.05] }, RIE_BAJO: { ...RIE_BAJO, tronco: [0, CADERA - 0.03, -0.05, 13, 18, 10, -3, 0], cabeza: [-14, 26, 0.05] }
});

const haciaEl = f => hacia => f(pose => (hacia < 0 ? espejo(pose) : pose));
export const ACCIONES_DEPIE = {
  // arranca: al empezar una toma parte en ese paso, con el celular ya en la mano. sigue: se repite sin pausa entre medio
  hablar: {
    aPedido: true, sigue: true,
    // Caminando, una mano acompaña y la otra va con el paso; y entre una cosa y otra las suelta
    pasos: (_, caminando) => {
      if (caminando) {
        const una = [HABLA_ANDANDO, INDICA_ANDANDO, PRECISA_ANDANDO, espejo(HABLA_ANDANDO), espejo(INDICA_ANDANDO)].sort(() => Math.random() - 0.5).slice(0, 2);
        return [...una.map(g => ({ pose: g, dura: 0.8, espera: [0.5, 1.3] })), { pose: ANDANDO, dura: 0.9, espera: [0.8, 1.8] }];
      }
      const gestos = [CUENTA_ABIERTO, INDICA, JUNTA, PRECISA, espejo(PRECISA), espejo(INDICA), espejo(CUENTA_ABIERTO)].sort(() => Math.random() - 0.5).slice(0, 3);
      return gestos.flatMap(g => [{ pose: g, dura: 0.65, espera: [0.25, 0.9] }, { pose: CUENTA, dura: 0.6, espera: [0.05, 0.5] }]);
    }
  },
  conversar: {
    puede: (_, hacia) => Boolean(hacia),
    pasos: haciaEl(p => [
      { pose: p(ESCUCHA), dura: 1.5, espera: [0.6, 2.4] }, { pose: p(HABLA), dura: 0.8, espera: [0.2, 0.5] }, { pose: p(HABLA_BAJO), dura: 0.6, espera: [0.1, 0.4] }, { pose: p(HABLA), dura: 0.6, espera: [0.3, 0.8] },
      { pose: p(ESCUCHA), dura: 1.2, espera: [1.2, 2.6] }, { pose: p(ASIENTE), dura: 0.32, espera: [0, 0] }, { pose: p(ESCUCHA), dura: 0.32, espera: [0, 0] }, { pose: p(ASIENTE), dura: 0.32, espera: [0, 0] }, { pose: p(ESCUCHA), dura: 0.4, espera: [0.8, 1.8] }
    ])
  },
  celular: { arranca: 1, pasos: () => [{ pose: AL_BOLSILLO_D, dura: 1.6, espera: [0.2, 0.4] }, { pose: CELULAR, dura: 1.7, espera: [7, 12], celular: 1 }, { pose: AL_BOLSILLO_D, dura: 1.6, espera: [0.3, 0.4], celular: 1 }] },
  risa: { pasos: haciaEl(p => [{ pose: p(RIE), dura: 1.0, espera: [0.9, 1.5] }, { pose: p(RIE_BAJO), dura: 0.9, espera: [0.8, 1.6] }, { pose: p(RIE), dura: 0.9, espera: [0.6, 1.2] }]) },
  saludo: { aPedido: true, pasos: haciaEl(p => [{ pose: p(SALUDA), dura: 1.1, espera: [1.8, 2.6] }]) },
  ...Object.fromEntries(Object.entries(senasDesde({ ...PARADO, manoI: EN_BOLSILLO, cabeza: [-3, -4, 0.15] }, 1.60)).map(([k, pose]) => [k, accionDeSena(pose)])),
  estirarse: {
    pasos: () => [
      { pose: AFUERA, dura: 0.9, espera: [0, 0] }, { pose: ESTIRA, dura: 1.2, espera: [0.7, 1.2] }, { pose: ESTIRA_AL_LADO, dura: 1.0, espera: [0.5, 0.9] },
      { pose: espejo(ESTIRA_AL_LADO), dura: 1.5, espera: [0.5, 0.9] }, { pose: ESTIRA, dura: 0.9, espera: [0, 0.2] }, { pose: AFUERA, dura: 0.9, espera: [0, 0] }
    ]
  },
  ritmo: { pasos: () => [{ pose: AL_RITMO, dura: 1.4, espera: [8, 12] }] },
  celebrar: { aPedido: true, pasos: () => [{ pose: CELEBRA_BAJO, dura: 0.6, espera: [0, 0] }, ...repetir(4, { pose: CELEBRA, dura: 0.34, espera: [0.04, 0.1] }, { pose: CELEBRA_BAJO, dura: 0.34, espera: [0, 0.05] }), { pose: CELEBRA, dura: 0.4, espera: [0.9, 1.4] }] }
};
export const QUIETAS_DEPIE = { parado: PARADO, bolsillos: BOLSILLOS, cintura: CINTURA, brazos: BRAZOS };

/* --- Apoyado en un muro: las mismas posturas, con la espalda en el muro. Los pies quedan más adelante, y en las quietas una suela va
   contra el muro (alto: a qué altura queda ese tobillo; 1 = no pisa el suelo). */
const ADELANTE_Z = 0.155, BAJA = 0.03;
const SUELA_AL_MURO = [0.125, 0, 4, -80, 0.10, 0.50, 1];
const correr = m => { const v = [...m.v]; if (m.sigue !== 'banca') { v[2] -= BAJA; v[5] -= BAJA; } v[3] += ADELANTE_Z; v[6] = Math.max(0.10, v[6] + ADELANTE_Z); return { ...m, v }; };
const alMuro = (p, suela = false) => ({
  ...p, tronco: [0, CADERA - BAJA, ADELANTE_Z, -4, Math.min(p.tronco[4], 14) - 4, p.tronco[5] * 0.8, p.tronco[6] * 0.4, 0],
  pieI: pie(0.145, 0.36, 11, 0, 0.08), pieD: suela ? SUELA_AL_MURO : pie(0.160, 0.30, 18, 0, 0.10), manoI: correr(p.manoI), manoD: correr(p.manoD)
});
const acciones = Object.fromEntries(Object.entries(ACCIONES_DEPIE).filter(([k]) => k !== 'estirarse' && k !== 'celebrar').map(([k, a]) => [k, {
  ...a, pasos: (...x) => a.pasos(...x).map(paso => ({ ...paso, pose: alMuro(paso.pose, k === 'celular' || k === 'ritmo') }))
}]));
export const APOYADO = alMuro(BOLSILLOS, true);
export const ACCIONES_MURO = acciones;
export const QUIETAS_MURO = { bolsillos: APOYADO, brazos: alMuro(BRAZOS, true), parado: alMuro(PARADO) };
export const JUNTOS_MURO = Object.fromEntries(Object.entries(JUNTOS_DEPIE).map(([k, f]) => [k, (...x) => f(...x).map(paso => ({ ...paso, pose: alMuro(paso.pose) }))]));
