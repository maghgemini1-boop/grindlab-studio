/* Interruptores de lo nuevo: cada función en prueba tiene el suyo.
   false = en laboratorio: se ve en los enlaces de prueba y en tu computador, pero no en la página pública.
   true  = lanzada: la ve todo el mundo. Para lanzarla o para apagarla se cambia solo esta línea.
   La función consulta `hayNovedad('nombre')` antes de mostrar su botón, su atajo o lo que tenga a la vista.
   Cuando lleve un tiempo lanzada y sin problemas, se borra de aquí y de donde se consulta. */
export const NOVEDADES = {
  dron: false, // Cámara > Dron. Guardado a propósito: solo en el laboratorio
  skate: true, // la página de inicio para elegir deporte, y el skate
  grafitis: true, // Neon: murales y rayados nuevos
  dronesNeon: true, // Neon: drones que cruzan el parque
  showDrones: true, // Skyhood: shows de luces en el cielo
  ratones: true, // Wiredville: ratones con neón
  letrerosAMano: true, // Wiredville: letreros pintados a mano
  logo: true, // el logo con el rayo (en Estudio, no)
  colores: true, // las pantallas con los colores del logo, y el glitch en los títulos (en Estudio, no)
  letras: true, // las letras de la app: Chakra Petch y Saira Condensed (en Estudio, no)
  giro90: true, // giros que calzan con Frontside y Backside, en los combos y en la entrada
  paginas: true, // portada nueva, Historia y La Mordida (src/paginas), con los textos de textos/. Necesita "skate"
  estudios: false, // Estudio compartido para crear trucos: por ahora, en el skate (en el patín sigue el suyo)
  quads: false, // Quads: otro deporte, por ahora solo con su Estudio
  slide: false, // Slide (derrapes): otro deporte, por ahora solo con su Estudio
  escalera: false, // al volver a subir, corre por los peldaños en vez de dar pasitos
  aire: false, // en los quarters sube hasta el canto, sale con un poco de aire y cae en fakie o con un 180
  aereos: false, // Estudio del patín > Aéreos: crear saltos en el quarter, con giros, mortales y agarres
  neonNuevo: false, // Localhost Skatepub, el cuarto parque: azotea con media tubería, bowl y rampa en esquina
  dronesLocalhost: false, // Localhost Skatepub: drones que cruzan entre las pasarelas
  rampas: false, // Neon nuevo: deslizar en los copings, con su grupo de spots en Parque y en Estudio
  bowlLargo: false, // en el bowl, los combos recorren el borde: con tres trucos, cerca de media vuelta
  duelo: false, // modo SKATE (o BLADE): dos riders se desafían, la app elige el truco y el que cae gana una letra
  rider: false, // Mi rider: tu perfil, qué patinas y tus listas de trucos (los nombres, en textos/rider.txt)
  banca: false, // la banca más larga, y sentar a otro rider al lado. En Estudio, además, elegir qué hace cada uno y grabar la toma
  escena: false, // Modo escena, solo en Estudio: riders de pie en lugares del parque, con patines o zapatillas, y guiones para grabar tomas
  rodaje: false, // la página /rodaje, para armar reels con todos los deportes. Usa el Modo escena (escena) y el skate
  caidaRampas: false, // la caída también en los quarters y el bowl donde se desliza
  caidaSkate: false, // el skater también se cae, y la tabla sale por su lado
  juego: false, // la página /juego: una prueba de concepto para jugar en el parque, con un tutorial por niveles. Usa el patín
  combosAlSeguir: false, // al seguir patinando, a veces hace un combo en vez de un truco solo
  caida: true // la caída, y "Mala suerte" en Estudio
};

/* global __LABORATORIO__ */ // lo pone construir.mjs: false solo en lo que Vercel publica desde main
export const EN_LABORATORIO = typeof __LABORATORIO__ === 'undefined' || __LABORATORIO__;
export const hayNovedad = (nombre, laboratorio = EN_LABORATORIO) => {
  if (!(nombre in NOVEDADES)) throw new Error(`No existe el interruptor "${nombre}" (ver comun/base/novedades.js)`);
  return NOVEDADES[nombre] || laboratorio;
};
