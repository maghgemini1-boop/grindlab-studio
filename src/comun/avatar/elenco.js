/* Elenco: personajes listos para usar. Distintos en estatura, contextura, piel, pelo y estilo, y con la cara a la vista en casi todos.
   Solo se escribe lo que cambia: el resto sale del básico de opciones.js. */
import { hayNovedad } from '../base/novedades.js';
import { AVATAR_VALID, DEFAULT_AVATAR, normalizeAvatarConfig } from './opciones.js';

// Lo básico trae cubrebocas, implantes y capucha; el elenco parte sin eso
const LIMPIO = { ...DEFAULT_AVATAR, mask: 'none', implant: 'none', circuit: 'none', eyeType: 'human', hoodUp: false };
// El primero es con quien abre la página la primera vez (personajeInicial, en panel-avatar.js)
const UNAS_NEGRAS = hayNovedad('coloresAvatar') ? { nails: '#101014' } : {};
const PERSONAJES = [
  ['leaks', 'Leaks', { gender: 'male', estatura: 0.3, contextura: -0.8, cabeza: 0, skin: 'ash', hair: 'long', hairColor: 'jet', eyes: 'amber', eyeShape: 'narrow', brows: 'thick', mouth: 'neutral', faceDetail: 'smoky', mask: 'cloth', hoodUp: true, ...UNAS_NEGRAS, outfitTheme: 'black', outerTop: 'parka', innerTop: 'tee', pants: 'cargo', skateBoot: '#0e1118', skateCuff: '#e2e8f0', skateFrame: '#ff2e4c', skateLaces: '#00e5ff', skateWheels: '#00e5ff', skateBuckle: '#ff2e4c' }],
  ['bearing', 'Bearing', { gender: 'male', estatura: 0.75, contextura: 0.75, cabeza: 0, skin: 'brown', hair: 'buzz', hairColor: 'black', eyes: 'brown', eyeShape: 'sleepy', brows: 'thick', mouth: 'smile', facialHair: 'beard', outfitTheme: 'graphite', outerTop: 'vest', innerTop: 'tank', pants: 'jeans', gloves: 'full', skateBoot: '#2a3140', skateCuff: '#181e2c', skateFrame: '#e2e8f0', skateLaces: '#94a3b8', skateWheels: '#e2e8f0', skateBuckle: '#94a3b8' }],
  ['candlewax', 'Candlewax', { gender: 'female', estatura: 0.5, contextura: -0.15, cabeza: 0, skin: 'porcelain', hair: 'long', hairColor: 'silver', eyes: 'amber', eyeShape: 'sleepy', brows: 'thin', mouth: 'neutral', lips: 'black', faceDetail: 'liner', jewelry: 'hoops', outfitTheme: 'sand', outerTop: 'trench', innerTop: 'turtleneck', pants: 'wide', skateBoot: '#d4a259', skateCuff: '#e2e8f0', skateFrame: '#f59e0b', skateLaces: '#f8fafc', skateWheels: '#f59e0b', skateBuckle: '#111827' }],
  ['bolt', 'Bolt', { gender: 'female', estatura: -0.5, contextura: 0.1, cabeza: 0.05, skin: 'light', hair: 'undercut', hairColor: 'crimson', eyes: 'green', eyeShape: 'fierce', brows: 'slit', mouth: 'grin', faceDetail: 'freckles', jewelry: 'studs', outfitTheme: 'crimson', outerTop: 'bomber', innerTop: 'graphic', pants: 'skinny', gloves: 'fingerless', skateBoot: '#3b1622', skateCuff: '#ff2e4c', skateFrame: '#1c2331', skateLaces: '#f8fafc', skateWheels: '#ff2e4c', skateBuckle: '#94a3b8' }],
  ['nut', 'Nut', { gender: 'male', estatura: -0.35, contextura: 0.7, cabeza: 0.05, skin: 'light', hair: 'short', hairColor: 'crimson', eyes: 'green', eyeShape: 'round', brows: 'natural', mouth: 'smirk', faceDetail: 'freckles', jewelry: 'studs', outfitTheme: 'cyan', outerTop: 'bomber', innerTop: 'graphic', pants: 'jogger', gloves: 'fingerless', skateBoot: '#0f3a4d', skateCuff: '#00e5ff', skateFrame: '#1c2331', skateLaces: '#f8fafc', skateWheels: '#00e5ff', skateBuckle: '#94a3b8' }],
  ['spacer', 'Spacer', { gender: 'male', estatura: 1, contextura: -0.85, cabeza: -0.1, skin: 'ash', hair: 'short', hairColor: 'blonde', eyes: 'grey', eyeShape: 'narrow', brows: 'thin', mouth: 'serious', headwear: 'headphones', outfitTheme: 'ice', outerTop: 'none', innerTop: 'turtleneck', pants: 'track', skateBoot: '#e2e8f0', skateCuff: '#e2e8f0', skateFrame: '#475569', skateLaces: '#94a3b8', skateWheels: '#e2e8f0', skateBuckle: '#94a3b8' }],
  ['wheel', 'Wheel', { gender: 'female', estatura: -0.9, contextura: -0.5, cabeza: 0.25, skin: 'medium', hair: 'twintails', hairColor: 'pink', eyes: 'blue', eyeShape: 'round', brows: 'arched', mouth: 'open', lips: 'rose', glasses: 'sport', outfitTheme: 'sunset', outerTop: 'windbreaker', innerTop: 'crop', pants: 'shorts', gloves: 'fingerless', skateBoot: '#e2e8f0', skateCuff: '#f59e0b', skateFrame: '#ff2e4c', skateLaces: '#f59e0b', skateWheels: '#f59e0b', skateBuckle: '#ff2e4c' }],
  ['strap', 'Strap', { gender: 'female', estatura: 0.1, contextura: 0.35, cabeza: 0, skin: 'dark', hair: 'braids', hairColor: 'black', eyes: 'brown', eyeShape: 'almond', brows: 'natural', mouth: 'smirk', lips: 'wine', faceDetail: 'bandaid', jewelry: 'septum', outfitTheme: 'olive', outerTop: 'denim', innerTop: 'tee', pants: 'straps', gloves: 'fingerless', skateBoot: '#0e1118', skateCuff: '#f59e0b', skateFrame: '#475569', skateLaces: '#111827', skateWheels: '#e2e8f0', skateBuckle: '#f59e0b' }],
  ['xploit', 'Xploit', { gender: 'male', estatura: -0.15, contextura: -0.85, cabeza: 0.1, skin: 'porcelain', hair: 'mullet', hairColor: 'green', eyes: 'green', eyeType: 'cyber', eyeShape: 'sharp', brows: 'angry', mouth: 'smirk', glasses: 'visor', implant: 'temple', circuit: 'code', implantColor: 'acid', outfitTheme: 'noir', outerTop: 'parka', innerTop: 'graphic', pants: 'cargo', gloves: 'fingerless', skateBoot: '#0e1118', skateCuff: '#181e2c', skateFrame: '#1c2331', skateLaces: '#94a3b8', skateWheels: '#111827', skateBuckle: '#00e5ff' }],
  ['jailbreak', 'Jailbreak', { gender: 'female', estatura: 0.55, contextura: -0.6, cabeza: 0, skin: 'synth', hair: 'bob', hairColor: 'midnight', eyes: 'cyan', eyeType: 'led', eyeShape: 'narrow', brows: 'thin', mouth: 'serious', lips: 'violet', faceDetail: 'scar', implant: 'plates', circuit: 'seams', implantColor: 'white', outfitTheme: 'violet', outerTop: 'trench', innerTop: 'crop', pants: 'straps', skateBoot: '#2a3140', skateCuff: '#a855f7', skateFrame: '#e2e8f0', skateLaces: '#f8fafc', skateWheels: '#a855f7', skateBuckle: '#f8fafc' }]
];
export const ELENCO = PERSONAJES.map(([id, nombre, cambios]) => ({ id, nombre, avatar: normalizeAvatarConfig({ ...LIMPIO, ...cambios }) }));

/* Al azar: mezcla partes del elenco, así siempre sale alguien con estilo. La ropa y los patines vienen con sus colores
   de un mismo personaje, y la cara queda a la vista: a lo más una cosa la tapa, y pocas veces. */
const pick = l => l[Math.floor(Math.random() * l.length)], suerte = p => Math.random() < p;
const medida = tope => (Math.random() + Math.random() - 1) * tope; // casi siempre cerca de lo normal, rara vez en la punta
const PATINES = ['skateBoot', 'skateCuff', 'skateFrame', 'skateLaces', 'skateWheels', 'skateBuckle'];
const POCO_NATURAL = ['pink', 'green', 'violet', 'crimson', 'midnight'];
const de = (origen, props) => Object.fromEntries(props.map(p => [p, origen[p]]));
let ultimo = {}; // para que dos seguidos no se parezcan
function mezclar() {
  const fila = () => pick(ELENCO).avatar, V = AVATAR_VALID, gender = pick(V.gender), algo = p => pick(V[p].filter(v => v !== 'none'));
  const ropa = fila(), cuerpo = fila();
  const av = {
    ...LIMPIO, gender, estatura: medida(0.9), contextura: medida(1), cabeza: medida(0.4), skin: pick(V.skin.filter(s => s !== 'synth' || suerte(0.2))),
    ...de(ropa, ['outfitTheme', ...PATINES]), outerTop: suerte(0.2) ? 'none' : pick(V.outerTop), innerTop: pick(V.innerTop), pants: pick(V.pants), gloves: cuerpo.gloves,
    hair: pick(V.hair), hairColor: suerte(0.35) ? pick(POCO_NATURAL) : pick(V.hairColor.filter(c => !POCO_NATURAL.includes(c))),
    eyeShape: pick(V.eyeShape), eyes: cuerpo.eyes, brows: pick(V.brows), mouth: pick(V.mouth), lips: gender === 'female' ? pick(V.lips) : 'natural',
    facialHair: gender === 'male' && suerte(0.5) ? algo('facialHair') : 'none', faceDetail: suerte(0.45) ? algo('faceDetail') : 'none',
    jewelry: suerte(0.6) ? algo('jewelry') : 'none', headwear: suerte(0.3) ? algo('headwear') : 'none'
  };
  const cubre = Math.random(); // 1 de cada 10 con cubrebocas, 2 de cada 10 con lentes, nunca los dos
  if (cubre < 0.1) av.mask = algo('mask');
  else if (cubre < 0.3) av.glasses = pick(['round', 'square', 'round', 'square', 'sport', 'visor']);
  if (suerte(0.18)) Object.assign(av, { implant: pick(['temple', 'plates', 'jaw', 'tubes']), circuit: algo('circuit'), implantColor: pick(V.implantColor), eyeType: pick(['cyber', 'led', 'human']) });
  av.hoodUp = cubre >= 0.3 && av.headwear === 'none' && av.implant === 'none' && ['parka', 'hoodie'].includes(av.outerTop) && suerte(0.2);
  return normalizeAvatarConfig(av);
}
export function personajeAlAzar() {
  let av = mezclar();
  for (let i = 0; i < 8 && ['hair', 'outfitTheme', 'skin'].some(p => av[p] === ultimo[p]); i++) av = mezclar();
  return (ultimo = av);
}
