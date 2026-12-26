// Motor 3D: pantalla, cámara, luces y cielo
import * as THREE from 'three';
import { quitarPortada } from '../base/portada.js';
import { ceder } from '../base/turnos.js';
import { LEDGE_TOP_Y } from './medidas.js';

export const container = document.getElementById('canvas-container');
export const canvas = document.getElementById('viewport-canvas');

// Cartel fijo para cuando no se puede dibujar. Tapa los controles, que sin escena no sirven
function mostrarCartel(titulo, mensaje) {
  const cartel = document.createElement('div'), caja = document.createElement('div');
  const t = document.createElement('h2'), m = document.createElement('p'), boton = document.createElement('button');
  cartel.id = 'cartel-grafica';
  cartel.setAttribute('role', 'alert');
  cartel.className = 'fixed inset-0 z-[70] flex items-center justify-center p-6 text-center bg-slate-950 text-slate-200';
  caja.className = 'max-w-sm';
  t.className = 'font-display text-4xl font-extrabold uppercase text-white leading-none mb-3';
  t.textContent = titulo;
  m.className = 'text-base text-slate-300 mb-6';
  m.textContent = mensaje;
  boton.type = 'button';
  boton.className = 'h-12 px-8 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-base font-bold transition';
  boton.textContent = 'Recargar';
  boton.addEventListener('click', () => window.location.reload());
  caja.append(t, m, boton);
  cartel.append(caja);
  document.body.append(cartel);
  quitarPortada();
  boton.focus({ preventScroll: true });
  return cartel;
}

export let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  console.error('[GrindLab] No se pudo iniciar WebGL:', error);
  mostrarCartel('No pudimos abrir la escena', 'Tu navegador no pudo mostrar gráficos 3D. Actualízalo, cierra otras pestañas o prueba en otro equipo.');
  throw error; // detiene el resto de la app: el aviso ya está en pantalla
}
/* El tamaño del lienzo y los límites de la gráfica se piden ya, con la gráfica desocupada: más adelante cada una de estas
   preguntas espera a que termine todo lo que tiene en cola, con la página detenida. calidad.js ajusta la nitidez después. */
export const NITIDEZ_INICIAL = 1.5;
renderer.setDrawingBufferSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight, Math.min(NITIDEZ_INICIAL, window.devicePixelRatio || 1));
renderer.capabilities.getMaxAnisotropy();

/* A veces el teléfono le quita la gráfica a la página (poca memoria, otra app). Casi siempre la devuelve sola:
   Three.js vuelve a subir la escena y calidad.js rehace los reflejos. La animación nunca se detiene, así que
   sigue donde iba. Mientras tanto se avisa, y si pasan 3 segundos sin volver aparece el cartel. */
const ESPERA_GRAFICA = 3000;
let esperaGrafica = null, cartelGrafica = null, avisoGrafica = null;
function avisarEspera() {
  if (avisoGrafica) return;
  avisoGrafica = document.createElement('p');
  avisoGrafica.id = 'aviso-grafica';
  avisoGrafica.setAttribute('role', 'status');
  avisoGrafica.className = 'absolute inset-x-0 top-[38%] px-6 text-center font-display text-2xl font-bold text-white pointer-events-none';
  avisoGrafica.textContent = 'Recuperando la imagen...';
  container.append(avisoGrafica);
}
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault(); // sin esto el navegador no la devuelve
  console.warn('[GrindLab] El equipo quitó la gráfica; esperando que vuelva.');
  reflejosTibios = null;
  canvas.style.visibility = 'hidden'; // sin gráfica, el navegador dibuja un icono de imagen rota
  avisarEspera();
  clearTimeout(esperaGrafica);
  esperaGrafica = setTimeout(() => {
    cartelGrafica ||= mostrarCartel('Se cortó la imagen', 'El 3D dejó de responder. Recarga para seguir: tu avatar queda guardado.');
  }, ESPERA_GRAFICA);
}, false);
canvas.addEventListener('webglcontextrestored', () => {
  clearTimeout(esperaGrafica);
  // Dos cuadros de margen: en el primero la escena se sube de nuevo
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (renderer.getContext().isContextLost()) return; // se volvió a ir
    canvas.style.visibility = '';
    [cartelGrafica, avisoGrafica].forEach(el => el && el.remove());
    cartelGrafica = avisoGrafica = null;
  }));
}, false);
renderer.debug.checkShaderErrors = false; // revisar cada material obliga a esperar a la gráfica uno por uno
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

/* Los programas que calculan los reflejos se encargan apenas hay gráfica, para que se preparen mientras se arma el
   parque; pedirlos al momento de usarlos deja la página detenida. compileEquirectangularShader() sola no basta en
   r158: prepara la versión para pantalla, y aquí se dibuja en una textura. */
function prepararReflejos() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem._setSize(256); // el lienzo del cielo mide 1024: cuatro caras de 256
  const destino = pmrem._allocateTargets();
  renderer.setRenderTarget(destino);
  pmrem.compileEquirectangularShader();
  pmrem._compileMaterial(pmrem._blurMaterial);
  renderer.setRenderTarget(null);
  return { pmrem, destino };
}
let reflejosTibios = prepararReflejos();

// Lo que se refleja en el piso mojado, el coping y los patines
export function crearReflejos({ cielo, focos }) {
  const c = lienzoCielo(), ctx = c.getContext('2d');
  degradado(ctx, cielo);
  focos.forEach(([x, y, r, centro, medio]) => mancha(ctx, x, y, r, r * 0.04, [[0, centro], [0.35, medio]]));
  const envTex = new THREE.CanvasTexture(c);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const { pmrem, destino } = reflejosTibios || prepararReflejos();
  reflejosTibios = null;
  const envRT = pmrem.fromEquirectangular(envTex, destino);
  envTex.dispose();
  pmrem.dispose();
  envRT.texture.userData.liberar = () => envRT.dispose();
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

// Los reflejos aún no se calculan, pero la textura donde irán ya existe, y eso basta para preparar los materiales
export function adelantarMateriales() {
  if (reflejosTibios) scene.environment = reflejosTibios.destino.texture;
  renderer.compile(scene, camera);
}
/* Encarga los programas de las sombras. compile() no los incluye, y sin esto el primer cuadro los espera uno por uno.
   Se hace la pasada de sombras de verdad, pero en vez de dibujar cada pieza solo se prepara su material. */
function encargarSombras() {
  const dibujar = renderer.renderBufferDirect, bruma = scene.fog, vistos = new Map();
  scene.fog = null; // las sombras se calculan sin bruma
  renderer.renderBufferDirect = (_camara, _escena, geometria, material, pieza) => {
    const copias = Boolean(pieza.isInstancedMesh);
    if (vistos.get(material) === copias) return;
    vistos.set(material, copias);
    const muestra = new THREE.Mesh(geometria, material);
    muestra.isInstancedMesh = copias;
    muestra.instanceColor = pieza.instanceColor || null;
    renderer.compile(muestra, camera, scene);
  };
  try {
    renderer.shadowMap.render([keyLight], scene, camera);
  } finally {
    renderer.renderBufferDirect = dibujar;
    scene.fog = bruma;
  }
}
// La gráfica prepara los programas por su cuenta; se pregunta de a poco cuáles ya están, en vez de quedarse esperando
async function esperarProgramas(hasta) {
  for (const programa of [...renderer.info.programs]) {
    while (!programa.isReady()) {
      if (performance.now() > hasta || renderer.getContext().isContextLost()) return;
      await new Promise(listo => setTimeout(listo, 10));
    }
    programa.getUniforms();
    await ceder();
  }
}
/* Deja la escena lista para dibujarse sin congelar la página: materiales, sombras y texturas, por turnos. Se usa antes
   de mostrarla o al llegar a un parque nuevo. Si algo falla o se demora demasiado, sigue igual. */
export async function prepararEscena(limite = 6000) {
  const hasta = performance.now() + limite;
  try {
    scene.updateMatrixWorld();
    renderer.compile(scene, camera);
    await ceder();
    encargarSombras();
    await ceder();
    // Solo las que se ven de entrada: subir también las que están a la espalda ocuparía memoria que quizá no haga falta
    const texturas = new Set(), vista = new THREE.Frustum();
    camera.updateMatrixWorld();
    vista.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const seVe = o => o.isMesh && (!o.frustumCulled || vista.intersectsObject(o));
    scene.traverseVisible(o => seVe(o) && [].concat(o.material || []).forEach(m => Object.values(m).forEach(v => {
      if (v && v.isTexture && v.image && !v.isRenderTargetTexture) texturas.add(v);
    })));
    for (const t of texturas) {
      if (performance.now() > hasta || renderer.getContext().isContextLost()) return;
      renderer.initTexture(t);
      await ceder();
    }
    await esperarProgramas(hasta);
  } catch (error) {
    console.warn('[GrindLab] La escena se preparará al dibujarla:', error);
  }
}
