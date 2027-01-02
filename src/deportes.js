/* Los deportes que hay, y el único lugar que los conoce a todos. Se carga solo el elegido: los demás viajan en la página
   sin ejecutarse. El elegido queda en <html data-deporte>, que lo pone la página de inicio (publico/plantillas/inicio.html).
   Agregar uno toca más archivos que este: la lista completa está en LEEME.md, en "Cómo agregar otro deporte". */
import { falloPortada } from './comun/base/portada.js';
import { ceder } from './comun/base/turnos.js';

/* global __SKATE__, __QUADS__, __SLIDE__, __JUEGO__ */ // los pone construir.mjs según novedades.js: un deporte apagado ni siquiera entra a la página
export const DEPORTES = {
  patin: {
    preparar: () => import('./deportes/patin-agresivo/index.js'),
    // La página /juego (interruptor juego) es el mismo patín, pero jugable
    iniciar: async () => (typeof __JUEGO__ !== 'undefined' && __JUEGO__ && document.documentElement.dataset.juego !== undefined
      ? (await import('./deportes/patin-agresivo/juego/index.js')).iniciarJuego() : (await import('./deportes/patin-agresivo/index.js')).iniciarPatinAgresivo())
  },
  ...(typeof __SKATE__ === 'undefined' || __SKATE__ ? {
    skate: {
      preparar: async () => (await import('./deportes/skate/preparar.js')).prepararSkate(),
      iniciar: async () => (await import('./deportes/skate/index.js')).iniciarSkate()
    }
  } : {}),
  ...(typeof __QUADS__ === 'undefined' || __QUADS__ ? {
    quads: {
      preparar: async () => (await import('./deportes/quads/index.js')).prepararQuads(),
      iniciar: async () => (await import('./deportes/quads/index.js')).iniciarQuads()
    }
  } : {}),
  ...(typeof __SLIDE__ === 'undefined' || __SLIDE__ ? {
    slide: {
      preparar: async () => (await import('./deportes/slide/index.js')).prepararSlide(),
      iniciar: async () => (await import('./deportes/slide/index.js')).iniciarSlide()
    }
  } : {})
};
// Sin elección, o con un deporte que no está en esta página, es el patín
const elegido = () => {
  const id = document.documentElement.dataset.deporte;
  return DEPORTES[Object.keys(DEPORTES).includes(id) ? id : 'patin'];
};

/* Espera a que alguien elija en la página de inicio, y a que su afiche termine de moverse. Si esa página no está (Estudio,
   el archivo suelto, o quien entró directo a un deporte), sigue de inmediato. */
export const esperarDeporte = () => (document.getElementById('inicio')
  ? new Promise(listo => document.addEventListener('deporte', () => listo(), { once: true }))
  : Promise.resolve());

// Lo que el deporte necesita tener cargado antes de conectar los paneles comunes
export async function prepararDeporte() {
  const { preparar } = elegido();
  if (preparar) await preparar();
  await ceder();
}
export const arrancarDeporte = () => elegido().iniciar().catch(falloPortada);
