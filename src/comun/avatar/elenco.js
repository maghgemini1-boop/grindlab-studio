/* Elenco: personajes listos para usar. Distintos en estatura, contextura, piel, pelo y estilo, y con la cara a la vista en casi todos.
   Solo se escribe lo que cambia: el resto sale del básico de opciones.js. */
import { AVATAR_VALID, DEFAULT_AVATAR, normalizeAvatarConfig } from './opciones.js';

// Lo básico trae cubrebocas, implantes y capucha; el elenco parte sin eso
const LIMPIO = { ...DEFAULT_AVATAR, mask: 'none', implant: 'none', circuit: 'none', eyeType: 'human', hoodUp: false };
// El primero es con quien abre la página la primera vez (personajeInicial, en panel-avatar.js)
const PERSONAJES = [
  ['rayo', 'Rayo', { gender: 'male', estatura: 0.95, contextura: -0.85, cabeza: -0.1, skin: 'medium', hair: 'mohawk', hairColor: 'green', eyes: 'cyan', eyeType: 'cyber', eyeShape: 'narrow', brows: 'angry', mouth: 'open', faceDetail: 'paint', implant: 'temple', circuit: 'traces', implantColor: 'acid', jewelry: 'studs', outfitTheme: 'graphite', outerTop: 'vest', innerTop: 'graphic', pants: 'straps', gloves: 'fingerless', skateBoot: '#0e1118', skateCuff: '#181e2c', skateFrame: '#1c2331', skateLaces: '#f59e0b', skateWheels: '#00e5ff', skateBuckle: '#00e5ff' }],
  ['chispa', 'Chispa', { gender: 'female', estatura: -0.75, contextura: -0.4, cabeza: 0.25, skin: 'light', hair: 'twintails', hairColor: 'pink', eyes: 'green', eyeShape: 'round', brows: 'arched', mouth: 'smile', lips: 'rose', faceDetail: 'freckles', jewelry: 'studs', outfitTheme: 'sunset', outerTop: 'windbreaker', innerTop: 'crop', pants: 'cargo', gloves: 'fingerless', skateBoot: '#e2e8f0', skateCuff: '#ff2e4c', skateFrame: '#1c2331', skateLaces: '#ff2e4c', skateWheels: '#f59e0b', skateBuckle: '#111827' }],
  ['memo', 'Memo', { gender: 'male', estatura: 0.05, contextura: 0.95, cabeza: 0, skin: 'brown', hair: 'afro', hairColor: 'black', eyes: 'brown', eyeShape: 'almond', brows: 'thick', mouth: 'smile', facialHair: 'goatee', headwear: 'headphones', outfitTheme: 'olive', outerTop: 'none', innerTop: 'jersey', pants: 'jorts', jewelry: 'chain', skateBoot: '#0e1118', skateCuff: '#f59e0b', skateFrame: '#475569', skateLaces: '#f8fafc', skateWheels: '#e2e8f0', skateBuckle: '#f59e0b' }],
  ['kira', 'Kira', { gender: 'female', estatura: 0.8, contextura: 0.05, cabeza: 0, skin: 'dark', hair: 'braids', hairColor: 'violet', eyes: 'amber', eyeShape: 'sharp', brows: 'natural', mouth: 'smirk', lips: 'wine', faceDetail: 'liner', jewelry: 'hoops', outfitTheme: 'violet', outerTop: 'bomber', innerTop: 'tank', pants: 'wide', skateBoot: '#2a3140', skateCuff: '#a855f7', skateFrame: '#00e5ff', skateLaces: '#f8fafc', skateWheels: '#a855f7', skateBuckle: '#94a3b8' }],
  ['toro', 'Toro', { gender: 'male', estatura: 0.75, contextura: 0.65, cabeza: 0, skin: 'tan', hair: 'buzz', hairColor: 'brown', eyes: 'green', eyeShape: 'fierce', brows: 'slit', mouth: 'serious', facialHair: 'beard', faceDetail: 'scar', outfitTheme: 'crimson', outerTop: 'flannel', innerTop: 'tank', pants: 'jeans', gloves: 'full', skateBoot: '#3b1622', skateCuff: '#181e2c', skateFrame: '#e2e8f0', skateLaces: '#111827', skateWheels: '#111827', skateBuckle: '#94a3b8' }],
  ['nube', 'Nube', { gender: 'female', estatura: -0.3, contextura: -0.9, cabeza: 0.1, skin: 'porcelain', hair: 'bob', hairColor: 'silver', eyes: 'blue', eyeShape: 'sleepy', brows: 'thin', mouth: 'neutral', lips: 'violet', glasses: 'round', jewelry: 'septum', outfitTheme: 'ice', outerTop: 'hoodie', innerTop: 'stripes', pants: 'skinny', skateBoot: '#e2e8f0', skateCuff: '#e2e8f0', skateFrame: '#00e5ff', skateLaces: '#00e5ff', skateWheels: '#e2e8f0', skateBuckle: '#00e5ff' }],
  ['coco', 'Coco', { gender: 'male', estatura: -0.7, contextura: 0.35, cabeza: 0.2, skin: 'light', hair: 'mullet', hairColor: 'ginger', eyes: 'grey', eyeShape: 'round', brows: 'natural', mouth: 'smirk', facialHair: 'moustache', headwear: 'cap', faceDetail: 'bandaid', outfitTheme: 'sand', outerTop: 'denim', innerTop: 'tee', pants: 'shorts', skateBoot: '#d4a259', skateCuff: '#e2e8f0', skateFrame: '#475569', skateLaces: '#f8fafc', skateWheels: '#f59e0b', skateBuckle: '#111827' }],
  ['sombra', 'Sombra', { gender: 'female', estatura: 0.15, contextura: 0.5, cabeza: 0, skin: 'synth', hair: 'undercut', hairColor: 'midnight', eyes: 'magenta', eyeType: 'led', eyeShape: 'sharp', brows: 'angry', mouth: 'neutral', mask: 'neon', implant: 'plates', circuit: 'seams', implantColor: 'magenta', outfitTheme: 'noir', outerTop: 'parka', innerTop: 'turtleneck', pants: 'jogger', gloves: 'full', hoodUp: true, skateBoot: '#0e1118', skateCuff: '#181e2c', skateFrame: '#ff2e4c', skateLaces: '#111827', skateWheels: '#a855f7', skateBuckle: '#ff2e4c' }]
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
