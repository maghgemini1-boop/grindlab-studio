// Quarter pipes del fondo del parque
import * as THREE from 'three';
import { DECK_H } from './medidas.js';
import { scene } from './escena.js';
import { darkSteelMat, parkConcreteMat, parkSteelMat } from './entorno.js';
import { createGraffitiTexture } from './texturas.js';
import { CON_GRAFITIS, matGrafiti } from './grafitis.js';

const RADIO = 2.2, TARIMA = 0.75, FONDO_Z = -22.4, TRAMOS = 18;

// Láminas de la rampa: paneles, tornillos y marcas de ruedas
function texturaLaminas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#39435a'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 4; i++) {
    x.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)'; x.fillRect(i * 128, 0, 128, 256);
    x.fillStyle = 'rgba(4,6,12,0.75)'; x.fillRect(i * 128, 0, 3, 256);
    x.fillStyle = 'rgba(190,205,230,0.4)';
    for (let y = 14; y < 256; y += 38) { x.fillRect(i * 128 + 10, y, 3, 3); x.fillRect(i * 128 + 118, y, 3, 3); }
  }
  x.fillStyle = 'rgba(4,6,12,0.6)'; x.fillRect(0, 126, 512, 3);
  for (let i = 0; i < 46; i++) { // roces: suben por la curva, apenas inclinados
    const a = (i * 97) % 512, y = (i * 53) % 150, largo = 50 + (i * 31) % 110;
    x.strokeStyle = i % 3 ? 'rgba(8,10,16,0.32)' : 'rgba(200,212,232,0.14)'; x.lineWidth = 1 + (i % 3);
    x.beginPath(); x.moveTo(a, 256 - y); x.quadraticCurveTo(a + (i % 5 - 2) * 9, 256 - y - largo / 2, a + (i % 7 - 3) * 6, 256 - y - largo); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
const laminaMat = new THREE.MeshStandardMaterial({ map: texturaLaminas(), roughness: 0.46, metalness: 0.22, envMapIntensity: 1.15 });
// Los nuevos van de lado a lado de la rampa: [centro, ancho, cuál]
const MURALES = { a: [[0, 14.4, 0]], b: [[0, 11, 1]], c: [[0, 13, 2]] };
const grafitiMats = CON_GRAFITIS ? ['quarterA', 'quarterB', 'quarterC'].map(n => matGrafiti(n)) : ['CAE. LEVÁNTATE. REPITE.', 'SOLO RUEDAS // SIN LEY'].map(texto => new THREE.MeshStandardMaterial({
  map: createGraffitiTexture(1024, 256, 'quarter-mural', texto), transparent: true, roughness: 0.6, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
}));

// Superficie curva entre dos ángulos; repite = metros por vuelta de textura (null: la imagen entera una vez)
function curva(ancho, desde, hasta, repite, alza = 0) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= TRAMOS; i++) {
    const t = i / TRAMOS, a = desde + (hasta - desde) * t, s = Math.sin(a), c = Math.cos(a), r = RADIO - alza;
    for (const lado of [-1, 1]) {
      pos.push(lado * ancho / 2, RADIO - r * c, -r * s);
      nor.push(0, c, s);
      uv.push(repite ? (lado + 1) / 2 * ancho / repite : (lado + 1) / 2, t);
    }
    if (i < TRAMOS) { const n = i * 2; idx.push(n, n + 1, n + 3, n, n + 3, n + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function quarter({ x, base, ancho, alto, neon, murales = [] }) {
  const g = new THREE.Group();
  const fin = Math.acos(1 - alto / RADIO), largo = RADIO * Math.sin(fin);
  const poner = (geo, mat, px, py, pz) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz); m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const tubo = (r, l, mat, px, py, pz) => { poner(new THREE.CylinderGeometry(r, r, l, 12), mat, px, py, pz).rotation.z = Math.PI / 2; };

  // Cuerpo macizo: el perfil curvo, la tarima de arriba y los costados
  const perfil = new THREE.Shape();
  perfil.moveTo(0, 0);
  for (let i = 1; i <= TRAMOS; i++) { const a = fin * i / TRAMOS; perfil.lineTo(RADIO * Math.sin(a), RADIO * (1 - Math.cos(a)) - 0.012); }
  perfil.lineTo(largo + TARIMA, alto - 0.012);
  perfil.lineTo(largo + TARIMA, 0);
  const cuerpo = new THREE.ExtrudeGeometry(perfil, { depth: ancho, bevelEnabled: false });
  cuerpo.rotateY(Math.PI / 2); // el largo del perfil pasa a -Z y el ancho a X
  poner(cuerpo, parkConcreteMat, -ancho / 2, 0, 0);

  poner(curva(ancho, 0, fin, 4.8), laminaMat, 0, 0, 0);
  murales.forEach(([mx, w, cual]) => poner(curva(w, fin * (CON_GRAFITIS ? 0.22 : 0.30), fin * (CON_GRAFITIS ? 0.90 : 0.88), null, 0.008), grafitiMats[cual], mx, 0, 0));

  tubo(0.038, ancho, parkSteelMat, 0, alto, -largo);
  tubo(0.013, ancho - 0.1, new THREE.MeshBasicMaterial({ color: neon }), 0, alto - 0.13, -largo + 0.045);
  // Baranda de la tarima
  const atras = -largo - TARIMA + 0.08;
  tubo(0.022, ancho - 0.2, darkSteelMat, 0, alto + 0.95, atras);
  tubo(0.016, ancho - 0.2, darkSteelMat, 0, alto + 0.5, atras);
  const postes = Math.round(ancho / 2.7);
  for (let i = 0; i <= postes; i++) poner(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 8), darkSteelMat, (i / postes - 0.5) * (ancho - 0.2), alto + 0.475, atras);

  g.position.set(x, base, FONDO_Z + largo + TARIMA);
  scene.add(g);
  return g;
}
quarter({ x: -7.6, base: 0, ancho: 16.4, alto: 1.65, neon: 0xe838ff, murales: CON_GRAFITIS ? MURALES.a : [[-3.6, 6.2, 0], [4.6, 5.0, 1]] });
// Sobre la plataforma van dos, con un paso entre ellos
quarter({ x: 8.35, base: DECK_H, ancho: 13.1, alto: 1.35, neon: 0x00e5ff, murales: CON_GRAFITIS ? MURALES.b : [[1.8, 5.6, 1]] });
quarter({ x: 24.2, base: DECK_H, ancho: 14.6, alto: 1.8, neon: 0xff2e4c, murales: CON_GRAFITIS ? MURALES.c : [[-3.2, 6.0, 0]] });
