/* La personalidad: los toques de cada truco, los de quien patina y las poses de los brazos. En datos/trucos.js, `estilo` corrige lo de aquí.
   agacha: cuánto más se carga (1 = lo normal). abre: grados de más que se abre el pecho hacia el avance.
   inclina y ladea: grados de más hacia las puntas y hacia la nariz, sobre el obstáculo. brazos: cuánto se abren (1 = lo normal).
   cierra: al cargar, grados que la rodilla de adelante va más hacia la nariz (-, menos) que la punta de ese pie.
   nariz y cola: lo que se corre cada mano durante el truco, hacia afuera, arriba y adelante. */
import { state } from '../../../comun/estado/estado.js';
import { columnaEn, smoothstep as S } from '../../../comun/util/matematica.js';
import { toque } from '../../../comun/estudio/toques.js';

const NADA = [0, 0, 0];
// Con el cuerpo girado, el brazo de la nariz cruza por delante de la cara: ahí va más bajo
const BAJA = [0.04, -0.20, 0];
const NORMAL = { agacha: 1, abre: 0, inclina: 0, ladea: 0, cierra: 0, brazos: 1, nariz: NADA, cola: NADA };
const TOQUES = {
  ollie: { agacha: 1.06, nariz: [-0.04, 0.10, 0.06], cola: [0.02, -0.04, 0] },
  kickflip: { abre: 3, nariz: [0, -0.06, 0.02], cola: [-0.01, 0.05, 0] },
  heelflip: { inclina: -4, nariz: [0.02, 0.06, -0.02], cola: [0, 0.02, 0.05] },
  popShoveIt: { nariz: [-0.06, -0.08, 0.06], cola: [0.02, 0.04, -0.04] },
  fsShoveIt: { abre: 5, nariz: [0.02, 0, -0.03], cola: [-0.06, -0.06, 0.10] },
  varialKickflip: { agacha: 1.04, nariz: [-0.05, -0.02, 0.06], cola: [0, 0.10, -0.03] },
  flip360: { agacha: 1.08, abre: 6, cierra: -16, nariz: [-0.05, 0.05, 0.06], cola: [0.02, 0.12, -0.05] },
  fs180: { agacha: 1.04, nariz: [0, -0.04, 0], cola: [0, -0.14, 0.03] }, bs180: { agacha: 1.04, nariz: BAJA, cola: [0, -0.12, 0] },
  boardslide: { brazos: 1.04, nariz: BAJA, cola: [0, -0.13, 0] }, lipslide: { brazos: 1.04, abre: 4, nariz: BAJA, cola: [0, -0.13, 0] },
  smith: { inclina: -3, ladea: 5, abre: 4, nariz: BAJA }, feeble: { ladea: 3 }, crooked: { inclina: 5, ladea: 4, cola: [0, -0.08, 0] },
  tailslide: { abre: 6, ladea: -3, nariz: BAJA }, noseslide: { abre: 3, ladea: 3, nariz: BAJA, cola: [0, -0.15, 0] }, fiveO: { ladea: -3 }, nosegrind: { ladea: 3 }
};
const listos = new WeakMap(); // en Estudio cada cambio es un truco nuevo: los viejos se olvidan solos
export function estiloDe(truco) {
  let e = listos.get(truco);
  if (!e) listos.set(truco, e = { ...NORMAL, ...TOQUES[truco.id], ...truco.estilo });
  return e;
}

/* Cómo patina cada persona. Sale de lo que se eligió en el vestidor: el peso, de la contextura; el ánimo, de cejas, ojos y boca.
   Alguien fiero va más bajo, echado encima y con los brazos arriba; alguien relajado va más derecho, con los brazos sueltos y se mece. */
const ANIMO = { angry: 0.55, slit: 0.2, thin: -0.15, arched: -0.15, fierce: 0.4, narrow: 0.2, sharp: 0.2, sleepy: -0.7, round: -0.25, serious: 0.2, grin: 0.15, smile: -0.2, smirk: -0.2 };
const yo = { de: null, alto: 0, carga: 1, golpe: 1, inclina: 0, abre: 0, ladea: 0, vista: 0, soltura: 1, afuera: 0, arriba: 0, baile: 1 };
export function personaje() {
  const a = state.avatar;
  if (yo.de === a) return yo;
  const peso = a.contextura || 0, porte = a.estatura || 0, animo = Math.max(-1, Math.min(1, (ANIMO[a.brows] || 0) + (ANIMO[a.eyeShape] || 0) + (ANIMO[a.mouth] || 0)));
  return Object.assign(yo, {
    de: a, alto: -0.016 * animo - 0.010 * peso, carga: 1 + 0.05 * animo - 0.05 * Math.max(0, porte), golpe: 1 + 0.16 * peso,
    inclina: 3.5 * animo, abre: -4 * animo, ladea: 2 * animo - 1, vista: 0.05 * animo, soltura: 1 - 0.55 * animo, afuera: 0.025 * peso + 0.02 * animo, arriba: 0.055 * animo - 0.015 * porte, baile: 1 - 0.3 * animo
  });
}

/* Manos desde el hombro, en el marco del pecho: hacia afuera, arriba, adelante. Primero la que va hacia la nariz y después la que va
   hacia la cola. Nunca iguales ni pegadas al cuerpo. */
const RUEDA = [0.25, -0.42, 0.15, 0.30, -0.37, -0.03], SUELTA = [0.29, -0.38, 0.05, 0.25, -0.40, 0.10];
const EMPUJA = [0.21, -0.27, 0.33, 0.32, -0.32, -0.20], REMATA = [0.34, -0.34, -0.13, 0.24, -0.24, 0.32];
const CARGA = [0.20, -0.42, 0.12, 0.37, -0.31, -0.18];
const SALTA = [0.39, 0.12, 0.22, 0.44, -0.02, -0.06], FLOTA = [0.48, 0.02, 0.15, 0.47, 0.11, -0.07];
const CAE = [0.47, 0.03, 0.15, 0.48, 0.09, -0.05], AMORTIGUA = [0.41, -0.20, 0.22, 0.47, -0.05, 0.03], AFLOJA = [0.33, -0.33, 0.10, 0.40, -0.25, 0.05];
// Subiendo a un boardslide o lipslide el pecho mira al avance: la mano de la cola va baja, o de costado tapa la cara
const FLOTA_BAJA = [0.48, 0.02, 0.15, 0.49, -0.05, -0.05];
// Antes de salir del obstáculo las manos bajan por fuera, sin cruzarse delante del pecho
const PREPARA = [0.48, -0.16, 0.08, 0.47, -0.10, 0.02];
// Sobre el obstáculo cada puesta tiene la suya: [apenas llega, corrigiendo]
const SOBRE = {
  centro: [[0.48, -0.03, 0.16, 0.48, 0.08, -0.08], [0.44, 0.07, 0.14, 0.51, -0.03, 0]],
  vientre: [[0.50, 0.04, 0.12, 0.46, 0.02, -0.08], [0.47, 0.11, 0.06, 0.45, -0.07, 0]],
  atras: [[0.43, 0.11, 0.20, 0.48, -0.03, -0.06], [0.47, 0.04, 0.15, 0.46, 0.05, -0.02]],
  adelante: [[0.45, -0.04, 0.20, 0.47, 0, -0.12], [0.47, 0.06, 0.14, 0.50, -0.07, -0.05]],
  smith: [[0.50, 0.08, 0.06, 0.46, 0.02, -0.12], [0.48, 0.18, 0.12, 0.50, -0.06, -0.05]],
  tailslide: [[0.47, 0, 0.20, 0.46, 0.10, -0.10], [0.49, 0.08, 0.13, 0.50, 0, -0.03]]
};
const DE_PUESTA = { cincoCero: 'atras', manual: 'atras', nosegrind: 'adelante', crooked: 'adelante', noseslide: 'adelante', smith: 'smith', feeble: 'atras', tailslide: 'tailslide' };

const empujar = (a, b) => [[a, ...RUEDA], [a + (b - a) * 0.28, ...EMPUJA], [a + (b - a) * 0.54, ...REMATA], [b, ...SUELTA]];
const rozar = (a, b, [llega, corrige]) => { const van = []; for (let p = a, i = 0; p < b - 0.02; p += 0.085, i++) van.push([p, ...(i % 2 ? corrige : llega)]); return van; };
const saltar = (p, flota = FLOTA) => [[p - 0.032, ...CARGA], [p + 0.018, ...SALTA], [p + 0.07, ...flota]];
const caer = (p, fin) => [[p + 0.002, ...CAE], [p + 0.036, ...AMORTIGUA], [p + (fin - p) * 0.55, ...AFLOJA]];
const CLASES = {
  piso: () => [[0, ...RUEDA], ...empujar(0.03, 0.20), [0.29, ...RUEDA], [0.385, ...SUELTA], ...saltar(0.50), ...caer(0.62, 0.77), [0.78, ...RUEDA], [0.90, ...SUELTA], [1, ...RUEDA]],
  obstaculo: s => [[0, ...RUEDA], ...empujar(0.02, 0.17), [0.22, ...RUEDA], ...saltar(0.32, s === SOBRE.vientre ? FLOTA_BAJA : FLOTA), ...rozar(0.455, 0.76, s), [0.778, ...PREPARA], [0.822, ...SALTA], [0.86, ...FLOTA], ...caer(0.89, 0.98), [1, ...RUEDA]],
  manual: s => [[0, ...RUEDA], ...empujar(0.03, 0.20), [0.30, ...RUEDA], [0.39, ...AFLOJA], ...rozar(0.45, 0.73, s), [0.765, ...CAE], [0.81, ...AMORTIGUA], [0.87, ...AFLOJA], [0.93, ...RUEDA], [1, ...RUEDA]]
};
const tablas = new Map();
function tablaDe(clase, apoyo) {
  const cual = clase === 'piso' ? '' : apoyo.en === 'vientre' ? 'vientre' : DE_PUESTA[apoyo.puesta.nombre || apoyo.puesta] || 'centro', clave = clase + cual;
  let filas = tablas.get(clave);
  if (!filas) tablas.set(clave, filas = CLASES[clase](SOBRE[cual]));
  return filas;
}
const TOQUES_MANO = [['mnFuera', 'mnAlto', 'mnFrente'], ['mcFuera', 'mcAlto', 'mcFrente']];
// lado: 0 = la mano de la nariz, 1 = la de la cola. Escribe el vector `mano`
export function manoEn({ tiempos, apoyo, truco, p }, lado, mano) {
  const claves = tablaDe(tiempos.clase, apoyo), col = 1 + lado * 3, { salto, cae, baja } = tiempos, estilo = estiloDe(truco), [x, y, z] = lado ? estilo.cola : estilo.nariz, yo = personaje();
  const enTruco = S(salto - 0.01, salto + 0.03, p) * (1 - S((baja || cae) - 0.01, (baja || cae) + 0.04, p));
  mano.set(columnaEn(claves, col, p) + yo.afuera + x * enTruco, columnaEn(claves, col + 1, p) + yo.arriba + y * enTruco, columnaEn(claves, col + 2, p) + z * enTruco);
  mano.x *= 1 + (estilo.brazos - 1) * enTruco;
  if (truco.toques) { const [a, b, d] = TOQUES_MANO[lado]; mano.x += toque(truco, a, p); mano.y += toque(truco, b, p); mano.z += toque(truco, d, p); }
  return mano;
}
