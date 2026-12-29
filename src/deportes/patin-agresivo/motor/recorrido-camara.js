/* La cámara durante el recorrido. Va con el patinador, gira de a poco cuando él dobla y se corre antes de que algo lo
   tape: el camino completo se planea al partir, mirando el plano del parque (comun/parque/mapa.js).
   Todo se suma a lo que ya tiene la cámara, así que si alguien la mueve con el dedo, su cambio se queda. */
import * as THREE from 'three';
import { loQueSobresale, pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { adondeApunta, apuntarA, cam, cercania, encuadre, juntarDesplazamiento, moverToma, sceneFocus } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { camera } from '../../../comun/parque/escena.js';
import { suelo } from '../../../comun/parque/medidas.js';
import { rumboSeguido } from '../../../comun/parque/aire.js';
import { leerRuta } from '../../../comun/parque/rutas.js';
import { orilla, redondear } from '../../../comun/util/curvas.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { alMundo, cadera, paseo } from './recorrido.js';

const { lerp, clamp } = THREE.MathUtils, TAU = Math.PI * 2;
const NODO = 0.25, LADOS = 36, FINO = 0.05; // segundos entre un punto del plan y otro, ángulos que se prueban, y detalle del camino final
/* Tomas de seguimiento: [ángulo desde el frente, inclinación, distancia, altura]. 0 = de frente, PI = de atrás */
const TOMAS = [[2.55, 1.42, 4.6, 0.22], [1.15, 1.50, 4.5, 0.18], [0.45, 1.52, 4.6, 0.26], [2.0, 1.36, 5.2, 0.30]];
const corta = a => THREE.MathUtils.euclideanModulo(a + Math.PI, TAU) - Math.PI;

let plan = null; // { rumbo, corre, desde, hasta, medio, modo, antes, cabe }
let vista = '';  // la toma que estaba elegida: si cambia en el camino, manda la nueva
const elegida = () => `${state.camPreset}|${state.camFixed}`;

/* modo: 'cine' = cambia de toma en el camino; 'sigue' = conserva la elegida; 'tripode' = estaba quieta: lo acompaña y
   vuelve a pararse en el spot nuevo (más abajo); 'nada' = Rostro va pegada a la cabeza por su cuenta.
   llegada: { theta, phi, radius, yOffset } con que debe terminar (en 'sigue', la misma toma vista desde el lado nuevo).
   de: el segundo desde el que vale, si se planea con el recorrido andando. */
export function planearCamara(modo, llegada, de = 0) {
  const { ruta, lugar, sale, llega } = paseo, T = ruta.dura, m = Math.ceil(T / FINO) + 1, r = {};
  const crudo = Float64Array.from({ length: m }, (_, i) => rumboSeguido(ruta, Math.min(T, i * FINO), leerRuta(ruta, Math.min(T, i * FINO), r).h) - lugar.mira), alReves = ruta.aire ? Math.PI : 0; // tras el quarter vuelve por donde vino
  // Gira con él, pero más lento: se adelanta a la curva y no copia cada quiebre. En las puntas parte y termina quieta.
  const lento = redondear(crudo, 11), rumbo = crudo.map((h, i) => (i < m / 2 ? h + (lento[i] - h) * smoothstep(0, 24, i) : h + (lento[i] - h) * smoothstep(0, 24, m - 1 - i))), desde = { theta: cam.theta, phi: cam.phi, radius: cam.radius, yOffset: cam.yOffset };
  const rel = corta(desde.theta - rumbo[Math.min(m - 1, Math.round(de / FINO))]);
  // El último ángulo se cuenta desde el rumbo con que llega, que puede llevar vueltas enteras. El dron sirve por cualquier lado: no lo cruza
  // A la esquina y al bowl se llega atravesado: la toma se cuenta desde el spot, no desde el rumbo con que llega o con que salió
  const alFin = rumbo[m - 1] - alReves, delSpot = de ? rel : rel + corta(rumbo[0] - paseo.gira) - paseo.giroToma; // giroToma: lo que la cámara dio de vuelta en el bowl
  let hasta = llegada || { theta: alFin - corta(alFin) + (sale.lado === llega.lado || state.camPreset === 'dron' ? delSpot : -delSpot), phi: desde.phi, radius: desde.radius, yOffset: desde.yOffset };
  let medio = null;
  if (modo !== 'sigue') {
    // Una toma de seguimiento del lado en que ya está; en pantallas angostas, casi de frente o de atrás
    const angosta = camera.aspect < 0.9, opciones = TOMAS.filter(([a]) => !angosta || a < 0.6 || a > 1.9), parte = Math.floor(Math.random() * opciones.length);
    const tomas = [1, -1].flatMap(s => opciones.map((_, i) => { const [a, phi, radius, yOffset] = opciones[(parte + i) % opciones.length]; return { rel: a * s * (Math.sign(rel) || 1), phi, radius, yOffset }; }));
    medio = modo === 'tripode' ? despejada(tomas, rumbo[m - 1]) : tomas[0];
  }
  if (modo === 'tripode') hasta = { ...medio, theta: rumbo[m - 1] + medio.rel };
  const relFin = corta(hasta.theta - rumbo[m - 1]);
  const fijo = modo === 'nada' || state.camPreset === 'top' || state.camPreset === 'feet';
  const cabe = modo === 'tripode' || fijo ? 1 : cabeAlLlegar(rumbo[m - 1] + relFin, hasta);
  plan = { modo, rumbo, desde, hasta, medio, T, de, cabe, antes: null, corre: null, alza: null, entra: 0, pasos: null };
  const recto = Float64Array.from({ length: m }, (_, i) => rel + vueltaMasCorta(rel, relFin) * smoothstep(0.15, 0.85, parteDe(i * FINO)));
  plan.corre = recto;
  if (!fijo) plan.pasos = buscarAngulos(rel, relFin, hasta);
  plan.antes = punto(de);
  vista = elegida();
}
/* Con el trípode se llega en esa misma toma: si ahí quedara contra un muro tendría que pegarse al patinador, y se vería solo el
   torso. Se queda con la primera de la lista que esté libre. */
function despejada(tomas, rumboFin) {
  const { ruta, mapa, lugar } = paseo, fin = leerRuta(ruta, ruta.dura, {});
  const tapas = tomas.map(t => estorbo(mapa, fin, rumboFin + lugar.mira + t.rel, t));
  return tomas[tapas.indexOf(Math.min(...tapas))];
}
/* Si en la toma final hay un muro atrás, la cámara va a quedar más cerca. Se acerca desde antes: de golpe se notaría, y
   entremedio podría cruzarse un poste. Devuelve qué parte de la distancia cabe (1 = toda). */
const SE_ACERCA = 1.6; // segundos antes de llegar
function cabeAlLlegar(theta, toma) {
  alMundo(leerRuta(paseo.ruta, paseo.ruta.dura, _fin), _punto).y += 0.95 + toma.yOffset;
  return clamp(medirAire(_punto, { ...toma, theta }).cabe / (toma.radius * encuadre.lejos), 0.4, 1);
}
const _fin = {};
const cercaEn = t => lerp(1, plan.cabe, smoothstep(plan.T - SE_ACERCA, plan.T - 0.2, t));
const parteDe = t => clamp((t - plan.de) / (plan.T - plan.de), 0, 1); // qué parte del plan va en el segundo t
const vueltaMasCorta = (a, b) => corta(b - a);

// Reparte el cálculo: unos milisegundos por cuadro mientras parte. Los primeros instantes no cambian, así que empalma.
// Devuelve true si todavía estaba en eso.
export function seguirPlaneando(ms) {
  if (!plan || !plan.pasos) return false;
  const fin = performance.now() + ms;
  while (performance.now() < fin) {
    const r = plan.pasos.next();
    if (!r.done) continue;
    // Si el equipo es lento, el camino bueno llega con el recorrido andando: se pasa a él de a poco
    plan.pasos = null;
    plan.bueno = r.value;
    plan.entra = paseo.t;
    break;
  }
  return true;
}
const CAMBIA = 4, TRANQUILA = 0.8; // pasos de ángulo entre un punto y otro, y radianes por segundo
const ESPERA = 0.3; // desde aquí puede empezar a correrse
const ALZAS = [0, 0.14, 0.28, 0.42, 0.56, 0.7]; // cuánto más arriba se pone si de ningún lado se ve bien

/* Elige el ángulo de cada momento: que nada tape, cerca de la toma pedida y sin giros bruscos. Es el camino más barato
   por una tabla de momentos y ángulos (programación dinámica). */
function* buscarAngulos(rel, relFin, hasta) {
  const { ruta, mapa, lugar } = paseo, { T, de: desde, rumbo, medio } = plan, dura = T - desde, n = Math.max(8, Math.round(dura / NODO)), paso = TAU / LADOS, r = {};
  const rumboEn = t => { const f = Math.min(rumbo.length - 1, t / FINO), i = Math.floor(f); return rumbo[i] + ((rumbo[i + 1] ?? rumbo[i]) - rumbo[i]) * (f - i); };
  const quiere = u => {
    if (!medio) return rel + corta(relFin - rel) * smoothstep(0.25, 0.8, u);
    const a = rel + corta(medio.rel - rel) * smoothstep(0.02, 0.32, u);
    return a + corta(relFin - a) * smoothstep(0.62, 0.97, u);
  };
  const previo = [];
  let costo = new Float64Array(LADOS).fill(1e9);
  costo[0] = 0; // el ángulo j del nodo k es quiere(k) + j pasos, dando la vuelta: el 0 es justo el pedido
  for (let k = 1; k <= n; k++) {
    const t = desde + dura * k / n, toma = tomaCerca(t), pedido = quiere(k / n), antes = quiere((k - 1) / n), giro = corta(rumboEn(t) - rumboEn(t - dura / n));
    leerRuta(ruta, t, r);
    const nuevo = new Float64Array(LADOS).fill(1e9), de = new Int8Array(LADOS);
    for (let j = 0; j < LADOS; j++) {
      if ((k >= n - 1 || t - desde < ESPERA) && j) continue;
      const lejos = corta(j * paso), tapa = estorbo(mapa, r, rumboEn(t) + lugar.mira + pedido + lejos, toma);
      const propio = tapa * 6 + lejos * lejos * 0.35;
      for (let d = -CAMBIA; d <= CAMBIA; d++) {
        const i = (j - d + LADOS) % LADOS;
        if (costo[i] > 1e8) continue;
        // Lo que gira en la pantalla: despacio no molesta, rápido marea
        const rapidez = Math.abs(pedido - antes + d * paso + giro) / (dura / n);
        const c = costo[i] + propio + d * d * 0.12 + rapidez * rapidez * 0.12 + Math.max(0, rapidez - TRANQUILA) ** 2 * 5;
        if (c < nuevo[j]) { nuevo[j] = c; de[j] = d; }
      }
    }
    previo.push(de);
    costo = nuevo;
    yield;
  }
  const saltos = new Float64Array(n + 1), pasos = [];
  for (let k = n, j = 0; k > 0; k--) { const d = pasos[k] = previo[k - 1][j]; j = (j - d + LADOS) % LADOS; }
  for (let k = 1; k <= n; k++) saltos[k] = saltos[k - 1] + pasos[k] * paso;
  const m = rumbo.length, corre = new Float64Array(m);
  for (let i = 0; i < m; i++) { const u = parteDe(i * FINO), f = u * n, k = Math.min(n - 1, Math.floor(f)); corre[i] = quiere(u) + saltos[k] + (saltos[k + 1] - saltos[k]) * (f - k); }
  // Se redondea sin tocar las puntas: ahí debe calzar con lo que se está viendo y con la toma del truco
  const suave = redondear(corre, 7).map((v, i) => corre[i] + (v - corre[i]) * orilla(i, m, 12));
  // Y si aún así algo se cruza, se sube
  const alza = new Float64Array(m), cada = 3;
  for (let i = cada; i < m - cada; i += cada) {
    const t = i * FINO, toma = tomaCerca(t);
    leerRuta(ruta, t, r);
    let mejor = 1e9;
    for (const a of ALZAS) { const e = estorbo(mapa, r, rumbo[i] + lugar.mira + suave[i], { ...toma, phi: toma.phi - a }) + a * 0.4; if (e < mejor - 1e-6) { mejor = e; alza[i] = a; } }
    if (i % 12 === 0) yield;
  }
  const tope = alza.map((_, i) => { let a = 0; for (let j = Math.max(0, i - 7); j <= Math.min(m - 1, i + 7); j++) a = Math.max(a, alza[j]); return a; });
  // Al llegar baja con calma, no de un cabezazo. Junto a un muro baja antes: arriba están las marquesinas, y ya se está acercando
  const [baja, listo] = plan.cabe < 1 ? [2.4, 0.8] : [1.2, 0];
  return { corre: suave, alza: redondear(tope, 5).map((v, i) => Math.max(0, v) * smoothstep(0, 9, i) * smoothstep(listo, baja, (m - 1 - i) * FINO)) };
}

// Cuánto se tapa el cuerpo desde ahí (0 = nada, 1 = todo), y si la cámara quedaría metida en algo
function estorbo(mapa, r, angulo, { phi, radius, yOffset }) {
  const l = radius * encuadre.lejos, s = Math.sin(phi) * l, dx = Math.sin(angulo) * s, dz = Math.cos(angulo) * s, alto = Math.cos(phi) * l, y = r.y + 0.95 + yOffset;
  const [x0, x1, z0, z1] = mapa.vista, fuera = Math.max(0, x0 - r.x - dx, r.x + dx - x1, z0 - r.z - dz, r.z + dz - z1);
  let tapa = Math.min(3, fuera);
  if (mapa.tope(r.x + dx, r.z + dz, 0.4) > y + alto - 0.35) tapa += 3;
  for (let i = 2; i <= 8; i++) {
    const u = i / 9;
    if (mapa.tope(r.x + dx * u, r.z + dz * u, 0.3) > y + alto * u - 0.1) tapa += 0.6;
  }
  return tapa;
}

// Cuánto taparía algo esa toma justo al llegar
export const tapaAlLlegar = toma => estorbo(paseo.mapa, leerRuta(paseo.ruta, paseo.ruta.dura, {}), paseo.lugar.mira + toma.theta, toma);

// La toma sin contar el ángulo, en la parte u del camino
function tomaEn(u) {
  const { desde, medio, hasta, modo, de } = plan, entra = modo === 'tripode' && (!de || desde.radius < 2) ? 0.16 : 0.35, out = {}; // el trípode mira de lejos: se acerca luego
  for (const k of ['phi', 'radius', 'yOffset']) out[k] = medio ? lerp(lerp(desde[k], medio[k], smoothstep(0.02, entra, u)), hasta[k], smoothstep(0.6, 0.98, u)) : lerp(desde[k], hasta[k], smoothstep(0.2, 0.8, u));
  return out;
}
// En el quarter se aleja un poco, para que se vean la rampa y la altura
const SE_ALEJA = 0.30;
const lejosEn = t => { const a = paseo.ruta.aire; return a ? 1 + SE_ALEJA * smoothstep(a.entra - 1, a.canto - 0.1, t) * (1 - smoothstep(a.cae, Math.min(plan.T, a.sale + 1), t)) : 1; };
const tomaCerca = t => { const toma = tomaEn(parteDe(t)); toma.radius *= cercaEn(t) * lejosEn(t); return toma; }; // lo que se verá de verdad
function punto(t) {
  const { rumbo, corre, bueno, entra, T } = plan, m = rumbo.length - 1, f = Math.min(m, t / FINO), i = Math.min(m - 1, Math.floor(f)), u = f - i;
  // Pasa por los puntos sin quebrarse en ninguno (Catmull-Rom)
  const en = v => { const a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(m, i + 2)]; return b + u * ((c - a) / 2 + u * (a - 2.5 * b + 2 * c - d / 2 + u * (1.5 * (b - c) + (d - a) / 2))); };
  const toma = tomaEn(parteDe(t));
  toma.radius *= lejosEn(t);
  if (!bueno) return { theta: en(rumbo) + en(corre), ...toma };
  const w = smoothstep(Math.min(entra, T - 1.5), Math.min(entra, T - 1.5) + 1.4, t);
  return { theta: en(rumbo) + lerp(en(corre), en(bueno.corre), w), ...toma, phi: Math.max(0.55, toma.phi - en(bueno.alza) * w) };
}
// En cada cuadro, antes de dibujar. dt: lo que avanza el patinador.
export function moverCamara(t, dt) {
  // Si en el camino se elige otra toma, manda esa: lo sigue tal como quedó puesta
  if (vista !== elegida()) {
    plan = null;
    vista = elegida();
    if (state.camFixed) quietaEnCamino(t - dt);
  }
  if (plan) {
    const p = punto(Math.min(t, plan.T)), a = plan.antes;
    if (plan.modo !== 'nada') moverToma(p.theta - a.theta, p.phi - a.phi, p.radius - a.radius, p.yOffset - a.yOffset);
    plan.antes = p;
  }
  cercania.tope = plan ? cercaEn(t) : 1;
  if (state.camFixed) acompanar(dt); else tripode.iba.copy(sceneFocus);
}
// Tocaron "Dejar quieta" con él en camino: sigue con él sin soltarlo, y se para al llegar, igual que si ya venía quieta
const POCO = 2.5; // con menos segundos que estos por delante, no alcanza a cambiar de ángulo
function quietaEnCamino(t) {
  juntarDesplazamiento();
  Object.assign(tripode, { suelta: 0, anda: true, toma: null });
  if (paseo.ruta.dura - t > POCO) planearCamara('tripode', null, t);
}

/* Dejar quieta: el trípode no alcanza a ver el camino. Cuando ya cayó y se va, la cámara lo empieza a acompañar; al
   llegar se para otra vez, donde se ve entero el truco que viene, mientras él todavía rueda hacia el spot. */
export const tripode = { suelta: 0, anda: false, alza: 0, llega: 0, toma: null, desde: null, iba: new THREE.Vector3() }; // toma: { theta, phi, radius, yOffset, centro } · anda: ya venía con él
const SUELTA = 0.8, SE_PARA = 1.5, MIRA = [0.4, 1.8], CERCA = 3.6; // segundos (primero se ubica, y después deja de mirarlo a él) y, la última, hasta qué distancia lo deja acercarse
const _punto = new THREE.Vector3(), _hacia = new THREE.Vector3(), _paso = new THREE.Vector3();
/* El salto con que se baja pasa cerca de la cámara y se saldría por arriba. Si de ahí se va a recorrer, la cámara lo espera
   apuntando más arriba; si al final se queda, vuelve a donde estaba. */
const ALZA = 0.5, EN = 0.8; // metros, y segundos que toma
export function esperarSalto(dt, seVa) {
  const antes = smoothstep(0, 1, tripode.alza);
  tripode.alza = clamp(tripode.alza + (seVa ? dt : -dt) / EN, 0, 1);
  const sube = (smoothstep(0, 1, tripode.alza) - antes) * ALZA;
  if (!sube) return;
  adondeApunta(_punto).y += sube;
  apuntarA(_punto);
}
// Lo que avanzó el patinador desde el cuadro anterior
function paso() {
  _paso.subVectors(sceneFocus, tripode.iba).setY(0);
  tripode.iba.copy(sceneFocus);
  return _paso.length() < 0.5 ? _paso : _paso.set(0, 0, 0);
}
export function acompanar(dt) {
  if (!state.camFixed) return;
  if (!tripode.suelta && !tripode.anda) tripode.iba.copy(sceneFocus);
  tripode.suelta += dt;
  const { x, z } = adondeApunta(_punto);
  const va = smoothstep(0, SUELTA, tripode.suelta);
  _punto.addScaledVector(paso(), tripode.anda ? 1 : va).lerp(alCuerpo(), 1 - Math.pow(1 - 0.2 * va, dt * 60));
  despejar(dt, tripode.anda ? 1 : va);
  apuntarA(_punto);
  // Al salir, si él rueda hacia la cámara lo deja acercarse en vez de retroceder: atrás puede haber un muro
  const deja = state.recorrido ? 1 - smoothstep(0, 0.6, paseo.t) : 1, queda = cam.radius - CERCA;
  const viene = ((_punto.x - x) * Math.sin(cam.theta) + (_punto.z - z) * Math.cos(cam.theta)) / encuadre.lejos;
  moverToma(0, 0, -clamp(viene * deja * smoothstep(0, 2.2, queda), 0, Math.max(0, queda)), 0);
}
/* Entre la cámara y adonde mira puede haber escalones, y atrás un muro: si llegara a rozarlos se acercaría de golpe
   (camara.js). Aquí se levanta y se acerca de a poco, antes. peso: 0 = recién parte o ya se está parando. */
const AIRE = 0.22, ATRAS = 0.8; // metros que deja libres sobre el piso y detrás
const _aire = { falta: 0, cabe: 0 }; // cuánto hay que levantarla, y hasta qué distancia llega sin toparse con un muro
function medirAire(mira, { theta, phi, radius }) {
  const l = radius * encuadre.lejos, s = Math.sin(phi), dx = s * Math.sin(theta), dz = s * Math.cos(theta), dy = Math.cos(phi);
  _aire.falta = 0;
  _aire.cabe = Infinity;
  for (let d = 0; d <= l + ATRAS; d += 0.1) {
    const piso = suelo.altura(mira.x + dx * d, mira.z + dz * d);
    if (piso >= 20) { _aire.cabe = d; break; }
    if (d <= l) _aire.falta = Math.max(_aire.falta, piso + AIRE - mira.y - dy * d);
  }
  return _aire;
}
function despejar(dt, peso) {
  const { falta, cabe } = medirAire(_punto, cam), u = peso * (1 - Math.pow(0.8, dt * 60)), l = cam.radius * encuadre.lejos;
  _punto.y += Math.min(0.06 * dt * 60, Math.max(falta * u, falta - lerp(0.07, 0.04, peso)));
  if (cabe < l + ATRAS) moverToma(0, 0, Math.max(1.6 - cam.radius, (cabe - ATRAS - l) / encuadre.lejos * u), 0);
}
// Al patinador mismo: sceneFocus va corrido hacia el spot, y de cerca eso lo saca de la pantalla
function alCuerpo() {
  (state.recorrido ? _hacia.copy(cadera) : pelvisGroup.getWorldPosition(_hacia)).y = sceneFocus.y + cam.yOffset + loQueSobresale();
  return _hacia;
}
const _ojo = new THREE.Vector3(), _meta = new THREE.Vector3();
const desdeDonde = (out, centro, { theta, phi, radius }) => out.setFromSphericalCoords(radius * encuadre.lejos, phi, theta).add(centro);
/* La cámara va derecho a su lugar: si diera la vuelta por fuera podría pasar por detrás de un muro. Pero si por ahí
   atropella al patinador, que mientras tanto avanza unos metros hacia el spot (+Z), da la vuelta. */
const AVANZA = 7, NO_MENOS = 3.4;
function pasaDeLargo(toma) {
  desdeDonde(_ojo, adondeApunta(_punto), cam);
  desdeDonde(_meta, toma.centro, toma);
  alCuerpo();
  for (let u = 0; u <= 1; u += 0.1) {
    const v = smoothstep(0, 1, u);
    if (Math.hypot(lerp(_ojo.x, _meta.x, v) - _hacia.x, lerp(_ojo.z, _meta.z, v) - _hacia.z - AVANZA * u) < NO_MENOS) return false;
  }
  return true;
}
export function pararse(dt) {
  const { toma } = tripode;
  if (!toma || !state.camFixed) { tripode.toma = null; return; }
  const antes = smoothstep(0, SE_PARA, tripode.llega), mirado = smoothstep(...MIRA, tripode.llega), w = smoothstep(0, SE_PARA, tripode.llega += dt), parte = w - antes, fin = smoothstep(...MIRA, tripode.llega);
  if (!tripode.desde) {
    toma.centro.y += Math.min(0.3, medirAire(toma.centro, toma).falta);
    tripode.desde = { yOffset: toma.yOffset - cam.yOffset, recta: pasaDeLargo(toma) };
  }
  const d = tripode.desde;
  const va = w >= 1 ? 1 : parte / (1 - antes), vaMira = fin >= 1 ? 1 : (fin - mirado) / (1 - mirado), corre = paso().multiplyScalar(1 - fin);
  adondeApunta(_punto);
  if (d.recta) desdeDonde(_ojo, _punto, cam).addScaledVector(corre, 1 - w).lerp(desdeDonde(_meta, toma.centro, toma), va);
  _punto.add(corre).lerp(alCuerpo(), (1 - fin ** 4) * (1 - Math.pow(0.8, dt * 60))).lerp(toma.centro, vaMira);
  if (d.recta) {
    const l = _ojo.sub(_punto).length();
    moverToma(corta(Math.atan2(_ojo.x, _ojo.z) - cam.theta), Math.acos(_ojo.y / l) - cam.phi, l / encuadre.lejos - cam.radius, d.yOffset * parte);
  } else moverToma(corta(toma.theta - cam.theta) * va, (toma.phi - cam.phi) * va, (toma.radius - cam.radius) * va, d.yOffset * parte);
  if (fin < 1) despejar(dt, 1 - fin);
  apuntarA(_punto);
  if (fin >= 1) tripode.toma = null;
}
/* Si el recorrido se corta, la cámara queda contada desde el spot nuevo, como si hubiera llegado */
export function soltarCamara() {
  cercania.tope = 1;
  if (!plan) return;
  const { hasta, antes, modo } = plan;
  if (modo !== 'nada') moverToma(corta(hasta.theta - antes.theta), hasta.phi - antes.phi, hasta.radius - antes.radius, hasta.yOffset - antes.yOffset);
  plan = null;
}
export function llegarCamara() {
  plan = null;
  cercania.tope = 1;
  Object.assign(tripode, { suelta: 0, anda: false, alza: 0, llega: 0, desde: null });
}
