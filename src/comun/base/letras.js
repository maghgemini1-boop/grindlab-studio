import { IS_READ_ONLY } from './arranque.js';
import { hayNovedad } from './novedades.js';

// Qué letras usa la página (ver estilos/letras.css)
if (typeof document !== 'undefined' && IS_READ_ONLY && hayNovedad('letras')) document.documentElement.dataset.letras = 'wired';
// Y con qué colores (ver estilos/tema-rayo.css)
if (typeof document !== 'undefined' && IS_READ_ONLY && hayNovedad('colores')) document.documentElement.dataset.tema = 'rayo';

/* Los letreros y grafitis se pintan con las letras de la app. Cargarlas antes de armar el parque evita pintarlos dos
   veces, y que alguno quede con la letra del sistema. Vienen dentro de la página, así que tarda un instante. */
export function cargarLetras(limite = 1500) {
  if (!document.fonts) return Promise.resolve();
  return Promise.race([
    Promise.all([...document.fonts].map(letra => letra.load())).catch(() => {}),
    new Promise(listo => setTimeout(listo, limite))
  ]);
}
