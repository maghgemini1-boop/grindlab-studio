// Motor 3D: pantalla, cámara, luces y cielo
import * as THREE from 'three';
import { showToast } from '../interfaz/avisos.js';
import { state } from '../estado/estado.js';
import { LEDGE_TOP_Y } from './medidas.js';

export const container = document.getElementById('canvas-container');
export const canvas = document.getElementById('viewport-canvas');

function showInitFallback(title, message) {
  const fallback = document.createElement('div');
  fallback.className = 'absolute inset-0 z-40 flex items-center justify-center p-6 text-center bg-slate-950 text-slate-200';
  fallback.innerHTML = `<div class="max-w-md"><h2 class="text-lg font-bold mb-2">${title}</h2><p class="text-sm text-slate-400">${message}</p></div>`;
  if (container) container.appendChild(fallback);
}

export let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  console.error('[GrindLab] No se pudo iniciar WebGL:', error);
  showInitFallback(
    'No se pudo iniciar el estudio 3D',
    'Tu navegador o dispositivo no pudo crear un contexto WebGL. Prueba actualizar el navegador, activar la aceleración por hardware o utilizar otro dispositivo.'
  );
  throw error; // detiene el resto de la app: el aviso ya está en pantalla
}
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  state.playing = false;
  console.error('[GrindLab] Se perdió el contexto WebGL.');
  showToast('Se perdió el contexto gráfico. Recarga la página para continuar.', true);
}, false);
canvas.addEventListener('webglcontextrestored', () => {
  showToast('Contexto gráfico recuperado; recarga GrindLab para reconstruir la escena.', true);
}, false);
// Calidad equilibrada: limita el DPR para reducir el coste de fragmentos en pantallas HiDPI.
// Mantiene antialiasing, sombras, materiales e iluminación originales.
export const pantalla = {
  maxPixelRatio: 1.5
};
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pantalla.maxPixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);
scene.fog = new THREE.FogExp2(0x060811, 0.0175);

export const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 160);

// 4.1 REFLEJOS Y CIELO: se pintan con los colores del ambiente elegido (ver ambientes.js)
const degradado = (ctx, paradas) => {
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  paradas.forEach(([en, color]) => g.addColorStop(en, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
};
const mancha = (ctx, x, y, r, r0, paradas) => {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r);
  paradas.forEach(([en, color]) => g.addColorStop(en, color));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};
function lienzoCielo() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  return c;
}

// Lo que se refleja en el piso mojado, el coping y los patines
export function crearReflejos({ cielo, focos }) {
  const c = lienzoCielo(), ctx = c.getContext('2d');
  degradado(ctx, cielo);
  focos.forEach(([x, y, r, centro, medio]) => mancha(ctx, x, y, r, r * 0.04, [[0, centro], [0.35, medio]]));
  const envTex = new THREE.CanvasTexture(c);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(envTex);
  envTex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

// Domo atmosférico con bruma urbana y resplandor de ciudad
const domoLienzo = lienzoCielo(), domoCtx = domoLienzo.getContext('2d');
const nubes = Array.from({ length: 24 }, () => ({ x: Math.random() * 1024, y: 110 + Math.random() * 130, r: 60 + Math.random() * 110 }));
const domoTex = new THREE.CanvasTexture(domoLienzo);
domoTex.colorSpace = THREE.SRGBColorSpace;
export const domo = new THREE.Mesh(
  new THREE.SphereGeometry(72, 32, 20),
  new THREE.MeshBasicMaterial({ map: domoTex, side: THREE.BackSide, fog: false, depthWrite: false })
);
scene.add(domo);
export function pintarCielo({ cielo, colorNubes, estrellas = 0 }) {
  degradado(domoCtx, cielo);
  for (let i = 0; i < estrellas; i++) { // posiciones fijas
    const x = (i * 397.13) % 1024, y = (i * 151.7) % 235;
    domoCtx.fillStyle = `rgba(226,236,255,${0.25 + (i % 7) * 0.1})`;
    domoCtx.fillRect(x, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }
  nubes.forEach(({ x, y, r }, i) => mancha(domoCtx, x, y, r, 5, [[0, colorNubes[i % 3]]]));
  domoTex.needsUpdate = true;
}

// 4.2 RIG DE ILUMINACIÓN CYBER-NEÓN + LUZ DINÁMICA DE CONTACTO
// Intensidades calibradas para el modelo físico de luces de Three.js r158 (useLegacyLights = false)
export const hemiLight = new THREE.HemisphereLight(0x7aa2d8, 0x160f24, 1.95);
scene.add(hemiLight);

// Luz cenital fría de farola de callejón nocturno (realza rostro pálido y silueta negra)
export const keyLight = new THREE.DirectionalLight(0xdbeafe, 4.34);
keyLight.position.set(-4.6, 9.0, 4.4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 26;
keyLight.shadow.camera.left = -6.5;
keyLight.shadow.camera.right = 6.5;
keyLight.shadow.camera.top = 8.0;
keyLight.shadow.camera.bottom = -8.0;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);
scene.add(keyLight.target);

// Contraluz neón cian potente para recortar el contorno del abrigo negro y cabello
export const rimLight = new THREE.DirectionalLight(0x00e5ff, 3.30);
rimLight.position.set(5.6, 4.8, -5.2);
scene.add(rimLight);

// Baño neón magenta/violeta desde el costado opuesto (contraste cyberpunk)
export const neonMagentaLight = new THREE.PointLight(0xe838ff, 28, 19, 1.45);
neonMagentaLight.position.set(4.2, 3.6, 2.6);
scene.add(neonMagentaLight);

// Baño neón cian desde el frente-izquierdo (refleja en charcos del suelo)
export const fillLight = new THREE.PointLight(0x00e5ff, 22, 17, 1.5);
fillLight.position.set(-4.2, 2.8, 3.4);
scene.add(fillLight);

// Luz puntual dinámica en el punto de contacto sobre el coping
export const contactLight = new THREE.PointLight(0xff2e4c, 0, 3.2, 1.6);
contactLight.position.set(0.35, LEDGE_TOP_Y + 0.08, 0);
scene.add(contactLight);
