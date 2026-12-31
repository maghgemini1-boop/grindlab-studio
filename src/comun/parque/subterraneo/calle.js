// La calle: niveles, escaleras, canal, río, spots, quarters, banca, y los edificios a cada lado
import { corridoDe, largoDeBanca } from '../banca.js';
import * as THREE from 'three';
import { lienzo } from '../piezas/lienzos.js';
import { crearSpots } from '../piezas/spots.js';
import { azar, entre, ponerEn, rincon } from '../piezas/taller.js';
import { registerFontTextureRedraw } from '../texturas.js';
import { edificio } from './fachadas.js';
import { arco, brillos, caneria, farol, maranas, puente, reja, tuboPor, voluta } from './hierro.js';
import { alumbrar, LUZ } from './horno.js';
import { A_MANO, nombreAMano } from './letreros.js';
import { G, M } from './materiales.js';
import { aguaEn, BAJA1, BAJA2, CANAL, ESTE, LUGARES, NIVEL, nivelEn, OESTE, TECHO, TIENDAS, Z0, Z1 } from './trazado.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

function suelos(g, spots) {
  const poner = ponerEn(g), ancho = ESTE - CANAL + 0.3, cx = (ESTE + CANAL - 0.3) / 2;
  const tramo = (a, b, y) => poner(new THREE.PlaneGeometry(ancho, b - a), M.calle, cx, y, (a + b) / 2, { rx: -PI / 2 });
  tramo(Z0 - 1, BAJA1[0], NIVEL[0]); tramo(BAJA1[1] - 3.5, BAJA2[0], NIVEL[1]); tramo(BAJA2[1] - 3.5, Z1, NIVEL[2]); // cada piso se mete bajo la escalera
  spots.escalera(rincon(g, cx, -16.3, 0, NIVEL[1]), ancho - 0.4, false);
  spots.escalera(rincon(g, cx, 15.7, 0, NIVEL[2]), ancho - 0.4, true);
  poner.caja(ancho - 0.4, 0.22, 0.06, M.piedra, cx, NIVEL[1] - 0.111, BAJA2[0] - 0.02); // contrahuella del primer escalón
  // Borde del canal: solera, reja con curvas y postes con bola
  const xs = CANAL + 0.05, borde = [[Z0, NIVEL[0]], [BAJA1[0], NIVEL[0]], [BAJA1[1], NIVEL[1]], [BAJA2[0], NIVEL[1]], [14.9, 0.74], [16.5, 0.74], [BAJA2[1], 0], [Z1, 0]];
  for (let i = 0; i < borde.length - 1; i++) {
    const [z0, y0] = borde[i], [z1, y1] = borde[i + 1], l = Math.hypot(z1 - z0, y1 - y0), n = Math.max(1, Math.round((z1 - z0) / 3.6));
    poner.caja(0.42, 0.26, l, M.piedra, xs, (y0 + y1) / 2 + 0.12, (z0 + z1) / 2, { rx: Math.atan2(y0 - y1, z1 - z0) });
    reja(poner, [xs, y0 + 0.22, z0], [xs, y1 + 0.22, z1], 0.86, M.rejaReal, 1.7);
    for (let k = 0; k < n; k++) { const z = z0 + (z1 - z0) * k / n, y = y0 + (y1 - y0) * k / n; poner(new THREE.CylinderGeometry(0.05, 0.07, 1.25, 8), M.fierro, xs, y + 0.8, z); poner(new THREE.SphereGeometry(0.09, 10, 8), M.laton, xs, y + 1.47, z); }
  }
  // Remate del embarcadero, sobre el río
  poner.caja(ancho, 0.3, 0.5, M.piedra, cx, 0.12, Z1 - 0.2);
  reja(poner, [CANAL, 0.25, Z1 - 0.2], [ESTE, 0.25, Z1 - 0.2], 0.95, M.rejaReal, 1.9);
  // Charcos que devuelven el verde
  for (let i = 0; i < 12; i++) { const z = entre(-52, 58), x = entre(-7, 6); if ((z > BAJA1[0] - 1 && z < BAJA1[1] + 1) || (z > BAJA2[0] - 1 && z < BAJA2[1] + 1)) continue; const m = poner(new THREE.CircleGeometry(1, 24), G.charco, x, nivelEn(z) + 0.012, z, { rx: -PI / 2, recibe: false }); m.scale.set(entre(0.7, 1.8), entre(0.5, 1.1), 1); }
}

function aguas(g) {
  const poner = ponerEn(g), an = CANAL - 0.2 - (OESTE + 0.9), cx = (CANAL - 0.2 + OESTE + 0.9) / 2;
  const plano = (w, l, x, y, z, mat, op) => { const geo = new THREE.PlaneGeometry(w, l), u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 4.4, u.getY(i) * l / 7); return poner(geo, mat, x, y, z, { recibe: false, ...op }); };
  const cortes = [[Z0 - 2, -16.3], [-16.3, 15.7], [15.7, Z1 + 0.5]];
  cortes.forEach(([a, b]) => {
    const y = aguaEn((a + b) / 2);
    plano(an, b - a, cx, y, (a + b) / 2, M.agua, { rx: -PI / 2 });
    poner(new THREE.PlaneGeometry(b - a, 5, Math.ceil((b - a) / 2), 4), M.ladrillo, CANAL - 0.2, y + 0.2, (a + b) / 2, { ry: -PI / 2 });
    poner(new THREE.PlaneGeometry(b - a, 4.5, Math.ceil((b - a) / 2), 4), M.ladrillo, OESTE + 0.9, y - 0.2, (a + b) / 2, { ry: PI / 2 });
    poner.caja(1.0, 0.3, b - a, M.estuco, OESTE + 0.45, y + 2.1, (a + b) / 2);
  });
  // Cascadas donde baja la calle, y la última hacia el río
  [[-16.3, 1.50, 0.02], [15.7, 0.02, -1.46], [Z1 + 0.5, -1.46, -3.2]].forEach(([z, arriba, abajo]) => {
    plano(an, arriba - abajo + 0.1, cx, (arriba + abajo) / 2, z + 0.12, M.cascada, { rx: -0.10 });
    poner(new THREE.PlaneGeometry(an + 2.5, 3.2), G.verde, cx, abajo + 0.5, z + 0.5, { recibe: false });
    poner(new THREE.PlaneGeometry(an + 3, 6), G.verde, cx, abajo + 0.08, z + 1.6, { rx: -PI / 2, recibe: false });
  });
  // Río: cruza por debajo, de lado a lado
  plano(22, 150, 0, -3.2, 73.4, M.agua, { rx: -PI / 2, rz: PI / 2 });
  poner(new THREE.PlaneGeometry(160, 5, 60, 3), M.ladrillo, 0, -2.4, 84.2, { ry: PI });
  poner(new THREE.PlaneGeometry(ESTE - CANAL + 1, 3.4, 12, 3), M.ladrillo, 0, -1.7, Z1 + 0.05);
  // Desagües que gotean al canal
  [-44, -30, 2, 26, 47].forEach((z, i) => {
    const y = aguaEn(z) + 1.25, r = 0.42 + (i % 2) * 0.12;
    poner(new THREE.CylinderGeometry(r, r, 0.9, 16, 1, true), M.tubo, OESTE + 1.1, y, z, { rz: PI / 2 });
    poner(new THREE.TorusGeometry(r, 0.07, 6, 20), M.bronce, OESTE + 1.56, y, z, { ry: PI / 2 });
    plano(r * 1.3, y - aguaEn(z) + 0.1, OESTE + 1.62, (y + aguaEn(z)) / 2 - r * 0.4, z, M.cascada, { ry: PI / 2 });
  });
  for (let z = -56; z < 84; z += 5) { const y = z > 62 ? -3.2 : aguaEn(z), x = z > 62 ? 0 : cx; alumbrar(x, y + 0.4, z, LUZ.verde, z > 62 ? 2.4 : 1.35, z > 62 ? 17 : 11); if (z > 62) [-34, -17, 17, 34].forEach(q => alumbrar(q, y + 0.4, z, LUZ.verde, 2, 16)); }
}

// Escenas con texto o dibujo propio
function cuadroLuz(w, h, pintar) {
  const t = lienzo(w, h, x => pintar(x), { repetir: false });
  registerFontTextureRedraw(() => { pintar(t.image.getContext('2d')); t.needsUpdate = true; });
  return new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.4 });
}
function porton(g) {
  const poner = ponerEn(g), y = NIVEL[0], r = 6.0, sube = 4.6, s = new THREE.Shape();
  s.moveTo(OESTE, -4); s.lineTo(ESTE, -4); s.lineTo(ESTE, 15.2); s.lineTo(OESTE, 15.2); s.closePath();
  const hueco = new THREE.Path(); hueco.moveTo(-r, -3.9); hueco.lineTo(-r, sube); hueco.absarc(0, sube, r, PI, 0, true); hueco.lineTo(r, -3.9); hueco.closePath(); s.holes.push(hueco);
  poner(new THREE.ShapeGeometry(s, 24), M.ladrillo, 0, y, Z0);
  edificio(g, { frente: { x: (ESTE + OESTE) / 2, z: Z0, mira: 0 }, w: ESTE - OESTE, y0: y + 9.6, planta: 'nada', tope: 34, lado: 1 });
  // Arco de entrada: tres molduras, costillas y volutas
  [[0, 0.30, M.cobre, 0.25], [0.55, 0.16, M.bronce, 0.35], [0.95, 0.12, M.hierro, 0.2]].forEach(([d, gr, mat, dz]) => { poner(new THREE.TorusGeometry(r + d, gr, 8, 48, PI), mat, 0, y + sube, Z0 + dz); [-1, 1].forEach(l => poner.barra([l * (r + d), y - 0.2, Z0 + dz], [l * (r + d), y + sube, Z0 + dz], gr, mat)); });
  for (let k = 0; k <= 14; k++) { const a = PI * k / 14; poner.barra([Math.cos(a) * r, y + sube + Math.sin(a) * r, Z0 + 0.25], [Math.cos(a) * (r + 1.6), y + sube + Math.sin(a) * (r + 1.6), Z0 + 0.3], 0.06, M.hierro); }
  [-1, 1].forEach(l => { voluta(poner, l * 6.7, y + sube + 6.0, Z0 + 0.4, 1.4, l, 1.8, 0.11, M.bronce, l > 0 ? PI : 0); voluta(poner, l * 5.4, y + sube + 7.6, Z0 + 0.4, 0.9, -l, 1.6, 0.08, M.hierro, PI / 2); });
  // Túnel hacia lo profundo
  const tubo = new THREE.CylinderGeometry(r + 0.3, r + 0.3, 60, 28, 20, true, -PI / 2, PI); tubo.rotateX(-PI / 2);
  poner(tubo, M.ladrilloDentro, 0, y + sube, Z0 - 30);
  [-1, 1].forEach(l => poner(new THREE.PlaneGeometry(60, sube + 0.2, 20, 3), M.ladrillo, l * (r + 0.3), y + sube / 2, Z0 - 30, { ry: -l * PI / 2 }));
  poner(new THREE.PlaneGeometry(2 * r + 0.6, 60, 6, 20), M.estuco, 0, y, Z0 - 31, { rx: -PI / 2 });
  for (let z = Z0 - 6; z > Z0 - 58; z -= 7) { poner(new THREE.TorusGeometry(r + 0.05, 0.2, 6, 32, PI), M.hierro, 0, y + sube, z); [-1, 1].forEach(l => poner.barra([l * (r + 0.05), y, z], [l * (r + 0.05), y + sube, z], 0.2, M.hierro)); alumbrar(0, y + sube + 4, z, z < Z0 - 30 ? LUZ.verde : LUZ.ambar, 1.3, 12); if (z > Z0 - 30) brillos.push([0, y + sube + r - 1.4, z, 3.4, 0xffa648]); }
  for (let k = 0; k < 9; k++) { const p = [], a = PI * (0.1 + 0.8 * k / 8); for (let z = Z0 + 3; z > Z0 - 58; z -= 7) p.push(V(Math.cos(a) * (r - 0.6) + entre(-0.1, 0.1), y + sube + Math.sin(a) * (r - 0.6) - ((z - Z0) % 2 ? 0.3 : 0), z)); tuboPor(p, entre(0.06, 0.13), k % 3 ? M.goma : M.cable, poner, 40, 5); }
  // Nombre de la ciudad, en letras encendidas
  const nombre = cuadroLuz(2048, 256, x => {
    if (A_MANO) { nombreAMano(x, 2048, 256); return; }
    x.clearRect(0, 0, 2048, 256); x.fillStyle = '#ffcf7a'; x.shadowColor = '#ff8a1e'; x.shadowBlur = 26; x.font = '800 176px "Barlow Condensed", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if ('letterSpacing' in x) x.letterSpacing = '20px'; x.fillText('UNDERGROUND WIREDVILLE', 1034, 134, 1960); x.shadowBlur = 0;
  });
  nombre.fog = false; nombre.color.setHex(0xffb45c);
  poner(new THREE.PlaneGeometry(13.6, 1.7), nombre, 0, y + 13.55, Z0 + 0.62, { recibe: false }).userData.suelta = true;
  poner.caja(14.4, 1.75, 0.22, M.hierro, 0, y + 13.55, Z0 + 0.42);
  [-1, 1].forEach(l => poner.barra([-7.2, y + 13.55 + l * 0.9, Z0 + 0.56], [7.2, y + 13.55 + l * 0.9, Z0 + 0.56], 0.06, M.bronce));
  [-6, -2, 2, 6].forEach(x => alumbrar(x, y + 13.2, Z0 + 2, LUZ.ambar, 1.1, 8));
  // Reloj de la ciudad
  const reloj = cuadroLuz(512, 512, x => {
    x.clearRect(0, 0, 512, 512); const f = x.createRadialGradient(256, 256, 20, 256, 256, 250); f.addColorStop(0, '#fff3c4'); f.addColorStop(0.6, '#ffc560'); f.addColorStop(1, '#c4631f'); x.fillStyle = f; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
    x.strokeStyle = '#1a110b'; x.lineWidth = 14; x.beginPath(); x.arc(256, 256, 240, 0, 7); x.stroke(); x.lineWidth = 6; x.beginPath(); x.arc(256, 256, 176, 0, 7); x.stroke();
    x.fillStyle = '#1a110b'; x.font = A_MANO ? '62px "Pincel", serif' : '800 46px "Barlow Condensed", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i * PI / 6 - PI / 2; x.fillText(t, 256 + Math.cos(a) * 208, 258 + Math.sin(a) * 208); });
    x.lineCap = 'round'; [[-0.72, 150, 13], [1.02, 104, 18]].forEach(([a, l, w]) => { x.lineWidth = w; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.cos(a - PI / 2) * l, 256 + Math.sin(a - PI / 2) * l); x.stroke(); }); x.beginPath(); x.arc(256, 256, 18, 0, 7); x.fill();
  });
  poner(new THREE.CylinderGeometry(2.7, 2.7, 2.2, 36), M.cobre, 0, y + 19.4, Z0 + 0.9, { rx: PI / 2 });
  poner(new THREE.CircleGeometry(2.42, 40), reloj, 0, y + 19.4, Z0 + 2.06, { recibe: false }).userData.suelta = true;
  poner(new THREE.TorusGeometry(2.6, 0.2, 8, 44), M.bronce, 0, y + 19.4, Z0 + 2.0);
  [-1, 1].forEach(l => voluta(poner, l * 3.5, y + 18.2, Z0 + 1.9, 0.95, l, 1.7, 0.09, M.bronce, l > 0 ? PI : 0));
  alumbrar(0, y + 19.4, Z0 + 5, LUZ.dorada, 1.6, 12); brillos.push([0, y + 19.4, Z0 + 2.6, 11, 0xffb050]);
}

function banca(g) {
  const poner = ponerEn(g), alto = 0.46, fondo = 0.46, largo = largoDeBanca(2.3), corre = corridoDe(2.3);
  // Muro de ladrillo de verdad detrás, con zócalo de cobre: recibe la sombra
  poner(new THREE.PlaneGeometry(4.0, 4.9), M.ladrilloReal, 0, 2.45, -0.275);
  poner.caja(4.0, 0.16, 0.10, M.chapa, 0, 1.62, -0.24); poner.caja(4.0, 0.22, 0.08, M.chapa, 0, 0.11, -0.25);
  [-1, 1].forEach(l => poner.caja(0.26, 4.9, 0.30, M.piedra, l * 2.0, 2.45, -0.16, { sombra: true }));
  // Asiento de tablones con patas de hierro enrollado
  [-0.17, -0.055, 0.06, 0.175].forEach(z => poner.caja(largo, 0.045, 0.10, M.tablon, 0, alto - 0.023, z, { sombra: true }));
  poner.barra([-largo / 2, alto - 0.05, fondo / 2], [largo / 2, alto - 0.05, fondo / 2], 0.018, M.laton);
  [-0.86 - corre, 0, 0.86 + corre].forEach(x => { const pata = rincon(g, x, 0, PI / 2), pp = ponerEn(pata); voluta(pp, 0.10, 0.20, 0, 0.17, 1, 1.4, 0.022, M.fierro, PI / 2); voluta(pp, -0.13, 0.17, 0, 0.14, -1, 1.4, 0.022, M.fierro, PI / 2); pp.caja(0.42, 0.035, 0.05, M.fierro, 0, alto - 0.07, 0, { sombra: true }); });
  // Rollo de cable y caja de herramientas
  [0, 1, 2, 3].forEach(i => poner(new THREE.TorusGeometry(0.135 - (i % 2) * 0.008, 0.019, 7, 26), i % 2 ? M.laton : M.cuero, 0.76 + corre, alto + 0.02 + i * 0.034, -0.02, { rx: PI / 2, sombra: true }));
  poner.caja(0.40, 0.17, 0.20, M.chapa, -0.84 - corre, alto + 0.087, -0.06, { sombra: true, ry: 0.1 }); poner(new THREE.TorusGeometry(0.07, 0.010, 6, 16, PI), M.laton, -0.84 - corre, alto + 0.17, -0.06, { ry: 0.1 });
  // Farolito sobre la banca
  tuboPor([V(0, 2.5, -0.25), V(0, 2.95, 0.02), V(0, 2.9, 0.42), V(0, 2.72, 0.5)], 0.03, M.laton, poner, 14, 6);
  poner(new THREE.SphereGeometry(0.16, 14, 10), M.globo, 0, 2.52, 0.5); poner(new THREE.SphereGeometry(0.19, 14, 6, 0, PI * 2, 0, PI / 2), M.chapa, 0, 2.55, 0.5);
  voluta(poner, -0.02, 2.62, 0.18, 0.14, 1, 1.3, 0.014, M.laton);
  poner(new THREE.PlaneGeometry(6, 6), G.ambar, 0, 0.016, 0.9, { rx: -PI / 2, recibe: false });
  poner(new THREE.PlaneGeometry(4, 4), G.ambar, 0, 2.3, -0.262, { recibe: false });
}

// Carretes, barriles y cajas, siempre pegados a la vereda
function trastos(g) {
  const poner = ponerEn(g);
  const carrete = (x, z, r, parado) => {
    const y = nivelEn(z), q = rincon(g, x, z, azar() * 6, y + (parado ? r : 0.36)), p = ponerEn(q), op = parado ? { rx: PI / 2 } : {};
    [-0.34, 0.34].forEach(d => p(new THREE.CylinderGeometry(r, r, 0.06, 26), M.tablon, 0, parado ? 0 : d, parado ? d : 0, { ...op, sombra: true }));
    p(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.62, 22), M.cuero, 0, 0, 0, { ...op, sombra: true });
    for (let k = -4; k <= 4; k++) p(new THREE.TorusGeometry(r * 0.72, 0.034, 4, 20), k % 3 ? M.cuero : M.laton, 0, parado ? 0 : k * 0.066, parado ? k * 0.066 : 0, parado ? {} : { rx: PI / 2 });
  };
  const barril = (x, z, toxico) => {
    const y = nivelEn(z); poner(new THREE.CylinderGeometry(0.30, 0.30, 0.88, 18), M.chapa, x, y + 0.44, z, { sombra: true }); [0.14, 0.44, 0.76].forEach(h => poner(new THREE.TorusGeometry(0.305, 0.018, 6, 24), M.fierro, x, y + h, z, { rx: PI / 2 }));
    if (toxico) { poner(new THREE.CircleGeometry(0.26, 20), M.brasa, x, y + 0.885, z, { rx: -PI / 2, recibe: false }); poner(new THREE.PlaneGeometry(2.2, 2.2), G.verde, x, y + 0.02, z, { rx: -PI / 2, recibe: false }); alumbrar(x, y + 1.3, z, LUZ.verde, 0.8, 4); brillos.push([x, y + 1.0, z, 1.5, 0x7dff5e]); }
  };
  carrete(7.00, -29.6, 0.72, false); carrete(6.75, 34.6, 0.85, true); carrete(7.10, 40.2, 0.62, false); carrete(6.90, -4.2, 0.70, false); carrete(-6.90, 33.0, 0.6, false);
  barril(7.35, -26.6, true); barril(6.75, -27.1, false); barril(7.40, 5.4, true); barril(-7.20, 22.0, true); barril(7.40, 37.0, false); barril(-7.10, -43, false); barril(-6.50, -43.5, true); barril(7.30, 50.6, true);
}

export function armarCalle(g) {
  const spots = crearSpots({
    cuerpo: M.piedra, canto: M.laton, refuerzo: M.fierro, barra: M.laton, pilar: M.fierro, pie: M.fierro, escalon: M.piedra, nariz: M.fierro,
    muro: M.ladrilloReal, lamina: M.chapa, baranda: M.rejaReal, adorno: M.calado
  });
  suelos(g, spots);
  Object.entries(spots.ARMAR).forEach(([id, armar]) => { const { x, y, z, mira } = LUGARES[id]; armar(rincon(g, x, z, mira, y)); });
  spots.quarter(rincon(g, 2.2, -51.6, 0, NIVEL[0]), 9, 1.65);
  spots.quarter(rincon(g, 3.2, 56.2, PI, 0), 8, 1.5);
  { const { x, y, z, mira } = LUGARES.descanso; banca(rincon(g, x, z, mira, y)); }
  aguas(g);
  porton(g);

  // Vereda de las tiendas y, al frente, los edificios que caen al canal
  const oeste = [-58, -46.5, -36, -25, -12.6, -2, 10, 19.4, 31, 41, 51.5, 62];
  let n = 0;
  const lotes = (lista, lado) => lista.slice(0, -1).forEach((a, i) => {
    const b = lista[i + 1], z = (a + b) / 2, escalera = lado > 0 && (Math.abs(a - BAJA1[0]) < 0.1 || Math.abs(a - BAJA2[0]) < 0.1), planta = lado < 0 ? (i % 3 === 1 ? 'tienda' : 'muro') : b - a < 5 ? 'banca' : escalera ? 'muro' : 'tienda';
    edificio(g, { lado, z, w: b - a, y0: nivelEn(z) + (lado < 0 ? 0.45 : 0), planta, tope: TECHO - 6 - nivelEn(z), i: planta === 'tienda' ? n++ : 0 });
  });
  lotes(TIENDAS, 1); lotes(oeste, -1);
  // Al otro lado del río la calle sigue, perdida en la niebla
  [90, 101, 113, 126].forEach((z, i) => [1, -1].forEach(l => edificio(g, { lado: l, z, w: 11 + (i % 2), y0: -0.5, planta: i % 2 ? 'muro' : 'tienda', tope: 30 + (i * 7) % 12, detalle: false, i: i * 2 + (l > 0 ? 1 : 0) })));
  [[16, Z1, 0], [-21.4, Z1, 0], [16, 84.3, PI], [-21.4, 84.3, PI], [32, 84.3, PI], [-37.4, 84.3, PI]].forEach(([x, z, mira], i) => edificio(g, { frente: { x, z, mira }, lado: 1, w: 16, y0: -2, planta: 'muro', tope: 34 + (i * 5) % 9, detalle: false }));
  const poner = ponerEn(g);
  [[ESTE, Z1 + 0.1], [OESTE, Z1 + 0.1], [ESTE, 84.3], [OESTE, 84.3]].forEach(([x, z]) => poner.caja(1.0, 46, 1.0, M.estuco, x, 19, z)); // pilares en las esquinas del cruce
  poner(new THREE.PlaneGeometry(26, 50, 12, 20), M.estuco, -3, -0.1, 109, { rx: -PI / 2 });

  arco(g, -47, NIVEL[0], 17); arco(g, -23, NIVEL[0], 14.5); arco(g, 1, NIVEL[1], 16.5); arco(g, 23, 0, 14.5); arco(g, 48, 0, 17.5);
  [92, 108, 124].forEach(z => arco(g, z, -1, 16, { fino: true, farol: false }));
  puente(g, -34, NIVEL[0] + 9.2); puente(g, -8, NIVEL[1] + 11.6); puente(g, 12, NIVEL[1] + 17.5); puente(g, 35, 11.0); puente(g, 56, 14.6);
  // Faroles, alternados a los dos lados
  [-53, -41, -27, -6, 4.2, 31.8, 46, 57].forEach((z, i) => farol(g, CANAL + 0.5, z, 1, undefined, 1.35 + (i % 2) * 0.25));
  [-44.5, -24.5, 0, 22.4, 36.2, 53.4].forEach(z => farol(g, ESTE - 0.55, z, -1));
  [90, 101, 112].forEach(z => { alumbrar(-5.5, 3.5, z, LUZ.ambar, 1.6, 12); alumbrar(5, 3.5, z + 4, LUZ.ambar, 1.6, 12); brillos.push([-6, 3.5, z, 4.5, 0xffa648], [5, 3.5, z + 4, 4.5, 0xffa648]); });
  maranas(g);
  // Cañerías grandes: una sigue el canal y otras cruzan la calle
  caneria(poner, [[OESTE + 0.75, 5.6, -58], [OESTE + 0.75, 5.0, -18]], 0.30); caneria(poner, [[OESTE + 0.75, 4.2, -14], [OESTE + 0.75, 3.8, 14]], 0.30, M.cobre); caneria(poner, [[OESTE + 0.75, 2.9, 18], [OESTE + 0.75, 2.6, 62]], 0.30);
  [[-52, 13], [-15, 15.5], [26, 17], [43, 13.5]].forEach(([z, y], i) => caneria(poner, [[OESTE, nivelEn(z) + y, z], [ESTE, nivelEn(z) + y + 0.6, z]], 0.24 + (i % 2) * 0.12, i % 2 ? M.cobre : M.tubo));
  trastos(g);
  // El techo de la caverna, con vigas y pilotes de la ciudad de arriba
  poner(new THREE.PlaneGeometry(60, 220, 12, 44), M.estuco, 0, TECHO, 40, { rx: PI / 2 });
  for (let z = -56; z < 130; z += 11) poner.caja(26, 1.6, 1.1, M.hierro, -3, TECHO - 1, z);
  // Haces de luz que se cuelan
  [[-30, 0], [4, 1], [30, 0], [50, 1], [-50, 1]].forEach(([z, v]) => { const m = poner(new THREE.PlaneGeometry(7, 34), v ? G.haz : G.hazVerde, entre(-6, 3), 19, z, { rz: entre(-0.16, 0.16), recibe: false }); m.renderOrder = 4; });
}
