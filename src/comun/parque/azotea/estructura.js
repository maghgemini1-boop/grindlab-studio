/* La azotea: losa, plataforma central con escaleras a los dos lados, quarters, agua, jardín, ascensor y pista de aterrizaje.
   Coordenadas propias: X crece hacia el este y Z hacia el sur, con el centro en la plataforma. */
import * as THREE from 'three';
import { DECK_H } from '../medidas.js';
import { registerFontTextureRedraw } from '../texturas.js';
import { G, M, resplandor } from './materiales.js';
import { ARMAR, escalera } from './spots.js';
import { azar, entre, ponerEn, rincon } from './taller.js';

export const AZOTEA = { x0: -31, x1: 31, z0: -22, z1: 23 };
export const PLATAFORMA = { x: 8, z: 7 }; // media medida a cada lado del centro
const { x0, x1, z0, z1 } = AZOTEA, PI = Math.PI;

/* Dónde está cada spot y hacia dónde se corre (0 = sur, PI/2 = este, -PI/2 = oeste).
   El cajón va por el borde este, con la ciudad al lado; la baranda, frente al agua. De la plataforma
   se baja recto hacia el este, y con kink hacia el oeste. */
export const LUGARES = {
  ledge: { x: 25.5, z: 1.5, mira: 0 },
  rail: { x: 0.5, z: 14.8, mira: -PI / 2 },
  down_ledge: { x: PLATAFORMA.x + 3.7, z: 3.3, mira: PI / 2 },
  down_rail: { x: PLATAFORMA.x + 3.7, z: -3.3, mira: PI / 2 },
  kink_ledge: { x: -PLATAFORMA.x - 3.7, z: -3.3, mira: -PI / 2 },
  kink_rail: { x: -PLATAFORMA.x - 3.7, z: 3.3, mira: -PI / 2 },
  descanso: { x: -2.6, z: PLATAFORMA.z + 0.28, mira: 0 }
};

function losa(g) {
  const poner = ponerEn(g), ancho = x1 - x0, fondo = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  poner(new THREE.PlaneGeometry(ancho, fondo), M.piso, cx, 0, cz, { rx: -PI / 2 });
  poner.caja(ancho + 0.5, 0.7, fondo + 0.5, M.piedra, cx, -0.36, cz, { recibe: false });
  // Línea de luz bajo el alero
  [[ancho + 0.52, 0.05, cx, z0 - 0.26], [ancho + 0.52, 0.05, cx, z1 + 0.26]].forEach(([w, d, x, z]) => poner.caja(w, 0.03, d, M.calida, x, -0.62, z, { recibe: false }));
  [[x0 - 0.26], [x1 + 0.26]].forEach(([x]) => poner.caja(0.05, 0.03, fondo + 0.52, M.calida, x, -0.62, cz, { recibe: false }));
  // Baranda de vidrio, sin postes: solo un canto fino de metal
  const lado = (ax, az, bx, bz) => {
    const largo = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    poner.caja(largo, 0.10, 0.12, M.piedra, mx, 0.05, mz, { ry });
    const n = Math.max(1, Math.round(largo / 3.1));
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      poner(new THREE.PlaneGeometry(largo / n - 0.03, 1.12), M.vidrio, ax + (bx - ax) * f, 0.66, az + (bz - az) * f, { ry, recibe: false }).renderOrder = 2;
    }
    poner.caja(largo, 0.022, 0.040, M.acero, mx, 1.225, mz, { ry, recibe: false });
  };
  // Arcos de metal incrustados: la señal del lugar, desde el centro hacia los bordes
  [11, 14.4, 17.8, 21.2].forEach((r, i) => poner(new THREE.RingGeometry(r, r + 0.045 - i * 0.004, 160, 1), M.champana, 0, 0.005, 0, { rx: -PI / 2 }));
  const m = 0.18;
  lado(x0 + m, z1 - m, x1 - m, z1 - m);
  lado(x0 + m, z0 + m, x0 + m, z1 - m);
  lado(x1 - m, z0 + m, x1 - m, -15.5); lado(x1 - m, -12.5, x1 - m, z1 - m); // paso a la pista de aterrizaje
  lado(x0 + m, z0 + m, x1 - m, z0 + m);
}

function plataforma(g) {
  const poner = ponerEn(g), { x, z } = PLATAFORMA;
  poner.caja(x * 2, DECK_H - 0.01, z * 2, M.piedra, 0, (DECK_H - 0.01) / 2, 0, { sombra: true });
  poner(new THREE.PlaneGeometry(x * 2, z * 2), M.piso, 0, DECK_H + 0.002, 0, { rx: -PI / 2 });
  [-1, 1].forEach(l => {
    poner.caja(x * 2, 0.03, 0.05, M.champana, 0, DECK_H - 0.008, l * (z + 0.005));
    poner.caja(x * 2 + 14.4, 0.022, 0.020, M.calida, 0, 0.022, l * (z + 0.215), { recibe: false }); // sigue bajo las escaleras
    poner(new THREE.PlaneGeometry(x * 2 + 14.4, 2.4), G.franja, 0, 0.012, l * (z + 0.2), { rx: -PI / 2, recibe: false });
    poner(new THREE.PlaneGeometry(x * 2, 1.1), G.franja, 0, 0.0, l * (z + 0.006), { ry: l > 0 ? 0 : PI, recibe: false });
  });
  // La luz de los aros cae sobre la plataforma
  poner(new THREE.PlaneGeometry(13.5, 13.5), G.suave, 0, DECK_H + 0.008, 0, { rx: -PI / 2, recibe: false });
  poner(new THREE.RingGeometry(5.6, 5.64, 120, 1), M.champana, 0, DECK_H + 0.006, 0, { rx: -PI / 2 });
  // Nombre del lugar, en metal, sobre el muro de la banca
  const placa = texto([['WIRELESS SKYHOOD', 62, 400, 22, 48]], 1024, 96, '#f0cf9c');
  poner(new THREE.PlaneGeometry(3.4, 0.32), placa, 3.4, 0.86, z + 0.004, { recibe: false }).userData.suelta = true;
  escalera(rincon(g, x + 3.7, 0, PI / 2), z * 2, false);
  escalera(rincon(g, -x - 3.7, 0, -PI / 2), z * 2, true);
}

// Quarter: curva continua, con canto de metal y una línea de luz. Mira hacia +Z de su rincón.
const RADIO = 2.2, TARIMA = 0.75, TRAMOS = 22;
function quarter(g, ancho, alto) {
  const poner = ponerEn(g), fin = Math.acos(1 - alto / RADIO), largo = RADIO * Math.sin(fin), perfil = new THREE.Shape();
  perfil.moveTo(0, 0);
  for (let i = 1; i <= TRAMOS; i++) { const a = fin * i / TRAMOS; perfil.lineTo(RADIO * Math.sin(a), RADIO * (1 - Math.cos(a)) - 0.012); }
  perfil.lineTo(largo + TARIMA, alto - 0.012); perfil.lineTo(largo + TARIMA, 0);
  const cuerpo = new THREE.ExtrudeGeometry(perfil, { depth: ancho, bevelEnabled: false });
  cuerpo.rotateY(PI / 2);
  poner(cuerpo, M.piedra, -ancho / 2, 0, 0);
  // Superficie: una sola lámina oscura y lisa
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= TRAMOS; i++) {
    const a = fin * i / TRAMOS, s = Math.sin(a), c = Math.cos(a);
    [-1, 1].forEach(l => { pos.push(l * (ancho / 2 - 0.12), RADIO - (RADIO - 0.006) * c, -(RADIO - 0.006) * s); nor.push(0, c, s); uv.push((l + 1) / 2, i / TRAMOS); });
    if (i < TRAMOS) { const n = i * 2; idx.push(n, n + 1, n + 3, n, n + 3, n + 2); }
  }
  const lamina = new THREE.BufferGeometry();
  lamina.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  lamina.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  lamina.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  lamina.setIndex(idx);
  poner(lamina, M.lamina, 0, 0, 0);
  poner.barra([-ancho / 2, alto, -largo], [ancho / 2, alto, -largo], 0.034, M.champana);
  poner.barra([-ancho / 2 + 0.15, alto - 0.12, -largo + 0.045], [ancho / 2 - 0.15, alto - 0.12, -largo + 0.045], 0.007, M.calida, { recibe: false });
  // Baranda de vidrio en la tarima
  const atras = -largo - TARIMA + 0.06;
  poner(new THREE.PlaneGeometry(ancho - 0.2, 0.95), M.vidrio, 0, alto + 0.475, atras, { recibe: false }).renderOrder = 2;
  poner.caja(ancho - 0.2, 0.022, 0.040, M.acero, 0, alto + 0.96, atras, { recibe: false });
  return largo + TARIMA;
}

function agua(g) {
  const poner = ponerEn(g), a = -21, b = 13.5, c = 18.9, d = z1 - 0.32, y = 0.20, cx = (a + b) / 2, cz = (c + d) / 2;
  poner.caja(b - a, y, 0.30, M.piedra, cx, y / 2, c); // borde bajo hacia el parque; hacia la ciudad no se ve borde
  [a, b].forEach(x => poner.caja(0.30, y, d - c + 0.3, M.piedra, x, y / 2, cz));
  poner(new THREE.PlaneGeometry(b - a - 0.3, d - c - 0.12), M.agua, cx, y - 0.035, cz + 0.03, { rx: -PI / 2 });
  poner.caja(b - a - 0.32, 0.012, 0.012, M.calida, cx, y - 0.028, c + 0.156, { recibe: false });
  // Pasos de piedra que cruzan el agua
  [-14.5, -13.2, -11.9].forEach((x, i) => poner.caja(0.95, 0.06, 0.95, M.piedra, x, y + 0.005, cz - 0.9 + i * 0.75));
  poner(new THREE.PlaneGeometry(b - a, 1.6), resplandor(0x7fd8e6, 0.10), cx, 0.012, c - 0.7, { rx: -PI / 2, recibe: false });
}

// Pino podado en nubes: tronco torcido y copas aplastadas
function pino(g, x, y, z, alto) {
  const poner = ponerEn(g), pts = [[0, 0, 0]];
  let a = 0, b = 0;
  const dir = azar() * 6.3;
  for (let i = 1; i <= 4; i++) { a += Math.cos(dir + i * 0.9) * alto * 0.10; b += Math.sin(dir + i * 0.9) * alto * 0.10; pts.push([a, alto * i / 4, b]); }
  const curva = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  poner(new THREE.TubeGeometry(curva, 14, alto * 0.026, 7), M.tronco, x, y, z);
  const copa = (px, py, pz, r) => {
    const geo = new THREE.SphereGeometry(r, 26, 16), p = geo.attributes.position, f = azar() * 9;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), k = 1 + 0.12 * Math.sin(vx / r * 5 + f) * Math.sin(vz / r * 6 + f) + 0.06 * Math.sin(vx / r * 13 + f) * Math.sin(vz / r * 12 - f) + 0.05 * Math.sin(vy / r * 9 + f);
      p.setXYZ(i, vx * k, vy * (vy > 0 ? 0.44 : 0.20) * k, vz * k);
    }
    geo.computeVertexNormals();
    poner(geo, r > alto * 0.27 ? M.hojas : M.hojasClaras, x + px, y + py, z + pz);
  };
  copa(pts[4][0], alto * 1.02, pts[4][2], alto * 0.36);
  [0.80, 0.60].forEach((t, i) => {
    const c = curva.getPoint(t), an = dir + 2.2 + i * 2.6, l = alto * (0.30 + i * 0.05), q = [c.x + Math.cos(an) * l, c.y + alto * 0.05, c.z + Math.sin(an) * l];
    poner.barra([x + c.x, y + c.y - alto * 0.05, z + c.z], [x + q[0], y + q[1], z + q[2]], alto * 0.013, M.tronco);
    copa(...q, alto * (0.27 - i * 0.02));
  });
}
function jardinera(g, x, z, ancho, fondo, pinos) {
  const poner = ponerEn(g), h = 0.42;
  poner.caja(ancho, h, fondo, M.piedra, x, h / 2, z);
  poner.caja(ancho - 0.16, 0.02, fondo - 0.16, M.tierra, x, h + 0.004, z);
  poner.caja(ancho + 0.02, 0.014, fondo + 0.02, M.calida, x, 0.012, z, { recibe: false });
  [-1, 1].forEach(l => { poner(new THREE.PlaneGeometry(ancho, 1.4), G.franja, x, 0.011, z + l * fondo / 2, { rx: -PI / 2, recibe: false }); poner(new THREE.PlaneGeometry(fondo, 1.4), G.franja, x + l * ancho / 2, 0.011, z, { rx: -PI / 2, rz: PI / 2, recibe: false }); });
  pinos.forEach(([dx, dz, alto]) => poner(new THREE.PlaneGeometry(alto * 1.1, alto * 1.1), G.suave, x + dx, h + 0.02, z + dz, { rx: -PI / 2, recibe: false }));
  const matas = Math.round(ancho * fondo * 1.5);
  for (let i = 0; i < matas; i++) {
    const r = entre(0.16, 0.34), m = poner(new THREE.SphereGeometry(r, 12, 8), i % 3 ? M.hojas : M.hojasClaras, x + entre(-0.5, 0.5) * (ancho - 0.5), h + r * 0.3, z + entre(-0.5, 0.5) * (fondo - 0.5));
    m.scale.y = 0.62;
  }
  pinos.forEach(([dx, dz, alto]) => pino(g, x + dx, h, z + dz, alto));
}

// Texto calado en luz: [texto, alto de letra en px, peso, espacio, y]
function texto(lineas, w, h, color) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const pintar = () => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = color; x.textBaseline = 'middle';
    lineas.forEach(([txt, alto, peso, espacio, y]) => {
      x.font = `${peso} ${alto}px Inter, sans-serif`;
      const anchos = [...txt].map(l => x.measureText(l).width + espacio), total = anchos.reduce((s, a) => s + a, -espacio);
      let px = (w - total) / 2;
      [...txt].forEach((l, i) => { x.fillText(l, px, y); px += anchos[i]; });
    });
    t.needsUpdate = true;
  };
  pintar();
  registerFontTextureRedraw(pintar);
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
}

// Ascensor privado: la única entrada
function acceso(g) {
  const poner = ponerEn(g), w = 7.4, d = 4.6, h = 3.3;
  poner.caja(w, h, d, M.negro, 0, h / 2, 0, { sombra: true });
  poner.caja(w + 1.5, 0.16, d + 1.9, M.piedra, 0, h + 0.10, 0.3);
  [-1, 1].forEach(l => { poner.caja(w + 1.3, 0.014, 0.03, M.calida, 0, h + 0.014, 0.3 + l * (d + 1.7) / 2, { recibe: false }); poner.caja(0.03, 0.014, d + 1.7, M.calida, l * (w + 1.3) / 2, h + 0.014, 0.3, { recibe: false }); });
  // Puerta: solo una rendija de luz y su marco
  poner.caja(1.9, 2.5, 0.03, M.grafito, 0, 1.25, d / 2 + 0.01);
  poner.caja(0.022, 2.44, 0.02, M.blanca, 0, 1.24, d / 2 + 0.03, { recibe: false });
  poner(new THREE.PlaneGeometry(4.6, 4.4), G.calido, 0, 0.013, d / 2 + 0.9, { rx: -PI / 2, recibe: false });
  poner(new THREE.PlaneGeometry(3.4, 3.2), G.calido, 0, 1.4, d / 2 + 0.035, { recibe: false });
  // Lector de acceso
  poner.caja(0.17, 1.12, 0.17, M.grafito, 1.75, 0.56, d / 2 + 0.75, { sombra: true });
  poner.caja(0.12, 0.012, 0.12, M.fria, 1.75, 1.128, d / 2 + 0.75, { recibe: false });
  poner(new THREE.PlaneGeometry(1.5, 0.19), texto([['ACCESO RESTRINGIDO', 40, 500, 12, 40]], 640, 80, '#e9eefc'), -2.35, 1.62, d / 2 + 0.012, { recibe: false }).userData.suelta = true;
}
// Muro de piedra con el nombre del lugar
function nombre(g) {
  const poner = ponerEn(g);
  poner.caja(8.4, 2.3, 0.34, M.marmol, 0, 1.15, 0, { sombra: true });
  poner.caja(8.42, 0.014, 0.36, M.calida, 0, 0.014, 0, { recibe: false });
  poner(new THREE.PlaneGeometry(8.4, 2.2), G.franja, 0, 0.012, 0.3, { rx: -PI / 2, recibe: false });
  const letras = texto([['WIRELESS SKYHOOD', 104, 300, 30, 105], ['NIVEL 94  ·  SOLO MIEMBROS', 30, 500, 13, 212]], 1536, 270, '#ffe7c6');
  poner(new THREE.PlaneGeometry(7.4, 1.3), letras, 0, 1.28, 0.178, { recibe: false }).userData.suelta = true;
}

function banca(g) {
  const poner = ponerEn(g), alto = 0.46, fondo = 0.46, largo = 2.5;
  poner.caja(largo, 0.07, fondo, M.madera, 0, alto - 0.035, 0, { sombra: true });
  poner.caja(largo + 0.02, 0.016, fondo + 0.02, M.champana, 0, alto - 0.078, 0);
  poner.caja(largo - 0.5, alto - 0.09, fondo - 0.2, M.marmol, 0, (alto - 0.09) / 2, -0.06, { sombra: true });
  poner.caja(largo - 0.12, 0.012, 0.012, M.calida, 0, alto - 0.094, fondo / 2 - 0.03, { recibe: false });
  poner(new THREE.PlaneGeometry(largo * 1.5, 1.7), G.calido, 0, 0.014, 0.35, { rx: -PI / 2, recibe: false });
  // Bolso de cuero y manta doblada
  const bolso = new THREE.CapsuleGeometry(0.092, 0.25, 6, 18);
  bolso.rotateZ(PI / 2); bolso.scale(1, 0.92, 1.15);
  poner(bolso, M.cuero, 0.80, alto + 0.082, -0.05, { ry: 0.14, sombra: true });
  poner(new THREE.TorusGeometry(0.075, 0.006, 8, 20, PI), M.cuero, 0.80, alto + 0.155, -0.05, { ry: 0.14 });
  [-0.13, 0.13].forEach(x => poner(new THREE.TorusGeometry(0.096, 0.005, 8, 28), M.champana, 0.80 + x, alto + 0.082, -0.05 - x * 0.14, { ry: PI / 2 + 0.14 }));
  [0, 1, 2].forEach(i => poner.caja(0.40 - i * 0.012, 0.030, 0.32 - i * 0.01, i % 2 ? M.piedra : M.grafito, -0.88, alto + 0.016 + i * 0.030, -0.02, { ry: 0.06 * (i - 1) }));
}

// Pista de aterrizaje: un disco en voladizo unido por una pasarela
function pista(g) {
  const poner = ponerEn(g), r = 7.2, y = -0.05;
  poner(new THREE.CylinderGeometry(r, r - 0.5, 0.5, 72), M.piedra, 0, y - 0.25, 0, { recibe: false });
  poner(new THREE.CircleGeometry(r - 0.12, 72), M.lamina, 0, y + 0.012, 0, { rx: -PI / 2, recibe: false });
  poner(new THREE.TorusGeometry(r - 0.06, 0.028, 8, 96), M.fria, 0, y + 0.02, 0, { rx: PI / 2, recibe: false });
  // El símbolo del lugar: arcos de señal, sin cables
  [1.1, 2.1, 3.1].forEach(q => poner(new THREE.TorusGeometry(q, 0.045, 6, 40, PI * 0.5), M.calida, 0, y + 0.02, 1.4, { rx: PI / 2, rz: PI * 1.25, recibe: false }));
  poner(new THREE.CircleGeometry(0.26, 28), M.calida, 0, y + 0.024, 1.4, { rx: -PI / 2, recibe: false });
  poner(new THREE.CylinderGeometry(0.9, 2.2, 46, 24, 1, true), M.grafito, 0, y - 23.5, 0, { recibe: false });
}

// Aros que flotan sobre la plataforma: la luz del parque, sin postes ni cables
export function aros() {
  const g = new THREE.Group(), aro = (r, grueso, mat, y) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, grueso, 10, 120), mat); m.rotation.x = PI / 2; m.position.y = y; g.add(m); return m; };
  aro(5.6, 0.055, M.calida, 0);
  aro(5.6, 0.10, M.acero, 0.13);
  const chico = aro(3.5, 0.030, M.fria, 0.75);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.42, 8, 90), new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.rotation.x = PI / 2;
  g.add(halo);
  const senal = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0035, 6, 120), new THREE.MeshBasicMaterial({ color: 0xdcecff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  senal.rotation.x = PI / 2;
  g.add(senal);
  return { g, chico, senal };
}

export function armarEstructura(g) {
  losa(g);
  plataforma(g);
  Object.entries(ARMAR).forEach(([id, armar]) => { const { x, z, mira } = LUGARES[id]; armar(rincon(g, x, z, mira)); });
  banca(rincon(g, LUGARES.descanso.x, LUGARES.descanso.z, LUGARES.descanso.mira));
  // Quarters donde parte o termina cada línea: norte (cajón), oeste (kinks) y sureste (baranda)
  quarter(rincon(g, 21.0, z0 + 0.4 + 2.88, 0), 17.6, 1.65);
  quarter(rincon(g, x0 + 0.4 + 2.94, 0, PI / 2), 14.5, 1.8);
  quarter(rincon(g, x1 - 0.4 - 2.76, 17.2, -PI / 2), 9.6, 1.35);
  agua(g);
  acceso(rincon(g, -24.8, -17.6));
  nombre(rincon(g, -13.4, -19.6));
  pista(rincon(g, 43, -14));
  const poner = ponerEn(g);
  poner.caja(6.4, 0.12, 2.6, M.piedra, x1 + 2.6, -0.07, -14, { recibe: false });
  [-1, 1].forEach(l => poner.caja(5.6, 0.014, 0.03, M.calida, x1 + 2.6, 0.0, -14 + l * 1.25, { recibe: false }));
  jardinera(g, -2.2, -19.7, 10.6, 2.2, [[-3.3, 0.1, 2.6], [1.0, -0.2, 3.3], [4.0, 0.2, 2.2]]);
  jardinera(g, 7.9, -19.7, 6.0, 2.2, [[-0.6, 0, 2.9], [2.0, 0.1, 2.1]]);
  jardinera(g, -26.6, 15.4, 5.2, 11.0, [[-0.7, -3.2, 3.4], [0.8, 0.2, 2.6], [-0.4, 3.6, 3.9]]);
  jardinera(g, -28.6, -11.2, 2.6, 4.6, [[0, 0.3, 2.7]]);
  // Tarima de madera junto al agua
  poner.caja(6.6, 0.05, 4.0, M.madera, 17.4, 0.025, 20.8);
}

// Altura del piso en cualquier punto de la azotea; afuera, el vacío
export function piso(x, z) {
  if (x < x0 || x > x1 || z < z0 || z > z1) return Math.hypot(x - 43, z + 14) < 7.2 ? 0 : -200;
  if (Math.abs(z) > PLATAFORMA.z) return 0;
  const lejos = Math.abs(x) - PLATAFORMA.x;
  if (lejos <= 0) return DECK_H;
  if (lejos >= 7.4) return 0;
  if (x > 0) return DECK_H * (1 - lejos / 7.4) + 0.12;
  if (lejos < 2.9) return DECK_H - (DECK_H / 2) * (lejos / 2.9) + 0.12;
  return lejos < 4.5 ? DECK_H / 2 : (DECK_H / 2) * (1 - (lejos - 4.5) / 2.9) + 0.12;
}
