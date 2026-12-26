// Calidad de luces y sombras, resolución y tamaño de pantalla
import * as THREE from 'three';
import { deporte } from './deporte.js';
import { crearMedidor } from './resolucion.js';
import { ambiente, olvidarReflejos, ponerAmbiente } from '../parque/ambientes.js';
import {
  camera, canvas, container, fillLight, hemiLight, keyLight, neonMagentaLight, NITIDEZ_INICIAL, renderer
} from '../parque/escena.js';

/* La calidad (botón HD) decide luces y sombras: en pantallas táctiles parte en baja, y la elección queda guardada.
   La resolución va aparte y se ajusta sola: parte en 1,5 y se mueve entre 1 y 2 según lo que aguante el equipo. */
const QUALITY_KEY = 'grindlab_quality';
let lowQuality = window.matchMedia('(pointer: coarse)').matches;
try {
  const saved = window.localStorage.getItem(QUALITY_KEY);
  if (saved) lowQuality = saved === 'low';
} catch (_) {}
export const calidadBaja = () => lowQuality;
const topeDeResolucion = () => Math.min(2, window.devicePixelRatio || 1);
const medidor = crearMedidor({ inicial: NITIDEZ_INICIAL, maximo: topeDeResolucion() });

export function applyQuality() {
  const size = lowQuality ? 1024 : 2048;
  if (keyLight.shadow.mapSize.x !== size) {
    keyLight.shadow.mapSize.set(size, size);
    if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; }
  }
  neonMagentaLight.visible = !lowQuality;
  fillLight.visible = !lowQuality;
  hemiLight.intensity = ambiente.hemi * (lowQuality ? 2.35 / 1.95 : 1); // compensa las dos luces apagadas
  document.body.classList.toggle('low-quality', lowQuality);
  const btn = document.getElementById('btn-quality');
  if (btn) {
    btn.setAttribute('aria-pressed', String(!lowQuality));
    btn.title = lowQuality ? 'Calidad baja: toca para activar la alta' : 'Calidad alta: toca para usar la baja, más liviana';
    btn.className = 'h-8 px-2 rounded-lg border text-[10.5px] font-bold transition ' + (lowQuality
      ? 'bg-white/5 border-white/10 text-slate-500 hover:text-white'
      : 'bg-white/15 border-white/15 text-white');
  }
}

/* Grabar un video usa este mismo lienzo, con el tamaño del video. Mientras está prestado, girar el teléfono o cambiar la
   ventana no lo toca: al devolverlo se acomoda a la pantalla que haya. La nitidez medida se conserva. */
let prestado = false;
export function prestarLienzo(w, h) {
  prestado = true;
  camera.clearViewOffset();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setDrawingBufferSize(w, h, 1);
}
export function devolverLienzo() {
  prestado = false;
  camera.clearViewOffset();
  resizeRenderer();
}

export function resizeRenderer() {
  if (prestado) return;
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (topeDeResolucion() !== topeActual) medidor.reiniciar(topeActual = topeDeResolucion()); // pasó a otra pantalla
  else medidor.soltar();
  // Rehacer el lienzo detiene la página: solo si algo cambió, y con tamaño y nitidez de una vez
  renderer.getSize(medida);
  if (medida.x !== w || medida.y !== h || renderer.getPixelRatio() !== medidor.escala) renderer.setDrawingBufferSize(w, h, medidor.escala);
  deporte.alCambiarTamano();
}
let topeActual = topeDeResolucion();
const medida = new THREE.Vector2();

/* Se llama una vez por cuadro, justo ANTES de dibujar: cambiar la resolución borra el lienzo y hay que pintarlo
   enseguida. Solo mide mientras se reproduce, porque en pausa se dibuja a 30 por segundo a propósito. */
let inicioCuadro = 0, midiendo = false;
/* Marca cuándo empieza de verdad el trabajo de cada cuadro. Se anota antes que el bucle de la app, así que siempre
   corre primero. La hora que entrega el navegador no sirve: con la gráfica llena llega atrasada y parecería que
   lo lento es el código. Tampoco se cuenta el dibujo: ahí el código puede estar solo esperando a la gráfica. */
function marcarInicio() {
  inicioCuadro = performance.now();
  requestAnimationFrame(marcarInicio);
}
export function medirCuadro(dt, reproduciendo) {
  if (!reproduciendo) {
    if (midiendo) medidor.soltar();
    midiendo = false;
    return;
  }
  midiendo = true;
  const escala = medidor.cuadro(dt * 1000, performance.now() - inicioCuadro);
  if (escala) renderer.setPixelRatio(escala);
}

// parques.js avisa aquí qué soltar cuando alguien baja la calidad (importarlo cambiaría el orden en que se arma la escena)
let alBajar = () => {};
export const alBajarCalidad = soltar => { alBajar = soltar; };

export function conectarCalidad() {
  document.getElementById('btn-quality').addEventListener('click', () => {
    lowQuality = !lowQuality;
    try { window.localStorage.setItem(QUALITY_KEY, lowQuality ? 'low' : 'high'); } catch (_) {}
    medidor.reiniciar(); // otra carga de trabajo: se vuelve a medir
    applyQuality();
    if (lowQuality) alBajar();
    resizeRenderer();
  });
  // La gráfica se perdió y volvió: los reflejos vivían solo en ella
  canvas.addEventListener('webglcontextrestored', () => {
    olvidarReflejos();
    ponerAmbiente(ambiente.id);
    applyQuality();
    resizeRenderer();
  });
  window.addEventListener('resize', resizeRenderer);
  requestAnimationFrame(marcarInicio);
}
