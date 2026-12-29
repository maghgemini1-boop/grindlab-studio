/* Drones que cruzan un parque de vez en cuando: repartidores con su caja, vigilantes que barren el piso con un foco
   y carreras de a tres. Solo pasan: no chocan con nada ni hacen nada. Bajan desde los techos, cruzan y se van subiendo.
   Aquí están los de Neon Concrete Oasis (interruptor `dronesNeon`); los de Localhost Skatepub usan lo mismo con otras rutas (neon-nuevo/drones.js). */
import * as THREE from 'three';
import { hayNovedad } from '../base/novedades.js';
import { sceneFocus } from '../camara/camara.js';
import { camera } from './escena.js';
import { getFloorY, PARK_MAX_X, PARK_MIN_X } from './medidas.js';
import { oasis } from './neon.js';
import { unir } from './piezas/taller.js';
import { createGlowTexture } from './texturas.js';

const CUANTOS = 5, ESPERA = [9, 26], PRIMERA = 5; // máximo a la vez; segundos entre una pasada y otra
const ESCALA = 1.35, ALTO_LIBRE = 2.9;                          // cuánto pasa por encima del patinador
const V = (x, y, z) => new THREE.Vector3(x, y, z), entre = (a, b) => a + (b - a) * Math.random(), uno = l => l[Math.floor(Math.random() * l.length)];

const oscuro = new THREE.MeshStandardMaterial({ color: 0x1b2130, metalness: 0.75, roughness: 0.34, envMapIntensity: 1.4 }), caja = new THREE.MeshStandardMaterial({ color: 0x4a3526, roughness: 0.85 });
const helice = new THREE.MeshBasicMaterial({ color: 0xaec6ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
helice.userData.unir = true;
const _p = V(0, 0, 0), _q = V(0, 0, 0), _dir = V(0, 0, 0), _alReves = new THREE.Matrix4();

/* Un dron: cuatro brazos con su aro de luz, cuerpo, foco adelante y luces de posición. La caja y el haz se muestran según el oficio. */
function armarDron(punto) {
  const g = new THREE.Group(), neon = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), poner = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const cuerpo = new THREE.SphereGeometry(0.17, 14, 10); cuerpo.scale(1, 0.55, 1.35); poner(cuerpo, oscuro);
  const franja = new THREE.TorusGeometry(0.17, 0.016, 6, 28); franja.scale(1, 1.35, 1); franja.rotateX(Math.PI / 2); poner(franja, neon, 0, 0.01, 0);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => {
    const brazo = new THREE.CylinderGeometry(0.018, 0.026, 0.42, 6); brazo.rotateZ(Math.PI / 2); brazo.rotateY(-Math.atan2(b, a)); poner(brazo, oscuro, a * 0.20, 0.03, b * 0.20);
    const aro = new THREE.TorusGeometry(0.16, 0.017, 6, 24); aro.rotateX(Math.PI / 2); poner(aro, neon, a * 0.36, 0.06, b * 0.36);
    const pala = new THREE.CircleGeometry(0.145, 18); pala.rotateX(-Math.PI / 2); poner(pala, helice, a * 0.36, 0.075, b * 0.36);
  });
  const brillo = (color, tam, x, y, z, op) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(tam); s.position.set(x, y, z); g.add(s); return s; };
  const halo = brillo(0xffffff, 1.9, 0, 0, 0, 0.42), ojo = brillo(0xeaf6ff, 0.55, 0, 0, 0.27, 0.95), roja = brillo(0xff2a2a, 0.42, -0.36, 0.09, -0.36, 1), verde = brillo(0x2aff6a, 0.42, 0.36, 0.09, -0.36, 1);
  const bulto = poner(new THREE.BoxGeometry(0.30, 0.22, 0.30), caja, 0, -0.24, 0), cinta = poner(new THREE.BoxGeometry(0.31, 0.03, 0.31), neon, 0, -0.24, 0);
  // Haz del vigilante: un cono que se apaga hacia abajo
  const cono = new THREE.ConeGeometry(1.25, 5.2, 22, 1, true); cono.translate(0, -2.6, 0);
  const col = new Float32Array(cono.attributes.position.count * 3); for (let i = 0; i < col.length / 3; i++) { const k = Math.max(0, 1 + cono.attributes.position.getY(i) / 5.2) ** 1.4; col.fill(k, i * 3, i * 3 + 3); }
  cono.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const haz = poner(cono, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.20, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0, -0.05, 0.05);
  bulto.userData.suelta = cinta.userData.suelta = haz.userData.suelta = true;
  unir(g); // de veinte piezas a tres: cada una que se dibuja cuesta
  g.visible = false;
  g.scale.setScalar(ESCALA);
  return { g, neon, halo, ojo, roja, verde, bulto, cinta, haz, ruta: null, t: 0, dura: 1, parte: 0, desfase: 0, sube: 0, antes: V(0, 0, 0), ladeo: 0 };
}

// La ruta: baja por entre los edificios, cruza el parque y sale subiendo por otro lado
const ENTRE_PILARES = [-14.5, -4.5, 5.5, 14.3];
function borde(lado) {
  if (lado < 2) { const x = lado ? PARK_MAX_X : PARK_MIN_X, s = lado ? 1 : -1, z = uno(ENTRE_PILARES); return [V(x + s * 15, 24, z + entre(-6, 6)), V(x + s * 1.5, entre(8.5, 10.5), z)]; }
  const z = lado === 2 ? -24 : 21, s = lado === 2 ? -1 : 1, x = entre(PARK_MIN_X + 6, PARK_MAX_X - 6);
  return [V(x + entre(-6, 6), 25, z + s * 14), V(x, entre(9, 11), z)];
}
/* Dos puntos por donde pasar: detrás del patinador, visto desde la cámara de ese momento, y de lado a lado de la imagen.
   visto: { ojo, foco, mira, inclina } en las coordenadas del parque; inclina: cuánto sube o baja la mirada por metro. enParque(x, z): ese lugar, sin salirse y a la altura que toca */
export function cruzar({ foco, mira }, enParque) {
  const lejos = entre(3.5, 8), ancho = entre(4, 7) * (Math.random() < 0.5 ? 1 : -1);
  return [1, -1].map(s => enParque(foco.x + mira.x * lejos + mira.z * ancho * s, foco.z + mira.z * lejos - mira.x * ancho * s));
}
function trazar(baja, visto) {
  const [a, b] = cruzar(visto, (x, z) => { x = THREE.MathUtils.clamp(x, PARK_MIN_X + 3, PARK_MAX_X - 3); z = THREE.MathUtils.clamp(z, -18.5, 14); return V(x, getFloorY(x, z) + baja + entre(-0.2, 0.5), z); });
  // Entra y sale por los bordes que quedan más a mano de cada punta
  const lados = [0, 1, 2, 3].map(borde), cerca = p => lados.slice().sort((m, n) => m[1].distanceTo(p) - n[1].distanceTo(p)), [cielo0, entra] = cerca(a)[0], [cielo1, sale] = cerca(b).find(l => l[1] !== entra);
  return new THREE.CatmullRomCurve3([cielo0, entra, a, b, sale, cielo1], false, 'centripetal');
}

const NEONES = [0x19e3ff, 0xff2ea6, 0x7dff2e, 0xffe600, 0xff7a1a, 0x9b4dff];
const OFICIOS = {
  reparto: { cuantos: () => 1, vel: [4.6, 6], baja: 2.3, caja: true },
  vigila: { cuantos: () => 1, vel: [3.2, 4.2], baja: 3.4, haz: true },
  carrera: { cuantos: () => 3, vel: [12, 15], baja: 1.9, atraso: 0.30 },
  pareja: { cuantos: () => 2, vel: [5.5, 7.5], baja: 2.6, atraso: 0.55, caja: true }
};
/* Una flota para un parque. Devuelve lo que hay que llamar en cada cuadro, con la hora en segundos.
   trazar(baja, visto): la ruta de una pasada, o null si no encontró por dónde · rondas: [{ ruta, vel, color, haz, caja, en }], los que dan vueltas siempre,
   por una ruta cerrada; en: en qué parte empieza, de 0 a 1 · aparece: si parten a la vista, qué parte de la ruta demoran en crecer y en achicarse ·
   apuro: [altura, cuántas veces más rápido] van por encima de esa altura, para llegar antes de que el patinador se vaya ·
   alLlegar: de 0 a 1, cuántas veces sale una pasada apenas el patinador aparece en otro lugar (Free ride, o al elegir otro spot) ·
   aparta: a cuántos metros del patinador y de la cámara empieza a levantarse para no estorbar */
export function crearFlota({ grupo, trazar: trazarRuta, cuantos = CUANTOS, espera = ESPERA, primera = PRIMERA, neones = NEONES, aparece = 0, apuro = null, alLlegar = 0, aparta = [4.2, 3.2], escala = ESCALA, rondas = [] }) {
  const punto = createGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.25)'), flota = Array.from({ length: cuantos }, () => armarDron(punto)), fijos = rondas.map(() => armarDron(punto));
  const visto = { ojo: V(0, 0, 0), foco: V(0, 0, 0), mira: V(0, 0, 1), inclina: 0 }, estaba = V(0, 0, 0);
  // Si un punto del parque se ve desde la cámara, y no queda entre ella y el patinador
  visto.enCuadro = p => { const { x, y, z } = _p.copy(p).applyMatrix4(grupo.matrixWorld).project(camera); return Math.abs(x) < 0.9 && Math.abs(y) < 0.8 && z < 1 && p.distanceTo(visto.ojo) > visto.ojo.distanceTo(visto.foco) + 1; };
  let proximo = null, antesT = null;
  const vestir = (d, color, { caja: lleva, haz }) => { d.neon.color.setHex(color); d.halo.material.color.setHex(color); d.haz.material.color.setHex(color); d.bulto.visible = d.cinta.visible = Boolean(lleva); d.haz.visible = Boolean(haz); };
  [...flota, ...fijos].forEach(d => { d.g.scale.setScalar(escala); grupo.add(d.g); });
  fijos.forEach((d, i) => { const o = rondas[i], dura = o.ruta.getLength() / o.vel; vestir(d, o.color, o); Object.assign(d, { ruta: o.ruta, dura, t: dura * (o.en || 0), desfase: i * 2.3, lado: 0, ronda: true }); });

  function soltar() {
    const o = OFICIOS[uno(['reparto', 'reparto', 'vigila', 'vigila', 'carrera', 'pareja'])], ruta = trazarRuta(o.baja, visto);
    if (!ruta) return;
    const dura = ruta.getLength() / entre(...o.vel), libres = flota.filter(d => !d.ruta).slice(0, o.cuantos());
    libres.forEach((d, i) => {
      d.g.position.copy(ruta.getPointAt(0));
      Object.assign(d, { ruta, dura, t: -(o.atraso || 0) * i, desfase: Math.random() * 6, sube: i * 0.25, ladeo: 0, lado: i ? (i % 2 ? 0.7 : -0.7) : 0 });
      vestir(d, uno(neones), o);
      ruta.getPointAt(0, d.antes);
    });
  }
  // Si va a pasar justo donde está el patinador o la cámara, se levanta un poco antes: nunca tapa la vista
  function esquivar(p) {
    let arriba = 0;
    for (const [q, alto, r] of [[visto.foco, ALTO_LIBRE, aparta[0]], [visto.ojo, 1.5, aparta[1]]]) {
      const cerca = 1 - THREE.MathUtils.smoothstep(Math.hypot(p.x - q.x, p.z - q.z), r * 0.4, r);
      if (cerca > 0) arriba = Math.max(arriba, (q.y + alto - p.y) * cerca);
    }
    return arriba;
  }
  // Cuánto se ve el haz del vigilante: nada si su luz caería entre la cámara y el patinador, porque teñiría toda la imagen
  function hazLibre(p) {
    const c = visto.ojo, dx = visto.foco.x - c.x, dz = visto.foco.z - c.z, k = THREE.MathUtils.clamp(((p.x - c.x) * dx + (p.z - c.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return THREE.MathUtils.smoothstep(Math.hypot(p.x - c.x - dx * k, p.z - c.z - dz * k), 2.6, 4.4);
  }
  return t => {
    const dt = antesT === null ? 0 : Math.min(0.1, Math.max(0, t - antesT));
    antesT = t;
    _alReves.copy(grupo.matrixWorld).invert(); // el parque puede estar corrido y girado (ver parques.js)
    visto.ojo.copy(camera.position).applyMatrix4(_alReves); visto.foco.copy(sceneFocus).applyMatrix4(_alReves);
    camera.getWorldDirection(visto.mira);
    visto.inclina = visto.mira.y / (Math.hypot(visto.mira.x, visto.mira.z) || 1);
    visto.mira.transformDirection(_alReves).setY(0).normalize();
    if (proximo === null) proximo = t + primera;
    if (alLlegar && estaba.distanceTo(visto.foco) > 5 && Math.random() < alLlegar) proximo = Math.min(proximo, t + 0.2);
    estaba.copy(visto.foco);
    if (t > proximo) { soltar(); proximo = t + entre(...espera); }
    for (const d of [...flota, ...fijos]) {
      if (!d.ruta) continue;
      d.t += dt * (apuro && !d.ronda && d.t > 0 ? 1 + (apuro[1] - 1) * THREE.MathUtils.smoothstep(d.g.position.y, apuro[0], apuro[0] + 3) : 1);
      if (d.t >= d.dura) { if (d.ronda) d.t -= d.dura; else { d.ruta = null; d.g.visible = false; continue; } }
      d.g.visible = d.t > 0 || Boolean(d.ronda);
      if (d.t <= 0 && !d.ronda) continue;
      const u = d.t / d.dura;
      d.ruta.getPointAt(u, _p); d.ruta.getPointAt(d.ronda ? (u + 0.012) % 1 : Math.min(1, u + 0.012), _q);
      _dir.subVectors(_q, _p).normalize();
      _p.x += _dir.z * d.lado; _p.z -= _dir.x * d.lado; _p.y += d.sube + Math.sin(t * 2.1 + d.desfase) * 0.10;
      d.alza = (d.alza || 0) + (esquivar(_p) - (d.alza || 0)) * (1 - Math.exp(-dt * 5));
      _p.y += d.alza;
      const rumbo = Math.atan2(_dir.x, _dir.z), gira = d.rumbo === undefined || d.t < 0.05 ? 0 : THREE.MathUtils.euclideanModulo(rumbo - d.rumbo + Math.PI, Math.PI * 2) - Math.PI;
      d.rumbo = rumbo;
      d.ladeo += (THREE.MathUtils.clamp(-gira / Math.max(dt, 0.008) * 0.5, -0.7, 0.7) - d.ladeo) * (1 - Math.exp(-dt * 4));
      if (aparece && !d.ronda) d.g.scale.setScalar(escala * Math.max(0.01, THREE.MathUtils.smoothstep(Math.min(u, 1 - u), 0, aparece)));
      d.g.position.copy(_p);
      d.g.rotation.set(0.16 + Math.min(0.3, d.ruta.getLength() / d.dura * 0.02), rumbo, d.ladeo, 'YXZ');
      const tic = (t * 1.3 + d.desfase) % 1;
      d.roja.material.opacity = tic < 0.12 ? 1 : 0.15; d.verde.material.opacity = tic > 0.5 && tic < 0.62 ? 1 : 0.15;
      if (d.haz.visible) { d.haz.rotation.set(-0.16 + Math.sin(t * 0.9 + d.desfase) * 0.28, 0, Math.cos(t * 0.7 + d.desfase) * 0.30 - d.ladeo); d.haz.material.opacity = 0.20 * hazLibre(_p); }
    }
  };
}
let deNeon = null;
/* Lo llama animarParque en cada cuadro con el parque Neon a la vista. t: la hora, en segundos */
export function animarDrones(t) {
  if (!hayNovedad('dronesNeon')) return;
  deNeon ||= crearFlota({ grupo: oasis, trazar });
  deNeon(t);
}
