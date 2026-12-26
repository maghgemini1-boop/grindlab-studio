// Objetos que el personaje puede tomar con la mano. Van sueltos en la escena: quien los usa los mueve en cada cuadro.
import * as THREE from 'three';
import { scene } from '../parque/escena.js';
import { hardwareMetalMat } from './materiales.js';

const malla = (g, geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  return m;
};

// Botella de metal, parada sobre su eje Y. El centro es por donde se toma.
export const BOTELLA = { base: 0.105, boca: 0.128 };
export const botella = new THREE.Group();
(function armarBotella() {
  const cuerpo = new THREE.MeshStandardMaterial({ color: 0x1fb6a6, metalness: 0.45, roughness: 0.34, envMapIntensity: 1.2 });
  const perfil = [[0, 0], [0.029, 0], [0.032, 0.006], [0.032, 0.150], [0.029, 0.168], [0.017, 0.186], [0.015, 0.198], [0, 0.198]];
  malla(botella, new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 20), cuerpo, 0, -BOTELLA.base);
  malla(botella, new THREE.CylinderGeometry(0.0165, 0.0165, 0.030, 16), hardwareMetalMat, 0, BOTELLA.boca - 0.018);
  malla(botella, new THREE.CylinderGeometry(0.0325, 0.0325, 0.012, 20), new THREE.MeshBasicMaterial({ color: 0xffb238 }), 0, -0.055);
  scene.add(botella);
})();

// Celular: el largo va en Y y la pantalla mira hacia +Z
export const celular = new THREE.Group();
(function armarCelular() {
  malla(celular, new THREE.BoxGeometry(0.070, 0.146, 0.008), new THREE.MeshStandardMaterial({ color: 0x0c0f16, metalness: 0.5, roughness: 0.35 }));
  const c = document.createElement('canvas'); c.width = 128; c.height = 272;
  const x = c.getContext('2d'), cielo = x.createLinearGradient(0, 0, 0, 272);
  cielo.addColorStop(0, '#1b2a55'); cielo.addColorStop(1, '#7a2f7d');
  x.fillStyle = cielo; x.fillRect(0, 0, 128, 272);
  x.fillStyle = '#eaf6ff'; x.fillRect(12, 16, 46, 7);
  ['#27e1ff', '#ffb238', '#ff3fa4'].forEach((color, i) => {
    const y = 38 + i * 76;
    x.fillStyle = 'rgba(8,10,18,0.55)'; x.fillRect(10, y, 108, 66);
    x.fillStyle = color; x.fillRect(16, y + 6, 96, 38);
    x.fillStyle = 'rgba(240,246,255,0.85)'; x.fillRect(16, y + 50, 66 - i * 9, 5);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  malla(celular, new THREE.PlaneGeometry(0.064, 0.138), new THREE.MeshBasicMaterial({ map: t }), 0, 0, 0.0045).castShadow = false;
  celular.visible = false;
  scene.add(celular);
})();
