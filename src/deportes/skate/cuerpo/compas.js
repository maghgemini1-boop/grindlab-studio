/* El compás del cuerpo: cuánto sube, se corre, se echa y se abre en cada momento de la vuelta. Todo sale de curvas sobre p que pasan de
   una fase a otra sin cambiar de golpe la velocidad: cae con la velocidad que trae y la frenan las rodillas.
   En el piso la cadera se mide desde el piso, y sobre el obstáculo, desde la tabla. En el aire hace su propia parábola entre los dos:
   el cuerpo no copia lo que cabecea la tabla. Se arma una vez por truco, lugar, postura y personaje; en cada cuadro solo se lee. */
import { state } from '../../../comun/estado/estado.js';
import { getActiveGroundY, getObstacleCopingY } from '../../../comun/parque/medidas.js';
import { columnaEn, lerpN, porPendientes, smoothstep as S } from '../../../comun/util/matematica.js';
import { calcularCuadro, crearCuadro } from '../motor/cuadro.js';
import { parabola } from '../motor/vuelo.js';
import { RAD } from '../motor/signos.js';
import { ALTO, CADERAS, IMPULSO } from './caderas.js';
import { estiloDe, personaje } from './estilo.js';

const PASO = 0.002, LARGO_QUIEBRE = 0.35;
const aux = crearCuadro(), marco = { x: 0, y: 0, z: 0 };
/* Desde dónde se mide la cadera. En los quiebres y en las rampas la altura se promedia un poco antes y un poco después: las piernas
   se comen la esquina. */
function marcoDe(c, out) {
  const { pos, avance } = c.tabla, enTabla = c.fase === 'apoyo' && c.tiempos.clase === 'obstaculo';
  const altura = enTabla ? getObstacleCopingY : (spot, z) => getActiveGroundY(z, spot), z = enTabla ? pos.z : avance;
  const quiebre = (altura(c.spot, z - LARGO_QUIEBRE) + altura(c.spot, z + LARGO_QUIEBRE)) / 2 - altura(c.spot, z);
  out.x = pos.x;
  out.y = (enTabla ? pos.y : c.piso) + quiebre;
  out.z = enTabla ? pos.z - avance : 0;
  return out;
}

const plan = { truco: null, avatar: null, pie: 0, lado: 0, spot: '', antes: null, sobre: null, despues: null, entra: null, sale: null, cadera: null, torso: null };
function armar(c) {
  const { truco, tiempos, spot } = c, { clase, salto, cae, sale, baja } = tiempos, estilo = estiloDe(truco), yo = personaje();
  Object.assign(plan, { truco, spot, pie: c.pie, lado: c.lado, avatar: state.avatar, entra: null, sale: null, sobre: null });
  const en = p => { calcularCuadro(p, truco, c, aux); return marcoDe(aux, { x: 0, y: 0, z: 0 }); };
  const rueda = ALTO.rueda + yo.alto, hondo = estilo.agacha * yo.carga, carga = rueda - (rueda - ALTO.carga) * hondo;
  const [, i0, i1] = tiempos.tramos.find(t => t[0] === 'empujar'), empuja = IMPULSO.map(([u, sube]) => [lerpN(i0, i1, u), rueda + sube, 0]);
  const puesta = c.apoyo && CADERAS[c.apoyo.puesta];

  // Un salto de la cadera: de `desde` a `hasta`, con el alto `arriba` sobre la tabla en la mitad. Sale y llega con la velocidad de una parábola de verdad
  const saltar = (desde, hasta, y0, y1, arriba, parte = 0.7) => {
    const A = en(desde - 1e-6), B = en(hasta), a = en(desde - PASO), b = en(hasta + PASO), dura = hasta - desde;
    calcularCuadro((desde + hasta) / 2, truco, c, aux);
    const sube = aux.tabla.pos.y + arriba - (A.y + y0 + B.y + y1) / 2, corre = B.y + y1 - A.y - y0, lado = (B.x - A.x) / dura;
    return { desde, hasta, x0: A.x, x1: B.x, z0: A.z, z1: B.z, y0: A.y + y0, y1: B.y + y1, sube, sale: lado * parte, llega: lado * 0.7, v0: (corre + 4 * sube) / dura - (A.y - a.y) / PASO, v1: (corre - 4 * sube) / dura - (b.y - B.y) / PASO };
  };
  // Las rodillas frenan la caída: lo hondo que llega depende de la velocidad y del peso de la persona
  const frenar = (p, y, v, baja) => [[p, y, v], [p + Math.min(0.026, 3 * baja / Math.max(1, -v)), y - baja, 0]];
  const giraTabla = truco.flip || truco.shove, golpe = 0.18 * yo.golpe;

  if (clase === 'manual') {
    const arriba = puesta.alto + 0.115;
    plan.antes = [[0, rueda, 0], ...empuja.slice(1), [i1 + 0.05, rueda - 0.02, 0], [salto - 0.05, rueda + 0.01, 0], [salto + 0.02, rueda - 0.10 * hondo, 0], [cae + 0.02, arriba + 0.015, 0], [cae + 0.10, arriba - 0.012, 0],
      [cae + 0.19, arriba + 0.012, 0], [sale - 0.01, arriba - 0.01, 0], [baja + 0.005, rueda - 0.085, 0], [baja + 0.07, rueda + 0.01, 0], [baja + 0.12, rueda - 0.012, 0], [1, rueda, 0]];
    plan.sobre = plan.despues = plan.antes;
  } else {
    const obstaculo = clase === 'obstaculo';
    const entra = plan.entra = saltar(salto, cae, ALTO.pop, obstaculo ? puesta.alto : ALTO.cae, giraTabla ? ALTO.aireConGiro : ALTO.aire);
    plan.antes = [[0, rueda, 0], ...empuja.slice(1), ...(obstaculo ? [[i1 + 0.045, rueda + 0.012, 0]] : [[i1 + 0.05, rueda - 0.022, 0], [i1 + 0.115, rueda + 0.008, 0], [salto - 0.135, rueda - 0.015, 0], [salto - 0.102, rueda + 0.018, 0]]),
      [salto - 0.032, carga, 0], [salto, ALTO.pop, entra.v0]];
    let suelta = entra, toca = cae;
    if (obstaculo) {
      const cede = (0.28 - 0.75 * Math.max(0, puesta.largo)) * (puesta.alto - 0.40) * yo.golpe, alSalir = puesta.alto + 0.03 + 0.12 * Math.max(0, puesta.largo);
      suelta = plan.sale = saltar(sale, baja, alSalir, ALTO.cae, ALTO.aireAlSalir + 0.35 * Math.max(0, puesta.largo), 0.35);
      toca = baja;
      plan.sobre = [...frenar(cae, puesta.alto, entra.v1, cede), [cae + 0.065, puesta.alto + 0.012, 0], [cae + 0.13, puesta.alto - 0.008, 0], [sale - 0.085, puesta.alto + 0.006, 0], [sale - 0.026, puesta.alto - cede * 0.75 * hondo, 0], [sale, alSalir, suelta.v0]];
    }
    plan.despues = [...frenar(toca, ALTO.cae, suelta.v1, golpe), ...(obstaculo ? [[toca + 0.088, rueda + 0.008, 0]] : [[toca + 0.10, rueda + 0.014, 0], [toca + 0.155, rueda - 0.030 * yo.baile, 0], [toca + 0.215, rueda + 0.010, 0], [toca + 0.29, rueda - 0.020 * yo.baile, 0]]), [1, rueda, 0]];
  }
  plan.cadera = tablaCadera(tiempos, puesta, i0, i1);
  plan.torso = tablaTorso(tiempos, i0, i1);
}

/* Columnas: momento, a lo largo (+ nariz), hacia los talones, grados que se abre al avance, cabeceo de la cadera.
   Agachado y en el aire se corre hacia los talones: bajarla derecho sobre los pies echa las canillas más de 54 grados. */
function tablaCadera({ clase, salto, cae, sale, baja }, puesta, i0, i1) {
  const filas = [[0, -0.02, 0.10, 12, 0.24], ...IMPULSO.map(([u, , largo, talones, abre, cabecea]) => [lerpN(i0, i1, u), largo, talones, abre, cabecea])];
  const caida = toca => [[toca, -0.03, 0.185, 12, 0.27], [toca + 0.012, -0.03, 0.225, 10, 0.34], [toca + 0.027, -0.03, 0.235, 9, 0.38], [Math.min(toca + 0.10, 0.985), -0.02, 0.09, 16, 0.22]];
  const pop = [[salto - 0.032, -0.09, 0.235, 8, 0.37], [salto, -0.13, 0.12, 9, 0.21]];
  if (clase === 'manual') {
    const { largo, talones } = puesta;
    filas.push([salto - 0.04, -0.01, 0.08, 12, 0.22], [salto + 0.02, -0.08, 0.15, 11, 0.28], [cae, largo, talones, 10, 0.24], [sale, largo, talones, 10, 0.24], [baja, -0.05, 0.18, 12, 0.32], [baja + 0.08, -0.02, 0.10, 14, 0.23]);
  } else if (clase === 'piso') filas.push([i1 + 0.05, -0.01, 0.105, 18, 0.24], [salto - 0.10, -0.05, 0.105, 12, 0.24], [salto - 0.063, -0.07, 0.20, 9, 0.32], ...pop, [salto + 0.05, -0.06, 0.19, 12, 0.33], ...caida(cae));
  else {
    const { largo, talones } = puesta;
    filas.push([salto - 0.085, -0.03, 0.105, 12, 0.24], [salto - 0.055, -0.07, 0.20, 9, 0.32], ...pop, [salto + 0.05, lerpN(-0.08, largo, 0.45), 0.20, 11, 0.32], [cae, largo, talones, 9, 0.25], [cae + 0.022, largo * 0.93, talones + 0.02, 8, 0.32], [cae + 0.07, largo, talones, 10, 0.24],
      [sale - 0.075, largo, talones, 10, 0.24], [sale - 0.026, largo, talones + 0.01, 8, 0.33], [sale, largo * 0.7, talones - 0.02, 10, 0.21], [sale + 0.04, largo * 0.2 - 0.02, 0.20, 12, 0.31], ...caida(baja));
  }
  filas.push([1, -0.02, 0.10, 12, 0.24]);
  return filas;
}
/* Columnas: momento, grados que el pecho se echa hacia las puntas, grados que se abre de más al avance, ladeo (+ hacia la nariz),
   cuánto baja la vista (radianes). Las piernas cargan y el torso llega un pelo después. */
function tablaTorso({ clase, salto, cae, sale, baja }, i0, i1) {
  const RUEDA = [15, 0, -2, 0.15], enImpulso = u => lerpN(i0, i1, u);
  const filas = [[0, ...RUEDA], [i0, 17, 2, -1, 0.17], [enImpulso(0.28), 29, 4, 3, 0.26], [enImpulso(0.50), 25, 8, 4, 0.12], [i1, 15, 3, -1, 0.12]];
  const caida = toca => [[toca, 27, 0, 0, 0.62], [toca + 0.032, 43, -4, 3, 0.56], [Math.min(toca + 0.105, 0.985), 12, 6, -3, 0.18]];
  const pop = [[salto - 0.028, 44, -7, -5, 0.52], [salto + 0.004, 20, 2, -9, 0.56]];
  if (clase === 'manual') filas.push([salto - 0.10, 15, 0, -2, 0.42], [salto + 0.02, 29, -2, -5, 0.45], [cae + 0.01, 24, 4, 2, 0.40], [sale, 25, 4, 1, 0.38], [baja, 31, 0, 3, 0.36], [baja + 0.09, 13, 4, -3, 0.16]);
  else if (clase === 'piso') filas.push([i1 + 0.07, 12, 7, -3, 0.14], [salto - 0.155, 18, 1, -1, 0.50], [salto - 0.10, 15, 1, -3, 0.30], ...pop, [salto + 0.05, 34, 2, 1, 0.80], ...caida(cae), [cae + 0.20, 14, 8, -4, 0.12]);
  else filas.push([salto - 0.105, 17, 2, -2, 0.36], ...pop, [salto + 0.055, 33, 3, 1, 0.70], [cae, 28, 2, 0, 0.55], [cae + 0.028, 38, 0, 2, 0.50], [cae + 0.08, 30, 3, -1, 0.42], [sale - 0.08, 30, 3, 0, 0.36], [sale - 0.022, 38, -3, -3, 0.44], [sale + 0.006, 22, 2, -5, 0.46], [sale + 0.045, 32, 2, 1, 0.62], ...caida(baja));
  filas.push([1, ...RUEDA]);
  return filas;
}

/* Lo que el cuerpo corrige solo: sobre el obstáculo, seguido y corto; rodando, un vaivén largo que empalma con la vuelta siguiente.
   Si la tabla se mece sobre un eje, corrige eso: cuando la nariz sube de más, el peso se va hacia ella, y al revés. */
export const vaiven = { sobre: 0, rueda: 0, a: 0, b: 0 };
function mecer({ p, apoyo, tabla, tiempos: { clase, salto, cae, sale, baja } }) {
  vaiven.sobre = sale ? S(cae + 0.02, cae + 0.08, p) * (1 - S(sale - 0.08, sale - 0.03, p)) : 0;
  vaiven.rueda = 1 - S(salto - 0.13, salto - 0.05, p) * (1 - S((baja || cae) + 0.03, (baja || cae) + 0.11, p));
  const v = Math.PI * 2 * p, yo = personaje();
  vaiven.a = vaiven.sobre * Math.sin(p * 47) + vaiven.rueda * yo.soltura * Math.sin(v * 3 + 0.4);
  const suya = apoyo && (clase === 'manual' || apoyo.mece), corrige = suya ? Math.max(-1, Math.min(1, (tabla.cabeceo / RAD - apoyo.cabeceo) / 2.6)) : Math.sin(p * 71 + 1);
  vaiven.b = vaiven.sobre * corrige + vaiven.rueda * yo.soltura * Math.sin(v * 4 + 2);
}

const base = { x: 0, y: 0, z: 0, enPiso: true };
// Dónde está la cadera en el momento p, sin su corrida: x, altura en el mundo, y z respecto del avance
export function compasDe(c) {
  const { p, fase, truco, tiempos } = c;
  if (plan.truco !== truco || plan.spot !== c.spot || plan.pie !== c.pie || plan.lado !== c.lado || plan.avatar !== state.avatar) armar(c);
  mecer(c);
  const vuelo = fase === 'vuelo' ? plan.entra : fase === 'salir' ? plan.sale : null;
  if (vuelo) {
    const { desde, hasta, sale, llega } = vuelo, dura = hasta - desde, u = (p - desde) / dura;
    base.y = lerpN(vuelo.y0, vuelo.y1, u) + vuelo.sube * parabola(u);
    base.x = hermite(vuelo.x0 + sale * INERCIA, vuelo.x1, sale * dura, llega * dura, u);
    base.z = lerpN(vuelo.z0, vuelo.z1, S(0, 1, u));
    return base;
  }
  const filas = fase === 'apoyo' ? plan.sobre : p >= tiempos.cae ? plan.despues : plan.antes;
  marcoDe(c, marco);
  base.x = marco.x; base.z = marco.z;
  base.y = marco.y + porPendientes(filas, p);
  for (const v of [plan.entra, plan.sale]) if (v) base.x += llevar(p, v);
  return base;
}
/* El cuerpo empieza a irse hacia el lado un poco antes de saltar, y al llegar todavía trae algo de esa velocidad */
const INERCIA = 0.012, CARGA_LADO = 0.05, FRENA = 0.055;
function llevar(p, { desde, hasta, sale, llega }) {
  if (p < desde) { const k = Math.max(0, (p - desde + CARGA_LADO) / CARGA_LADO); return k * k * sale * (INERCIA * (3 - 2 * k) + CARGA_LADO * (k - 1)); }
  const t = (p - hasta) / FRENA;
  return t > 0 && t < 1 ? llega * FRENA * t * (1 - t) * (1 - t) * (1 - t) : 0;
}
function hermite(a, b, va, vb, u) { const w = 1 - u; return a * w * w * (1 + 2 * u) + b * u * u * (3 - 2 * u) + va * u * w * w - vb * u * u * w; }

export const deCadera = (col, p) => columnaEn(plan.cadera, col, p);
export const deTorso = (col, p) => columnaEn(plan.torso, col, p);
