/* Lo que pusieron los bohemios en Localhost Skatepub: el bar con vista al bowl, el DJ bajo el letrero grande, el Root Lounge y la escoba trofeo.
   Es solo ambiente: el bar y el salón quedan detrás de los muros, y el DJ sobre el bloque del centro. Nada de esto se patina.
   Las medidas van en las coordenadas del dibujo (ver trazado.js). */
import * as THREE from 'three';
import { azar, entre, ponerEn } from '../piezas/taller.js';
import { cartel, cartelVertical, conLetras, materialDeCartel } from './letreros.js';
import { M } from './materiales.js';
import { FONDO, X, Z } from './trazado.js';

const ALTO = 3.2, en = (x, y, z) => [X(x), y, Z(z)], sola = { recibe: false }; // ALTO: el piso del bar y del salón, a la altura de los muros
const cilindro = (r, h, lados = 18, r2 = r) => new THREE.CylinderGeometry(r, r2, h, lados);
const GOLPE = 124 / 60; // golpes por segundo de la música

// Piso de un balcón con baranda de vidrio. mira: hacia qué lado queda el parque (1 o -1)
function balcon(poner, x, borde, z0, z1, ancho, piso, luz) {
  const z = (z0 + z1) / 2, L = z1 - z0, tramos = Math.round(L / 2.4);
  poner.caja(ancho, 0.3, L, M.concreto, ...en(x, ALTO - 0.15, z), sola);
  poner.caja(ancho - 0.2, 0.03, L - 0.2, piso, ...en(x, ALTO + 0.02, z), sola);
  for (let i = 0; i <= tramos; i++) poner.caja(0.06, 1.05, 0.06, M.bronce, ...en(borde, ALTO + 0.52, z0 + L * i / tramos), sola);
  poner.caja(0.08, 0.07, L, M.bronce, ...en(borde, ALTO + 1.06, z), sola);
  poner.caja(0.03, 0.85, L, M.vidrio, ...en(borde, ALTO + 0.52, z), sola).renderOrder = 2;
  poner.caja(0.05, 0.05, L, luz, ...en(borde + Math.sign(28 - borde) * 0.06, ALTO + 0.02, z), sola);
}
function bar(g) {
  const poner = ponerEn(g), z0 = 19.8, z = 30.2, L = 13, y = ALTO, luz = (zona, w, h, x, alto, cz) => { poner(new THREE.PlaneGeometry(w, h), M.derrames[zona], ...en(x, alto, cz), { ry: Math.PI / 2, recibe: false }).renderOrder = 1; };
  balcon(poner, -4.2, 0, z0, FONDO - 0.2, 8.4, M.tabla, M.cian);
  // La barra
  poner.caja(0.75, 1.08, L, M.negro, ...en(-4.1, y + 0.54, z), sola); poner.caja(1, 0.09, L + 0.3, M.madera, ...en(-4.1, y + 1.12, z), sola);
  poner.caja(0.05, 0.06, L, M.oro, ...en(-3.71, y + 0.95, z), sola); poner.caja(0.05, 0.05, L, M.magenta, ...en(-3.71, y + 0.1, z), sola);
  for (let i = 0; i < 17; i++) poner.caja(0.03, 0.62, 0.06, M.bronce, ...en(-3.7, y + 0.52, z - L / 2 + 0.45 + i * 0.757), sola);
  for (let i = 0; i < 9; i++) { const a = z - L / 2 + 1 + i * 1.38; poner(cilindro(0.21, 0.09), M.cuero, ...en(-2.9, y + 0.78, a), sola); poner.barra(en(-2.9, y, a), en(-2.9, y + 0.74, a), 0.03, M.bronce, sola, 6); poner(cilindro(0.2, 0.03, 14), M.bronce, ...en(-2.9, y + 0.05, a), sola); }
  // Las repisas, con las botellas alumbradas por detrás
  const fondo = conLetras(8, 128, (t, a, b) => { const c = t.createLinearGradient(0, 0, 0, b); c.addColorStop(0, '#4a1a0a'); c.addColorStop(0.5, '#a8712c'); c.addColorStop(1, '#521c0c'); t.fillStyle = c; t.fillRect(0, 0, a, b); });
  poner(new THREE.PlaneGeometry(L, 2.7), materialDeCartel(fondo), ...en(-7.4, y + 2.05, z), { ry: Math.PI / 2, recibe: false });
  for (let r = 0; r < 4; r++) {
    const alto = y + 0.95 + r * 0.62;
    poner.caja(0.42, 0.045, L, M.madera, ...en(-7.15, alto, z), sola); poner.caja(0.03, 0.03, L, M.oro, ...en(-6.94, alto - 0.03, z), sola);
    for (let i = 0; i < 46; i++) {
      const falta = azar() < 0.12, h = entre(0.24, 0.4), m = M.botellas[Math.floor(azar() * M.botellas.length)], a = z - L / 2 + 0.2 + i * 0.275;
      if (falta) continue;
      poner(cilindro(0.055, h, 7, 0.06), m, ...en(-7.12, alto + h / 2 + 0.02, a), sola); poner(cilindro(0.02, 0.12, 5, 0.03), m, ...en(-7.12, alto + h + 0.07, a), sola);
    }
  }
  // Techo del bar, con ampolletas colgando
  poner.caja(3.6, 0.14, L + 1, M.negro, ...en(-5.6, y + 3.75, z), sola); poner.caja(0.06, 0.12, L + 1, M.magenta, ...en(-3.78, y + 3.75, z), sola);
  [-1, 1].forEach(s => poner.caja(0.1, 3.7, 0.1, M.bronce, ...en(-3.9, y + 1.85, z + s * (L / 2 + 0.3)), sola));
  for (let i = 0; i < 6; i++) { const a = z - 5.2 + i * 2.08; poner.barra(en(-4.1, y + 3.7, a), en(-4.1, y + 2.75, a), 0.012, M.acero, sola, 4); poner(new THREE.SphereGeometry(0.14, 12, 8), M.ampolleta, ...en(-4.1, y + 2.65, a), sola); luz('bar', 2.4, 2.4, -4.0, y + 2.65, a); }
  cartel(g, 'THE BAR', 'bar', 5, 1.15, [-3.7, y + 4.5, z], Math.PI / 2, { peso: 600 });
  // La escoba trofeo: con ella limpiaron el lugar
  const e = 21.9;
  poner.caja(0.12, 2.5, 2.5, M.negro, ...en(-7.6, y + 2.1, e), sola);
  [-1.28, 1.28].forEach(d => poner.caja(0.06, 2.7, 0.08, M.bronce, ...en(-7.5, y + 2.1, e + d), sola)); [0.78, 3.42].forEach(d => poner.caja(0.06, 0.08, 2.6, M.bronce, ...en(-7.5, y + d, e), sola));
  poner.barra(en(-7.35, y + 3.2, e - 0.55), en(-7.35, y + 1.55, e + 0.35), 0.035, M.madera, sola, 8);
  poner(cilindro(0.1, 0.62, 12, 0.3), M.paja, ...en(-7.35, y + 1.28, e + 0.49), { rx: -0.5, recibe: false });
  luz('bar', 3.8, 3.8, -7.3, y + 2.1, e);
  // Repisa de atrás y muros del balcón, para que no quede en el aire
  poner.caja(0.2, 4.2, FONDO - z0, M.concreto, ...en(-8.3, y + 2.1, (z0 + FONDO) / 2), sola);
}
function salon(g) {
  const poner = ponerEn(g), y = ALTO, z = 27;
  balcon(poner, 59.6, 56.1, z - 9.5, z + 9.5, 7, M.alfombra, M.magenta);
  [20.6, 27, 33.4].forEach(a => {
    poner.caja(1, 0.42, 3.6, M.cuero, ...en(61.4, y + 0.3, a), sola); poner.caja(0.32, 1.05, 3.6, M.cuero, ...en(61.95, y + 0.6, a), sola);
    [-1.75, 1.75].forEach(d => poner.caja(1.2, 0.7, 0.26, M.cuero, ...en(61.4, y + 0.42, a + d), sola));
    poner(cilindro(0.5, 0.05, 22), M.bronce, ...en(59.7, y + 0.5, a), sola); poner.barra(en(59.7, y, a), en(59.7, y + 0.5, a), 0.05, M.bronce, sola, 8);
    poner(new THREE.SphereGeometry(0.09, 10, 8), M.ampolleta, ...en(59.7, y + 0.62, a), sola);
    poner(new THREE.PlaneGeometry(3, 3), M.derrames.bar, ...en(59.7, y + 0.56, a), { rx: -Math.PI / 2, recibe: false }).renderOrder = 1;
  });
  poner.caja(0.2, 4.6, 19, M.concreto, ...en(63, y + 2.3, z), sola);
  // La cuerda de la entrada
  [22.2, 23.8, 25.4].forEach((a, i) => { poner.barra(en(57.4, y, a), en(57.4, y + 0.95, a), 0.03, M.bronce, sola, 8); poner(new THREE.SphereGeometry(0.06, 10, 8), M.bronce, ...en(57.4, y + 0.98, a), sola); if (i) for (let k = 0; k < 6; k++) { const p = q => { const u = q / 6; return en(57.4, y + 0.88 - 0.9 * u * (1 - u), a - 1.6 + 1.6 * u); }; poner.barra(p(k), p(k + 1), 0.025, M.cuero, sola, 5); } });
  cartel(g, 'ROOT LOUNGE', 'bowl', 5.4, 1.2, [62.85, y + 3.2, z], -Math.PI / 2, { fuente: 'Chakra Petch' });
}
/* El DJ, y sobre él el nombre del lugar. Devuelve cómo laten los parlantes y el ecualizador */
function escenario(g) {
  const poner = ponerEn(g), cx = 32.4, latidos = [];
  poner.caja(7.2, 0.12, 3.1, M.bronce, ...en(cx, 3.14, 1.6));
  poner.caja(2.7, 1.05, 0.8, M.negro, ...en(cx, 3.7, 2.5)); poner.caja(2.9, 0.07, 1, M.bronce, ...en(cx, 4.25, 2.5));
  [-0.75, 0.75].forEach(d => { poner(cilindro(0.27, 0.05, 26), M.negro, ...en(cx + d, 4.32, 2.5)); poner(cilindro(0.09, 0.06, 14), M.magenta, ...en(cx + d, 4.33, 2.5), sola); });
  poner.caja(0.55, 0.09, 0.5, M.acero, ...en(cx, 4.33, 2.5));
  // Ecualizador: ocho momentos en una sola imagen, uno por medio golpe
  const eq = conLetras(1024, 256, (t, a, b) => {
    const c = t.createLinearGradient(0, b / 2, 0, 0), alto = b / 2; c.addColorStop(0, '#19e3ff'); c.addColorStop(0.55, '#8a4dff'); c.addColorStop(1, '#ff2fa8');
    t.fillStyle = '#0a0912'; t.fillRect(0, 0, a, b);
    for (let k = 0; k < 8; k++) { t.save(); t.translate((k % 4) * a / 4, k < 4 ? 0 : alto); t.fillStyle = c; for (let i = 0; i < 20; i++) { const v = 0.12 + 0.8 * Math.abs(Math.sin(i * 0.7 + k * 1.9) * Math.cos(i * 0.31 + k)); t.fillRect(5 + i * 12.4, alto * (1 - v), 9, alto * v); } t.restore(); }
  });
  eq.repeat.set(0.25, 0.5);
  poner(new THREE.PlaneGeometry(2.6, 0.95), materialDeCartel(eq), ...en(cx, 3.7, 2.92), sola);
  // Parlantes
  const aro = new THREE.TorusGeometry(0.64, 0.028, 6, 30), cono = cilindro(0.6, 0.12, 26, 0.34);
  [-2.55, 2.55].forEach(d => {
    poner.caja(1.7, 3.4, 1.2, M.negro, ...en(cx + d, 4.9, 1.9), { sombra: true }); poner.caja(1.3, 0.36, 0.1, M.acero, ...en(cx + d, 6.3, 2.5));
    [4.0, 5.4].forEach(y => {
      poner(aro, M.magenta, ...en(cx + d, y, 2.52), sola);
      const late = new THREE.Group(); late.position.set(...en(cx + d, y, 2.52)); g.add(late);
      const p = ponerEn(late); p(cono, M.acero, 0, 0, 0, { rx: Math.PI / 2 }).userData.suelta = true; p(new THREE.SphereGeometry(0.2, 12, 8), M.equipo, 0, 0, 0.03).userData.suelta = true;
      latidos.push(late);
    });
  });
  // El nombre
  [-3.4, 3.4].forEach(d => poner.caja(0.14, 7, 0.14, M.acero, ...en(cx + d, 6.7, 0.9)));
  poner.caja(11.6, 3.3, 0.18, M.negro, ...en(cx, 8.7, 0.95)); [7.02, 10.38].forEach(y => poner.caja(11.8, 0.1, 0.24, M.bronce, ...en(cx, y, 0.95)));
  cartel(g, 'LOCALHOST', 'tubo', 10.9, 1.95, [cx, 9.35, 1.1], 0, { fuente: 'Chakra Petch' }); cartel(g, 'SKATEPUB', 'bar', 7.6, 1.35, [cx, 7.8, 1.1], 0, { fuente: 'Chakra Petch', peso: 600 });
  // Haces de luz hacia las pasarelas
  const haces = [[-0.5, 0], [-0.2, 1], [0.2, 2], [0.5, 0]].map(([a, i]) => { const h = new THREE.Group(); h.position.set(...en(cx, 6.7, 2)); h.rotation.z = -a; g.add(h); const m = ponerEn(h)(new THREE.CylinderGeometry(1.5, 0.06, 16, 18, 1, true), M.haces[i], 0, 8, 0, sola); m.userData.suelta = true; m.renderOrder = 3; return [h, a]; });
  return seg => {
    const golpe = seg * GOLPE, fuerza = Math.exp(-(golpe % 1) * 5), k = Math.floor(golpe * 2) % 8;
    latidos.forEach((l, i) => l.scale.setScalar(1 + (i % 2 ? 0.05 : 0.10) * fuerza));
    eq.offset.set((k % 4) * 0.25, k < 4 ? 0.5 : 0);
    haces.forEach(([h, a], i) => { h.rotation.z = -a + 0.16 * Math.sin(seg * 0.5 + i * 1.7); h.rotation.x = 0.10 * Math.sin(seg * 0.37 + i); });
  };
}
// Guirnaldas de ampolletas, del bar y del salón al letrero
function guirnaldas(g) {
  const poner = ponerEn(g), brillos = [];
  const cuelga = (a, b, cae, n) => {
    const p = k => { const u = k / n; return en(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - cae * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u); };
    for (let k = 0; k < n; k++) {
      poner.barra(p(k), p(k + 1), 0.018, M.negro, sola, 4);
      if (k) { const [x, y, z] = p(k); poner(new THREE.SphereGeometry(0.1, 8, 6), M.ampolleta, x, y - 0.13, z, sola); brillos.push(x, y - 0.13, z); }
    }
  };
  cuelga([-3.8, ALTO + 3.8, 24], [26.6, 10.4, 1], 2.8, 22); cuelga([-3.8, ALTO + 3.8, 36.5], [26.6, 7.1, 1], 1.6, 26); cuelga([62, ALTO + 3.6, 18.4], [38.2, 10.4, 1], 2.6, 18); cuelga([62, ALTO + 3.6, 35.6], [38.2, 7.1, 1], 1.6, 24);
  const puntos = new THREE.BufferGeometry();
  puntos.setAttribute('position', new THREE.Float32BufferAttribute(brillos, 3));
  g.add(new THREE.Points(puntos, M.halo));
}
// Los que no cumplieron la regla: caras inventadas, tachadas
function expulsados(g) {
  const caras = Array.from({ length: 16 }, () => entre(-0.14, 0.14));
  const map = conLetras(1536, 505, (t, a, b) => caras.forEach((giro, i) => {
    t.save(); t.translate(85 + (i % 8) * 190 + (i > 7 ? 36 : 0), i > 7 ? b * 0.75 : b * 0.26); t.rotate(giro);
    const r = (c, ...l) => { t.fillStyle = c; t.fillRect(...l); }, media = (c, ...l) => { t.fillStyle = c; t.beginPath(); t.arc(...l); t.fill(); };
    r('#cfc8ba', -66, -84, 132, 168); r(['#22384e', '#4e2238', '#22503e', '#4e3c22'][i % 4], -55, -73, 110, 116);
    media('#b8937a', 0, -20, 25, 0, 7); media(['#1c1a22', '#7a3a1c', '#c9a24a'][i % 3], 0, -28, 27, 3.1, 6.3); r('#1a1822', -32, 6, 64, 37);
    t.strokeStyle = '#ff2440'; t.lineWidth = 13; t.beginPath(); t.moveTo(-50, -66); t.lineTo(50, 48); t.moveTo(50, -66); t.lineTo(-50, 48); t.stroke(); t.restore();
  }));
  const m = materialDeCartel(map); m.userData.fotos = true;
  ponerEn(g)(new THREE.PlaneGeometry(7.6, 2.5), m, ...en(55.9, 1.55, 26.4), { ry: -Math.PI / 2, recibe: false }).renderOrder = 2;
}
export function armarPub(g) {
  bar(g); salon(g); guirnaldas(g); expulsados(g);
  const latir = escenario(g);
  cartel(g, "KEEP IT CLEAN OR DON'T COME BACK", 'tubo', 12.6, 1.05, [0.1, 1.72, 29.9], Math.PI / 2, { ancho: 1536 });
  cartel(g, '127.0.0.1', 'bowl', 3.4, 0.9, [-2.9, 7.3, 12], Math.PI / 2, { fuente: 'Chakra Petch' });
  [['HOTEL', 'bowl', 5], ['RAMEN', 'tubo', 20], ['RECORDS', 'bar', 45], ['TATTOO', 'frente', 53.4]].forEach(([t, zona, x]) => cartelVertical(g, t, zona, 1.5, 5.6, [x, 8.3, -1.6]));
  return latir;
}
