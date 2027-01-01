/* "El segundo rider": el personaje está escrito para ser uno solo (sus huesos, su ropa y sus colores viven en módulos). Para sentar a dos en
   la banca, un import terminado en ?dos entrega una copia aparte de esos módulos, con su propio personaje. Lo demás (la escena, las luces, la
   cámara, las opciones y el estilo de dibujo) sigue siendo uno. Lo usan construir.mjs y las pruebas. Un solo código, dos riders. */
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const COMPARTIDOS = ['cel', 'opciones', 'elenco', 'guardados', 'proporciones'];
const limpia = r => r.replaceAll('\\', '/');
const esPropio = r => {
  const avatar = r.match(/\/src\/comun\/avatar\/([a-z-]+)\.js$/);
  return avatar ? !COMPARTIDOS.includes(avatar[1]) : /\/src\/deportes\/patin-agresivo\/(equipo\/[a-z-]+|motor\/(descanso[a-z-]*|rodillas))\.js$/.test(r);
};
// Lo que en la copia es distinto: su personaje, y un grupo propio donde quedan sus piezas
const PROPIOS = [
  [/\/src\/comun\/estado\/estado\.js$/, () => `import { DEFAULT_AVATAR } from '../avatar/opciones.js';\nexport const state = { avatar: { ...DEFAULT_AVATAR } };`],
  [/\/src\/comun\/parque\/escena\.js$/, () => `import * as THREE from 'three';\nimport { scene as todo } from './escena.js?una';\nexport * from './escena.js?una';\nexport const scene = new THREE.Group();\ntodo.add(scene);`]
];
export const segundoRider = { name: 'segundo-rider', setup(b) {
  b.onResolve({ filter: /\?dos$/ }, a => ({ path: resolve(a.resolveDir, a.path.slice(0, -4)), namespace: 'dos' }));
  b.onResolve({ filter: /^\.{1,2}\//, namespace: 'dos' }, a => {
    if (a.path.endsWith('?una')) return { path: resolve(a.resolveDir, a.path.slice(0, -4)) };
    const path = resolve(a.resolveDir, a.path), r = limpia(path);
    return esPropio(r) || PROPIOS.some(([cual]) => cual.test(r)) ? { path, namespace: 'dos' } : { path };
  });
  b.onLoad({ filter: /.*/, namespace: 'dos' }, async ({ path }) => {
    const propio = PROPIOS.find(([cual]) => cual.test(limpia(path)));
    return { contents: propio ? propio[1]() : await readFile(path, 'utf8'), loader: 'js', resolveDir: dirname(path) };
  });
} };
