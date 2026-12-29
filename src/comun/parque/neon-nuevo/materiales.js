// Materiales de Localhost Skatepub: azotea vieja y pulida, oscura; lo que alumbra son los neones, que tienen un color por zona
import * as THREE from 'three';
import { DECK_H } from '../medidas.js';
import { grano, lienzo, manchas } from '../piezas/lienzos.js';
import { azar, entre } from '../piezas/taller.js';
import { registerFontTextureRedraw } from '../texturas.js';
import { ANCHO, BOWL, FONDO, X, Z } from './trazado.js';

export const M = {};
export const ZONA = { tubo: 0xff2fa8, bowl: 0x19e3ff, bar: 0xffb347, frente: 0x8a4dff }; // rosado, celeste, dorado y morado

// El puerto, pintado en el piso donde antes aterrizaban helicópteros
function puerto() {
  const c = document.createElement('canvas'); c.width = c.height = 768;
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c), gastado = Array.from({ length: 90 }, () => [entre(0, 768), entre(0, 768), entre(6, 64), entre(3, 13)]);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const pintar = () => {
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 768, 768);
    x.strokeStyle = x.fillStyle = '#ffb347';
    x.lineWidth = 26; x.beginPath(); x.arc(384, 384, 350, 0, 7); x.stroke();
    x.lineWidth = 8; x.beginPath(); x.arc(384, 384, 312, 0, 7); x.stroke();
    x.font = '700 176px "Chakra Petch", "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(':8080', 384, 394);
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.8)';
    gastado.forEach(g => x.fillRect(...g));
    t.needsUpdate = true;
  };
  pintar();
  registerFontTextureRedraw(pintar);
  return t;
}
// El piso entero en una sola imagen: concreto con juntas y grietas, y la pintura de cada zona
const pintarPiso = (x, w, h) => {
  x.scale(w / ANCHO, h / FONDO);
  x.fillStyle = '#12141d'; x.fillRect(0, 0, ANCHO, FONDO);
  x.globalAlpha = 0.6; manchas(x, ANCHO, FONDO, 80, 1.5, 6, ['rgba(44,48,66,0.45)', 'rgba(4,4,8,0.6)', 'rgba(70,52,44,0.15)']); x.globalAlpha = 1;
  x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 0.05; x.beginPath();
  for (let i = 4; i < ANCHO; i += 4) { x.moveTo(i, 0); x.lineTo(i, FONDO); }
  for (let i = 4; i < FONDO; i += 4) { x.moveTo(0, i); x.lineTo(ANCHO, i); }
  x.stroke();
  x.strokeStyle = 'rgba(3,3,6,0.6)'; x.lineWidth = 0.035;
  for (let i = 0; i < 34; i++) {
    let a = azar() * ANCHO, b = azar() * FONDO, dir = azar() * 7;
    x.beginPath(); x.moveTo(a, b);
    for (let k = 0; k < 7; k++) { dir += entre(-0.7, 0.7); a += Math.cos(dir) * 0.45; b += Math.sin(dir) * 0.45; x.lineTo(a, b); }
    x.stroke();
  }
  const zona = (color, a, b, an, al, r) => { x.fillStyle = color; x.beginPath(); x.roundRect(a, b, an, al, r); x.fill(); };
  const { x: bx, z: bz } = BOWL;
  x.globalAlpha = 0.9;
  zona('#0d1830', bx - 7.3, bz - 8.6, 14.6, 17.2, 6.8); zona('#0c3a52', bx - 6.3, bz - 7.75, 12.6, 15.5, 6); zona('#0c0e17', bx - 5.45, bz - 6.95, 10.9, 13.9, 5.1);
  zona('#2a0f2c', 16.1, 18.2, 11, 8.6, 1);
  x.globalAlpha = 0.6; x.fillStyle = '#ffb347';
  for (let i = 0; i < 9; i++) { const a = 29 + i * 0.85; x.beginPath(); x.moveTo(a, 25.7); x.lineTo(a + 0.45, 25.7); x.lineTo(a + 0.05, 26.3); x.lineTo(a - 0.4, 26.3); x.fill(); } // aviso al pie de la rampa
  x.globalAlpha = 1;
};
const f = n => n.toFixed(2);
/* La lámina de los quarters y del bowl: más clara arriba, y con la luz del hilo de neón bajando por la curva. Todas comparten material: por su lugar
   sabe de cuál se trata, qué tan alta es y de qué color es su hilo. El desfase es porque su pie queda a ras del piso */
function lamina() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), luz = [ZONA.tubo, ZONA.bowl, ZONA.bar, ZONA.frente].map(c => new THREE.Color(c));
  m.userData.hilos = luz;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uAbajo: { value: new THREE.Color(0x171b2e) }, uArriba: { value: new THREE.Color(0x343a5c) }, uHilo: { value: luz } });
    s.vertexShader = 'varying vec3 vEn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEn = position;');
    s.fragmentShader = 'varying vec3 vEn; uniform vec3 uAbajo, uArriba, uHilo[4];\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool enBowl = vEn.y < -0.001, enPlataforma = vEn.x > ${f(X(36.2))} && vEn.z < ${f(Z(6))};
        float techo = enBowl ? 0.0 : enPlataforma ? ${f(DECK_H + 1.5)} : 2.0, sube = clamp(1.0 - (techo - vEn.y) / (enBowl || enPlataforma ? 1.5 : 2.0), 0.0, 1.0);
        vec3 hilo = enBowl ? uHilo[1] : enPlataforma ? uHilo[2] : vEn.z > ${f(Z(30))} && vEn.x > ${f(X(14.5))} ? uHilo[3] : uHilo[0];
        diffuseColor.rgb *= mix(uAbajo, uArriba, smoothstep(0.0, 1.0, sube));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hilo * (0.5 * pow(sube, 3.2) + 1.1 * exp(-pow((sube - 0.93) * 22.0, 2.0)));');
  };
  return m;
}
/* Fachada: los muros por un lado, y las ventanas encendidas por otro, para que de noche brillen solas. 9 ventanas por 20 pisos */
function fachada(fondo, prob, luces) {
  const VENTANA = [], N = 9, P = 20;
  for (let i = 0; i < N * P; i++) VENTANA.push({ a: (i % N) * 113.7 + 16, b: Math.floor(i / N) * 102.4 + 24, luz: azar() < prob ? luces[Math.floor(azar() * luces.length)] : null, fuerza: entre(0.5, 1), persiana: azar() < 0.5, alguien: azar() < 0.22, aire: azar() < 0.16, tono: Math.floor(azar() * 3) });
  const map = lienzo(1024, 2048, (x, w, h) => {
    x.fillStyle = fondo; x.fillRect(0, 0, w, h);
    manchas(x, w, h, 30, 80, 300, ['rgba(0,0,0,0.35)', 'rgba(120,90,130,0.10)']);
    x.fillStyle = 'rgba(0,0,0,0.4)'; for (let p = 0; p < P; p++) x.fillRect(0, p * 102.4, w, 9);
    VENTANA.forEach(({ a, b, aire, tono }) => {
      x.fillStyle = '#05060b'; x.fillRect(a - 3, b - 3, 86, 66);
      x.fillStyle = ['#121626', '#161b2e', '#0d101c'][tono]; x.fillRect(a, b, 80, 60);
      x.fillStyle = '#05060b'; x.fillRect(a + 38, b, 4, 60);
      if (aire) { x.fillStyle = '#3a3b4c'; x.fillRect(a + 18, b + 62, 44, 26); x.fillStyle = '#1b1c28'; x.beginPath(); x.arc(a + 32, b + 75, 9, 0, 7); x.fill(); }
    });
  });
  const emissiveMap = lienzo(1024, 2048, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    VENTANA.filter(v => v.luz).forEach(({ a, b, luz, fuerza, persiana, alguien }) => {
      x.globalAlpha = fuerza; x.fillStyle = luz; x.fillRect(a, b, 80, 60); x.globalAlpha = 1;
      x.fillStyle = '#000'; x.fillRect(a + 38, b, 4, 60);
      if (persiana) for (let k = 0; k < 5; k++) x.fillRect(a, b + k * 7, 80, 3);
      if (alguien) { x.beginPath(); x.arc(a + 20, b + 32, 8, 0, 7); x.fill(); x.fillRect(a + 9, b + 40, 22, 20); }
    });
  });
  return new THREE.MeshLambertMaterial({ map, emissiveMap, emissive: 0xffffff });
}
// Las ventanas de las pasarelas: 16 por imagen, con gente que cruza
const VIDRIOS = 16;
function costado() {
  const v = Array.from({ length: VIDRIOS }, () => ({ luz: azar() < 0.5 ? ['#ffcf8a', '#ffb35c', '#ff9ad0', '#86dcff'][Math.floor(azar() * 4)] : null, alguien: azar() < 0.3 }));
  const marco = (x, w, h, base) => { x.fillStyle = base; x.fillRect(0, 0, w, h); };
  const map = lienzo(1024, 128, (x, w, h) => { marco(x, w, h, '#171522'); x.fillStyle = '#0a0b12'; for (let i = 0; i < VIDRIOS; i++) x.fillRect(i * 64 + 5, 30, 54, 58); x.fillStyle = '#2c2938'; x.fillRect(0, 0, w, 14); x.fillRect(0, 100, w, 28); });
  const emissiveMap = lienzo(1024, 128, (x, w, h) => {
    marco(x, w, h, '#000');
    v.forEach(({ luz, alguien }, i) => { if (!luz) return; x.fillStyle = luz; x.fillRect(i * 64 + 5, 30, 54, 58); if (alguien) { x.fillStyle = '#000'; x.beginPath(); x.arc(i * 64 + 30, 56, 8, 0, 7); x.fill(); x.fillRect(i * 64 + 20, 63, 20, 25); } });
  });
  return new THREE.MeshLambertMaterial({ map, emissiveMap, emissive: 0xffffff });
}
// Se rehacen cada vez que se arma el parque: al soltarlo en un teléfono, sus texturas se borran
export function prepararMateriales() {
  const mat = (color, roughness, metalness = 0.08, mas = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...mas });
  const luz = color => Object.assign(new THREE.MeshBasicMaterial({ color }), { userData: { color: new THREE.Color(color) } });
  const charcos = lienzo(1024, 1024, (x, w, h) => {
    x.fillStyle = 'rgb(0,176,0)'; x.fillRect(0, 0, w, h);
    manchas(x, w, h, 9, 120, 300, ['rgba(0,70,0,0.8)']); manchas(x, w, h, 40, 20, 60, ['rgba(0,130,0,0.35)']); grano(x, w, h, 20000, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.08)');
  }, { color: false });
  charcos.repeat.set(1 / 17, 1 / 17);
  const pintura = lienzo(2048, 1445, pintarPiso);
  pintura.repeat.set(1 / ANCHO, 1 / FONDO); pintura.offset.set(0.5, 0.5);
  const resplandor = lienzo(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.3, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, { repetir: false });
  const derrame = color => Object.assign(new THREE.MeshBasicMaterial({ map: resplandor, color, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), { userData: { unir: true, color: new THREE.Color(color) } });
  Object.assign(M, {
    piso: new THREE.MeshStandardMaterial({ map: pintura, roughnessMap: charcos, roughness: 1, metalness: 0.12, envMapIntensity: 0.5 }),
    puerto: new THREE.MeshStandardMaterial({ map: puerto(), roughness: 0.7, transparent: true, opacity: 0.72, depthWrite: false }),
    piso2: mat(0x171a28, 0.5, 0.08, { envMapIntensity: 0.7 }), muro: mat(0x10121c, 0.85), cemento: mat(0x1e2233, 0.55), lamina: lamina(), rampa: mat(0x221d3d, 0.62), escalon: mat(0x1c2033, 0.5), cajon: mat(0x343a50, 0.4),
    coping: mat(0xe2e8f0, 0.16, 0.95, { envMapIntensity: 1.6 }), acero: mat(0x24232e, 0.5, 0.6), negro: mat(0x07080d, 0.4, 0.3), concreto: mat(0x1d1f2c, 0.85), pasarela: mat(0x2c2a3a, 0.7, 0.3, { emissive: 0x1c1226 }), equipo: mat(0x2c2e3e, 0.5, 0.5), estanque: mat(0x5a2f1c, 0.45),
    // El pub
    bronce: mat(0xb8803a, 0.28, 0.85), madera: mat(0x5a2f1c, 0.45, 0.05), tabla: mat(0x2c170f, 0.35, 0.05), alfombra: mat(0x170a1e, 0.5, 0.05), cuero: mat(0x6d1230, 0.42, 0.05), paja: mat(0xe0a848, 0.6, 0.3, { emissive: 0x40280c }),
    vidrio: Object.assign(mat(0x9fd8ff, 0.05, 0.2, { transparent: true, opacity: 0.12, depthWrite: false }), { userData: { unir: true } }),
    botellas: [0x2fd18a, 0xff5a3c, 0x19e3ff, 0xffc53d, 0xff2fa8].map(c => mat(c, 0.12, 0.1, { emissive: c, emissiveIntensity: 0.35 })),
    ampolleta: luz(0xffd9a0), halo: new THREE.PointsMaterial({ map: resplandor, color: ZONA.bar, size: 1.4, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    haces: [ZONA.tubo, ZONA.frente, ZONA.bowl].map(c => Object.assign(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), { userData: { unir: true, color: new THREE.Color(c) } })),
    carteles: [], murales: [],
    magenta: luz(ZONA.tubo), cian: luz(ZONA.bowl), oro: luz(ZONA.bar), violeta: luz(ZONA.frente),
    derrames: Object.fromEntries(Object.entries(ZONA).map(([id, c]) => [id, derrame(c)])),
    fachadas: [fachada('#1c1b2a', 0.17, ['#ffcf8a', '#ffb05a', '#ff8ac8', '#7ad8ff']), fachada('#161b2a', 0.14, ['#ffd9a0', '#7ad8ff', '#c98a45'])],
    costado: costado(), techo: new THREE.MeshBasicMaterial({ color: 0x080a14, fog: false, side: THREE.DoubleSide })
  });
}
const gris = new THREE.Color();
/* Lo que cambia con cada ambiente: cuánto brillan los neones y las ventanas, y cuánto color pierden (gris: 0 a 1) */
export function pintarMateriales({ neon = 1, ventanas = 0.62, gris: apagado = 0, techo }) {
  const tenir = c => { const l = c.r * 0.3 + c.g * 0.5 + c.b * 0.2; return gris.setRGB(l, l, l).lerp(c, 1 - apagado).multiplyScalar(neon); };
  [M.magenta, M.cian, M.oro, M.violeta, M.ampolleta, ...M.haces, ...Object.values(M.derrames)].forEach(m => m.color.copy(tenir(m.userData.color)));
  Object.values(ZONA).forEach((c, i) => M.lamina.userData.hilos[i].copy(tenir(new THREE.Color(c))));
  M.carteles.forEach(m => m.color.setScalar(neon)); // sus letras traen el color puesto
  M.murales.forEach(m => { m.emissiveIntensity = m.userData.brillo * neon; });
  [...M.fachadas, M.costado].forEach(m => { m.emissiveIntensity = ventanas; });
  M.pasarela.emissiveIntensity = ventanas * 0.5;
  M.techo.color.setHex(techo);
}
export function mojarPiso(cuanto) {
  M.piso.roughness = 1.7 - 0.7 * cuanto;
  M.piso.envMapIntensity = 0.25 + 0.25 * cuanto;
  Object.values(M.derrames).forEach(m => { m.opacity = 0.10 + 0.14 * cuanto; });
}
