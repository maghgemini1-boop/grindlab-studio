/* Recorridos por el parque: de un punto a otro sin chocar con nada, como lo haría alguien patinando.
   Se prueban caminos al azar (por eso no salen siempre iguales), se descarta lo que no cabe y de los que sirven se elige
   uno que dure lo justo. Todo en las coordenadas del parque; no sabe de poses ni de cámaras. */
import { hayNovedad } from '../base/novedades.js';
import { pasada, unirPasada } from './aire.js';
import { dubins, orilla, recorrer, redondear } from '../util/curvas.js';

const CADA = 0.1;             // metros entre un punto y otro
const CUERPO = 0.46;          // lo que hay que dejar libre a los lados
const G = 9.8;
const RECTA = 1;              // al partir y al llegar va derecho: ahí se empalma con el truco
const LATERAL = 7.6, EMPUJA = 3.4, FRENA = 3.8; // m/s²: cuánto se agarra en la curva, y cuánto gana y pierde de velocidad
const CRUCERO = 7.6, SUBIENDO = hayNovedad('escalera') ? { recta: 3.1, kink: 2.8 } : { recta: 4.5, kink: 3.9 }; // corriendo son unos 3,4 pasos por segundo
const INCLINA = 0.62;         // hasta dónde se echa hacia adentro, en radianes
// Segundos. `porEscalera` es lo último que se acepta para volver uno o dos niveles arriba, si no hay otra cosa que hacer.
export const DURA = { min: 4, max: 9, porEscalera: hayNovedad('escalera') ? [0, 12.8, 16] : [0, 12, 14.5], ideal: 6.2 };

const CON_AIRE = hayNovedad('aire'); // los quarters se suben hasta el canto y se sale volando; si no, se dobla sobre ellos
const CARVEA = 0.45, CARVEANDO = 7;  // cuántas veces va a una esquina curva o al bowl en vez de un quarter recto, y los segundos de más que se le dan
const EN_GRANDE = 4;                 // lo mismo, en un parque con rampa: los quarters quedan más lejos entre sí
const POR_EL_AIRE = 2.4, INSISTE = 160, INSISTE_EN_UNO = 54;  // segundos de más que se aceptan si pasa por un quarter, y cuántas veces se prueba antes de ir por otro lado
const POR_RAMPA = 0.92, EN_RAMPA = 6.6;  // cuántas veces prefiere la rampa a la escalera, y a cuántos m/s la sube
const azar = (a, b) => a + (b - a) * Math.random();
const uno = lista => lista[Math.floor(Math.random() * lista.length)];

/* ¿Se puede pasar por aquí? `sube`: va por la escalera, derecho y hacia arriba. Lo ya averiguado se anota en una
   cuadrícula: las rutas pasan muchas veces por los mismos lugares. */
const CELDA = 0.1, anotado = new Map();
function cabe(mapa, x, z, sube) {
  if (sube) return seCabe(mapa, x, z, true);
  const [x0, x1, z0, z1] = mapa.limites, ancho = Math.ceil((x1 - x0) / CELDA) + 1, i = Math.round((x - x0) / CELDA), j = Math.round((z - z0) / CELDA);
  if (i < 0 || j < 0 || i >= ancho || z > z1) return false;
  let hoja = anotado.get(mapa);
  if (!hoja) anotado.set(mapa, hoja = new Uint8Array(ancho * (Math.ceil((z1 - z0) / CELDA) + 2)));
  return (hoja[j * ancho + i] ||= seCabe(mapa, x0 + i * CELDA, z0 + j * CELDA, false) ? 1 : 2) === 1;
}
function seCabe(mapa, x, z, sube) {
  if (!sube && mapa.escaleraEn(x, z, 0.4)) return false;
  const q = mapa.quarterEn(x, z, 0.45);
  if (q) { if (q.fondo > -0.45 && !mapa.subeQuarter(q) && (q.fondo > 0 || Math.abs(q.costado) > q.q.ancho / 2 - 0.6)) return false; }
  return mapa.libre(x, z, CUERPO);
}
function pasa(mapa, x, z, h, tramos, sube = false) {
  const { xs, zs } = recorrer(x, z, h, tramos, 0.28);
  for (let i = 0; i < xs.length; i++) if (!cabe(mapa, xs[i], zs[i], sube)) return false;
  return true;
}

// Paradas al azar en un nivel: sobre un quarter, o en cualquier parte del piso
function paradaEnQuarter(q, cerca) {
  // Se sube por donde pasa, no por la otra punta
  const medio = q.ancho / 2 - 1.7, aqui = (cerca.x - q.x) * Math.cos(q.mira) - (cerca.z - q.z) * Math.sin(q.mira);
  const costado = Math.max(-medio, Math.min(medio, aqui + azar(-4, 4))), fondo = azar(0.95, 1.7), lado = Math.random() < 0.5 ? 1 : -1;
  const s = Math.sin(q.mira), c = Math.cos(q.mira);
  return { x: q.x - s * fondo + c * costado, z: q.z - c * fondo - s * costado, h: q.mira + lado * Math.PI / 2 + azar(-0.12, 0.12), r: azar(1.75, 2.5), quarter: true };
}
function paradaEnPiso(mapa, nivel, cerca) {
  for (let i = 0; i < 12; i++) {
    const x = azar(cerca[0], cerca[1]), z = azar(cerca[2], cerca[3]);
    if (Math.abs(mapa.altura(x, z) - nivel) < 0.02 && cabe(mapa, x, z)) return { x, z, h: azar(-Math.PI, Math.PI), r: azar(1.9, 3.4) };
  }
  return null;
}
/* Una pasada por el quarter, por donde quede de paso, y con la deriva hacia donde va después */
function pasadaAlAzar(q, sale, llega) {
  const aLoLargo = p => (p.x - q.x) * Math.cos(q.mira) - (p.z - q.z) * Math.sin(q.mira), a = aLoLargo(sale), b = aLoLargo(llega), medio = q.ancho / 2 - 1.3;
  const deriva = azar(0, 0.85) * (Math.random() < 0.8 ? Math.sign(b - a) || 1 : -Math.sign(b - a) || 1), costado = Math.max(-medio, Math.min(medio, a + (b - a) * Math.random() + azar(-3, 3)));
  const vuela = azar(0.45, 0.85), p = pasada(q, { costado, deriva, vuela });
  return Math.abs(p.hasta) < medio + 0.3 ? p : pasada(q, { costado, deriva: -deriva, vuela });
}
// Dónde se toma una escalera y dónde se sale de ella
function porEscalera(e, sale, llega) {
  // Por cualquier parte del ancho, pero sobre todo por donde queda de paso
  const eje = e.eje === 'z' ? 'x' : 'z', de0 = e.de + 0.7, a0 = e.hasta - 0.7, paso = sale[eje] + (llega[eje] - sale[eje]) * Math.random() + azar(-2, 2);
  const lado = Math.random() < 0.25 ? azar(de0, a0) : Math.max(de0, Math.min(a0, paso)), signo = Math.sign(e.arriba - e.abajo), de = e.abajo - signo * azar(0.95, 1.3), a = e.arriba + signo * azar(0.95, 1.3);
  const h = e.eje === 'z' ? (signo > 0 ? 0 : Math.PI) : signo * Math.PI / 2, punto = v => (e.eje === 'z' ? { x: lado, z: v } : { x: v, z: lado });
  return [{ ...punto(de), h, r: azar(1.45, 2.4) }, { ...punto(a), h, r: azar(1.45, 2.4), sube: Math.abs(a - de) }];
}

// Une las paradas. Devuelve los tramos, o null si por ahí no se puede.
function unir(mapa, paradas) {
  const tramos = [];
  let largo = 0;
  for (let i = 1; i < paradas.length; i++) {
    const a = paradas[i - 1], b = paradas[i];
    if (b.sube) {
      const t = [[0, b.sube, 1]];
      if (!pasa(mapa, a.x, a.z, a.h, t, true)) return null;
      tramos.push(...t); largo += b.sube;
      continue;
    }
    const r = Math.min(a.r || 9, b.r || 9, 3.4);
    let sirve = null;
    for (const op of dubins(a.x, a.z, a.h, b.x, b.z, b.h, r).slice(0, 3)) {
      if (largo + op.largo > 74) break;
      const t = op.tramos.map(([g, m]) => [g, m, r]);
      if (pasa(mapa, a.x, a.z, a.h, t)) { sirve = t; largo += op.largo; break; }
    }
    if (!sirve) return null;
    tramos.push(...sirve);
  }
  return tramos;
}

/* De los tramos a un recorrido completo: posición, altura, rumbo, velocidad, tiempo y hacia dónde apunta el cuerpo
   (`ux, uy, uz`: la dirección que se siente como "arriba" con la curva y la rampa). */
function medir(mapa, x, z, h, tramos, vSale, vLlega) {
  const { xs, zs } = recorrer(x, z, h, tramos, CADA), n = xs.length, X = redondear(xs, 3), Z = redondear(zs, 3);
  const Y = new Float64Array(n), H = new Float64Array(n), S = new Float64Array(n), K = new Float64Array(n), V = new Float64Array(n), T = new Float64Array(n);
  const rampa = new Uint8Array(n), escala = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const e = mapa.escaleraEn(X[i], Z[i]), q = !e && mapa.quarterEn(X[i], Z[i]);
    Y[i] = mapa.altura(X[i], Z[i]);
    escala[i] = e ? 1 : 0;
    rampa[i] = q && q.fondo > 0 ? 1 : 0;
  }
  const alto = redondear(Y, 3);
  let vuelta = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), giro = Math.atan2(X[b] - X[a], Z[b] - Z[a]);
    if (i) { S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1], alto[i] - alto[i - 1]); vuelta += Math.round((H[i - 1] - giro - vuelta) / (Math.PI * 2)) * Math.PI * 2; }
    else vuelta = Math.round((h - giro) / (Math.PI * 2)) * Math.PI * 2;
    H[i] = giro + vuelta;
  }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); K[i] = (H[b] - H[a]) / (S[b] - S[a]); }
  // Velocidad: lo que permite cada curva, la escalera y la subida; después, lo que se alcanza a empujar y a frenar
  let entra = 0;
  for (let i = 0; i < n; i++) {
    const e = mapa.escaleraEn(X[i], Z[i], 0.5);
    V[i] = Math.min(mapa.rampa && mapa.rampa.altura(X[i], Z[i]) ? EN_RAMPA : CRUCERO, Math.sqrt((rampa[i] ? 10.5 : LATERAL) / Math.max(0.05, Math.abs(K[i]))), e ? SUBIENDO[e.tipo] : 9);
    if (!rampa[i]) entra = 0;
    else { if (!entra) entra = Math.max(4.9, Math.min(V[Math.max(0, i - 1)], 5.5)); V[i] = Math.min(V[i], Math.sqrt(Math.max(3.4, entra * entra - 2 * G * (alto[i] - mapa.quarterEn(X[i], Z[i]).q.base)))); }
  }
  V[0] = vSale; V[n - 1] = vLlega;
  for (let i = 1; i < n; i++) { const d = S[i] - S[i - 1], cae = rampa[i] ? (alto[i - 1] - alto[i]) / d : 0; V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * d * (EMPUJA + G * Math.max(0, cae)))); }
  for (let i = n - 2; i >= 0; i--) { const d = S[i + 1] - S[i], sube = rampa[i] ? (alto[i + 1] - alto[i]) / d : 0; V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * d * (FRENA + G * Math.max(0, sube)))); }
  if (Math.abs(V[0] - vSale) > 0.05 || Math.abs(V[n - 1] - vLlega) > 0.05) return null; // no alcanza a frenar o a tomar velocidad
  const v = redondear(V, 4);
  v[0] = vSale; v[n - 1] = vLlega;
  for (let i = 1; i < n; i++) T[i] = T[i - 1] + 2 * (S[i] - S[i - 1]) / (v[i] + v[i - 1]);
  // Arriba: la gravedad más lo que empuja la curva. En el quarter eso da, solo, el cuerpo perpendicular a la rampa.
  const ux = new Float64Array(n), uz = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const lateral = v[i] * v[i] * K[i], ang = Math.max(-INCLINA, Math.min(INCLINA, Math.atan(lateral / G) * 0.92)), t = Math.tan(ang);
    let nx = 0, nz = 0;
    if (rampa[i]) { const { q, fondo } = mapa.quarterEn(X[i], Z[i]), m = fondo / Math.sqrt(2.2 * 2.2 - fondo * fondo) * 0.9; nx = Math.sin(q.mira) * m; nz = Math.cos(q.mira) * m; }
    const cual = rampa[i] ? 0.45 : 1; // sobre la rampa, la propia inclinación hace casi todo
    ux[i] = nx + Math.cos(H[i]) * t * cual; uz[i] = nz - Math.sin(H[i]) * t * cual;
  }
  const UX = redondear(ux, 4), UZ = redondear(uz, 4);
  for (let i = 0; i < n; i++) { const w = orilla(i, n, 13); UX[i] *= w; UZ[i] *= w; } // en las puntas va derecho y se echa de a poco
  return { n, x: X, z: Z, y: alto, h: H, s: S, k: K, v, t: T, ux: UX, uz: UZ, rampa, escala, largo: S[n - 1], dura: T[n - 1] };
}
// Con el cuerpo ya inclinado, que ni los hombros ni la cabeza pasen por dentro de un poste o un muro
function cuerpoLibre(mapa, r) {
  for (let i = 0; i < r.n; i += 2) {
    const l = 1 / Math.hypot(r.ux[i], 1, r.uz[i]);
    if (!cabe(mapa, r.x[i], r.z[i], r.escala[i] || mapa.escaleraEn(r.x[i], r.z[i], 0.45))) return false;
    for (const [alto, radio] of [[0.9, 0.42], [1.55, 0.2]]) if (!mapa.libre(r.x[i] + r.ux[i] * l * alto, r.z[i] + r.uz[i] * l * alto, radio, alto * l + (r.rampa[i] ? 0.3 : 0) - 0.12)) return false;
  }
  return true;
}

/* Busca el recorrido de `sale` a `llega` ({ x, z, h, v }): dirección en radianes, velocidad en m/s. Es un generador: cede
   el paso seguido para repartir el trabajo en muchos cuadros. Devuelve el recorrido, o null si no encontró. */
export function* buscarRuta(mapa, sale, llega, { intentos = 300, quieren = 6, tope = Infinity, soloPiso = false } = {}) {
  const avanza = (p, d) => ({ x: p.x + Math.sin(p.h) * d, z: p.z + Math.cos(p.h) * d, h: p.h });
  const parte = avanza(sale, RECTA), acaba = avanza(llega, -RECTA - 0.15);
  const y0 = mapa.altura(sale.x, sale.z), y1 = mapa.altura(llega.x, llega.z), sube = Math.round((y1 - y0) / 1.48), hasta = Math.min(tope, sube ? DURA.porEscalera[sube] : DURA.max);
  if (sube < 0) return null; // para abajo solo se va haciendo un truco
  const escaleras = Array.from({ length: sube }, (_, i) => mapa.escaleras.filter(e => Math.abs(e.base - y0 - i * 1.48) < 0.1));
  if (escaleras.some(l => !l.length)) return null;
  // Si hay rampa casi siempre sube rodando por ella; si no, corre por la escalera
  const paraSubir = (tramo, desde = parte) => (mapa.rampa && Math.random() < POR_RAMPA ? mapa.rampa.paradas(desde, acaba, azar) : porEscalera(uno(tramo), desde, acaba));
  const cerca = nivel => { const m = 9, l = mapa.limites, a = nivel === y0 ? parte : acaba, b = sube ? a : acaba; return [Math.max(l[0], Math.min(a.x, b.x) - m), Math.min(l[1], Math.max(a.x, b.x) + m), Math.max(l[2], Math.min(a.z, b.z) - m), Math.min(l[3], Math.max(a.z, b.z) + m)]; };
  const zona0 = cerca(y0), zona1 = cerca(y1), quarters = nivel => mapa.quarters.filter(q => Math.abs(q.base - nivel) < 0.1);
  const buenas = [];
  /* A qué quarter va. En el parque con rampa se elige uno antes de buscar y se insiste con él: si cambiara en cada intento, saldría siempre el más
     fácil. antesDeSubir: el aéreo va primero, y con ese vuelo sube */
  const elige = () => { const antesDeSubir = Boolean(sube && mapa.rampa) && Math.random() < 0.6; return { antesDeSubir, q: uno(quarters(antesDeSubir ? y0 : y1)), curva: mapa.curvas.length && (antesDeSubir || !sube) && Math.random() < CARVEA ? uno(mapa.curvas.flatMap(c => Array(c.veces).fill(c))) : null }; };
  const porElAire = ({ q, antesDeSubir, curva }) => { // sube la escalera, si hace falta, y de ahí al quarter. Va derecho un poco antes, para tomar velocidad, y un poco después, para perderla
    const donde = curva || q, p = curva ? curva.armar(azar) : pasadaAlAzar(q, sube && !antesDeSubir ? acaba : parte, acaba), antes = azar(0.8, 4), despues = azar(1.2, 5.5), paradas = [{ ...parte, r: azar(1.45, 3) }];
    const suben = escaleras.flatMap(tramo => paraSubir(tramo, antesDeSubir ? p.sale : parte));
    if (!antesDeSubir) paradas.push(...suben);
    if (donde.antes) paradas.push(donde.antes(azar)); // para entrar ahí hay que rodear algo
    paradas.push({ ...avanza(p.entra, -antes), r: azar(1.9, 3.2) });
    const ida = unir(mapa, paradas), vuelta = ida && unir(mapa, [{ ...avanza(p.sale, despues), r: azar(1.9, 3.2) }, ...(antesDeSubir ? suben : []), { ...acaba, r: azar(1.45, 3) }]);
    if (!vuelta) return null;
    const a = medir(mapa, sale.x, sale.z, sale.h, [[0, RECTA, 1], ...ida, [0, antes, 1]], sale.v, p.entra.v);
    const b = a && medir(mapa, p.sale.x, p.sale.z, p.sale.h, [[0, despues, 1], ...vuelta, [0, RECTA + 0.15, 1]], p.sale.v, llega.v);
    if (!b || a.dura + p.dura + b.dura > hasta + (curva ? CARVEANDO : mapa.rampa ? EN_GRANDE : POR_EL_AIRE) || a.rampa.some(Boolean) || b.rampa.some(Boolean) || !cuerpoLibre(mapa, a) || !cuerpoLibre(mapa, b)) return null;
    return unirPasada(a, p, b);
  };
  let va = null;
  if (CON_AIRE && !soloPiso && quarters(y1).length && Math.random() < 0.85) for (let i = 0; i < INSISTE && buenas.length < (mapa.rampa ? 1 : 2); i++) { // en el parque grande, la primera que sirva: la más corta sería siempre la misma
    if (i % 2) yield; // cada intento mide dos caminos: se reparte más
    if (!mapa.rampa || i % INSISTE_EN_UNO === 0) va = elige();
    const r = porElAire(va);
    if (r) buenas.push(Object.assign(r, { quarter: true, nota: r.dura + Math.random() }));
  }
  for (let i = 0; i < intentos && buenas.length < quieren && !(buenas[0] && (buenas[0].aire || buenas[0].curvo)); i++) {
    if (i % 6 === 5) yield;
    const parada = (nivel, zona, cerca) => { const qs = quarters(nivel); return !CON_AIRE && qs.length && Math.random() < 0.6 ? paradaEnQuarter(uno(qs), cerca) : paradaEnPiso(mapa, nivel, zona); };
    const paradas = [{ ...parte, r: azar(1.45, 3) }], medias = sube ? 0 : i < 40 ? uno([0, 1, 1]) : uno([1, 1, 2]);
    if (sube) {
      if (Math.random() < 0.15) paradas.push(parada(y0, zona0, parte));
      for (const tramo of escaleras) paradas.push(...paraSubir(tramo));
      if (Math.random() < 0.45) paradas.push(parada(y1, zona1, acaba)); // arriba, la vuelta se puede dar sobre un quarter
    }
    for (let k = 0; k < medias; k++) paradas.push(parada(y0, zona0, Math.random() < 0.5 ? parte : acaba));
    paradas.push({ ...acaba, r: azar(1.45, 3) });
    if (paradas.includes(null)) continue;
    const tramos = unir(mapa, paradas);
    if (!tramos) continue;
    const r = medir(mapa, sale.x, sale.z, sale.h, [[0, RECTA, 1], ...tramos, [0, RECTA + 0.15, 1]], sale.v, llega.v);
    if (!r || r.dura < DURA.min || r.dura > hasta || !cuerpoLibre(mapa, r)) continue;
    const giros = r.k.reduce((s, k, j) => s + (j ? Math.abs(k) * (r.s[j] - r.s[j - 1]) : 0), 0);
    r.quarter = r.rampa.some(Boolean);
    r.nota = Math.abs(r.dura - DURA.ideal) * 0.5 + Math.max(0, r.dura - DURA.max) * 0.8 + Math.max(0, giros - Math.PI) * 0.35 - (r.quarter ? 2.2 : 0) + Math.random() * 1.3;
    buenas.push(r);
    yield;
  }
  return buenas.sort((a, b) => a.nota - b.nota)[0] || null;
}

// Lee el recorrido en el segundo t. `out` se reutiliza en cada cuadro.
const _lee = ['x', 'y', 'z', 'h', 's', 'k', 'v', 'ux', 'uz'];
export function leerRuta(r, t, out) {
  let a = 0, b = r.n - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (r.t[m] <= t) a = m; else b = m; }
  const largo = r.t[b] - r.t[a], u = Math.max(0, Math.min(1, (t - r.t[a]) / largo)), d = r.s[b] - r.s[a];
  // Dentro del tramo la velocidad cambia pareja
  const w = d > 0 ? Math.max(0, Math.min(1, (r.v[a] * u * largo + (r.v[b] - r.v[a]) * u * u * largo / 2) / d)) : u;
  for (const c of _lee) out[c] = r[c][a] + (r[c][b] - r[c][a]) * w;
  out.i = a; out.w = w;
  return out;
}
