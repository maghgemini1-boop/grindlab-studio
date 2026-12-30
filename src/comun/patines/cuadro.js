/* El cuadro: dónde van los dos patines y cuánto gira el cuerpo en el momento p. Función pura: el mismo pedido da siempre lo mismo.
   Todo se piensa con el obstáculo a la izquierda (x + hacia él, 0 en el borde) y recién al final se pasa al parque; con el obstáculo a la
   derecha es el mismo truco en espejo, y el pie izquierdo pasa a ser el derecho.
   Giros en grados, + hacia el obstáculo. En cada patín: giro + abre la punta hacia afuera, punta + la levanta, ladea + carga el canto de afuera.
   Un truco, como lo arma estudio/ficha.js:
     { clase, spots, giro, entra, sale, sube, giroAire, recoge, tijera, pies: [izquierdo, derecho], ...lo del cuerpo, toques } */
import * as THREE from 'three';
import { toque } from '../estudio/toques.js';
import { carrilDe } from '../parque/avance.js';
import { getActiveCopingX, getActiveGroundY, getObstacleCopingY, infoDe } from '../parque/medidas.js';
import { columnaEn, lerpN, loma, parabola, parejo, smoothstep as S } from '../util/matematica.js';
import { modelo } from './modelo.js';
import { avanceDe, faseEn, tiemposDe } from './tiempos.js';

export { momentosDe } from './tiempos.js';
export const RAD = Math.PI / 180;
const crearPie = () => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion(), pisa: 1 });
export const crearCuadro = () => ({
  p: 0, truco: null, lado: 1, spot: 'rail', tiempos: null, fase: 'rodar', u: 0,
  avance: 0, piso: 0,          // z por donde va, y altura del piso ahí
  giro: 0,                     // del cuerpo respecto del avance, en grados y con todas sus vueltas
  raiz: 0,                     // a cuántos metros del borde va el camino (- = afuera)
  pies: [crearPie(), crearPie()], // en el parque: el izquierdo y el derecho de la persona
  contacto: { chispas: false, pos: new THREE.Vector3() }
});
export const cuadro = crearCuadro();

/* --- Rodando --- */
const SEPARA = 0.105;
/* Un paso: [parte del paso, hacia afuera, adelante, abre la punta, sube, punta]. Empuja hacia el lado y atrás, se levanta y vuelve por abajo */
const PASO = [[0, 0, 0, 0, 0, 0], [0.18, 0.02, -0.02, 14, 0, 0], [0.48, 0.17, -0.24, 30, 0, -3], [0.58, 0.18, -0.32, 28, 0.03, -20], [0.74, 0.10, -0.24, 14, 0.085, -14], [0.90, 0.01, 0, 2, 0.045, 0], [1, 0, 0, 0, 0, 0]];
const crearLugar = () => ({ x: 0, y: 0, z: 0, giro: 0, punta: 0, ladea: 0, pend: 0, pisa: 1 });
const LADO = [1, -1]; // hacia qué lado del cuerpo va cada pie: el izquierdo, a la izquierda
/* Dónde va un pie rodando, visto desde el cuerpo: x a su izquierda, z hacia donde mira. y: sobre el piso */
function rodando(p, i, t, out) {
  const s = LADO[i], toca = t.baja || t.cae;
  out.x = s * SEPARA;
  out.z = s * columnaEn([[0, 0.05], [t.salto - 0.08, 0.05], [t.salto, 0.02], [toca, 0.10], [toca + 0.03, 0.12], [Math.min(0.99, toca + 0.11), 0.05], [1, 0.05]], 1, p);
  out.giro = 0; out.punta = t.clase === 'derrape' ? 0 : -26 * S(t.salto - 0.022, t.salto, p) * (p <= t.salto ? 1 : 0); out.ladea = 0; out.y = 0; out.pisa = 1;
  t.empuja.forEach(([a, b], n) => {
    if (p <= a || p >= b || (n + 1) % 2 !== i) return;
    const u = (p - a) / (b - a);
    out.x += s * columnaEn(PASO, 1, u); out.z += columnaEn(PASO, 2, u); out.giro += columnaEn(PASO, 3, u); out.y += columnaEn(PASO, 4, u); out.punta += columnaEn(PASO, 5, u);
    out.pisa = 1 - S(0.5, 0.6, u) * (1 - S(0.9, 1, u));
  });
  return out;
}
const alto = (z, spot) => getActiveGroundY(z, spot), CERCA = 0.10;
const pendiente = (altura, z) => Math.atan2(altura(z - CERCA) - altura(z + CERCA), CERCA * 2);

/* --- Cuánto gira el cuerpo --- */
// La vuelta parte de frente. Si cae de espaldas, da media vuelta rodando, y le toma el final de esta y el comienzo de la siguiente
const SE_DA_VUELTA = [0.94, 1.10];
const deVuelta = p => 1 - S(...SE_DA_VUELTA, p);
export const giroDeApoyo = t => t.giro + 360 * t.entra;
const deFrente = giro => 360 * Math.round(giro / 360 - Math.sign(giro) * 1e-6);
function giroEn(p, t, { salto, cae, sale, baja, clase }) {
  const arriba = clase !== 'piso', final = arriba ? t.sale : t.giroAire, sobra = final % 360, Y = arriba ? giroDeApoyo(t) : 0;
  if (p < salto) return sobra * deVuelta(p + 1);
  if (!arriba) return p < cae ? final * parejo((p - salto) / (cae - salto), 0, 0.96, 0.28) : sobra * deVuelta(p);
  if (p < cae) return Y * parejo((p - salto) / (cae - salto), 0, 0.94, 0.28);
  if (p < sale) return Y;
  const N = deFrente(Y) + final;
  return p < baja ? lerpN(Y, N, parejo((p - sale) / (baja - sale), 0.02, 0.94, 0.28)) : sobra * deVuelta(p);
}

/* --- Apoyado: el patín baja hasta que algo toca --- */
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _pend = new THREE.Quaternion(), EJE_X = new THREE.Vector3(1, 0, 0);
const orientar = (q, giro, punta, ladea, m = 1) => q.setFromEuler(_e.set(-punta * RAD, m * giro * RAD, m * ladea * RAD));
const TUBO = 0.016;
/* A qué altura del borde queda el tobillo. En el piso cuenta todo el patín; en el cajón cuenta todo lo que esté del borde hacia adentro; en la baranda, solo lo que le pasa
   por encima. Devuelve [altura, qué parte toca] */
// `x` es dónde va el tobillo, y _q ya trae hacia dónde apunta el patín
function posar(x, donde) {
  let h = -Infinity, toca = '';
  for (const [a, b, c, que] of modelo.puntos) {
    _v.set(a, b, c).applyQuaternion(_q);
    const lejos = x + _v.x;
    if ((donde === 'piso' || (donde === 'baranda' ? Math.abs(lejos) <= TUBO : lejos >= -0.004)) && -_v.y > h) { h = -_v.y; toca = que; }
  }
  return h > -Infinity ? [h, toca] : [modelo.suelo, '']; // no quedó nada sobre el borde
}
const posados = new WeakMap();
export function apoyoDe(truco, spot) {
  const cual = truco.clase === 'derrape' ? 'piso' : infoDe(spot).isRail ? 'baranda' : 'cajon', Y = truco.giro;
  let van = posados.get(truco);
  if (!van) posados.set(truco, van = {});
  return van[cual] || (van[cual] = truco.pies.map((q, i) => {
    const s = LADO[i], giro = Y + s * q.giro, ladea = -s * q.ladea;
    orientar(_q, giro, q.punta, ladea);
    const { x: mx, z: mz } = _v.set(0, 0, modelo.medio).applyQuaternion(_q), x = q.x - mx, z = q.z - mz; // lo que se pone sobre el borde es el centro del patín
    const [h, toca] = q.apoya ? posar(x, cual) : [modelo.suelo, ''];
    return { x, z, giro, punta: q.punta, ladea, h: h + q.y, toca };
  }));
}

/* --- El cuadro --- */
const _A = crearLugar(), _B = crearLugar(), _r = crearLugar();
// De lo que ve el cuerpo a metros desde el borde y alturas del parque
function rodandoEn(p, i, c, giro, raiz, out) {
  const { spot, tiempos } = c, z0 = avanceDe(p, c.truco, spot), s = Math.sin(giro * RAD), k = Math.cos(giro * RAD), altura = z => alto(z, spot);
  rodando(p, i, tiempos, _r);
  out.x = raiz + _r.x * k + _r.z * s; out.z = z0 + _r.z * k - _r.x * s;
  out.pend = pendiente(altura, out.z);
  // Al golpear para saltar se levanta el talón: la punta queda en el piso
  out.y = altura(out.z) + modelo.suelo + _r.y + 0.10 * Math.sin(Math.max(0, -_r.punta) * RAD) * _r.pisa;
  out.giro = giro + LADO[i] * _r.giro; out.punta = _r.punta; out.ladea = 0; out.pisa = _r.pisa;
  return out;
}
function apoyadoEn(p, i, c, out) {
  const { x, z, giro, punta, ladea, h } = apoyoDe(c.truco, c.spot)[i], zc = avanceDe(p, c.truco, c.spot) + z, altura = q => getObstacleCopingY(c.spot, q), pend = pendiente(altura, zc);
  out.x = x; out.z = zc + h * Math.sin(pend); out.y = altura(zc) + h * Math.cos(pend);
  out.pend = pend; out.punta = punta; out.ladea = ladea; out.pisa = 1;
  out.giro = giro + 360 * c.truco.entra;
  return out;
}
const envuelve = g => g - 360 * Math.round(g / 360);
/* En el aire: del lugar A al B, vistos desde el cuerpo que gira. Así una vuelta entera no hace pasar los pies por el centro */
function volando(c, A, desde, B, hasta, u, giro, raiz, alza, recoge, tijera, i, out) {
  const { spot } = c, k = S(0.10, 0.92, u), s = LADO[i];
  const local = (L, p, g, r) => { const dx = L.x - r, dz = L.z - avanceDe(p, c.truco, spot), a = Math.sin(g * RAD), b = Math.cos(g * RAD); return [dx * b - dz * a, dz * b + dx * a, envuelve(L.giro - g)]; };
  const [ax, az, ag] = local(A, desde[0], desde[1], desde[2]), [bx, bz, bg] = local(B, hasta[0], hasta[1], hasta[2]), x = lerpN(ax, bx, k), z = lerpN(az, bz, k) + s * tijera * loma(u), a = Math.sin(giro * RAD), b = Math.cos(giro * RAD);
  out.x = raiz + x * b + z * a; out.z = avanceDe(c.p, c.truco, spot) + z * b - x * a;
  out.y = lerpN(A.y, B.y, u) + alza * parabola(u) + recoge * loma(u);
  out.giro = giro + lerpN(ag, bg, k); out.punta = lerpN(A.punta, B.punta, k) - (c.tiempos.clase === 'derrape' ? 0 : 16) * loma(u / 0.55); out.ladea = lerpN(A.ladea, B.ladea, k); out.pend = lerpN(A.pend, B.pend, k); out.pisa = 0;
  return out;
}
// Mientras cruza los patines no los levanta: con la inclinación de cada momento, bajan hasta tocar el piso. El que va en el aire sube de a poco
function alPiso(c, i, L) {
  const { apoya, y } = c.truco.pies[i], k = c.fase === 'vuelo' ? S(0.10, 0.92, c.u) : 1 - S(0.10, 0.92, c.u);
  orientar(_q, L.giro, L.punta, L.ladea);
  L.y = alto(L.z, c.spot) + posar(0, 'piso')[0] + y * k + (apoya ? 0.02 * loma(c.u) * (i ? 1 : 0.4) : 0);
  L.pisa = apoya ? 1 : 1 - k;
}
const SUBE = 0.52, BAJA = 0.325; // metros que se sube con gravedad real en lo que dura cada vuelo
const _pies = [crearLugar(), crearLugar()];
export function calcularCuadro(p, truco, como, out = cuadro) {
  const c = out, t = c.tiempos = tiemposDe(truco, como.spot), { lado, spot } = como, arriba = t.clase !== 'piso', salta = t.clase !== 'derrape';
  Object.assign(c, { p, truco, lado, spot, fase: faseEn(p, t), avance: avanceDe(p, truco, spot) });
  c.piso = alto(c.avance, spot);
  c.giro = giroEn(p, truco, t);
  const afuera = t.clase === 'obstaculo' ? -0.72 : 0;
  c.u = c.fase === 'vuelo' ? (p - t.salto) / (t.cae - t.salto) : c.fase === 'apoyo' ? (p - t.cae) / (t.sale - t.cae) : c.fase === 'salir' ? (p - t.sale) / (t.baja - t.sale) : 0;
  c.raiz = c.fase === 'vuelo' && arriba ? afuera * (1 - parejo(c.u, 0, 1, 0.12)) : c.fase === 'apoyo' ? 0 : c.fase === 'salir' ? afuera * parejo(c.u, 0.02, 1, 0.2) : afuera;
  const borde = getActiveCopingX(spot, lado), centro = arriba && salta ? borde : carrilDe(spot, lado);
  c.contacto.chispas = false;
  for (let i = 0; i < 2; i++) {
    const L = _pies[i];
    if (c.fase === 'rodar') rodandoEn(p, i, c, c.giro, c.raiz, L);
    else if (c.fase === 'apoyo') apoyadoEn(p, i, c, L);
    else if (c.fase === 'vuelo') {
      rodandoEn(t.salto - 1e-6, i, c, giroEn(t.salto - 1e-6, truco, t), afuera, _A);
      if (arriba) apoyadoEn(t.cae, i, c, _B); else rodandoEn(t.cae, i, c, truco.giroAire, 0, _B);
      volando(c, _A, [t.salto, giroEn(t.salto - 1e-6, truco, t), afuera], _B, [t.cae, arriba ? giroDeApoyo(truco) : truco.giroAire, 0], c.u, c.giro, c.raiz, salta ? SUBE * truco.sube : 0, arriba ? 0 : truco.recoge, arriba ? 0 : truco.tijera, i, L);
    } else {
      const Y = giroDeApoyo(truco), N = deFrente(Y) + truco.sale;
      apoyadoEn(t.sale - 1e-6, i, c, _A); rodandoEn(t.baja, i, c, N, afuera, _B);
      volando(c, _A, [t.sale, Y, 0], _B, [t.baja, N, afuera], c.u, c.giro, c.raiz, salta ? BAJA : 0, 0, 0, i, L);
    }
    if (!salta && (c.fase === 'vuelo' || c.fase === 'salir')) alPiso(c, i, L);
    if (truco.toques) aMano(p, truco, i, c.giro, L);
    const pie = c.pies[lado === 1 ? i : 1 - i];
    pie.pos.set(centro + lado * L.x, L.y, L.z);
    orientar(pie.quat, L.giro, L.punta, L.ladea, lado).premultiply(_pend.setFromAxisAngle(EJE_X, L.pend));
    pie.pisa = L.pisa;
    if (c.fase === 'apoyo' && modelo.chispa.includes(apoyoDe(truco, spot)[i].toca)) { c.contacto.chispas = true; c.contacto.pos.set(borde, getObstacleCopingY(spot, L.z), L.z); }
  }
  return c;
}
// Lo corregido en Estudio, visto desde el cuerpo: hacia los lados, adelante y arriba
const A_MANO = [['iX', 'iZ', 'iY', 'iGiro', 'iPunta', 'iLadea'], ['dX', 'dZ', 'dY', 'dGiro', 'dPunta', 'dLadea']];
function aMano(p, truco, i, giro, L) {
  const [x, z, y, g, punta, ladea] = A_MANO[i].map(k => toque(truco, k, p)), s = LADO[i], a = Math.sin(giro * RAD), b = Math.cos(giro * RAD);
  L.x += s * x * b + z * a; L.z += z * b - s * x * a; L.y += y;
  L.giro += s * g; L.punta += punta; L.ladea -= s * ladea;
}
