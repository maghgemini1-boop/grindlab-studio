/* Guion del recorrido entre trucos: qué hace el cuerpo en cada metro de la ruta. Zancadas al tomar velocidad, agachada
   en las curvas y sobre el quarter, brazos abiertos al deslizarse, pasos en la escalera, y las vueltas para quedar de
   frente o en fakie, según cómo cayó del truco anterior y cómo parte el que viene.
   Parte y termina igual que la rodada de los trucos (rodar.js): ahí se empalman. No dibuja nada. */
import { hayNovedad } from '../../../comun/base/novedades.js';
import { redondear } from '../../../comun/util/curvas.js';
import { columnaEn, loma, smoothstep } from '../../../comun/util/matematica.js';
import { avanceAcrobacia } from './acrobacia.js';
import { giroEnVuelo } from './recorrido-quarter.js';

const RITMO = 1.35 / 0.32 * 0.175;     // zancadas por segundo, las mismas de la entrada y la salida de un truco
const PARTE = 16, LLEGA = 24;          // muestras (de 10 cm) en que las piernas van como en el truco
const GIRO = 0.62, VUELTA_ENTERA = 0.78; // segundos que toma darse vuelta, y un 360
const PISA = [0.50, 0.35], VUELO = 0.8; // en la escalera: cuánto antes y después del peldaño se apoya el pie, y cuánto antes sale a buscarlo

const indiceEn = (r, t) => { let i = 0; while (i < r.n - 1 && r.t[i] < t) i++; return i; };

/* r: ruta de rutas.js · partida y llegada: 1 de frente, -1 en fakie · azar: función de 0 a 1 (para el 360 con estilo).
   Devuelve null si no hay dónde darse vuelta; entonces esa ruta no sirve. */
export function armarGuion(mapa, r, partida, llegada, azar = Math.random) {
  const { n } = r, ocupado = new Uint8Array(n), pasos = pasosDeEscalera(mapa, r);
  for (let i = 0; i < n; i++) if (r.rampa[i] || r.escala[i]) for (let k = Math.max(0, i - (CORRE && r.escala[i] ? 18 : 11)); k <= Math.min(n - 1, i + 9); k++) ocupado[k] = 1;

  // Las vueltas van donde se rueda por lo plano y sin estar entrando fuerte a una curva
  const giros = [], cabe = (a, b, curva) => { for (let i = a; i <= b; i++) if (ocupado[i] || Math.abs(r.k[i]) * r.v[i] * r.v[i] > curva) return false; return true; };
  const buscar = (desde, hasta, paso, dura, curva) => {
    for (let t = desde; paso > 0 ? t <= hasta : t >= hasta; t += paso) if (cabe(indiceEn(r, t), indiceEn(r, t + dura), curva)) return t;
    return -1;
  };
  /* La escalera se corre de frente y al quarter se entra de frente: queda así antes de lo primero que venga, y si hay que llegar en
     fakie se da vuelta después de lo último. Del quarter puede caer en fakie, así que ahí la vuelta puede venir hecha. */
  const sube = CORRE ? [r.escala.indexOf(1), r.escala.lastIndexOf(1)].map(i => (i < 0 ? -1 : r.t[i])) : [-1, -1], { aire } = r;
  // A una pared curva también se entra de frente. Puede venir antes de la escalera: manda lo primero, y lo último
  const { curvo } = r, entradas = [sube[0], aire ? aire.entra : -1, curvo ? curvo.de : -1].filter(t => t > 0);
  const antesDe = entradas.length ? Math.min(...entradas) : -1, despuesDe = curvo ? Math.max(curvo.a, sube[1]) : aire ? aire.plano : sube[1];
  if (partida === -1) {
    let t = antesDe > 0 ? buscar(0.45, antesDe, 0.1, GIRO, 99) : -1;
    if (t < 0 && curvo && curvo.de === 0) { // viene saliendo del bowl: sale en fakie y se da vuelta afuera
      t = buscar(curvo.a + 0.1, r.dura - 1.4, 0.1, GIRO, 99);
      if (t < 0) return null;
    }
    if (t < 0 && (aire || curvo)) return null;
    if (t < 0) t = buscar(0.45, r.dura * 0.6, 0.1, GIRO, 3.2);
    if (t < 0) t = buscar(0.45, r.dura * 0.6, 0.1, GIRO, 99);
    if (t < 0) return null;
    giros.push({ t, dura: GIRO, de: -1, a: 1 });
  }
  const alFinal = () => { // darse vuelta con calma, antes de llegar
    const tope = Math.max(giros.length ? giros[0].t + GIRO + 0.5 : 0.45, despuesDe), ultimo = r.dura - 0.8 - GIRO;
    let t = buscar(ultimo, tope, -0.1, GIRO, 3.2);
    if (t < 0) t = buscar(ultimo, tope, -0.1, GIRO, 99);
    return t;
  };
  if (aire) {
    // Cae como le sirve para el truco que viene, o al revés si alcanza a darse vuelta después
    const t = azar() < 0.5 ? alFinal() : -1, cae = t < 0 ? llegada : -llegada, hombro = azar() < 0.5 ? 1 : -1;
    giros.push({ t: aire.canto, dura: aire.cae - aire.canto, aire: true, a: cae, hombro, queda: t < 0 });
    if (t >= 0) giros.push({ t, dura: GIRO, de: cae, a: llegada, hombro: cae === -1 ? hombro : 0 });
  } else if (llegada === -1) {
    const t = alFinal();
    if (t < 0) return null; // que ese truco parta de frente
    giros.push({ t, dura: GIRO, de: 1, a: -1 });
  }
  if (!aire && azar() < 0.45) { // un 360 rodando, si hay un tramo derecho para lucirlo
    const desde = partida === -1 ? giros[0].t + GIRO + 0.7 : 1.1, hasta = (llegada === -1 ? giros[giros.length - 1].t : r.dura) - 1.5 - VUELTA_ENTERA;
    const t = desde < hasta ? buscar(desde + azar() * (hasta - desde) * 0.5, hasta, 0.1, VUELTA_ENTERA, 0.6) : -1;
    if (t > 0) giros.push({ t, dura: VUELTA_ENTERA, entera: azar() < 0.5 ? 1 : -1 });
  }
  giros.sort((a, b) => a.t - b.t);

  const zancada = new Float64Array(n).fill(1), agacha = new Float64Array(n), brazos = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const curva = Math.min(1, Math.abs(r.k[i]) * r.v[i] * r.v[i] / 7), a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3);
    const gana = (r.v[b] - r.v[a]) / (r.t[b] - r.t[a]); // m/s²
    if (curva > 0.35 || gana < -0.5) zancada[i] = 0;
    if (ocupado[i]) zancada[i] = 0;
    agacha[i] = Math.max(curva * 0.62, gana < -0.5 ? 0.42 : 0, r.rampa[i] ? 0.5 + 0.25 * curva : 0);
    brazos[i] = Math.max(curva * 0.9, r.rampa[i] ? 1 : 0, gana < -0.5 ? 0.6 : 0.25);
    if (r.escala[i]) { agacha[i] = 0.12; brazos[i] = 0; }
    if (aire && r.t[i] > aire.entra && r.t[i] < aire.sale) { agacha[i] = 0.4; brazos[i] = 0; } // lo demás, en recorrido-quarter.js
  }
  if (curvo) for (let i = 0; i < n; i++) if (r.t[i] > curvo.de && r.t[i] < curvo.a) { agacha[i] = 0.55; brazos[i] = 0.9; }
  for (const g of giros) if (!g.aire) for (let i = indiceEn(r, g.t - 0.12); i <= indiceEn(r, g.t + g.dura + 0.08); i++) { zancada[i] = 0; agacha[i] = 0.35; brazos[i] = 0.8; }
  // Tiene que haber un momento con las piernas quietas: ahí se cambia de la zancada con que sale a la zancada con que llega
  let quieto = -1;
  for (let i = PARTE + 12; i < n - LLEGA - 12; i++) if (!zancada[i] && !zancada[i - 9] && !zancada[i + 9] && (quieto < 0 || Math.abs(i - n / 2) < Math.abs(quieto - n / 2))) quieto = i;
  if (quieto < 0) { quieto = Math.round(n * 0.55); zancada.fill(0, quieto - 10, quieto + 11); }
  const orillas = (v, valor) => { v.fill(valor, 0, PARTE); v.fill(valor, n - LLEGA); return redondear(v, 5); };
  /* Las piernas paran del todo al darse vuelta y donde se cambia de una zancada a la otra: con el promedio de los vecinos
     quedaba un resto, y ahí los pies saltaban. */
  const paran = v => v.map((a, i) => giros.reduce((w, q) => w * smoothstep(0.02, 0.32, Math.max(q.t - r.t[i], r.t[i] - q.t - q.dura)), a * smoothstep(1, 13, Math.abs(i - quieto))));
  const g = { giros, pasos, zancada: paran(orillas(zancada, 1)), agacha: orillas(agacha, 0), brazos: orillas(brazos, 0), fase: new Float64Array(n), partida, llegada };
  for (let i = 1; i <= quieto; i++) g.fase[i] = g.fase[i - 1] + (r.t[i] - r.t[i - 1]) * RITMO;
  for (let i = n - 2; i > quieto; i--) g.fase[i] = g.fase[i + 1] - (r.t[i + 1] - r.t[i]) * RITMO;
  g.quieto = quieto;
  return g;
}

/* El guion de un salto de práctica: va deslizando, sin zancadas ni vueltas, y todo pasa en el aire. grados: el giro, + hacia un lado y
   - hacia el otro. Con media vuelta de más (180, 540) cae de frente; con vueltas enteras (0, 360, 720), en fakie. */
export function guionDePractica(r, grados) {
  const nada = new Float64Array(r.n), { aire } = r, a = Math.abs(grados) % 360 === 180 ? 1 : -1, hombro = grados < 0 ? -1 : 1;
  const agacha = Float64Array.from(r.t, t => 0.3 + 0.1 * smoothstep(aire.entra - 0.4, aire.entra, t)), brazos = nada.slice().fill(0.25);
  return { giros: [{ t: aire.canto, dura: aire.cae - aire.canto, aire: true, a, hombro, queda: false, grados }], pasos: [], zancada: nada, agacha, brazos, fase: nada, partida: 1, llegada: a, quieto: 0 };
}

/* Hacia dónde va el cuerpo en el segundo t. frente: 1 o -1, cómo empuja. giro: lo que lleva girado desde ahí.
   total: el ángulo del cuerpo contado desde el rumbo, sin cortes. u: por dónde va el saltito. entera: está dando un 360. */
export function girosEn(g, t, lado, out) {
  out.frente = g.partida; out.giro = 0; out.u = 0; out.entera = 0; out.vuela = 0; out.aire = 0;
  out.total = g.partida === -1 ? lado.sale * Math.PI : 0;
  for (const v of g.giros) {
    if (t <= v.t) break;
    const u = Math.min(1, (t - v.t) / v.dura), w = smoothstep(0, 1, u);
    if (v.aire) { // si cae de frente, giró 180. Al caer el rumbo se da vuelta, así que quien no giró queda en fakie
      const hombro = v.a === -1 && v.queda ? lado.llega : v.hombro;
      out.aire = v.a; out.hombro = hombro;
      if (v.grados !== undefined && u < 1) { out.giro = out.total = avanceAcrobacia(u) * v.grados * Math.PI / 180; out.vuela = 1; } // un aéreo: gira lo que le pidan
      else if (u < 1) { if (v.a === 1) { out.giro = out.total = giroEnVuelo(u) * Math.PI * hombro; out.vuela = 1; } } else { out.frente = v.a; out.total = v.a === -1 ? hombro * Math.PI : 0; }
      continue;
    }
    if (v.entera) { if (u < 1) { out.giro = w * Math.PI * 2 * v.entera; out.u = u; out.entera = 1; } continue; }
    // Sale de fakie girando hacia donde ya mira; para quedar en fakie se da vuelta por el hombro con que mirará
    const dir = v.de === -1 ? -(v.hombro || lado.sale) : lado.llega;
    out.total += w * Math.PI * dir;
    if (u < 1) { out.giro = w * Math.PI * dir; out.u = u; } else { out.frente = v.a; out.total = v.a === -1 ? lado.llega * Math.PI : 0; }
  }
  return out;
}

// Los peldaños que pisa, uno con cada pie
const IMPULSO = 0.36; // metros antes de la escalera
function pasosDeEscalera(mapa, r) {
  const pasos = [];
  for (let i = 1; i < r.n; i++) {
    if (!r.escala[i] || r.escala[i - 1]) continue;
    const e = mapa.escaleraEn(r.x[i], r.z[i]), subida = j => mapa.subida(e, r.x[j], r.z[j]);
    if (CORRE) { // el paso con que toma impulso, todavía en el piso
      const largo = r.s[i] - IMPULSO, a = r.s.findIndex(v => v > largo) - 1;
      if (a >= 0) { const w = (largo - r.s[a]) / (r.s[a + 1] - r.s[a]), en = v => v[a] + (v[a + 1] - v[a]) * w; pasos.push({ s: largo, x: en(r.x), z: en(r.z), h: en(r.h), y: e.base, pie: -1, escalera: i, piso: true }); }
    }
    let j = i - 1;
    mapa.peldanos(e.tipo).forEach(({ u, y }, k) => {
      while (j < r.n - 1 && subida(j + 1) < u) j++;
      const w = (u - subida(j)) / (subida(j + 1) - subida(j)), en = v => v[j] + (v[j + 1] - v[j]) * w;
      pasos.push({ s: en(r.s), x: en(r.x), z: en(r.z), h: en(r.h), y: e.base + y, pie: k % 2 ? -1 : 1, escalera: i });
    });
  }
  return pasos;
}
/* --- Correr por la escalera ---
   Un pie por peldaño, atravesado para que el patín no ruede hacia atrás. Cae un poco delante de la cadera, empuja hasta estirar la pierna y se
   despega con la punta; de ahí el talón sube, la rodilla va al frente y vuelve a caer dos peldaños más arriba. */
export const CORRE = hayNovedad('escalera');
const CAE = 0.24, EMPUJA = 0.46;   // metros de recorrido: cuánto antes de su peldaño cae el pie, y cuánto después se despega
const LLEGA_AL_PRIMERO = 1.05;     // desde cuándo deja de rodar para buscar el primero, y cuánto le toma volver a rodar
const ABRE = 0.84;                 // cuánto apunta hacia afuera al pisar (radianes)
const RUEDA_DE_PUNTA = [0.138, 0.22]; // dónde está la rueda de adelante, desde el tobillo: sobre ella gira al empujar
// [parte del paso por el aire, cuánto avanza, cuánto se levanta de más, punta abajo (radianes), cuánto apunta afuera]
const VUELA = [[0, 0, 0, 0.62, 0.84], [0.20, 0.11, 0.15, 0.92, 0.70], [0.48, 0.42, 0.24, 0.62, 0.46], [0.74, 0.84, 0.17, 0.12, 0.62], [1, 1, 0, 0.10, 0.84]];
// Con la punta abajo el tobillo sube y se va hacia adelante, girando sobre la rueda que sigue pisando
function enPunta(out, punta) {
  const [z, y] = RUEDA_DE_PUNTA, s = Math.sin(punta), c = Math.cos(punta);
  out.punta = punta; out.talon = y * (c - 1) + z * s; out.avanza = y * s + z * (1 - c);
}
function correr(g, pie, s, out) {
  out.peso = 0; out.alza = 0; out.abre = ABRE; enPunta(out, 0);
  let antes = null, despues = null;
  for (const p of g.pasos) if (p.pie === pie) { if (p.s - CAE <= s) antes = p; else { despues = p; break; } }
  if (antes && s <= antes.s + EMPUJA) {
    const u = (s - antes.s + CAE) / (CAE + EMPUJA);
    Object.assign(out, { peso: 1, x: antes.x, y: antes.y, z: antes.z });
    enPunta(out, 0.10 * (1 - smoothstep(0, 0.16, u)) + 0.62 * smoothstep(0.58, 1, u));
    return out;
  }
  if (antes && despues && antes.escalera === despues.escalera) {
    const a = antes.s + EMPUJA, u = (s - a) / (despues.s - CAE - a), w = columnaEn(VUELA, 1, u), sube = smoothstep(0, 0.72, u);
    Object.assign(out, { peso: 1, x: antes.x + (despues.x - antes.x) * w, y: antes.y + (despues.y - antes.y) * sube, z: antes.z + (despues.z - antes.z) * w, alza: columnaEn(VUELA, 2, u), abre: columnaEn(VUELA, 4, u) });
    enPunta(out, columnaEn(VUELA, 3, u));
    return out;
  }
  // De rodar sale a buscar el primero, y del último vuelve a rodar
  for (const [p, u, llega] of [[antes, antes ? 1 - (s - antes.s - EMPUJA) / LLEGA_AL_PRIMERO : 0, false], [despues, despues ? 1 - (despues.s - CAE - s) / LLEGA_AL_PRIMERO : 0, true]]) {
    if (!p || u <= 0 || u >= 1) continue;
    Object.assign(out, { peso: smoothstep(0, 1, u), x: p.x, y: p.y, z: p.z, alza: loma(u) * (llega && p.piso ? 0.10 : 0.21) });
    enPunta(out, (llega ? 0.10 : 0.62) * u + 0.35 * loma(u));
  }
  return out;
}
/* El compás del cuerpo al correr: pie es el del último peldaño que pisó y u, cuánto falta para el que sigue (0 a 1). peso: 0 = rodando */
export function compasEnEscalera(g, s, out) {
  out.peso = 0;
  let k = -1;
  while (k + 1 < g.pasos.length && g.pasos[k + 1].s <= s) k++;
  const antes = g.pasos[k], despues = g.pasos[k + 1], junto = antes && despues && antes.escalera === despues.escalera, largo = 0.92;
  if (junto) return Object.assign(out, { peso: 1, pie: antes.pie, u: (s - antes.s) / (despues.s - antes.s) });
  const a = antes ? (s - antes.s) / largo : 9, d = despues ? (despues.s - s) / largo : 9;
  if (Math.min(a, d) >= 1) return out;
  return a < d ? Object.assign(out, { peso: 1 - smoothstep(0, 1, a), pie: antes.pie, u: a }) : Object.assign(out, { peso: 1 - smoothstep(0, 1, d), pie: -despues.pie, u: 1 - d });
}

/* Dónde va un pie en la escalera cuando el cuerpo lleva `s` metros. peso: 0 = rueda normal, 1 = va en el paso.
   (x, y, z): el apoyo, o por dónde va entre uno y otro. alza: cuánto se levanta además. */
export function pieEnEscalera(g, pie, s, out) {
  if (CORRE) return correr(g, pie, s, out);
  out.peso = 0; out.alza = 0;
  let antes = null, despues = null;
  for (const p of g.pasos) if (p.pie === pie) { if (p.s - PISA[0] <= s) antes = p; else { despues = p; break; } }
  if (antes && s <= antes.s + PISA[1]) { Object.assign(out, { peso: 1, x: antes.x, y: antes.y, z: antes.z }); return out; }
  const sigue = antes && despues && antes.escalera === despues.escalera;
  if (sigue) {
    const a = antes.s + PISA[1], b = despues.s - PISA[0], u = (s - a) / (b - a), w = smoothstep(0, 1, u), sube = smoothstep(0, 0.7, u);
    Object.assign(out, { peso: 1, x: antes.x + (despues.x - antes.x) * w, y: antes.y + (despues.y - antes.y) * sube, z: antes.z + (despues.z - antes.z) * w, alza: loma(u) * 0.10 });
    return out;
  }
  // Del último peldaño vuelve a rodar, y de rodar sale a buscar el primero
  for (const [p, u] of [[antes, antes ? 1 - (s - antes.s - PISA[1]) / VUELO : 0], [despues, despues ? 1 - (despues.s - PISA[0] - s) / VUELO : 0]]) {
    if (!p || u <= 0 || u >= 1) continue;
    Object.assign(out, { peso: smoothstep(0, 1, u), x: p.x, y: p.y, z: p.z, alza: loma(u) * 0.13 });
  }
  return out;
}
