/* Ratones con neón que aparecen de vez en cuando en Underground Wiredville: salen de una alcantarilla, corren pegados al muro,
   cruzan la calle en fila o se paran en dos patas a mirar, y se pierden en otra. No chocan con nada.
   Se encienden con el interruptor `ratones` (base/novedades.js). */
import * as THREE from 'three';
import { sceneFocus } from '../../camara/camara.js';
import { camera } from '../escena.js';
import { mergeMeshesInto } from '../../util/mallas.js';
import { nivelEn } from './trazado.js';

const CUANTOS = 5, PRIMERO = 6, ESPERA = [9, 24]; // máximo a la vez; segundos hasta los primeros y entre un grupo y otro
const TAMANO = 1.55, SUSTO = 1.5;                 // qué tan grandes; metros a los que esperan que pase el patinador
const V = (x, y, z) => new THREE.Vector3(x, y, z), entre = (a, b) => a + (b - a) * Math.random(), uno = l => l[Math.floor(Math.random() * l.length)];
const NEONES = [0x7dff2e, 0x19e3ff, 0xff2ea6, 0xb65cff], ANILLOS = 11, LADOS = 5;

const bola = (r, x, y, z, ex = 1, ey = 1, ez = 1, n = 10) => { const g = new THREE.SphereGeometry(r, n, Math.round(n * 0.7)); g.scale(ex, ey, ez); g.translate(x, y, z); return g; };
const mergeGeos = geos => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial(); mergeMeshesInto(g, geos.map(q => new THREE.Mesh(q, m)), () => new THREE.Matrix4()); return g.children[0].geometry; }; // varias piezas en una
const tubo = (puntos, r, n = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => V(...p))), n, r, 5);
// Mide unos 30 cm sin la cola y mira hacia +Z
const pelo = () => mergeGeos([bola(0.075, 0, 0.085, -0.045, 0.95, 0.95, 1.35, 14), bola(0.058, 0, 0.088, 0.055, 0.92, 0.95, 1.2, 12), bola(0.045, 0, 0.105, 0.135, 0.92, 0.92, 1.1, 12), bola(0.024, 0, 0.094, 0.185, 0.9, 0.85, 1.5)]);
const oreja = () => mergeGeos([-1, 1].map(l => bola(0.026, l * 0.034, 0.152, 0.118, 1, 1, 0.35)));
// El neón: una línea por el lomo, dos costillas de cable a cada lado, el borde de las orejas y los ojos
const cables = () => mergeGeos([
  tubo([[0, 0.150, 0.13], [0, 0.152, 0.06], [0, 0.163, -0.03], [0, 0.150, -0.10], [0, 0.095, -0.150]], 0.0085, 18),
  ...[-1, 1].flatMap(l => [tubo([[0, 0.160, -0.015], [l * 0.060, 0.128, -0.02], [l * 0.074, 0.075, -0.03]], 0.006, 8), tubo([[0, 0.157, -0.075], [l * 0.060, 0.125, -0.08], [l * 0.072, 0.072, -0.085]], 0.006, 8)]),
  ...[-1, 1].map(l => { const g = new THREE.TorusGeometry(0.025, 0.0056, 5, 16); g.translate(l * 0.034, 0.152, 0.122); return g; })
]);
const ojos = () => mergeGeos([-1, 1].map(l => bola(0.0092, l * 0.031, 0.118, 0.168)));
const pata = () => mergeGeos([bola(0.014, 0, -0.022, 0, 0.8, 1.8, 0.9), bola(0.011, 0, -0.046, 0.012, 0.9, 0.5, 1.7)]);

export function armarRatones(grupo, punto) {
  const cuero = new THREE.MeshStandardMaterial({ color: 0x2b2733, roughness: 0.7, metalness: 0.1, envMapIntensity: 0.8 }), piel = new THREE.MeshStandardMaterial({ color: 0x8c5a62, roughness: 0.7 });
  const G = { pelo: pelo(), oreja: oreja(), cables: cables(), ojos: ojos(), pata: pata() };
  const crear = () => {
    const g = new THREE.Group(), cuerpo = new THREE.Group(), neon = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), mirada = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const poner = (geo, mat, donde = cuerpo) => { const m = new THREE.Mesh(geo, mat); donde.add(m); return m; };
    poner(G.pelo, cuero).castShadow = true; poner(G.oreja, piel); poner(G.cables, neon); poner(G.ojos, mirada);
    const patas = [[-1, 0.05], [1, 0.05], [-1, -0.075], [1, -0.075]].map(([l, z]) => { const p = poner(G.pata, piel, z > 0 ? cuerpo : g); p.position.set(l * 0.045, 0.052, z); return p; });
    // Cola: un cable encendido que ondea; se rehace en cada cuadro
    const cola = new THREE.BufferGeometry(), idx = [];
    cola.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ANILLOS * LADOS * 3), 3).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < ANILLOS - 1; i++) for (let k = 0; k < LADOS; k++) { const a = i * LADOS + k, b = i * LADOS + (k + 1) % LADOS; idx.push(a, b, b + LADOS, a, b + LADOS, a + LADOS); }
    cola.setIndex(idx);
    const rabo = poner(cola, neon, g); rabo.frustumCulled = false; neon.side = THREE.DoubleSide;
    // La luz que deja en los adoquines
    const charco = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), new THREE.MeshBasicMaterial({ map: punto, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4 })); charco.rotation.x = -Math.PI / 2; charco.position.y = 0.012; g.add(charco);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(0.62); halo.position.y = 0.11; g.add(halo);
    g.add(cuerpo); g.scale.setScalar(TAMANO); g.visible = false; grupo.add(g);
    return { g, cuerpo, neon, mirada, patas, cola, charco, halo, plan: null, u: 0, espera: 0, paso: 0, rumbo: 0, para: 0, rapidez: 0, f: 0 };
  };
  const todos = Array.from({ length: CUANTOS }, crear);
  const _p = V(0, 0, 0), _q = V(0, 0, 0), _foco = V(0, 0, 0);

  /* Un paseo: por dónde va (en el plano del parque), dónde se detiene y cuánto. Las calles van en tres niveles; los ratones no
     usan la escalera, y salen siempre en el nivel donde está el patinador. */
  const NIVELES = [[-55.5, -21.5], [-11.2, 11], [20.6, 59]], MURO = 6.35, AGUA = -7.05;
  const _mira = V(0, 0, 0);
  function planear() {
    // Hacia dónde mira la cámara, en el plano del parque: así salen donde se alcanzan a ver
    camera.getWorldDirection(_mira).setY(0).applyAxisAngle(V(0, 1, 0), -grupo.rotation.y).normalize();
    const atras = _mira.z * entre(1.5, 6);
    const [z0, z1] = NIVELES.find(([a, b]) => _foco.z < b + 4 && _foco.z > a - 4) || NIVELES[_foco.z < -16 ? 0 : _foco.z < 15 ? 1 : 2];
    const cerca = d => THREE.MathUtils.clamp(_foco.z + d, z0, z1), n = uno([1, 2, 3, 3, 5]), modo = uno(['muro', 'cruce', 'cruce', 'mira']);
    if (modo === 'cruce') { // en fila, de la reja del canal a las tiendas o al revés
      const s = Math.random() < 0.5 ? 1 : -1, z = cerca(atras + entre(-1.5, 1.5)), dz = entre(-2, 2), de = s > 0 ? AGUA : 7.4, a = s > 0 ? 7.4 : AGUA, r = [[de, z], [de + s * 0.8, z], [de + s * 4, cerca(z - _foco.z + dz * 0.5)], [0, cerca(z - _foco.z + dz * 0.2)], [a - s * 3, cerca(z - _foco.z + dz)], [a, cerca(z - _foco.z + dz)]];
      return { ruta: r, n, vel: entre(2.3, 3.2), paradas: Math.random() < 0.6 ? [[entre(0.25, 0.65), entre(0.7, 1.8)]] : [] };
    }
    const s = Math.random() < 0.5 ? 1 : -1, x = _mira.x > 0 === Math.random() < 0.85 ? MURO : AGUA + 0.55, afuera = x > 0 ? 7.6 : AGUA - 0.4, a = cerca(atras - s * entre(5, 8)), b = cerca(atras + s * entre(5, 8));
    if (Math.abs(b - a) < 3) return null;
    const r = [[afuera, a], [x, a + s * 0.5], ...[0.25, 0.5, 0.75].map(k => [x + entre(-0.35, 0.15) * Math.sign(x), a + (b - a) * k]), [x, b - s * 0.5], [afuera, b]];
    return modo === 'mira' ? { ruta: r, n: uno([1, 1, 2]), vel: entre(1.9, 2.6), paradas: [[entre(0.3, 0.55), entre(3, 5.5)]], mira: true } : { ruta: r, n, vel: entre(2.6, 3.6), paradas: [[entre(0.2, 0.4), entre(0.5, 1.3)], [entre(0.6, 0.8), entre(0.4, 1)]] };
  }
  function soltar() {
    const plan = planear();
    if (!plan) return;
    const curva = new THREE.CatmullRomCurve3(plan.ruta.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), largo = curva.getLength(), color = uno(NEONES), parejos = Math.random() < 0.4;
    todos.filter(r => !r.plan).slice(0, plan.n).forEach((r, i) => {
      const c = parejos ? color : uno(NEONES); [r.neon, r.charco.material, r.halo.material].forEach(m => m.color.setHex(c)); r.mirada.color.setHex(c === 0xff2ea6 ? 0x19e3ff : 0xff3a3a);
      Object.assign(r, { plan, curva, largo, u: 0, espera: i * entre(0.22, 0.42), corre: (i % 2 ? 1 : -1) * i * 0.05, vel: plan.vel * entre(0.94, 1.06), faltan: plan.paradas.map(([u, s]) => [u + i * 0.012, s * entre(0.7, 1.2)]), quieto: 0, rapidez: 0, para: 0, f: Math.random() * 9 });
    });
  }

  function mover(r, t, dt) {
    if (r.espera > 0) { r.espera -= dt; return; }
    r.g.visible = true;
    r.curva.getPointAt(Math.min(1, r.u), _p); r.curva.getPointAt(Math.min(1, r.u + 0.15 / r.largo), _q);
    let quiere = r.vel;
    if (r.quieto > 0) { r.quieto -= dt; quiere = 0; }
    else if (r.faltan.length && r.u > r.faltan[0][0]) { r.quieto = r.faltan.shift()[1]; quiere = 0; }
    // Si el patinador viene pasando justo por ahí, espera
    const dx = _q.x - _foco.x, dz = _q.z - _foco.z; if (Math.hypot(dx, dz) < SUSTO && Math.hypot(_p.x - _foco.x, _p.z - _foco.z) > Math.hypot(dx, dz)) quiere = 0;
    r.rapidez += (quiere - r.rapidez) * (1 - Math.exp(-dt * 9));
    r.u += r.rapidez * dt / r.largo;
    if (r.u >= 1) { r.plan = null; r.g.visible = false; return; }
    const corre = Math.min(1, r.rapidez / 2), parado = r.plan.mira && r.quieto > 0.35 ? 1 : 0;
    r.para += (parado - r.para) * (1 - Math.exp(-dt * 7));
    r.paso += r.rapidez * dt * 15;
    // En pose de curioso se gira hacia el patinador
    let rumbo = Math.atan2(_q.x - _p.x, _q.z - _p.z); if (parado) rumbo = Math.atan2(_foco.x - _p.x, _foco.z - _p.z);
    r.rumbo += (THREE.MathUtils.euclideanModulo(rumbo - r.rumbo + Math.PI, Math.PI * 2) - Math.PI) * (r.u < 0.02 ? 1 : 1 - Math.exp(-dt * 10));
    r.g.position.set(_p.x + Math.cos(r.rumbo) * (r.corre || 0), nivelEn(_p.z) + 0.004, _p.z - Math.sin(r.rumbo) * (r.corre || 0)); r.g.rotation.y = r.rumbo;
    const olfatea = (1 - corre) * Math.sin(t * 17 + r.f) * 0.05;
    r.cuerpo.position.set(0, Math.abs(Math.sin(r.paso)) * 0.018 * corre + r.para * 0.045, r.para * -0.05); r.cuerpo.rotation.set(-r.para * 1.05 + Math.sin(r.paso) * 0.10 * corre + olfatea, Math.sin(t * 1.9 + r.f) * 0.35 * (1 - corre), 0);
    r.patas.forEach((p, i) => { p.rotation.x = Math.sin(r.paso + (i % 3 ? Math.PI : 0) + (i > 1 ? 0.5 : 0)) * 0.95 * corre + (i < 2 ? r.para * 1.1 : 0); });
    const { array: a } = r.cola.attributes.position;
    for (let i = 0; i < ANILLOS; i++) {
      const u = i / (ANILLOS - 1), g = 0.0105 * (1 - u * 0.65), x = Math.sin(t * (3 + corre * 9) - u * 4.2 + r.f) * (0.018 + 0.055 * u) * (0.5 + corre * 0.6), y = 0.085 - u * 0.055 + Math.sin(u * 3.1) * (0.03 + 0.05 * corre), z = -0.135 - u * 0.30;
      for (let k = 0; k < LADOS; k++) { const an = k / LADOS * Math.PI * 2, o = (i * LADOS + k) * 3; a[o] = x + Math.cos(an) * g; a[o + 1] = y + Math.sin(an) * g; a[o + 2] = z; }
    }
    r.cola.attributes.position.needsUpdate = true;
    const luz = 0.86 + 0.14 * Math.sin(t * 11 + r.f) * Math.sin(t * 3.7 + r.f); r.charco.material.opacity = 0.75 * luz; r.halo.material.opacity = 0.36 * luz;
  }

  let proximo = null, antes = null;
  return t => {
    const dt = antes === null ? 0 : THREE.MathUtils.clamp(t - antes, 0, 0.1); antes = t;
    if (proximo === null || proximo > t + 60) proximo = t + PRIMERO;
    grupo.worldToLocal(_foco.copy(sceneFocus));
    if (t > proximo) { if (todos.every(r => !r.plan)) soltar(); proximo = t + entre(...ESPERA); }
    todos.forEach(r => { if (r.plan) mover(r, t, dt); });
  };
}
