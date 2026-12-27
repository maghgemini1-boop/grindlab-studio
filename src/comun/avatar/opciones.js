// Opciones del panel Avatar y colores de patines
import { buildDe, contexturaDe, MEDIDAS, medidaSana } from './proporciones.js';
// Opciones del avatar: de esta tabla salen los valores válidos y el panel. Primera opción = la de base.
export const AVATAR_OPTIONS = [
  // La contextura de antes, en tres pasos. Ya no se elige: sale del control `contextura` (ver proporciones.js)
  { prop: 'build', tab: 'cuerpo', label: 'Contextura', options: { medium: 'Media', slim: 'Delgada', strong: 'Robusta' } },
  { prop: 'skin', tab: 'cuerpo', label: 'Tono de piel', colors: { ash: ['Ceniza', '#cfb4bc'], porcelain: ['Pálida', '#fbd2c0'], light: ['Clara', '#efb795'], medium: ['Media', '#d99a6a'], tan: ['Trigueña', '#bd7a48'], brown: ['Morena', '#9c5a34'], dark: ['Oscura', '#74452c'], synth: ['Sintética', '#6b7da8'] } },
  { prop: 'gloves', tab: 'cuerpo', label: 'Guantes', options: { none: 'Ninguno', fingerless: 'Sin dedos', full: 'Completos' } },
  { prop: 'jewelry', tab: 'cuerpo', label: 'Aros y piercings', options: { none: 'Ninguno', studs: 'Puntos', hoops: 'Argollas', septum: 'Septum', full: 'Todo', chain: 'Cadena' } },

  { prop: 'implant', tab: 'cara', label: 'Implantes', options: { full: 'Completo', optic: 'Ojo óptico', temple: 'Puertos y cables', jaw: 'Mandíbula', tubes: 'Sondas', plates: 'Placas', none: 'Sin implantes' } },
  { prop: 'circuit', tab: 'cara', label: 'Neón bajo la piel', options: { traces: 'Circuitos', veins: 'Venas', seams: 'Uniones', bars: 'Franjas', code: 'Código', none: 'Apagado' } },
  { prop: 'implantColor', tab: 'cara', label: 'Color del neón', colors: { cyan: ['Cian', '#00e5ff'], magenta: ['Magenta', '#ff2bd6'], red: ['Rojo', '#ff2440'], acid: ['Verde ácido', '#8dff1f'], amber: ['Ámbar', '#ff9d1f'], violet: ['Violeta', '#8f5bff'], white: ['Blanco', '#dfe9ff'] } },
  { prop: 'eyeType', tab: 'cara', label: 'Tipo de ojos', options: { cyber: 'Cibernéticos', black: 'Negros', led: 'Aro LED', human: 'Humanos' } },
  { prop: 'eyes', tab: 'cara', label: 'Color de ojos', colors: { amber: ['Ámbar', '#ffae1f'], brown: ['Café', '#8a4a20'], green: ['Verde', '#3fae55'], blue: ['Azul', '#2f86ea'], grey: ['Gris', '#93a5ba'], cyan: ['Cian neón', '#00e5ff'], magenta: ['Magenta neón', '#e838ff'], crimson: ['Rojo neón', '#ff2e4c'], obsidian: ['Obsidiana', '#14151f'], hetero: ['Uno de cada color', 'linear-gradient(90deg,#00e5ff 50%,#ff2e4c 50%)'] } },
  { prop: 'eyeShape', tab: 'cara', label: 'Forma de ojos', options: { almond: 'Almendra', round: 'Redondos', sharp: 'Felinos', sleepy: 'Caídos', narrow: 'Rasgados', fierce: 'Fieros' } },
  { prop: 'brows', tab: 'cara', label: 'Cejas', options: { natural: 'Naturales', thick: 'Gruesas', thin: 'Finas', arched: 'Arqueadas', angry: 'Fruncidas', slit: 'Con corte' } },
  { prop: 'mouth', tab: 'cara', label: 'Boca', options: { neutral: 'Neutra', smile: 'Sonrisa', smirk: 'Media sonrisa', serious: 'Seria', grin: 'Dientes', open: 'Abierta' } },
  { prop: 'lips', tab: 'cara', label: 'Color de labios', colors: { natural: ['Natural', '#c9766a'], rose: ['Rosa', '#f0668c'], red: ['Rojo', '#d8182f'], wine: ['Vino', '#7a1735'], black: ['Negro', '#1c1420'], violet: ['Violeta', '#8f45d0'] } },
  { prop: 'faceDetail', tab: 'cara', label: 'Detalle del rostro', options: { none: 'Limpio', freckles: 'Pecas', liner: 'Delineado', smoky: 'Sombra', corrupt: 'Corrosión', scar: 'Cicatriz', bandaid: 'Parche', paint: 'Pintura', tattoo: 'Tatuaje' } },
  { prop: 'facialHair', tab: 'cara', label: 'Barba', options: { none: 'Sin barba', stubble: 'De días', moustache: 'Bigote', goatee: 'Chivo', beard: 'Completa' } },
  { prop: 'mask', tab: 'cara', label: 'Cubrebocas', options: { cloth: 'Tela Negra', bandana: 'Bandana', respirator: 'Respirador', gaiter: 'Braga', neon: 'Neón', none: 'Ninguno' } },
  { prop: 'glasses', tab: 'cara', label: 'Lentes', options: { none: 'Ninguno', visor: 'Visor', round: 'Redondos', square: 'Cuadrados', sport: 'Deportivos' } },

  { prop: 'hair', tab: 'pelo', label: 'Peinado', options: { long: 'Largo Liso', ponytail: 'Coleta Alta', bob: 'Bob Urbano', undercut: 'Undercut', bun: 'Moño', twintails: 'Doble Coleta', short: 'Corto', buzz: 'Rapado', mohawk: 'Mohicano', afro: 'Afro', braids: 'Trenzas', mullet: 'Mullet' } },
  { prop: 'hairColor', tab: 'pelo', label: 'Color de pelo', colors: { black: ['Negro', '#1a1b26'], brown: ['Castaño', '#4a2c1c'], ginger: ['Colorín', '#a8481c'], blonde: ['Rubio Ceniza', '#c9a368'], silver: ['Plata / Blanco', '#d4dae6'], midnight: ['Azul Nocturno', '#203a80'], crimson: ['Rojo Carmesí', '#8e1a32'], pink: ['Rosado', '#e0709c'], green: ['Verde', '#2f8f5b'], violet: ['Violeta', '#6d3fb8'], jet: ['Azabache', '#0b0b0d'] } },
  { prop: 'headwear', tab: 'pelo', label: 'En la cabeza', options: { none: 'Nada', beanie: 'Gorro', cap: 'Jockey', capback: 'Jockey atrás', helmet: 'Casco', headphones: 'Audífonos' } },

  { prop: 'outfitTheme', tab: 'ropa', label: 'Paleta de ropa', colors: { noir: ['Obsidian Noir', '#1f2433'], graphite: ['Grafito Urbano', '#46536a'], cyan: ['Cyber Cian', '#14566e'], crimson: ['Carmesí Street', '#7a1f34'], ice: ['Hielo Tech', '#cbd5e1'], olive: ['Oliva', '#56603a'], sand: ['Arena', '#c2a57c'], violet: ['Violeta', '#4c3580'], sunset: ['Atardecer', '#c2562c'], black: ['Negro Total', '#121317'] } },
  { prop: 'outerTop', tab: 'ropa', label: 'Superior exterior', options: { parka: 'Parka', hoodie: 'Hoodie', bomber: 'Bomber', vest: 'Chaleco', trench: 'Abrigo', denim: 'Mezclilla', flannel: 'Camisa', windbreaker: 'Cortaviento', none: 'Ninguna' } },
  { prop: 'innerTop', tab: 'ropa', label: 'Superior interior', options: { tee: 'Polera', turtleneck: 'Cuello Alto', graphic: 'Gráfica', crop: 'Crop Top', longsleeve: 'Manga Larga', tank: 'Tank', stripes: 'Rayada', jersey: 'Camiseta 09', oversize: 'Oversize' } },
  { prop: 'pants', tab: 'ropa', label: 'Pantalón', options: { cargo: 'Cargo Baggy', jogger: 'Jogger Tech', wide: 'Wide XL', skinny: 'Skinny', shorts: 'Shorts', straps: 'Straps', jeans: 'Jeans', track: 'Buzo', jorts: 'Jorts' } }
];
/* Orden del vestidor: qué va en cada pestaña y con qué nombre corto. Manda sobre el `tab` de la tabla de arriba,
   que solo dice a qué parte del cuerpo pertenece cada cosa. */
export const VESTIDOR = {
  cuerpo: [['figura', 'Figura'], ['skin', 'Piel'], ['gloves', 'Guantes'], ['nails', 'Uñas']], // figura: género y medidas, no es una lista (ver interfaz/medidas-avatar.js)
  cara: [['eyeShape', 'Ojos'], ['eyes', 'Color de ojos'], ['brows', 'Cejas'], ['mouth', 'Boca'], ['lips', 'Labios'], ['facialHair', 'Barba'], ['faceDetail', 'Detalles'], ['glasses', 'Lentes'], ['mask', 'Cubrebocas'], ['jewelry', 'Aros']],
  pelo: [['hair', 'Peinado'], ['hairColor', 'Color'], ['headwear', 'Gorros']],
  ropa: [['outerTop', 'Chaqueta'], ['innerTop', 'Camiseta'], ['pants', 'Pantalón'], ['outfitTheme', 'Colores']],
  patines: [['skateBoot', 'Bota'], ['skateCuff', 'Caña'], ['skateFrame', 'Chasis'], ['skateWheels', 'Ruedas'], ['skateLaces', 'Cordones'], ['skateBuckle', 'Broche']],
  cyber: [['implant', 'Implantes'], ['circuit', 'Neón en la piel'], ['implantColor', 'Color del neón'], ['eyeType', 'Tipo de ojos']]
};
export const AVATAR_VALID = { gender: ['male', 'female'] };
AVATAR_OPTIONS.forEach(o => { AVATAR_VALID[o.prop] = Object.keys(o.options || o.colors); });
export const DEFAULT_SKATE_COLORS = {
  skateBuckle: '#94a3b8',
  skateLaces:  '#94a3b8',
  skateCuff:   '#181e2c',
  skateBoot:   '#0e1118',
  skateFrame:  '#1c2331',
  skateWheels: '#e2e8f0'
};
export const SKATE_SWATCH_LABELS = {
  '#0e1118': 'Negro mate',
  '#111827': 'Negro',
  '#181e2c': 'Carbón',
  '#1c2331': 'Obsidian',
  '#2a3140': 'Grafito',
  '#475569': 'Acero',
  '#94a3b8': 'Plata',
  '#e2e8f0': 'Blanco uretano',
  '#f8fafc': 'Blanco',
  '#3b1622': 'Burdeo',
  '#0f3a4d': 'Azul cyber',
  '#d4a259': 'Arena',
  '#ff2e4c': 'Carmesí',
  '#00e5ff': 'Cian',
  '#f59e0b': 'Ámbar',
  '#a855f7': 'Violeta'
};
export const SKATE_COLOR_PARTS = [
  { prop: 'skateBuckle', label: 'Broche',   presets: ['#94a3b8', '#111827', '#f8fafc', '#f59e0b', '#00e5ff', '#ff2e4c'] },
  { prop: 'skateLaces',  label: 'Cordones', presets: ['#94a3b8', '#111827', '#f8fafc', '#f59e0b', '#00e5ff', '#ff2e4c'] },
  { prop: 'skateCuff',   label: 'Cuff',     presets: ['#181e2c', '#e2e8f0', '#ff2e4c', '#00e5ff', '#f59e0b', '#a855f7'] },
  { prop: 'skateBoot',   label: 'Bota',     presets: ['#0e1118', '#2a3140', '#e2e8f0', '#3b1622', '#0f3a4d', '#d4a259'] },
  { prop: 'skateFrame',  label: 'Frame',    presets: ['#1c2331', '#475569', '#e2e8f0', '#ff2e4c', '#00e5ff', '#f59e0b'] },
  { prop: 'skateWheels', label: 'Ruedas',   presets: ['#e2e8f0', '#111827', '#f59e0b', '#00e5ff', '#ff2e4c', '#a855f7'] }
];
/* Colores por prenda: 'auto' sigue la paleta de ropa. Uno propio es un #rrggbb. Las uñas en 'auto' van al natural.
   `de`: la prenda que pintan, y con qué valores de ella no hay nada que pintar. */
export const COLORES_PRENDA = {
  colorOuter: { de: 'outerTop', menos: ['none'], nombre: 'chaqueta' },
  colorInner: { de: 'innerTop', menos: [], nombre: 'camiseta' },
  colorPants: { de: 'pants', menos: [], nombre: 'pantalón' },
  colorMask: { de: 'mask', menos: ['none', 'neon'], nombre: 'cubrebocas' },
  colorHead: { de: 'headwear', menos: ['none', 'headphones'], nombre: 'gorro' }
};
export const COLORES_SUELTOS = [...Object.keys(COLORES_PRENDA), 'nails'];
export const TONOS_PRENDA = { '#1d1e23': 'Negro', '#5b6270': 'Gris', '#e9e6df': 'Blanco', '#a32638': 'Rojo', '#d9652b': 'Naranjo', '#e0b03a': 'Mostaza', '#3f6b45': 'Verde', '#1f6f8b': 'Petróleo', '#2f4a9c': 'Azul', '#5b3a94': 'Morado', '#d9679c': 'Rosado', '#7a5136': 'Café' };
export const TONOS_UNAS = { '#101014': 'Negro', '#f4f1ea': 'Blanco', '#c8142e': 'Rojo', '#ff4fa3': 'Rosado', '#7c3fd6': 'Violeta', '#00d5ea': 'Cian', '#8dff1f': 'Verde ácido', '#c9ced8': 'Plata' };
export function normalizeHexColor(raw, fallback) {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(clean) ? clean : fallback;
}
export const DEFAULT_AVATAR = {
  gender: 'male',
  ...Object.fromEntries(MEDIDAS.map(m => [m, 0])),
  ...Object.fromEntries(AVATAR_OPTIONS.map(o => [o.prop, AVATAR_VALID[o.prop][0]])),
  barbaGuardada: 'none',
  hoodUp: true,
  ...Object.fromEntries(COLORES_SUELTOS.map(p => [p, 'auto'])),
  ...DEFAULT_SKATE_COLORS
};
// Lo que cambia al pasar a otro género: la barba se va al pasar a Mujer y vuelve al pasar a Hombre. En Cara se le puede poner a cualquiera
export function cambiosDeGenero({ facialHair, barbaGuardada }, gender) {
  if (gender === 'female') return { gender, facialHair: 'none', barbaGuardada: facialHair };
  return { gender, facialHair: facialHair === 'none' ? barbaGuardada : facialHair, barbaGuardada: 'none' };
}
export function normalizeAvatarConfig(raw) {
  const out = { ...DEFAULT_AVATAR };
  if (!raw || typeof raw !== 'object') return out;
  Object.keys(AVATAR_VALID).forEach(k => {
    if (typeof raw[k] === 'string' && AVATAR_VALID[k].includes(raw[k])) out[k] = raw[k];
  });
  // Archivos anteriores: el visor era un color de ojos; ahora es un par de lentes
  if (raw.eyes === 'visor') { out.eyes = 'cyan'; out.glasses = 'visor'; }
  // La barba que se quitó al pasar a Mujer, para devolvérsela a este mismo personaje. Si se le puso otra, ya no hace falta
  if (out.gender === 'female' && out.facialHair === 'none' && AVATAR_VALID.facialHair.includes(raw.barbaGuardada)) out.barbaGuardada = raw.barbaGuardada;
  if (typeof raw.hoodUp === 'boolean') out.hoodUp = raw.hoodUp;
  // Archivos anteriores: sin estatura ni cabeza, y con la contextura en tres pasos. Se escribe también en tres, para que ellos abran los de ahora
  MEDIDAS.forEach(m => { out[m] = medidaSana(raw[m], m === 'contextura' ? contexturaDe(out.build) : 0); });
  out.build = buildDe(out.contextura);
  COLORES_SUELTOS.forEach(prop => { out[prop] = normalizeHexColor(raw[prop], 'auto'); });
  SKATE_COLOR_PARTS.forEach(({ prop }) => {
    out[prop] = normalizeHexColor(raw[prop], DEFAULT_SKATE_COLORS[prop]);
  });
  return out;
}
