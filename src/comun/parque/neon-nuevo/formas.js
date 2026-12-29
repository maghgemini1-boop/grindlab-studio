/* Las formas de Localhost Skatepub: piso con el hoyo del bowl, la media tubería, quarters, rampa en esquina, plataforma, escaleras y muros.
   Una curva se arma recorriendo su pie: cada punto dice hacia dónde sube, y con eso salen iguales las rectas, las esquinas y el bowl. */
import * as THREE from 'three';
import { DECK_H } from '../medidas.js';
import { crearSpots } from '../piezas/spots.js';
import { ponerEn, rincon } from '../piezas/taller.js';
import { ABAJO, ANCHO, ARRIBA, BOWL, ESCALERAS, FONDO, largoDe, LETRERO, LUGARES, PIE, QUARTERS, RADIO, RAMPA, TUBO, X, Z } from './trazado.js';
import { M } from './materiales.js';

const TRAMOS = 14, CADA = Math.PI / 40;
/* Triángulos sueltos, con la normal hacia donde mira la cara. Si cada punto trae la suya (en las posiciones 3 a 5), la superficie se ve lisa */
function malla(caras) {
  const pos = [], uv = [], nor = [];
  for (const [a, b, c, d] of caras) for (const p of d ? [a, b, c, a, c, d] : [a, b, c]) { pos.push(p[0], p[1], p[2]); if (p.length > 3) nor.push(p[3], p[4], p[5]); uv.push(p[0] / 4, (p[1] + p[2]) / 4); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (nor.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}
// Un pie de curva hecho de rectas y esquinas: [{ x, z, nx, nz }], donde n apunta hacia arriba de la rampa. En coordenadas del dibujo
export function esquina(cx, cz, r, desde, hasta) {
  const n = Math.max(2, Math.round(Math.abs(hasta - desde) / CADA));
  return Array.from({ length: n + 1 }, (_, i) => { const a = desde + (hasta - desde) * i / n, nx = Math.cos(a), nz = Math.sin(a); return { x: cx + nx * r, z: cz + nz * r, nx, nz }; });
}
/* pie: los puntos · alto y base · fuera(p): dónde termina la tarima en esa dirección, o null si no lleva · cerrada: vuelve al principio */
function curva(g, pie, { alto, base = 0, fuera = null, cerrada = false, neon }) {
  const poner = ponerEn(g), fin = Math.acos(1 - alto / RADIO), lista = cerrada ? [...pie, pie[0]] : pie, lamina = [], cemento = [];
  const en = (p, a) => [X(p.x + p.nx * RADIO * Math.sin(a)), base + RADIO * (1 - Math.cos(a)), Z(p.z + p.nz * RADIO * Math.sin(a))];
  const liso = (p, a) => [...en(p, a), -p.nx * Math.sin(a), Math.cos(a), -p.nz * Math.sin(a)];
  const lejos = p => { const [x, z] = fuera(p); return [X(x), base + alto, Z(z)]; }, abajo = ([x, , z]) => [x, base, z];
  // De izquierda a derecha mirando la rampa de frente: si el recorrido va al revés, se da vuelta la cara
  const [a0, b0] = [lista[0], lista[1]], cruza = (b0.x - a0.x || 0) * a0.nz - (b0.z - a0.z || 0) * a0.nx, sentido = cruza < 0 ? 1 : -1;
  const cara = (l, a, b, c, d) => l.push(sentido > 0 ? [a, b, c, d] : [d, c, b, a]);
  for (let i = 0; i < lista.length - 1; i++) {
    const p = lista[i], q = lista[i + 1];
    for (let k = 0; k < TRAMOS; k++) cara(lamina, liso(p, fin * k / TRAMOS), liso(q, fin * k / TRAMOS), liso(q, fin * (k + 1) / TRAMOS), liso(p, fin * (k + 1) / TRAMOS));
    if (fuera) {
      cara(cemento, en(p, fin), en(q, fin), lejos(q), lejos(p));
      cara(cemento, lejos(p), lejos(q), abajo(lejos(q)), abajo(lejos(p)));
    }
    poner.barra(en(p, fin), en(q, fin), 0.038, M.coping, { sombra: true }, 10);
    const hilo = r => { const [x, y, z] = en(r, fin * 0.93); return [x - r.nx * 0.02, y, z - r.nz * 0.02]; };
    if (neon) poner.barra(hilo(p), hilo(q), 0.012, neon, { recibe: false }, 6);
  }
  poner(malla(lamina), M.lamina, 0, 0, 0, { sombra: true });
  if (cemento.length) poner(malla(cemento), M.cemento, 0, 0, 0, { sombra: true });
  // Costados de las puntas
  if (fuera && !cerrada) for (const p of [lista[0], lista[lista.length - 1]]) {
    const perfil = [];
    for (let k = 0; k < TRAMOS; k++) { const a = en(p, fin * k / TRAMOS), b = en(p, fin * (k + 1) / TRAMOS); perfil.push([a, b, abajo(b), abajo(a)]); }
    perfil.push([en(p, fin), lejos(p), abajo(lejos(p)), abajo(en(p, fin))]);
    poner(malla([...perfil, ...perfil.map(f => [...f].reverse())]), M.cemento);
  }
}
const recto = (x0, z0, x1, z1, nx, nz) => [{ x: x0, z: z0, nx, nz }, { x: x1, z: z1, nx, nz }];
// Hasta el muro (o el borde de atrás), en la dirección en que sube la rampa
const hastaElMuro = ({ x, z, nx, nz }, [x0, x1, z0, z1]) => {
  const t = Math.min(nx < -1e-6 ? (x0 - x) / nx : nx > 1e-6 ? (x1 - x) / nx : 1e9, nz < -1e-6 ? (z0 - z) / nz : nz > 1e-6 ? (z1 - z) / nz : 1e9);
  return [x + nx * t, z + nz * t];
};

function mediaTuberia(g) {
  const { esquina: r, atras, abajo, hondo, termina, terminaAbajo, alto } = TUBO, cx = PIE + r, H = Math.PI / 2, caja = [0, 99, 0, hondo];
  const pie = [{ x: termina, z: atras, nx: 0, nz: -1 }, ...esquina(cx, atras + r, r, -H, -2 * H), ...esquina(cx, abajo - r, r, -2 * H, -3 * H), { x: terminaAbajo, z: abajo, nx: 0, nz: 1 }];
  pie.forEach(p => { if (Math.abs(p.nx) < 1e-9) p.nx = 0; if (Math.abs(p.nz) < 1e-9) p.nz = 0; });
  curva(g, pie, { alto, fuera: p => hastaElMuro(p, caja), neon: M.magenta });
}
function rectos(g) {
  const caja = [0, ANCHO, 0, FONDO], fuera = p => hastaElMuro(p, caja);
  const arriba = QUARTERS.find(q => q.base);
  curva(g, recto(ARRIBA.x0, PIE, ANCHO, PIE, 0, -1), { alto: arriba.alto, base: DECK_H, fuera, neon: M.oro });
  curva(g, recto(ABAJO.x0, FONDO - PIE, ABAJO.x1, FONDO - PIE, 0, 1), { alto: ABAJO.alto, fuera, neon: M.violeta });
}
// Sobre un rectángulo redondeado, en el sentido del reloj visto desde arriba
function contorno(x, z, ancho, largo, r) {
  const H = Math.PI / 2, a = ancho / 2 - r, b = largo / 2 - r;
  return [...esquina(x + a, z - b, r, -H, 0), ...esquina(x + a, z + b, r, 0, H), ...esquina(x - a, z + b, r, H, 2 * H), ...esquina(x - a, z - b, r, 2 * H, 3 * H)];
}
function bowl(g) {
  const { x, z, ancho, largo, esquina: r, hondo } = BOWL, entra = largoDe(hondo), poner = ponerEn(g);
  const pie = contorno(x, z, ancho - entra * 2, largo - entra * 2, r - entra);
  curva(g, pie, { alto: hondo, base: -hondo, cerrada: true, neon: M.cian });
  const fondo = new THREE.Shape(pie.map(p => new THREE.Vector2(X(p.x + p.nx * 0.12), -Z(p.z + p.nz * 0.12)))); // pasa un poco por debajo de la curva, para que no se vea la unión
  poner(new THREE.ShapeGeometry(fondo), M.lamina, 0, -hondo - 0.001, 0, { rx: -Math.PI / 2 });
}
function suelo(g) {
  const poner = ponerEn(g), forma = new THREE.Shape(), a = ANCHO / 2, f = FONDO / 2;
  forma.moveTo(-a, -f); forma.lineTo(a, -f); forma.lineTo(a, f); forma.lineTo(-a, f); forma.closePath();
  const { x, z, ancho, largo, esquina: r } = BOWL;
  forma.holes.push(new THREE.Path(contorno(x, z, ancho, largo, r).map(p => new THREE.Vector2(X(p.x), -Z(p.z)))));
  poner(new THREE.ShapeGeometry(forma), M.piso, 0, 0, 0, { rx: -Math.PI / 2 });
}
// Una franja pintada en el piso que sigue un contorno: líneas de luz, y el derrame de los neones
function franja(g, pie, ancho, mat) {
  const lista = [...pie, pie[0]], en = (p, d) => [X(p.x + p.nx * d), 0.008, Z(p.z + p.nz * d)], caras = [];
  for (let i = 0; i < lista.length - 1; i++) { const [p, q] = [lista[i], lista[i + 1]]; caras.push([en(p, ancho / 2), en(p, -ancho / 2), en(q, -ancho / 2), en(q, ancho / 2)]); }
  ponerEn(g)(malla(caras), mat, 0, 0, 0, { recibe: false });
}
function pintura(g) {
  const poner = ponerEn(g), derrame = (zona, ancho, largo, x, z, y = 0.014) => { poner(new THREE.PlaneGeometry(ancho, largo), M.derrames[zona], X(x), y, Z(z), { rx: -Math.PI / 2, recibe: false }).renderOrder = 1; };
  franja(g, contorno(BOWL.x, BOWL.z, 12.6, 15.5, 6), 0.09, M.cian);
  franja(g, contorno(21.6, 22.5, 11, 8.6, 1), 0.09, M.magenta);
  poner(new THREE.PlaneGeometry(8.4, 8.4), M.puerto, X(42.5), 0.006, Z(31), { rx: -Math.PI / 2 });
  derrame('bowl', 14, 17, BOWL.x, BOWL.z); derrame('bowl', 7, 9, BOWL.x, BOWL.z, 0.012 - BOWL.hondo); derrame('tubo', 9, 13, 21.6, 23); derrame('tubo', 12, 9, 8, 10); derrame('frente', 12, 6, 47, 33); derrame('frente', 12, 6, 24, 33.5); derrame('bar', 5, 14, 2.8, 30);
}
function rampaEnEsquina(g) {
  const poner = ponerEn(g), y = DECK_H, { x0, x1, z0, z1, z2 } = RAMPA, p = (x, alto, z) => [X(x), alto, Z(z)];
  // Dos caras que se juntan en un filo, del borde de la plataforma a la esquina de abajo
  poner(malla([
    [p(x0, 0, z0), p(x0, 0, z1), p(x1, y, z1), p(x1, y, z0)], [p(x0, 0, z1), p(x0, 0, z2), p(x1, y, z1)], [p(x0, 0, z2), p(x1, 0, z2), p(x1, y, z1)]
  ]), M.rampa, 0, 0, 0, { sombra: true });
  poner(malla([[p(x0, 0, z0), p(x1, y, z0), p(x1, 0, z0)], [p(x1, 0, z0), p(x1, y, z0), p(x0, 0, z0)], [p(x1, 0, z2), p(x1, 0, z1), p(x1, y, z1)], [p(x1, y, z1), p(x1, 0, z1), p(x1, 0, z2)]]), M.cemento);
  poner.barra(p(x0, 0.012, z2), p(x1, y + 0.012, z1), 0.02, M.coping, {}, 8);
  poner.barra(p(x1, y, z0), p(x1, y, z1), 0.02, M.coping, {}, 8);
}
function plataforma(g) {
  const { x0, x1, z1 } = ARRIBA;
  ponerEn(g).caja(x1 - x0, DECK_H, z1, M.piso2, X((x0 + x1) / 2), DECK_H / 2, Z(z1 / 2), { sombra: true });
}
function muros(g) {
  const poner = ponerEn(g), E = 0.3, muro = (x0, x1, z0, z1, alto) => poner.caja(x1 - x0, alto, z1 - z0, M.muro, X((x0 + x1) / 2), alto / 2, Z((z0 + z1) / 2), { sombra: true });
  muro(-E, ANCHO + E, -E, 0, 4.2); muro(-E, 0, 0, FONDO, 3.2); muro(ANCHO, ANCHO + E, 0, FONDO, 3.2); muro(-E, ANCHO + E, FONDO, FONDO + E, 2.6);
  // El hueco entre los quarters de atrás: un muro macizo, con el letrero encima
  const { x0, x1 } = LETRERO, ancho = x1 - x0;
  poner.caja(ancho, 3.1, PIE, M.muro, X((x0 + x1) / 2), 1.55, Z(PIE / 2), { sombra: true });
  poner.caja(ancho - 0.3, 2.5, 0.16, M.negro, X((x0 + x1) / 2), 4.75, Z(PIE - 0.3), { sombra: true });
  poner(new THREE.PlaneGeometry(ancho - 0.6, 2.2), M.letrero, X((x0 + x1) / 2), 4.75, Z(PIE - 0.21), { recibe: false });
  [x0 + 1, x1 - 1].forEach(x => poner.barra([X(x), 3.1, Z(PIE - 0.4)], [X(x), 4, Z(PIE - 0.4)], 0.05, M.acero, {}, 8));
}
function banca(g) {
  const poner = ponerEn(g);
  poner.caja(2.1, 0.08, 0.46, M.cemento, 0, 0.42, 0, { sombra: true });
  [-0.8, 0.8].forEach(x => poner.caja(0.14, 0.38, 0.4, M.acero, x, 0.19, 0, { sombra: true }));
}
export function armarFormas(g) {
  suelo(g); mediaTuberia(g); rectos(g); bowl(g); pintura(g); rampaEnEsquina(g); plataforma(g); muros(g);
  const { ARMAR, escalera } = crearSpots({ cuerpo: M.cajon, canto: M.coping, refuerzo: M.acero, barra: M.coping, pilar: M.acero, pie: M.acero, escalon: M.escalon, nariz: M.acero, hilo: M.cian });
  Object.entries(ARMAR).forEach(([id, armar]) => { const { x, z, mira } = LUGARES[id]; armar(rincon(g, x, z, mira)); });
  ESCALERAS.forEach(e => escalera(rincon(g, X((e.x0 + e.x1) / 2), LUGARES.down_ledge.z), e.x1 - e.x0 - 0.4, e.tipo === 'kink'));
  const d = LUGARES.descanso;
  banca(rincon(g, d.x, d.z, d.mira));
}
