// Banca de concreto y metal, apoyada en el muro de la plataforma: ahí se sienta el personaje en el modo descanso
import * as THREE from 'three';
import { hayNovedad } from '../base/novedades.js';
import { DECK_EDGE_X } from './medidas.js';
import { scene } from './escena.js';
import { darkSteelMat, parkSteelMat } from './entorno.js';
import { createGlowTexture, registerFontTextureRedraw } from './texturas.js';

// Centro, altura del asiento y hacia dónde mira (radianes; 0 = +Z). El muro queda de respaldo y al frente están el cajón y la baranda.
export const BANCA = { x: DECK_EDGE_X - 0.28, z: -7.45, mira: -Math.PI / 2, alto: 0.46, fondo: 0.46 };
/* Con dos sentados hace falta más largo. Es el mismo en todos los parques; cada uno corre lo que tiene en las puntas con corridoDe */
export const largoDeBanca = antes => (hayNovedad('banca') ? 2.9 : antes);
export const corridoDe = antes => (largoDeBanca(antes) - antes) / 2;
const LARGO = largoDeBanca(2.1), CORRE = corridoDe(2.1), NEON = 0xffb238;

// Concreto gastado: poros, manchas y vetas
function texturaConcreto() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#8b8f9a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const a = (i * 97) % 256, b = (i * 61) % 256, r = 18 + (i * 23) % 44, g = x.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, i % 3 ? 'rgba(20,24,34,0.26)' : 'rgba(225,230,240,0.13)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2);
  }
  for (let i = 0; i < 900; i++) {
    x.fillStyle = i % 4 ? 'rgba(12,14,22,0.30)' : 'rgba(235,240,250,0.16)';
    x.fillRect((i * 73.7) % 256, (i * 151.3) % 256, 1 + (i % 9 === 0), 1 + (i % 7 === 0));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// Stickers pegados en la banca: todos en una sola imagen de 4 x 2
const STICKERS = 8;
function texturaStickers() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const pega = (i, fondo, dibujar) => {
    const a = (i % 4) * 256, b = Math.floor(i / 4) * 128;
    x.save(); x.translate(a, b); x.beginPath(); x.rect(0, 0, 256, 128); x.clip();
    x.fillStyle = '#e8ebf2'; x.beginPath(); x.roundRect(4, 4, 248, 120, 16); x.fill();
    x.fillStyle = fondo; x.beginPath(); x.roundRect(12, 12, 232, 104, 11); x.fill();
    dibujar();
    x.fillStyle = 'rgba(12,14,22,0.35)'; // gastado
    for (let k = 0; k < 40; k++) x.fillRect((k * 83 + i * 31) % 256, (k * 47 + i * 19) % 128, 2 + k % 5, 1 + k % 3);
    x.restore();
  };
  const texto = (txt, color, alto, y = 66) => { x.fillStyle = color; x.font = `800 ${alto}px "Barlow Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, y); };
  const pintar = () => {
    x.clearRect(0, 0, 1024, 256);
    pega(0, '#0c0f18', () => texto('GRINDLAB', '#ffb238', 62));
    pega(1, '#ff2e4c', () => { texto('SOLO', '#fff', 46, 42); texto('RUEDAS', '#0c0f18', 54, 86); });
    pega(2, '#ffe600', () => { x.fillStyle = '#0c0f18'; x.beginPath(); [[140, 16], [92, 70], [124, 70], [108, 112], [168, 54], [134, 54], [156, 16]].forEach(([a, b]) => x.lineTo(a, b)); x.fill(); });
    pega(3, '#27e1ff', () => { x.strokeStyle = '#0c0f18'; x.lineWidth = 9; [70, 128, 186].forEach(a => { x.beginPath(); x.arc(a, 70, 22, 0, 7); x.stroke(); }); x.fillStyle = '#0c0f18'; x.fillRect(46, 28, 164, 14); });
    pega(4, '#7b2ff7', () => texto('CAE Y REPITE', '#fff', 46));
    pega(5, '#0c0f18', () => { x.fillStyle = '#ff3fa4'; x.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 20 : 48, a = k * Math.PI / 8; x.lineTo(128 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); });
    pega(6, '#00c46a', () => texto('100% CALLE', '#0c0f18', 50));
    pega(7, '#e8ebf2', () => texto('22', '#ff2e4c', 96, 70));
    t.needsUpdate = true;
  };
  pintar();
  registerFontTextureRedraw(pintar);
  return t;
}

// Mochila apoyada en el muro, sobre la banca
function armarMochila() {
  const g = new THREE.Group();
  const tela = new THREE.MeshStandardMaterial({ color: 0x2f3850, roughness: 0.86, metalness: 0.04 });
  const bolsillo = new THREE.MeshStandardMaterial({ color: 0xb4552d, roughness: 0.82, metalness: 0.04 });
  const pieza = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const bulto = (w, h, d, r) => {
    const s = new THREE.Shape(), a = w / 2 - r, b = h - r * 1.7;
    s.moveTo(-a, 0); s.lineTo(a, 0); s.quadraticCurveTo(w / 2, 0, w / 2, r); s.lineTo(w / 2, b);
    s.quadraticCurveTo(w / 2, h, a * 0.6, h); s.lineTo(-a * 0.6, h); s.quadraticCurveTo(-w / 2, h, -w / 2, b); s.lineTo(-w / 2, r); s.quadraticCurveTo(-w / 2, 0, -a, 0);
    const bisel = d * 0.28, geo = new THREE.ExtrudeGeometry(s, { depth: d - bisel * 2, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.5, bevelOffset: -bisel * 0.5, bevelSegments: 4, curveSegments: 8 });
    return geo.translate(0, 0, bisel);
  };
  pieza(bulto(0.29, 0.42, 0.15, 0.05), tela, 0, 0, 0);
  pieza(bulto(0.23, 0.19, 0.07, 0.04), bolsillo, 0, 0.035, 0.115);
  const cierre = (r, w, y, z) => { const m = pieza(new THREE.TorusGeometry(r, 0.0035, 6, 20, Math.PI), parkSteelMat, 0, y, z); m.scale.x = w / r; return m; };
  cierre(0.075, 0.112, 0.285, 0.149);
  pieza(new THREE.BoxGeometry(0.17, 0.006, 0.006), parkSteelMat, 0, 0.178, 0.184);
  pieza(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI), darkSteelMat, 0, 0.412, 0.05);
  [-1, 1].forEach(l => { // correas que caen a los lados
    const curva = new THREE.CatmullRomCurve3([[0.07, 0.39, 0.02], [0.155, 0.36, 0.03], [0.178, 0.20, 0.06], [0.165, 0.05, 0.09], [0.12, 0.012, 0.05]].map(([a, b, c]) => new THREE.Vector3(a * l, b, c)));
    pieza(new THREE.TubeGeometry(curva, 18, 0.011, 6), tela, 0, 0, 0);
  });
  return g;
}

(function armarBanca() {
  const g = new THREE.Group();
  const concreto = new THREE.MeshStandardMaterial({ map: texturaConcreto(), color: 0x59606e, roughness: 0.9, metalness: 0.04, envMapIntensity: 0.6 });
  const caja = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const { alto, fondo } = BANCA;
  const asiento = caja(LARGO, 0.10, fondo, concreto, 0, alto - 0.05, 0);
  const uv = asiento.geometry.attributes.uv; // la textura no se estira a lo largo
  for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * (i < 8 ? 0.7 : 3)); uv.setY(i, uv.getY(i) * (i >= 8 && i < 16 ? 0.7 : 0.16)); }
  // Marco de metal: cantos de adelante y atrás, y puntas
  [-1, 1].forEach(l => {
    caja(LARGO + 0.03, 0.035, 0.018, parkSteelMat, 0, alto - 0.0185, l * (fondo / 2 + 0.004));
    caja(0.018, 0.035, fondo, parkSteelMat, l * (LARGO / 2 + 0.006), alto - 0.0185, 0);
    // Patas macizas, metidas hacia adentro, sobre una placa de metal
    caja(0.20, alto - 0.10, fondo - 0.12, concreto, l * (LARGO / 2 - 0.32), (alto - 0.10) / 2, 0);
    caja(0.26, 0.012, fondo - 0.05, darkSteelMat, l * (LARGO / 2 - 0.32), 0.006, 0);
  });
  // Stickers: [cuál, x, y, z, ancho, giro]; en el canto, las patas y sobre el asiento
  const stickerMat = new THREE.MeshStandardMaterial({ map: texturaStickers(), roughness: 0.55, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const sticker = (cual, w, giro, x, y, z, acostado) => {
    const geo = new THREE.PlaneGeometry(w, w / 2), u = geo.attributes.uv, a = cual % 4, b = cual < STICKERS / 2 ? 1 : 0;
    for (let i = 0; i < u.count; i++) u.setXY(i, (a + u.getX(i)) / 4, (b + u.getY(i)) / 2);
    geo.rotateZ(giro);
    if (acostado) geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, stickerMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    g.add(m);
  };
  const pata = LARGO / 2 - 0.32, cara = (fondo - 0.12) / 2 + 0.002;
  sticker(0, 0.155, 0.10, pata - 0.012, 0.265, cara); sticker(2, 0.10, -0.22, pata + 0.03, 0.165, cara);
  sticker(1, 0.14, -0.08, -pata, 0.235, cara); sticker(5, 0.095, 0.3, -pata + 0.03, 0.135, cara);
  sticker(4, 0.20, 0.12, -0.66 - CORRE, alto + 0.002, 0.10, true); sticker(3, 0.15, -0.35, -0.86 - CORRE, alto + 0.002, -0.03, true);
  sticker(7, 0.11, 0.25, 0.93 + CORRE, alto + 0.002, 0.13, true); sticker(6, 0.17, -0.10, 0.47, alto + 0.002, 0.16, true);

  const mochila = armarMochila();
  mochila.position.set(0.72 + CORRE, alto + 0.004, -0.185);
  mochila.rotation.set(-0.11, -0.16, 0);
  g.add(mochila);

  // Línea de neón escondida bajo el asiento, y su reflejo en el piso
  const tubo = new THREE.Mesh(new THREE.BoxGeometry(LARGO - 0.12, 0.016, 0.016), new THREE.MeshBasicMaterial({ color: NEON }));
  tubo.position.set(0, alto - 0.112, fondo / 2 - 0.03);
  g.add(tubo);
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(LARGO * 1.5, 1.5), new THREE.MeshBasicMaterial({
    map: createGlowTexture('rgba(255,178,56,0.42)', 'rgba(255,140,40,0.12)'),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  brillo.rotation.x = -Math.PI / 2;
  brillo.position.set(0, 0.014, 0.22);
  g.add(brillo);
  g.position.set(BANCA.x, 0, BANCA.z);
  g.rotation.y = BANCA.mira;
  scene.add(g);
})();
