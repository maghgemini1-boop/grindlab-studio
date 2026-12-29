/* El plano del Neon nuevo, en metros. Se escribe contando desde la esquina de atrás a la izquierda (x a la derecha, z hacia adelante), como en el
   dibujo aprobado, y X() y Z() lo pasan a las coordenadas del parque, que tienen el centro al medio. Aquí no se dibuja nada. */
import { dubins, recorrer, redondear } from '../../util/curvas.js';
import { columnaEn, smoothstep } from '../../util/matematica.js';
import { tallar } from '../tallar.js';
import { DECK_H, getDownGroundY, getKinkGroundY, LEDGE_WIDTH } from '../medidas.js';

export const ANCHO = 56, FONDO = 39.5, RADIO = 2.2, PIE = 3.3; // PIE: del muro a donde parte la curva, tarima incluida
export const X = x => x - ANCHO / 2, Z = z => z - FONDO / 2;
export const largoDe = alto => RADIO * Math.sin(Math.acos(1 - alto / RADIO));

export const ABAJO = { x0: 15, x1: ANCHO, alto: 2 }; // el quarter de adelante, de una sola pieza
export const CENTRO = { x0: 15, x1: 28.5, alto: 2 }; // la línea del centro, con un quarter alto en cada punta
// La media tubería: un solo quarter que dobla dos veces, y atrás sigue de largo hasta el final del centro. abajo: el pie del tramo de adelante
export const TUBO = { alto: CENTRO.alto, esquina: 1.5, atras: PIE, abajo: 16.3, hondo: 19.6, termina: CENTRO.x1, terminaAbajo: 13 };
export const RAMPA = { x0: 28.9, x1: 36.3, z0: PIE, z1: 17.5, z2: 24.9 }; // z1 a z2: la esquina, que también se sube desde adelante
export const ARRIBA = { x0: RAMPA.x1, x1: ANCHO, z1: RAMPA.z1 };
export const ESCALERAS = [{ x0: RAMPA.x1, x1: 46.1, tipo: 'recta' }, { x0: 46.1, x1: ANCHO, tipo: 'kink' }];
export const BOWL = { x: 8.9, z: 30.6, ancho: 10, largo: 13, esquina: 4.6, hondo: 1.5 };
export const LETRERO = { x0: 28.7, x1: 36.1 };

// Los quarters rectos, por donde ya se puede patinar: centro del pie de la curva, hacia dónde mira, ancho, alto y piso
const PI = Math.PI;
// A la media tubería se entra pasando entre el cajón y la baranda, hacia el fondo
const porElCentro = azar => ({ x: X(azar(20.4, 22.6)), z: Z(azar(18, 24)), h: PI + azar(-0.05, 0.25), r: azar(1.9, 3.2) });
export const QUARTERS = [
  { x: X((TUBO.esquina + PIE + TUBO.termina) / 2), z: Z(PIE), mira: 0, ancho: TUBO.termina - PIE - TUBO.esquina, alto: TUBO.alto, base: 0 },
  { x: X(PIE), z: Z((PIE + TUBO.abajo) / 2), mira: PI / 2, ancho: TUBO.abajo - PIE - TUBO.esquina * 2, alto: TUBO.alto, base: 0, antes: porElCentro },
  { x: X((TUBO.esquina + PIE + TUBO.terminaAbajo) / 2), z: Z(TUBO.abajo), mira: PI, ancho: TUBO.terminaAbajo - PIE - TUBO.esquina, alto: TUBO.alto, base: 0 },
  { x: X((ARRIBA.x0 + ANCHO) / 2), z: Z(PIE), mira: 0, ancho: ANCHO - ARRIBA.x0, alto: 1.5, base: DECK_H },
  { x: X((ABAJO.x0 + ABAJO.x1) / 2), z: Z(FONDO - PIE), mira: PI, ancho: ABAJO.x1 - ABAJO.x0, alto: ABAJO.alto, base: 0 }
];
const BAJADAS = (RAMPA.z1 + RAMPA.z2) / 2, MEDIO = 22.4;
// Un spot en el coping: el borde queda justo donde va el canto del cajón. Hacia un lado o hacia el otro, según por dónde se entra (ver parques.js)
const ALTO_DE_TRUCO = 0.532; // altura de la tarima en las coordenadas del truco
// x, z: el pie de la curva al medio del truco · hondo: el bowl, que va hacia abajo · r: radio del pie, si el borde dobla · camino: de dónde parte (por la izquierda y por la
// derecha) y hacia dónde vuelve cuando no cabe rodar junto al borde (ver por-rampa.js); conecta: cómo se entra y se sale, si no es rodando
const enPlano = ([x, z]) => ({ x: X(x), z: Z(z) });
function enCoping(id, x, z, mira, alto, { hondo = false, r = 0, camino = null } = {}) {
  const largo = largoDe(alto), adentro = largo + LEDGE_WIDTH / 2, baja = alto - ALTO_DE_TRUCO, p = { x: x - Math.sin(mira) * adentro, z: z - Math.cos(mira) * adentro, y: hondo ? -ALTO_DE_TRUCO : baja, alto, baja };
  if (r) Object.assign(p, { r: r + largo, arco: (r + largo) * PI / 4 });
  if (camino) Object.assign(p, { vuelve: enPlano(camino.vuelve), curva: camino.curva, conecta: camino.conecta });
  const parte = k => (camino ? { cruza: enPlano(camino.parte[k]) } : {});
  return { [id]: { ...p, mira: mira + PI / 2, ...parte(0) }, [`${id}-der`]: { ...p, mira: mira - PI / 2, ...parte(1) } };
}
// En el bowl, la esquina de atrás a la derecha, que mira al resto del parque
function bowlEnCoping() {
  const { x, z, ancho, largo, esquina, hondo } = BOWL, r = esquina - largoDe(hondo), en = r * Math.SQRT1_2;
  return enCoping('bowl', X(x + ancho / 2 - esquina + en), Z(z - largo / 2 + esquina - en), -PI / 4, hondo, { hondo: true, r, camino: { parte: [[7.5, 31.6], [8.5, 33.9]], vuelve: [8.9, 31.5], curva: bowlEn, conecta: puntaDelBowl } });
}
export const LUGARES = {
  ledge: { x: X(17.8), z: Z(MEDIO), mira: 0 }, rail: { x: X(25.2), z: Z(MEDIO), mira: 0 },
  down_ledge: { x: X(38.6), z: Z(BAJADAS), mira: 0 }, down_rail: { x: X(43.3), z: Z(BAJADAS), mira: 0 },
  kink_ledge: { x: X(48.6), z: Z(BAJADAS), mira: 0 }, kink_rail: { x: X(52.9), z: Z(BAJADAS), mira: 0 },
  suelo: { x: X(21.6), z: Z(MEDIO), mira: 0 },
  ...enCoping('quarter', X(37), Z(FONDO - PIE), PI, ABAJO.alto),
  ...enCoping('esquina', X(PIE + TUBO.esquina * (1 - Math.SQRT1_2)), Z(PIE + TUBO.esquina * (1 - Math.SQRT1_2)), PI / 4, TUBO.alto, { r: TUBO.esquina, camino: { parte: [[10, 10], [10, 10]], vuelve: [10, 10], curva: tuboEn } }),
  ...bowlEnCoping(),
  descanso: { x: X(0.42), z: Z(21.9), mira: PI / 2 }
};
const enCaja = (x, z, x0, x1, z0, z1) => x > X(x0) && x < X(x1) && z > Z(z0) && z < Z(z1);
// El piso sin contar los quarters: la plataforma, y lo demás en 0
export const nivel = (x, z) => (enCaja(x, z, ARRIBA.x0, ANCHO, -1, ARRIBA.z1) ? DECK_H : 0);
// La rampa y su esquina: en la esquina manda la cara más baja de las dos
export function alturaDeRampa(x, z) {
  if (!enCaja(x, z, RAMPA.x0, RAMPA.x1, RAMPA.z0, RAMPA.z2)) return null;
  const largo = RAMPA.x1 - RAMPA.x0, u = (x - X(RAMPA.x0)) / largo, v = (Z(RAMPA.z2) - z) / (RAMPA.z2 - RAMPA.z1);
  return DECK_H * Math.min(u, v);
}
/* Por dónde se sube la rampa al seguir patinando: de costado, viniendo de la media tubería, o en diagonal por la cara de adelante.
   Devuelve las paradas de la ruta (ver comun/parque/rutas.js). sale y llega: de dónde viene y a dónde va; azar(a, b) */
export function paradasDeRampa(sale, llega, azar) {
  const { x0, x1, z0, z1, z2 } = RAMPA, entre = (a, b, v) => Math.max(a, Math.min(b, v));
  if (azar(0, 1) < (sale.x > X(x1) ? 0.75 : 0.25)) { // de frente: sube cruzando la cara hacia la plataforma
    const x = azar(x0 + 2.6, x1 - 1.2), h = PI * azar(0.70, 0.82);
    return [{ x: X(x - 1.6), z: Z(z2 + 0.9), h, r: azar(1.9, 3) }, { x: X(x1 + 1), z: Z(z1 - azar(1.6, 3)), h: PI * azar(0.55, 0.75), r: azar(1.6, 2.6) }];
  }
  const z = entre(Z(z0 + 1.6), Z(z1 - 1.4), sale.z + (llega.z - sale.z) * azar(0.2, 1) + azar(-2, 2)), h = PI / 2 + azar(-0.12, 0.12);
  return [{ x: X(x0 - 0.8), z, h, r: azar(1.9, 3.2) }, { x: X(x1 + 0.9), z: entre(Z(z0 + 1.6), Z(z1 - 1.4), z + Math.cos(h) * 9), h, r: azar(1.6, 2.8) }];
}
/* --- Las curvas: la media tubería completa y el bowl. Se miden con la distancia al pie, que rodea un rectángulo de puntas redondas --- */
const caja = (x, z, cx, cz, a, b, r) => { // distancia hacia afuera de ese rectángulo, y en qué dirección crece
  const dx = Math.abs(x - cx) - a + r, dz = Math.abs(z - cz) - b + r, sx = Math.sign(x - cx) || 1, sz = Math.sign(z - cz) || 1;
  if (dx > 0 && dz > 0) { const d = Math.hypot(dx, dz) || 1e-6; return [d - r, sx * dx / d, sz * dz / d]; }
  return dx > dz ? [dx - r, sx, 0] : [dz - r, 0, sz];
};
const LARGO_TUBO = 60, entraBowl = largoDe(BOWL.hondo), PIE_BOWL = { a: BOWL.ancho / 2 - entraBowl, b: BOWL.largo / 2 - entraBowl, r: BOWL.esquina - entraBowl };
// Lo mismo sin recortar: en lo plano, fondo es negativo
function bowlEn(x, z) { const [fondo, nx, nz] = caja(x - X(0), z - Z(0), BOWL.x, BOWL.z, PIE_BOWL.a, PIE_BOWL.b, PIE_BOWL.r); return { fondo, nx, nz }; }
function tuboEn(x, z) { const [fondo, nx, nz] = caja(x - X(0), z - Z(0), PIE + LARGO_TUBO, (TUBO.atras + TUBO.abajo) / 2, LARGO_TUBO, (TUBO.abajo - TUBO.atras) / 2, TUBO.esquina); return { fondo, nx, nz }; }
export function curvaEn(x, z) {
  const px = x - X(0), pz = z - Z(0);
  if (Math.abs(px - BOWL.x) < BOWL.ancho / 2 + 0.1 && Math.abs(pz - BOWL.z) < BOWL.largo / 2 + 0.1) {
    const [fondo, nx, nz] = caja(px, pz, BOWL.x, BOWL.z, PIE_BOWL.a, PIE_BOWL.b, PIE_BOWL.r);
    return fondo <= entraBowl + 0.03 ? { fondo: Math.min(fondo, entraBowl), base: -BOWL.hondo, nx, nz } : null;
  }
  const { atras, abajo, hondo, terminaAbajo, esquina: r, alto } = TUBO;
  if (px < 0 || px > terminaAbajo || pz < 0 || pz > hondo) return null; // más a la derecha solo sigue el tramo de atrás, que es recto
  const [fondo, nx, nz] = caja(px, pz, PIE + LARGO_TUBO, (atras + abajo) / 2, LARGO_TUBO, (abajo - atras) / 2, r);
  return fondo > 0 && fondo <= largoDe(alto) ? { fondo, base: 0, nx, nz } : null;
}
/* Por dónde se carvea la media tubería: entra pegado a un tramo, sube en la primera esquina, sigue por la pared, vuelve a subir en la segunda y sale
   por el otro tramo. [metros de camino, cuánto se mete en la curva]; negativo es todavía en el piso */
const AFUERA = -0.85;
function caminoDelTubo(azar) {
  const { atras, abajo, esquina: r } = TUBO, H = PI / 2, cx = PIE + r, x0 = azar(13.6, 15), x1 = azar(12.9, 14.2), arco = r * H, recta = abajo - atras - 2 * r, alto = azar(0.86, 1.02);
  const largo = [x0 - cx, arco, recta, arco, x1 - cx], suma = largo.reduce((v, m) => [...v, v[v.length - 1] + m], [0]);
  const filas = [[0, AFUERA], [Math.max(0.5, suma[1] - 5.6), AFUERA], [suma[1] + arco * 0.5, 1.95 * alto], [suma[2] + recta / 2, 1.4 * alto], [suma[3] + arco * 0.5, 1.95 * alto], [suma[4] + 5.4, AFUERA], [suma[5], AFUERA]];
  const pie = m => { // el punto del pie a esos metros, y hacia dónde sube
    let k = 0;
    while (k < 4 && m > suma[k + 1]) k++;
    const d = m - suma[k], a = k === 1 ? -H - d / r : -PI - d / r;
    return k === 0 ? [x0 - d, atras, 0, -1] : k === 1 ? [cx + Math.cos(a) * r, atras + r + Math.sin(a) * r, Math.cos(a), Math.sin(a)] : k === 2 ? [PIE, atras + r + d, -1, 0]
      : k === 3 ? [cx + Math.cos(a) * r, abajo - r + Math.sin(a) * r, Math.cos(a), Math.sin(a)] : [cx + d, abajo, 0, 1];
  };
  const n = Math.round(suma[5] / 0.06), lista = Array.from({ length: n + 1 }, (_, i) => { const m = suma[5] * i / n, [x, z, nx, nz] = pie(m), f = columnaEn(filas, 1, m); return { x: X(x + nx * f), z: Z(z + nz * f) }; });
  const [xs, zs] = ['x', 'z'].map(k => redondear(Float64Array.from(lista, p => p[k]), 10)), suave = lista.map((_, i) => ({ x: xs[i], z: zs[i] })); // sin quiebres al entrar y salir de las esquinas
  return azar(0, 1) < 0.5 ? suave : suave.reverse(); // al revés sale por atrás, derecho hacia la rampa
}
/* El bowl: salta adentro por el costado derecho, da la vuelta subiendo por la pared del fondo y sale por donde entró, unos metros más allá */
function caminoDelBowl(azar) {
  const { x, z, ancho } = BOWL, borde = x + ancho / 2, recto = PIE_BOWL.b - PIE_BOWL.r, r = azar(1.45, 1.75), lado = azar(0, 1) < 0.5 ? 1 : -1, medio = z + azar(-1, 1) * Math.max(0, recto - r), cx = x - PIE_BOWL.a - azar(1.3, 1.6) + r, van = [];
  const recta = (a, b, pz) => { const n = Math.round(Math.abs(b - a) / 0.06); for (let i = 0; i < n; i++) van.push({ x: X(a + (b - a) * i / n), z: Z(pz) }); };
  recta(borde, cx, medio + lado * r);
  const n = Math.round(PI * r / 0.06);
  for (let i = 0; i < n; i++) { const a = PI * i / n; van.push({ x: X(cx - Math.sin(a) * r), z: Z(medio + lado * Math.cos(a) * r) }); }
  recta(cx, borde - 0.002, medio - lado * r);
  van.push({ x: X(borde - 0.002), z: Z(medio - lado * r) });
  return van;
}
// Donde se junta con el truco va parado derecho: se endereza en el último metro. lado: 1 = al principio, -1 = al final
function derecho(l, lado) {
  const n = l.x.length - 1, largo = l.s[n];
  l.s.forEach((s, i) => { const w = smoothstep(0, 1.1, lado > 0 ? s : largo - s); l.ux[i] *= w; l.uz[i] *= w; });
  return l;
}
/* Para deslizar en el bowl al seguir patinando: salta adentro por el costado derecho, el que da al parque, y da la vuelta por el fondo hasta quedar en
   `punta` ({ x, z, h, v }), donde empieza el truco. Al irse (entra en falso), de `punta` sale por ese mismo costado. null si no hubo cómo */
export function puntaDelBowl(punta, entra, azar) {
  const { x, z, ancho } = BOWL, borde = X(x + ancho / 2), recto = PIE_BOWL.b - PIE_BOWL.r, H = PI / 2, ADENTRO = 3.1, CADA = 0.06;
  for (let i = 0; i < 60; i++) {
    const r = azar(1.4, 2), pz = Z(z + azar(-1, 1) * recto), lejos = borde - ADENTRO, tramo = (a, b) => dubins(a.x, a.z, a.h, b.x, b.z, b.h, r)[0];
    const op = entra ? tramo({ x: lejos, z: pz, h: -H }, punta) : tramo(punta, { x: lejos, z: pz, h: H });
    if (!op || op.largo > 13) continue;
    const de = entra ? { x: lejos, z: pz, h: -H } : punta, { xs, zs } = recorrer(de.x, de.z, de.h, op.tramos.map(([g, m]) => [g, m, r]), CADA), medio = Array.from(xs, (v, k) => ({ x: v, z: zs[k] }));
    if (medio.some(p => bowlEn(p.x, p.z).fondo > 1.25)) continue;
    const n = Math.round(ADENTRO / CADA), recta = Array.from({ length: n }, (_, k) => ({ x: borde - 0.002 - (ADENTRO - 0.002) * k / n, z: pz }));
    const camino = entra ? [...recta, ...medio] : [...medio, ...recta.reverse()];
    if (!entra) return derecho(tallar(curvaEn, camino, { v: punta.v, bota: { v: 1.6 } }), 1);
    // Tiene que terminar justo a la velocidad con que parte el truco
    const cae = { v: azar(4.4, 4.9), sube: azar(0.8, 1.2) }, prueba = tallar(curvaEn, camino, { v: punta.v, cae });
    return derecho(tallar(curvaEn, camino, { v: Math.sqrt(Math.max(4, 2 * punta.v ** 2 - prueba.sale.v ** 2)), cae }), -1);
  }
  return null;
}
// Lo que se carvea, para rutas.js: el piso en que está, cuánto se elige, por dónde llegar y cómo se arma
export const CURVAS = [
  { base: 0, veces: 3, antes: porElCentro, armar: azar => tallar(curvaEn, caminoDelTubo(azar), { v: azar(5.9, 6.5) }) },
  { base: 0, veces: 1, armar: azar => tallar(curvaEn, caminoDelBowl(azar), { v: azar(5, 5.5), cae: { v: azar(4.4, 4.9), sube: azar(0.8, 1.2) }, bota: { v: 1.6 } }) }
];
// Altura del piso en cualquier punto: la usan la cámara y las luces. Fuera del parque hay muro: altísimo, para que la cámara no pase
export function piso(x, z) {
  if (Math.abs(x) > ANCHO / 2 - 0.1 || Math.abs(z) > FONDO / 2 - 0.1) return 30;
  const r = alturaDeRampa(x, z);
  if (r !== null) return r;
  for (const e of ESCALERAS) if (enCaja(x, z, e.x0, e.x1, RAMPA.z1, RAMPA.z2)) return (e.tipo === 'kink' ? getKinkGroundY : getDownGroundY)(z - Z(BAJADAS)) + 0.12;
  for (const q of QUARTERS) {
    const s = Math.sin(q.mira), c = Math.cos(q.mira), dx = x - q.x, dz = z - q.z, f = -(dx * s + dz * c);
    if (f > 0 && f < PIE + 0.1 && Math.abs(dx * c - dz * s) < q.ancho / 2 + 0.1) return q.base + (f < largoDe(q.alto) ? RADIO - Math.sqrt(RADIO ** 2 - f * f) : q.alto);
  }
  const c = curvaEn(x, z); // las esquinas de la media tubería y el bowl
  if (c) return c.base + RADIO - Math.sqrt(RADIO ** 2 - Math.max(0, c.fondo) ** 2);
  return nivel(x, z);
}
