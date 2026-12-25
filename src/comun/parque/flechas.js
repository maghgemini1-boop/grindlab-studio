// Flechas del suelo
import * as THREE from 'three';
import { scene } from './escena.js';

// Flechas stencil cyber-cian en el piso indicando dirección de avance (+Z)
export const arrowGroup = new THREE.Group();
(function createStencilChevrons() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);

  const drawChevron = (cy, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 20;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(54, cy + 54);
    ctx.lineTo(128, cy);
    ctx.lineTo(202, cy + 54);
    ctx.stroke();
  };
  drawChevron(78, 'rgba(0,229,255,0.78)');
  drawChevron(204, 'rgba(0,229,255,0.48)');
  drawChevron(330, 'rgba(232,56,255,0.34)');

  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 850; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.45})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 1.90),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = Math.PI;
  mesh.position.set(0, 0.009, 0.25);
  arrowGroup.add(mesh);
})();
scene.add(arrowGroup);
