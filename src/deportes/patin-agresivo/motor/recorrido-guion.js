/* Guion del recorrido entre trucos: qué hace el cuerpo en cada metro de la ruta. Zancadas al tomar velocidad, agachada
   en las curvas y sobre el quarter, brazos abiertos al deslizarse, pasos en la escalera, y las vueltas para quedar de
   frente o en fakie, según cómo cayó del truco anterior y cómo parte el que viene.
   Parte y termina igual que la rodada de los trucos (rodar.js): ahí se empalman. No dibuja nada. */
import { redondear } from '../../../comun/util/curvas.js';
import { loma, smoothstep } from '../../../comun/util/matematica.js';

const RITMO = 1.35 / 0.32 * 0.175;     // zancadas por segundo, las mismas de la entrada y la salida de un truco
const PARTE = 16, LLEGA = 24;          // muestras (de 10 cm) en que las piernas van como en el truco
const GIRO = 0.62, VUELTA_ENTERA = 0.78; // segundos que toma darse vuelta, y un 360
const PISA = [0.50, 0.35], VUELO = 0.8; // en la escalera: cuánto antes y después del peldaño se apoya el pie, y cuánto antes sale a buscarlo

const indiceEn = (r, t) => { let i = 0; while (i < r.n - 1 && r.t[i] < t) i++; return i; };

/* r: ruta de rutas.js · partida y llegada: 1 de frente, -1 en fakie · azar: función de 0 a 1 (para el 360 con estilo).
   Devuelve null si no hay dónde darse vuelta; entonces esa ruta no sirve. */
export function armarGuion(mapa, r, partida, llegada, azar = Math.random) {
  const { n } = r, ocupado = new Uint8Array(n), pasos = pasosDeEscalera(mapa, r);
  for (let i = 0; i < n; i++) if (r.rampa[i] || r.escala[i]) for (let k = Math.max(0, i - 11); k <= Math.min(n - 1, i + 9); k++) ocupado[k] = 1;

  // Las vueltas van donde se rueda por lo plano y sin estar entrando fuerte a una curva
  const giros = [], cabe = (a, b, curva) => { for (let i = a; i <= b; i++) if (ocupado[i] || Math.abs(r.k[i]) * r.v[i] * r.v[i] > curva) return false; return true; };
  const buscar = (desde, hasta, paso, dura, curva) => {
    for (let t = desde; paso > 0 ? t <= hasta : t >= hasta; t += paso) if (cabe(indiceEn(r, t), indiceEn(r, t + dura), curva)) return t;
    return -1;
  };
  if (partida === -1) {
    let t = buscar(0.45, r.dura * 0.6, 0.1, GIRO, 3.2);
    if (t < 0) t = buscar(0.45, r.dura * 0.6, 0.1, GIRO, 99);
    if (t < 0) return null;
    giros.push({ t, dura: GIRO, de: -1, a: 1 });
  }
  if (llegada === -1) {
    const tope = giros.length ? giros[0].t + GIRO + 0.5 : 0.45, ultimo = r.dura - 0.8 - GIRO;
    let t = buscar(ultimo, tope, -0.1, GIRO, 3.2);
    if (t < 0) t = buscar(ultimo, tope, -0.1, GIRO, 99);
    if (t < 0) return null;
    giros.push({ t, dura: GIRO, de: 1, a: -1 });
  }
  if (azar() < 0.45) { // un 360 rodando, si hay un tramo derecho para lucirlo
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
  }
  for (const g of giros) for (let i = indiceEn(r, g.t - 0.12); i <= indiceEn(r, g.t + g.dura + 0.08); i++) { zancada[i] = 0; agacha[i] = 0.35; brazos[i] = 0.8; }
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

/* Hacia dónde va el cuerpo en el segundo t. frente: 1 o -1, cómo empuja. giro: lo que lleva girado desde ahí.
   total: el ángulo del cuerpo contado desde el rumbo, sin cortes. u: por dónde va el saltito. entera: está dando un 360. */
export function girosEn(g, t, lado, out) {
  out.frente = g.partida; out.giro = 0; out.u = 0; out.entera = 0;
  out.total = g.partida === -1 ? lado.sale * Math.PI : 0;
  for (const v of g.giros) {
    if (t <= v.t) break;
    const u = Math.min(1, (t - v.t) / v.dura), w = smoothstep(0, 1, u);
    if (v.entera) { if (u < 1) { out.giro = w * Math.PI * 2 * v.entera; out.u = u; out.entera = 1; } continue; }
    // Sale de fakie girando hacia donde ya mira; para quedar en fakie se da vuelta por el hombro con que mirará
    const dir = v.de === -1 ? -lado.sale : lado.llega;
    out.total += w * Math.PI * dir;
    if (u < 1) { out.giro = w * Math.PI * dir; out.u = u; } else { out.frente = v.a; out.total = v.a === -1 ? lado.llega * Math.PI : 0; }
  }
  return out;
}

// Los peldaños que pisa, uno con cada pie
function pasosDeEscalera(mapa, r) {
  const pasos = [];
  for (let i = 1; i < r.n; i++) {
    if (!r.escala[i] || r.escala[i - 1]) continue;
    const e = mapa.escaleraEn(r.x[i], r.z[i]), subida = j => mapa.subida(e, r.x[j], r.z[j]);
    let j = i - 1;
    mapa.peldanos(e.tipo).forEach(({ u, y }, k) => {
      while (j < r.n - 1 && subida(j + 1) < u) j++;
      const w = (u - subida(j)) / (subida(j + 1) - subida(j)), en = v => v[j] + (v[j + 1] - v[j]) * w;
      pasos.push({ s: en(r.s), x: en(r.x), z: en(r.z), h: en(r.h), y: e.base + y, pie: k % 2 ? -1 : 1, escalera: i });
    });
  }
  return pasos;
}
/* Dónde va un pie en la escalera cuando el cuerpo lleva `s` metros. peso: 0 = rueda normal, 1 = va en el paso.
   (x, y, z): el apoyo, o por dónde va entre uno y otro. alza: cuánto se levanta además. */
export function pieEnEscalera(g, pie, s, out) {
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
