/* Doblar por la pared (carvear) en una esquina curva o en un bowl: el patinador sube en la curva, da la vuelta apoyado en ella y baja.
   El dibujo del camino lo pone cada parque, visto desde arriba; aquí salen la altura, la velocidad y cuánto se echa el cuerpo.
   Entrega una lista de momentos igual que la pasada de aire.js, para unirla con unirPasada(). */
import { redondear } from '../util/curvas.js';
import { smoothstep } from '../util/matematica.js';

const G = 9.8, R = 2.2;
const CUESTA = 0.55;               // de lo que le quita la subida, lo que no recupera empujando con las piernas
const LENTO = 2.6;                 // m/s que conserva en lo más alto
export const alturaEnCurva = fondo => (fondo <= 0 ? 0 : R - Math.sqrt(R * R - Math.min(fondo, R * 0.998) ** 2));

/* curvaEn(x, z): { fondo, base, nx, nz }: cuánto se ha metido en la pared, el piso de ahí y hacia dónde sube (ver mapa.js), o null en lo plano.
   camino: [{ x, z }], seguido · v: m/s al entrar · cae: { v, sube } si parte saltando adentro desde el primer punto (m/s hacia adelante y arriba)
   bota: { v } si termina saltando afuera desde el último punto. Devuelve la lista, con `curvo`: { de, a, vuelos } en segundos */
export function tallar(curvaEn, camino, { v, cae = null, bota = null }) {
  const l = { x: [], y: [], z: [], h: [], s: [], v: [], t: [], ux: [], uz: [], rampa: [], suelto: [] }, vuelos = [];
  let t = 0, s = 0;
  const pone = (x, y, z, h, rapidez, ux, uz, suelto, dt) => {
    const n = l.x.length - 1;
    if (n >= 0) { t += dt ?? 2 * Math.hypot(x - l.x[n], y - l.y[n], z - l.z[n]) / (rapidez + l.v[n]); s += Math.hypot(x - l.x[n], y - l.y[n], z - l.z[n]); h += Math.round((l.h[n] - h) / (Math.PI * 2)) * Math.PI * 2; }
    for (const [k, w] of Object.entries({ x, y, z, h, s, v: rapidez, t, ux, uz, rampa: 1, suelto })) l[k].push(w);
  };
  const rumbo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  let P = camino;
  if (cae) { // salta por sobre el borde: cae con su propio peso, derecho, y de ahí sigue el camino
    const a = P[0], h = rumbo(a, P[1]), dentro = curvaEn(a.x + Math.sin(h) * 3, a.z + Math.cos(h) * 3), vuela = (cae.sube + Math.sqrt(cae.sube ** 2 - 2 * G * dentro.base)) / G, n = Math.round(vuela / 0.02);
    pone(a.x - Math.sin(h), 0, a.z - Math.cos(h), h, cae.v, 0, 0, 0);
    pone(a.x - Math.sin(h) * 0.05, 0, a.z - Math.cos(h) * 0.05, h, cae.v, 0, 0, 0);
    const desde = t, lejos = cae.v * vuela;
    for (let i = 1; i <= n; i++) { const u = i / n * vuela, d = cae.v * u - 0.05; pone(a.x + Math.sin(h) * d, cae.sube * u - G * u * u / 2, a.z + Math.cos(h) * d, h, cae.v, 0, 0, i < n ? 1 : 0, vuela / n); }
    vuelos.push([desde, t]);
    let i = 0;
    while (i < P.length && Math.hypot(P[i].x - a.x, P[i].z - a.z) < lejos) i++;
    P = P.slice(i);
  }
  const n = P.length, suelos = P.map(p => curvaEn(p.x, p.z) || { fondo: 0, base: 0, nx: 0, nz: 0 }), y = suelos.map(c => c.base + alturaEnCurva(c.fondo)), y0 = y[0];
  const H = P.map((p, i) => rumbo(P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)])), V = y.map(a => Math.sqrt(Math.max(LENTO ** 2, v * v - 2 * G * CUESTA * (a - y0))));
  // En la pared va perpendicular a ella; en lo plano se echa hacia adentro de la curva, como al doblar en el piso
  let lean = P.map((p, i) => {
    const { fondo, nx, nz } = suelos[i], a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), d = Math.hypot(P[b].x - P[a].x, P[b].z - P[a].z), giro = Math.atan2(Math.sin(H[b] - H[a]), Math.cos(H[b] - H[a])) / Math.max(0.01, d);
    const pared = fondo > 0 ? fondo / Math.sqrt(R * R - fondo * fondo) * 0.96 : 0, w = smoothstep(0.1, 0.9, fondo), lado = Math.tan(Math.max(-0.6, Math.min(0.6, Math.atan(V[i] ** 2 * giro / G)))) * (1 - w);
    return [-nx * pared + Math.cos(H[i]) * lado, -nz * pared - Math.sin(H[i]) * lado];
  });
  const [UX, UZ] = [0, 1].map(k => redondear(Float64Array.from(lean, q => q[k]), 3));
  for (let i = 0; i < n; i++) pone(P[i].x, y[i], P[i].z, H[i], V[i], UX[i], UZ[i], 0);
  if (bota) { // sale por el borde hacia arriba y un poco hacia adelante, se endereza en el aire y cae en el piso
    const h = H[n - 1], sube = V[n - 1] * Math.sin(Math.acos(1 - (0 - suelos[n - 1].base) / R)), vuela = 2 * sube / G, m = Math.round(vuela / 0.02), [ax, az] = [UX[n - 1], UZ[n - 1]], desde = t, inclina = Math.atan(Math.hypot(ax, az)), k = Math.hypot(ax, az) || 1;
    for (let i = 1; i <= m; i++) {
      const u = i / m, w = u * u * (3 - 2 * u), e = Math.tan(inclina * (1 - w)), d = bota.v * vuela * u;
      pone(P[n - 1].x + Math.sin(h) * d, y[n - 1] + sube * u * vuela - G * (u * vuela) ** 2 / 2 - y[n - 1] * u, P[n - 1].z + Math.cos(h) * d, h, Math.max(bota.v, Math.abs(sube - G * u * vuela)), ax / k * e, az / k * e, i < m ? 1 : 0, vuela / m);
    }
    l.v[l.v.length - 1] = bota.v;
    vuelos.push([desde, t]);
    pone(P[n - 1].x + Math.sin(h) * (bota.v * vuela + 0.4), 0, P[n - 1].z + Math.cos(h) * (bota.v * vuela + 0.4), h, bota.v + 0.5, 0, 0, 0);
  }
  const u = l.x.length - 1;
  return { ...l, entra: { x: l.x[0], z: l.z[0], h: l.h[0], v: l.v[0] }, sale: { x: l.x[u], z: l.z[u], h: l.h[u], v: l.v[u] }, dura: t, curvo: { de: 0, a: t, vuelos } };
}
