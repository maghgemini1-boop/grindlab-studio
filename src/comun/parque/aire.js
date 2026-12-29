/* La pasada por un quarter: entra derecho, sube la curva, sale por el canto con un poco de aire y vuelve a caer en la curva.
   Aquí va solo el camino de los patines, en las coordenadas del parque; qué hace el cuerpo lo decide cada deporte.
   Se entrega como una lista de momentos, igual que una ruta de rutas.js, para poder unirla con ella. */
import { RADIO_QUARTER as R } from './mapa.js';
import { loma } from '../util/matematica.js';

const G = 9.8;
export const PLANO = 1;             // metros de piso, derecho, antes de la curva y después de ella
const PASO = 0.05;                  // metros entre un momento y otro
const ACOSTADO = 1.53;              // hasta dónde se puede echar el cuerpo en un salto alto (radianes): más, quedaría cabeza abajo
const APARTE = 0.055;               // cae un poco más adentro que el canto, para no rozarlo (parte del radio)
const CUESTA = 0.80;                // de lo que le quita la subida, lo que no recupera empujando con las piernas
const SE_ENDEREZA = 0.62;           // en lo más alto el cuerpo queda algo más vertical (radianes)
const SE_ANTICIPA = 0.6;            // metros antes de la curva en que el cuerpo empieza a echarse atrás: de golpe sería un tirón
// Cuánto va echado el cuerpo tras `s` metros de curva (o antes de ella, si es negativo)
const echado = s => (s <= -SE_ANTICIPA ? 0 : s >= SE_ANTICIPA ? s : (s + SE_ANTICIPA) ** 2 / (4 * SE_ANTICIPA)) / R;
const angulo = alto => Math.acos(1 - alto / R);

// En un salto alto el cuerpo se echaría de más: se endereza lo que falte, sin cambiar cómo sale ni cómo cae. Los de siempre quedan igual
const ES_ALTO = 0.86, PARADO = 1.4; // metros sobre el canto; y desde qué ángulo del canto (radianes) ya queda casi vertical
const sinPasarse = (a, fin) => { const tope = ACOSTADO - fin; return a <= fin ? a : fin + tope * Math.tanh((a - fin) / tope); };
/* q: el quarter · costado: por dónde entra, a lo largo del canto · deriva: m/s hacia el costado · vuela: metros sobre el canto.
   Devuelve { entra, sale: { x, z, h, v }, ... } con las listas y los segundos clave, contados desde que entra:
   curva (toca la rampa), canto (despega), cae, plano (termina la rampa). Al caer el rumbo se da vuelta: va hacia abajo. */
export function pasada(q, { costado, deriva, vuela }) {
  const n = [Math.sin(q.mira), Math.cos(q.mira)], e = [n[1], -n[0]], fin = angulo(q.alto), vy = Math.sqrt(2 * G * vuela), vCanto = vy / Math.sin(fin);
  const vEntra = Math.sqrt(vCanto ** 2 + 2 * G * q.alto * CUESTA), quita = (vEntra ** 2 - vCanto ** 2) / q.alto;
  const l = { x: [], y: [], z: [], h: [], s: [], v: [], t: [], ux: [], uz: [], rampa: [], suelto: [] };
  let t = 0, s = 0, lado = costado, antes = null;
  const pone = (fondo, y, v, inclina, rumbo, enRampa, suelto, dt) => {
    if (antes !== null) { t += dt; s += (antes + v) / 2 * dt; lado += deriva * dt; }
    antes = v;
    const m = Math.tan(inclina);
    l.x.push(q.x + e[0] * lado - n[0] * fondo); l.z.push(q.z + e[1] * lado - n[1] * fondo); l.y.push(q.base + y);
    l.h.push(rumbo); l.s.push(s); l.v.push(v); l.t.push(t); l.ux.push(n[0] * m); l.uz.push(n[1] * m); l.rampa.push(enRampa); l.suelto.push(suelto);
  };
  const total = v => Math.hypot(v, deriva), gama = (v, a) => Math.atan(deriva / v * Math.cos(a)), SUBE = q.mira + Math.PI;
  /* Sube o baja por la curva entre dos ángulos. rapidez(y): m/s por la rampa a esa altura */
  const rueda = (de, a, rapidez, rumbo) => {
    const k = Math.max(4, Math.round(Math.abs(a - de) * R / PASO)), d = Math.abs(a - de) * R / k;
    let va = rapidez(R * (1 - Math.cos(de)));
    for (let i = 1; i <= k; i++) {
      const f = de + (a - de) * i / k, y = R * (1 - Math.cos(f)), v = rapidez(y);
      pone(R * Math.sin(f), y, total(v), echado(f * R), rumbo(v, f), 1, 0, 2 * d / (va + v));
      va = v;
    }
  };
  const recto = (de, a, v, rumbo) => { const k = Math.round(Math.abs(a - de) / 0.1); for (let i = 1; i <= k; i++) pone(de + (a - de) * i / k, 0, total(v), echado(de + (a - de) * i / k), rumbo, 0, 0, Math.abs(a - de) / k / v); };

  pone(-PLANO, 0, total(vEntra), 0, SUBE - gama(vEntra, 0), 0, 0, 0);
  const entra = { x: l.x[0], z: l.z[0], h: l.h[0], v: l.v[0] };
  recto(-PLANO, 0, vEntra, l.h[0]);
  const curva = t;
  rueda(0, fin, y => Math.sqrt(vEntra ** 2 - quita * y), (v, a) => SUBE - gama(v, a));
  const canto = t;

  // En el aire: sube y baja como cualquier cosa que se lanza, y pasa apenas por encima de la tarima
  const cae = Math.asin(Math.sin(fin) - APARTE), y1 = R * (1 - Math.cos(cae)), vuelo = (vy + Math.sqrt(vy * vy + 2 * G * (q.alto - y1))) / G, vCae = (G * vuelo - vy) / Math.sin(cae);
  const alto = vuela > ES_ALTO || fin > PARADO;
  const f0 = R * Math.sin(fin), f1 = R * Math.sin(cae), empuja = vCanto * Math.cos(fin) * vuelo, k = Math.round(vuelo / 0.02);
  const gira0 = vCanto / R * vuelo, gira1 = vCae / R * vuelo, endereza = alto ? Math.max(SE_ENDEREZA, (gira0 + gira1) / 8 + 0.2) : SE_ENDEREZA, tope = a => (alto ? sinPasarse(a, fin) : a), h0 = SUBE - gama(vCanto, fin), h1 = SUBE + gama(vCae, cae);
  for (let i = 1; i <= k; i++) {
    const u = i / k, w = u * u * (3 - 2 * u), a = u * vuelo;
    pone(f0 + (f1 - f0) * w + empuja * u * (1 - u) ** 2, q.alto + vy * a - G * a * a / 2, total(Math.max(1.6, Math.abs(vy - G * a))), tope(fin + (cae - fin) * w + gira0 * u * (1 - u) ** 2 + gira1 * u * u * (1 - u) - endereza * loma(u)), h0 + (h1 - h0) * w, 1, 1, vuelo / k);
  }
  const caeEn = t;
  // Desde aquí el rumbo es hacia abajo. Dos momentos casi juntos, para que el cambio sea de una vez
  const vAbajo = y => Math.sqrt(vCae ** 2 + quita * (y1 - y));
  pone(f1, y1, total(vCae), cae, h1 - Math.PI, 1, 0, 1e-6);
  rueda(cae, 0, vAbajo, (v, a) => q.mira + gama(v, a));
  const plano = t, vSale = vAbajo(0);
  recto(0, -PLANO, vSale, q.mira + gama(vSale, 0));
  const u = l.x.length - 1;
  return { ...l, entra, sale: { x: l.x[u], z: l.z[u], h: l.h[u], v: l.v[u] }, dura: t, curva, canto, cae: caeEn, plano, vEntra, hasta: lado };
}

// El camino completo: el que llega al quarter, la pasada y el que se va. Los tres se tocan en las puntas.
export function unirPasada(a, p, b) {
  const vuelta = Math.round((a.h[a.n - 1] - p.h[0]) / (Math.PI * 2)) * Math.PI * 2, vuelta2 = Math.round((p.h[p.h.length - 1] + vuelta - b.h[0]) / (Math.PI * 2)) * Math.PI * 2;
  const t0 = a.dura, s0 = a.largo, t1 = t0 + p.dura, s1 = s0 + p.s[p.s.length - 1], m = p.x.length;
  const junta = (campo, deP, deA = v => v, deB = v => v) => {
    const out = new Float64Array(a.n + m - 1 + b.n - 1);
    for (let i = 0; i < a.n; i++) out[i] = deA(a[campo][i]);
    for (let i = 1; i < m; i++) out[a.n - 1 + i] = deP(i);
    for (let i = 1; i < b.n; i++) out[a.n + m - 2 + i] = deB(b[campo][i]);
    return out;
  };
  const de = campo => i => p[campo][i], r = {
    x: junta('x', de('x')), y: junta('y', de('y')), z: junta('z', de('z')), v: junta('v', de('v')), k: junta('k', () => 0), ux: junta('ux', de('ux')), uz: junta('uz', de('uz')),
    h: junta('h', i => p.h[i] + vuelta, undefined, v => v + vuelta2), s: junta('s', i => p.s[i] + s0, undefined, v => v + s1), t: junta('t', i => p.t[i] + t0, undefined, v => v + t1),
    rampa: Uint8Array.from(junta('rampa', de('rampa'))), escala: Uint8Array.from(junta('escala', () => 0)),
    largo: s1 + b.largo, dura: t1 + b.dura
  };
  r.n = r.x.length;
  if (p.curvo) { r.curvo = { de: t0, a: t1, vuelos: p.curvo.vuelos.map(v => v.map(x => x + t0)) }; return r; } // fue por una pared, sin despegar del canto (tallar.js)
  // Los segundos clave, y entre qué momentos va la pasada
  r.aire = { entra: t0, curva: t0 + p.curva, canto: t0 + p.canto, cae: t0 + p.cae, plano: t0 + p.plano, sale: t1, de: a.n - 1, a: a.n + m - 2 };
  return r;
}
/* Al que empieza o termina dentro del bowl se le agrega ese pedazo (tallar.js): antes, después o ninguno. r tiene que ir solo por el piso */
export function agregarPuntas(antes, r, despues) {
  const partes = [antes, r, despues].filter(Boolean), out = {};
  let vuelta = 0, s = 0, t = 0, fin = null;
  for (const p of partes) {
    const n = p.x.length;
    if (fin !== null) vuelta = Math.round((fin - p.h[0]) / (Math.PI * 2)) * Math.PI * 2;
    for (const k of ['x', 'y', 'z', 'v', 'ux', 'uz', 'rampa', 'escala', 'k', 'h', 's', 't']) {
      const mas = k === 'h' ? vuelta : k === 's' ? s : k === 't' ? t : 0, lista = out[k] ||= [];
      for (let i = fin === null ? 0 : 1; i < n; i++) lista.push(p[k] ? p[k][i] + mas : 0);
    }
    if (p.curvo) out.curvo = { de: t, a: t + p.dura, vuelos: p.curvo.vuelos.map(v => v.map(x => x + t)) };
    fin = p.h[n - 1] + vuelta; s += p.s[n - 1]; t += p.dura;
  }
  for (const k in out) if (k !== 'curvo') out[k] = (k === 'rampa' || k === 'escala' ? Uint8Array : Float64Array).from(out[k]);
  return Object.assign(out, { n: out.x.length, largo: s, dura: t, quarter: r.quarter });
}
// El quarter y el punto del canto con más piso libre por delante, para tomar vuelo derecho
const TOMA_VUELO = [6, 5, 4, 3, 2]; // metros de piso, según lo que quepa
export function lugarDePractica(mapa) {
  for (const toma of TOMA_VUELO) for (const q of [...mapa.quarters].sort((a, b) => b.alto - a.alto)) {
    const s = Math.sin(q.mira), c = Math.cos(q.mira), medio = q.ancho / 2 - 1.5;
    for (let i = 0; i <= 16; i++) {
      const costado = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * medio / 8;
      let cabe = true;
      for (let d = 0.2; d <= toma + 1.2 && cabe; d += 0.2) { const x = q.x + s * d + c * costado, z = q.z + c * d - s * costado; cabe = mapa.libre(x, z, 0.5) && Math.abs(mapa.altura(x, z) - q.base) < 0.02; }
      if (cabe) return { q, costado, toma };
    }
  }
  return null;
}
/* Para practicar: toma vuelo derecho, hace la pasada y vuelve al mismo punto, listo para otra. toma: metros de piso antes de la pasada.
   Vuelve por donde vino, así que no hay deriva hacia el costado. */
export function rutaDePractica(q, { vuela, costado = 0, toma = 5 }) {
  const p = pasada(q, { costado, deriva: 0, vuela }), n = Math.round(toma / 0.1) + 1;
  const recta = ({ x, z, h, v }, llega) => {
    const l = { n, dura: toma / v, largo: toma }, lista = f => Float64Array.from({ length: n }, (_, i) => f(i / (n - 1)));
    const lejos = u => (llega ? u - 1 : u) * toma, nada = lista(() => 0);
    return Object.assign(l, { x: lista(u => x + Math.sin(h) * lejos(u)), z: lista(u => z + Math.cos(h) * lejos(u)), y: lista(() => q.base), v: lista(() => v), h: lista(() => h), s: lista(u => u * toma), t: lista(u => u * toma / v), k: nada, ux: nada, uz: nada, rampa: nada, escala: nada });
  };
  return unirPasada(recta(p.entra, true), p, recta(p.sale, false));
}
// El rumbo sin la media vuelta que da al caer: el de la cámara, que no gira de golpe
export const rumboSeguido = (r, t, h) => (r.aire && t > r.aire.cae ? h + Math.PI : h);
