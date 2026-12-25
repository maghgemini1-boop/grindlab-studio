// Calidad alta o baja y tamaño de pantalla
import { deporte } from './deporte.js';
import { ambiente } from '../parque/ambientes.js';
import {
  camera, container, fillLight, hemiLight, keyLight, neonMagentaLight, pantalla, renderer
} from '../parque/escena.js';

// Calidad gráfica: en pantallas táctiles parte en baja; la elección queda guardada.
const QUALITY_KEY = 'grindlab_quality';
let lowQuality = window.matchMedia('(pointer: coarse)').matches;

export function applyQuality() {
  pantalla.maxPixelRatio = lowQuality ? 1 : 1.5;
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

export function resizeRenderer() {
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // Reaplica el límite de resolución al redimensionar, sin cambiar la escala CSS.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pantalla.maxPixelRatio));
  renderer.setSize(w, h, false);
  deporte.alCambiarTamano();
}

export function conectarCalidad() {
  try {
    const saved = window.localStorage.getItem(QUALITY_KEY);
    if (saved) lowQuality = saved === 'low';
  } catch (_) {}

  document.getElementById('btn-quality').addEventListener('click', () => {
    lowQuality = !lowQuality;
    try { window.localStorage.setItem(QUALITY_KEY, lowQuality ? 'low' : 'high'); } catch (_) {}
    applyQuality();
    resizeRenderer();
  });
  window.addEventListener('resize', resizeRenderer);
}
