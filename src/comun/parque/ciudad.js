// La ciudad alrededor del parque: edificios, locales, publicidad de neón y sus reflejos en el piso mojado.
// Todo va sin luces propias y unido en pocas mallas, para que no pese en celular.
import * as THREE from 'three';
import { DECK_EDGE_X, DECK_H, PARK_MAX_X, PARK_MIN_X } from './medidas.js';
import { scene } from './escena.js';
import { createGlowTexture } from './texturas.js';
import { texLetreros, valla, vertical } from './letreros.js';

// Azar propio y fijo: la ciudad sale igual en cada visita
let semilla = 20261;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const entre = (a, b) => a + (b - a) * azar();

const IZQ = PARK_MIN_X - 4, DER = PARK_MAX_X + 4, FONDO = -27, FRENTE = 23.5;

// Acumula cuadros con posición, textura y color, y los entrega como una sola malla
export function acumulador() {
  const pos = [], uv = [], col = [], idx = [];
  return {
    cuadro(centro, derecha, arriba, zonaUv, colores) {
      const n = pos.length / 3, [u0, v0, u1, v1] = zonaUv;
      [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]].forEach(([a, b, u, v], k) => {
        pos.push(centro.x + derecha.x * a + arriba.x * b, centro.y + derecha.y * a + arriba.y * b, centro.z + derecha.z * a + arriba.z * b);
        uv.push(u, v);
        const c = Array.isArray(colores) ? colores[k < 2 ? 0 : 1] : colores;
        col.push(c.r, c.g, c.b);
      });
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    malla(material, orden = 0) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, material);
      m.renderOrder = orden;
      scene.add(m);
      return m;
    }
  };
}
const ARRIBA = new THREE.Vector3(0, 1, 0);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Fachada con ventanas: algunas encendidas, casi todas a oscuras
function texturaFachada() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#10131c'; x.fillRect(0, 0, 512, 512);
  for (let f = 0; f < 12; f++) {
    x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(0, f * 42.67, 512, 5);
    for (let k = 0; k < 16; k++) {
      const luz = azar(), wx = k * 32 + 7, wy = f * 42.67 + 12;
      x.fillStyle = luz > 0.93 ? '#ffd9a0' : luz > 0.87 ? '#c98a45' : luz > 0.83 ? '#5fb6d9' : luz > 0.6 ? '#1a2130' : '#090c13';
      x.fillRect(wx, wy, 18, 23);
      if (luz > 0.83) { // persiana a medias o alguien mirando
        x.fillStyle = 'rgba(5,6,10,0.72)';
        if (azar() > 0.45) for (let p = 0; p < 4; p++) x.fillRect(wx, wy + p * 4, 18, 2);
        if (azar() > 0.7) { x.beginPath(); x.arc(wx + 9, wy + 12, 3.4, 0, 7); x.fill(); x.fillRect(wx + 4, wy + 15, 10, 8); }
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// Locales a nivel de calle: es lo que más se ve con la cámara normal
function texturaLocales() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#07080d'; x.fillRect(0, 0, 1024, 128);
  const luces = ['#ffb238', '#27e1ff', '#ff3fa4', '#f3ead8', '#ff2e4c', '#a974ff'];
  for (let i = 0; i < 8; i++) {
    const a = i * 128 + 8, color = luces[i % luces.length];
    if (i % 4 === 2) { // cortina metálica cerrada
      x.fillStyle = '#141821'; x.fillRect(a, 30, 112, 98);
      x.fillStyle = '#090b11'; for (let y = 34; y < 128; y += 7) x.fillRect(a, y, 112, 2);
    } else {
      const g = x.createLinearGradient(0, 30, 0, 128);
      g.addColorStop(0, color); g.addColorStop(1, '#0b0c12');
      x.globalAlpha = 0.62; x.fillStyle = g; x.fillRect(a, 32, 112, 96); x.globalAlpha = 1;
      x.fillStyle = '#07080d'; x.fillRect(a + 36, 32, 4, 96); x.fillRect(a + 76, 32, 4, 96);
      x.beginPath(); x.arc(a + 56, 82, 8, 0, 7); x.fill(); x.fillRect(a + 46, 90, 20, 38);
    }
    x.shadowColor = color; x.shadowBlur = 12; x.fillStyle = color; x.fillRect(a, 20, 112, 5); x.shadowBlur = 0;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

const fachadaMat = new THREE.MeshBasicMaterial({ map: texturaFachada(), vertexColors: true });
const localesMat = new THREE.MeshBasicMaterial({ map: texturaLocales(), vertexColors: true });
const letreroMat = new THREE.MeshBasicMaterial({ map: texLetreros, vertexColors: true, fog: false });
const falladoMat = letreroMat.clone();
const haloTex = createGlowTexture('rgba(255,255,255,0.55)', 'rgba(255,255,255,0.15)');
const halo = opacity => new THREE.MeshBasicMaterial({ map: haloTex, vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const haloMat = halo(0.5), haloFalladoMat = halo(0.5), reflejoMat = halo(0.4);

const fachadas = acumulador(), locales = acumulador(), letreros = acumulador(), fallados = acumulador();
const halos = acumulador(), halosFallados = acumulador(), reflejos = acumulador();

// Edificio: cuatro caras; abajo recibe el resplandor de la calle y arriba se pierde en la noche
function edificio(x, z, w, h, d, tono) {
  const abajo = tono.clone().multiplyScalar(1.5), alto = tono.clone().multiplyScalar(0.62), du = azar(), dv = Math.floor(azar() * 12) / 12;
  [[0, 1, w, d], [0, -1, w, d], [1, 0, d, w], [-1, 0, d, w]].forEach(([nx, nz, ancho, fondo]) => {
    const der = v3(nz, 0, -nx).multiplyScalar(ancho / 2);
    fachadas.cuadro(v3(x + nx * fondo / 2, h / 2, z + nz * fondo / 2), der, v3(0, h / 2, 0), [du, dv, du + ancho / 24, dv + h / 36], [abajo, alto]);
  });
}
const TONOS = [0x8f9bb8, 0xa38fb5, 0x7fa0ab, 0xb09a90].map(c => new THREE.Color(c));
const tono = () => TONOS[Math.floor(azar() * TONOS.length)];
function cuadra(desde, hasta, poner) {
  for (let a = desde; a < hasta;) {
    const w = entre(7, 11.5);
    poner(a + w / 2, w - 0.35, entre(11, 21), tono());
    a += w;
  }
}
cuadra(-31, 30, (z, w, h, t) => edificio(IZQ - 4.5, z, 9, h, w, t));
cuadra(-31, 30, (z, w, h, t) => edificio(DER + 4.5, z, 9, h, w, t));
cuadra(IZQ, DER, (x, w, h, t) => edificio(x, FONDO - 4.5, w, h, 9, t));
cuadra(IZQ, DER, (x, w, h, t) => edificio(x, FRENTE + 4.5, w, h, 9, t));
// Segunda línea, más alta y borrosa por la bruma
for (let i = 0; i < 16; i++) {
  const a = i / 16 * Math.PI * 2 + entre(-0.1, 0.1);
  edificio(7.75 + Math.cos(a) * entre(43, 47), -1.5 + Math.sin(a) * entre(41, 46), entre(8, 13), entre(24, 38), entre(8, 13), tono().clone().multiplyScalar(0.75));
}

const BLANCO = new THREE.Color(0xffffff);
// Locales: una franja iluminada por cada costado
[[IZQ + 0.06, 0, -3, 0, 1, 56], [DER - 0.06, 0, -3, 0, -1, 56], [7.75, 0, FONDO + 0.06, 1, 0, 56]].forEach(([x, , z, porX, haciaX, largo]) => {
  const der = porX ? v3(largo / 2, 0, 0) : v3(0, 0, -haciaX * largo / 2);
  const y = porX || haciaX < 0 ? DECK_H + 1.4 : 1.5; // al otro lado de la plataforma, la calle va más alta
  locales.cuadro(v3(x, y, z), der, v3(0, 1.5, 0), [0, 0, largo / 24, 1], BLANCO);
});

// Letrero: placa, halo de color y reflejo alargado en el piso
function letrero(arte, x, y, z, w, h, giro, { fallado = false, reflejo = 0 } = {}) {
  const color = new THREE.Color(arte.color), der = v3(w / 2, 0, 0).applyAxisAngle(ARRIBA, giro), frente = v3(0, 0, 1).applyAxisAngle(ARRIBA, giro);
  const c = v3(x, y, z);
  (fallado ? fallados : letreros).cuadro(c, der, v3(0, h / 2, 0), arte.uv, BLANCO);
  fachadas.cuadro(c.clone().addScaledVector(frente, -0.12), der.clone().multiplyScalar(-1.03), v3(0, h / 2 + 0.06, 0), [0, 0, 0.01, 0.01], new THREE.Color(0x10131c)); // reverso
  (fallado ? halosFallados : halos).cuadro(c.clone().addScaledVector(frente, 0.06), der.clone().multiplyScalar(w > h ? 1.7 : 2.6), v3(0, h * 0.82, 0), [0, 0, 1, 1], color);
  if (reflejo) {
    const largo = 5.5, p = c.clone().addScaledVector(frente, reflejo + largo);
    const enTarima = p.x > DECK_EDGE_X && p.z < -3.7;
    p.y = (enTarima ? DECK_H : 0) + 0.02;
    reflejos.cuadro(p, der.clone().setY(0).normalize().multiplyScalar(Math.max(1.6, w * 0.55)), frente.clone().multiplyScalar(-largo), [0, 0, 1, 1], color);
  }
}
// Para armar otra ciudad con lo mismo (el parque grande del juego)
export const pinturas = { fachadaMat, localesMat, letreroMat, falladoMat, haloMat, haloFalladoMat, reflejoMat };
const PI2 = Math.PI / 2;
// Vallas grandes sobre los techos bajos y en las fachadas
letrero(valla(0), IZQ + 0.35, 6.6, -13.6, 8.0, 5.0, PI2, { reflejo: 3.4 });
letrero(valla(3), IZQ + 0.35, 6.2, 5.6, 7.4, 4.6, PI2, { reflejo: 3.4 });
letrero(valla(4), DER - 0.35, 7.2, 14.0, 7.6, 4.75, -PI2, { reflejo: 3.4 });
letrero(valla(2), DER - 0.35, 7.4, -4.2, 7.6, 4.75, -PI2, { reflejo: 3.4 });
letrero(valla(1), -11.5, 6.6, FONDO + 0.35, 7.8, 4.9, 0, { reflejo: 6 });
letrero(valla(5), 6.6, 7.4, FONDO + 0.35, 7.8, 4.9, 0, { reflejo: 6 });
letrero(valla(6), 24.4, 7.2, FONDO + 0.35, 7.6, 4.75, 0, { reflejo: 6, fallado: true });
letrero(valla(7), -7.4, 8.6, FRENTE - 0.35, 7.2, 4.5, Math.PI);
letrero(valla(4), 22.6, 8.6, FRENTE - 0.35, 7.2, 4.5, Math.PI);
// Verticales en las esquinas, girados hacia la pista
[[0, IZQ + 0.9, -21.5, 1.15], [1, IZQ + 0.9, -5.0, 1.0, true], [2, IZQ + 0.9, 12.9, 1.3], [5, IZQ + 0.9, 17.8, 1.7],
  [6, DER - 0.9, -20.5, -1.15], [3, DER - 0.9, -12.6, -1.0], [7, DER - 0.9, 4.4, -1.2, true], [10, DER - 0.9, 8.4, -1.4],
  [8, -18.6, FONDO + 0.9, 0.5], [9, -4.6, FONDO + 0.9, -0.3], [4, 0.6, FONDO + 0.9, 0.25], [11, 14.4, FONDO + 0.9, -0.25], [0, 31.8, FONDO + 0.9, -0.5]
].forEach(([i, x, z, giro, fallado]) => letrero(vertical(i), x, entre(5.0, 6.4), z, 1.35, 5.4, giro, { fallado: Boolean(fallado), reflejo: Math.abs(x) > 15 && z > FONDO + 2 ? 3 : 5.4 }));

fachadas.malla(fachadaMat);
locales.malla(localesMat);
letreros.malla(letreroMat);
fallados.malla(falladoMat);
halos.malla(haloMat, 1);
halosFallados.malla(haloFalladoMat, 1);
const mallaReflejos = reflejos.malla(reflejoMat, 1);
mallaReflejos.material.polygonOffset = true; mallaReflejos.material.polygonOffsetFactor = -3; mallaReflejos.material.polygonOffsetUnits = -3;

// tinte: color de los edificios según el ambiente; fachada: cuánta luz reciben; neon: filtro de los letreros; mojado: 0 a 1, cuánto refleja el piso
export const ciudad = {
  brillo: 1, mojado: 1, neon: new THREE.Color(0xffffff),
  pintar({ tinte, brillo, neon = 0xffffff, fachada = 1 }) {
    fachadaMat.color.setHex(tinte).multiplyScalar(fachada);
    this.brillo = brillo;
    localesMat.color.setScalar(brillo);
    this.neon.setHex(neon);
    localesMat.color.multiply(this.neon);
    letreroMat.color.copy(this.neon).multiplyScalar(brillo);
    haloMat.opacity = 0.5 * brillo;
    this.mojar(this.mojado);
  },
  mojar(cuanto) { this.mojado = cuanto; reflejoMat.opacity = (0.08 + 0.34 * cuanto) * this.brillo; }
};
// Los letreros fallados parpadean a ratos, como un tubo gastado
export function animarCiudad(seg) {
  const corte = Math.sin(seg * 0.9) + Math.sin(seg * 2.3) > 1.25 && Math.sin(seg * 31) * Math.sin(seg * 17) > 0.1;
  const luz = (corte ? 0.28 : 1) * ciudad.brillo;
  falladoMat.color.copy(ciudad.neon).multiplyScalar(luz);
  haloFalladoMat.opacity = 0.5 * luz;
}
