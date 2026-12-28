/* Interruptores de lo nuevo: cada función en prueba tiene el suyo.
   false = en laboratorio: se ve en los enlaces de prueba y en tu computador, pero no en la página pública.
   true  = lanzada: la ve todo el mundo. Para lanzarla o para apagarla se cambia solo esta línea.
   La función consulta `hayNovedad('nombre')` antes de mostrar su botón, su atajo o lo que tenga a la vista.
   Cuando lleve un tiempo lanzada y sin problemas, se borra de aquí y de donde se consulta. */
export const NOVEDADES = {
  dron: false, // Cámara > Dron
  skate: false, // la página de inicio para elegir deporte, y el skate
  grafitis: false, // Neon: murales y rayados nuevos
  dronesNeon: false, // Neon: drones que cruzan el parque
  showDrones: false, // Skyhood: shows de luces en el cielo
  ratones: false, // Wiredville: ratones con neón
  letrerosAMano: false, // Wiredville: letreros pintados a mano
  logo: false, // el logo con el rayo. Al lanzarlo hay que cambiar también src/publico/compartir.png
  colores: false, // las pantallas con los colores del logo, y el glitch en los títulos (en Estudio, no)
  letras: false, // las letras de la app: Chakra Petch y Saira Condensed (en Estudio, no)
  giro90: false, // giros que calzan con Frontside y Backside, en los combos y en la entrada
  caida: true // la caída, y "Mala suerte" en Estudio
};

/* global __LABORATORIO__ */ // lo pone construir.mjs: false solo en lo que Vercel publica desde main
export const EN_LABORATORIO = typeof __LABORATORIO__ === 'undefined' || __LABORATORIO__;
export const hayNovedad = (nombre, laboratorio = EN_LABORATORIO) => {
  if (!(nombre in NOVEDADES)) throw new Error(`No existe el interruptor "${nombre}" (ver comun/base/novedades.js)`);
  return NOVEDADES[nombre] || laboratorio;
};
