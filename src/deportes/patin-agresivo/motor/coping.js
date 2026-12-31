/* Por dónde pasa el patinador al hacer un truco en el coping de una rampa: cruza el piso, sube por la curva, salta al borde, lo recorre y vuelve a bajar.
   Solo números, en las coordenadas del truco (las mismas del cajón): el cuerpo lo mueve por-rampa.js. Sirve para cualquier punto de cualquier borde
   (ver comun/parque/neon-nuevo/bordes.js): `lugar` dice cuál. */
import { RADIO_QUARTER as R } from '../../../comun/parque/mapa.js';
import { getActiveCopingX, infoDe } from '../../../comun/parque/medidas.js';
import { porPendientes, smoothstep } from '../../../comun/util/matematica.js';
import { avancePorParque } from './peso.js';

const PISO = 1;                  // metros de piso, antes de la curva: solo para medir cuánto baja
const SALTA = 0.95, ENGANCHA = 0.25, CAE = 1.5, CAE_GIRANDO = 0.6; // metros de curva, bajo el coping, donde despega y donde cae
export const salidaCon = giro => ({ pLand: 0.89 + giro * 0.045, giro }); // cuándo cae según el giro, de 0 a 1 (ver spinPower en cuadro.js)
const DE_SIEMPRE = salidaCon(0);
const avance = p => (tramo ? tramo.avance(p) : avancePorParque(p, 'rampa'));

// De qué vuelta se habla: la que se ve, o una punta que se está averiguando. lado: 1 izquierda, -1 derecha; giro: cuánto gira al salir
let lugar = null, tramo = null, lado = 1, coping = 0, centro = 0, pLand = 0.89, giro = 0, fin = 1.48, largo = 3.26, cos = 1, sen = 0;
// enLargo: si es un combo que recorre el bowl, el tramo de deslizamiento.js
export function hablarDe(id, sentido, donde, salida = DE_SIEMPRE, enLargo = null) {
  lugar = donde; tramo = enLargo; lado = sentido; ({ pLand, giro } = salida);
  centro = infoDe(id).centerX; coping = getActiveCopingX(id, sentido);
  fin = Math.acos(1 - lugar.alto / R); largo = R * fin;
  cos = Math.cos(lugar.mira); sen = Math.sin(lugar.mira);
}
const alTruco = (x, z, out) => { const dx = x - lugar.x, dz = z - lugar.z; out.x = centro + dx * cos - dz * sen; out.z = dx * sen + dz * cos; return out; };
const alParque = (x, z) => ({ x: lugar.x + (x - centro) * cos + z * sen, z: lugar.z - (x - centro) * sen + z * cos });

// Metros de curva entre el patinador y el coping en cada momento
function distancia(p) {
  const D = largo + PISO;
  if (p < 0.5) return porPendientes([[0, D, 0], [0.32, SALTA, -9], [0.44, ENGANCHA, 0]], p);
  return porPendientes([[0.80, ENGANCHA, 0], [pLand, CAE + giro * CAE_GIRANDO, 17], [1, D, 0]], p);
}
/* El coping a z metros del medio del truco: dónde está, hacia dónde queda la tarima (nx, nz) y cuánto se ha girado (dobla) */
const _q = {}, borde = { x: 0, z: 0, nx: 1, nz: 0, dobla: 0 };
export function bordeEn(z) {
  lugar.linea.en(lugar.s + lugar.sentido * z, _q);
  const rumbo = _q.h + (lugar.sentido < 0 ? Math.PI : 0) - lugar.mira;
  alTruco(_q.x, _q.z, borde);
  borde.dobla = Math.atan2(Math.sin(rumbo), Math.cos(rumbo));
  borde.nx = lado * Math.cos(borde.dobla); borde.nz = -lado * Math.sin(borde.dobla);
  return borde;
}
// Mientras va junto al borde: a tantos metros de él, visto desde arriba
const plano = { x: 0, z: 0, nx: 0, nz: 0, a: 0 };
function junto(p) {
  const D = distancia(p), a = Math.max(0, fin - D / R), lejos = R * (Math.sin(fin) - Math.sin(a)) + Math.max(0, D - largo), { x, z, nx, nz } = bordeEn(avance(p));
  plano.x = x - nx * lejos; plano.z = z - nz * lejos;
  return plano;
}
/* Antes de saltar viene cruzando el piso, y al caer lo vuelve a cruzar: rodar en paralelo al borde no cabe en el bowl ni en la media tubería. Son dos
   curvas que calzan en posición y velocidad con el salto. De dónde viene y hacia dónde se va se elige probando: lo primero que queda en lo plano y sin
   nada en el camino. */
const RAPIDO = 26, SALE_RAPIDO = 29.7, MUESTRAS = 18, LUZ = 1.15; // metros por vuelta al partir y al terminar; cuánto tiene que haber libre más allá
// Metros hacia atrás y hacia adentro desde el salto: primero los que se ven mejor; si ninguno sirve, todos los demás. Y ángulo y metros con que se aleja
const entre = (a, b, paso) => Array.from({ length: Math.round((b - a) / paso) + 1 }, (_, i) => a + i * paso);
const VIENE = [6.2, 5, 7.2, 4, 3, 2, 1, 0, -1, ...entre(-2, 7.4, 0.4)], ADENTRO = [5.4, 6.4, 4.6, 7.4, 3.9, 8.2, ...entre(3.8, 8.4, 0.4)], CORTO = 5.6;
const SE_VA = entre(0.35, 2.3, 0.13), LEJOS = entre(2, 6, 0.2), BIEN = 41; // metros por vuelta al rodar tras caer: unos 7 m/s
const DEMASIADO = 44;
const bezier = ([a, b, c, d], t, k) => { const u = 1 - t; return u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]; };
const hacia = (a, b, m) => { const d = Math.hypot(b.x - a.x, b.z - a.z); return { x: a.x + (b.x - a.x) / d * m, z: a.z + (b.z - a.z) / d * m }; };
const punta = (p, d) => { const { x, z } = junto(p), q = junto(p + d); return { x, z, vx: (q.x - x) / d, vz: (q.z - z) / d }; };
function seAnda(x, z, soloPlano) {
  const p = alParque(x, z), { linea } = lugar, s = linea.superficie(p.x, p.z);
  return s.fondo < (soloPlano ? -0.02 : R * Math.sin(fin)) && (s.fondo > 0 || linea.cabe(p.x, p.z));
}
// llano: qué parte de la curva tiene que ir por lo plano. Entre medio puede tocar la rampa, pero no subirla antes de tiempo
function sirve(c, alReves) {
  for (let i = 0; i <= MUESTRAS; i++) { const t = i / MUESTRAS; if (!seAnda(bezier(c, t, 'x'), bezier(c, t, 'z'), (alReves ? 1 - t : t) < 0.12)) return false; }
  const [a, b] = alReves ? [c[3], c[2]] : c, l = hacia(a, b, -LUZ);
  return seAnda(l.x, l.z, true);
}
function elegirIda() {
  const k = 0.32 / 3, sube = punta(0.32, 0.002), c2 = { x: sube.x - sube.vx * k, z: sube.z - sube.vz * k };
  const { nx, nz } = bordeEn(avance(0.32)), tx = -nz * lado, tz = nx * lado; // hacia adelante por el borde
  for (const w of ADENTRO) for (const u of VIENE) {
    if (Math.hypot(u, w) < CORTO) continue; // tan cerca llegaría lento
    const a = { x: sube.x - tx * u - nx * (w - 0.4), z: sube.z - tz * u - nz * (w - 0.4) }, c = [a, hacia(a, c2, RAPIDO * k), c2, sube];
    if (sirve(c, false)) return c;
  }
  return null;
}
// Con un giro grande cae más tarde y más abajo: le queda menos tiempo, así que termina más cerca, para no tener que correr
function elegirSalida() {
  const cae = punta(pLand, -0.002), { nx, nz } = bordeEn(avance(pLand)), tx = -nz * lado, tz = nx * lado, T = (1 - pLand) / 3;
  let mejor = Infinity, sale = null;
  for (const m of LEJOS) for (const g of SE_VA) {
    const rx = tx * Math.cos(g) - nx * Math.sin(g), rz = tz * Math.cos(g) - nz * Math.sin(g), fuera = { x: cae.x + rx * m, z: cae.z + rz * m }, nota = Math.abs(m / (1 - pLand) - BIEN) + Math.abs(g - 0.9) * 6;
    const c = [cae, { x: cae.x + cae.vx * T, z: cae.z + cae.vz * T }, { x: fuera.x - rx * SALE_RAPIDO * T, z: fuera.z - rz * SALE_RAPIDO * T }, fuera];
    if (nota < mejor && sirve(c, true)) { mejor = nota; sale = c; }
  }
  if (!sale) return null;
  let rapido = 0;
  for (let i = 1; i <= MUESTRAS; i++) { const [a, b] = [(i - 1) / MUESTRAS, i / MUESTRAS].map(t => [bezier(sale, t, 'x'), bezier(sale, t, 'z')]); rapido = Math.max(rapido, Math.hypot(b[0] - a[0], b[1] - a[1]) * MUESTRAS / (1 - pLand)); }
  sale.calma = Math.min(1, DEMASIADO / rapido);
  return sale;
}
/* Los caminos de ese lugar, o null si desde ahí no hay por dónde. Se calculan una vez y quedan anotados en el lugar */
const ida = () => (lugar.ida === undefined ? lugar.ida = elegirIda() : lugar.ida);
function salida() {
  const salidas = lugar.salidas ||= {}, clave = giro.toFixed(3) + (tramo ? `|${tramo.largo.toFixed(2)}` : '');
  return salidas[clave] === undefined ? salidas[clave] = elegirSalida() : salidas[clave];
}
// Donde hay poco lugar para bajar el camino es más largo: ahí el tiempo va más lento, para que no corra. 1 = normal
export const calmaEn = p => (p < pLand - 0.02 || !salida() ? 1 : 1 + (salida().calma - 1) * smoothstep(pLand - 0.02, pLand + 0.012, p));
export const hayCamino = () => Boolean(ida() && salida());
/* Dónde está en el momento p: { x, y, z }, qué tan parada está la rampa ahí (a, en radianes) y hacia dónde sube (nx, nz) */
export function enLaRampa(p) {
  if (p < 0.32 || p > pLand) { const c = p < 0.5 ? ida() : salida(), t = p < 0.5 ? p / 0.32 : (p - pLand) / (1 - pLand); plano.x = bezier(c, t, 'x'); plano.z = bezier(c, t, 'z'); } else junto(p);
  const en = alParque(plano.x, plano.z), { fondo, nx, nz } = lugar.linea.superficie(en.x, en.z);
  plano.a = Math.asin(Math.min(Math.sin(fin), Math.max(0, fondo) / R));
  plano.nx = nx * cos - nz * sen; plano.nz = nx * sen + nz * cos;
  plano.y = R * (1 - Math.cos(plano.a)) - lugar.baja;
  return plano;
}
export const avanceEnRampa = avance;
// Hacia dónde rueda en el piso al empezar la vuelta y al terminarla, en radianes
export function rumboEn(p) { const e = p < 0.5 ? 0.002 : -0.002, { x, z } = enLaRampa(p), q = enLaRampa(p + e); return Math.atan2((q.x - x) / e, (q.z - z) / e); }
/* Cuánto ha girado el borde, en radianes, desde el medio de un truco normal hasta el momento p, para que la cámara dé la vuelta con él: en el bowl, en
   las esquinas y donde cae en una. Va promediado, porque al pasar de una curva a una recta el giro se corta de golpe */
const SUAVE = 2.4, TOMA = 9, AVISA = 1.2; // AVISA: al caer mira esos metros más adelante, para no quedar detrás de la esquina
export function giroDelBorde(p) {
  const z = Math.min(avance(p), avance(pLand)) + AVISA * smoothstep(0.70, 0.86, p), rumbo = d => lugar.linea.en(lugar.s + lugar.sentido * Math.max(0, d), _q).h;
  let suma = 0;
  for (let i = 0; i < TOMA; i++) suma += rumbo(z + (i / (TOMA - 1) - 0.5) * 2 * SUAVE);
  return suma / TOMA - rumbo(0);
}
/* Por dónde llega rodando (llega) o por dónde se va, en las coordenadas del parque: { x, z, h, v }, con v en metros por vuelta. Es donde empieza o
   termina la vuelta, y ahí se empalma el recorrido entre trucos. giro: el de la salida, de 0 a 1.
   null si desde ese lugar no hay por dónde */
export function puntaDeRampa(id, sentido, donde, llega, giro = 0, enLargo = null) {
  hablarDe(id, sentido, donde, salidaCon(giro), enLargo);
  if (!(llega ? ida() : salida())) return null;
  const e = 0.001, { x, z } = enLaRampa(llega ? 0 : 1), q = enLaRampa(llega ? e : 1 - e), d = llega ? e : -e, dx = (q.x - x) / d, dz = (q.z - z) / d;
  return { ...alParque(x, z), h: Math.atan2(dx, dz) + lugar.mira, v: Math.hypot(dx, dz) };
}
