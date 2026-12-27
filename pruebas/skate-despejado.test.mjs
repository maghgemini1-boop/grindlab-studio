/* Que nada del parque le pase por delante a la cámara: con los parques de verdad y la pantalla de un teléfono, rayos de la cámara a la
   cabeza, la cadera y la tabla durante toda la vuelta. En cada lugar, con las dos posturas y las dos caras. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cargar } from './base-skate.mjs';

const { app: { armado, camara, cuadro, deporte, escena, esqueleto, estado, hoja, parques, preparar, signos }, THREE } = await cargar(`
  export * as preparar from './src/deportes/skate/preparar.js';
  export * as armado from './src/comun/avatar/armado.js';
  export * as hoja from './src/deportes/skate/interfaz/hoja-camara.js';
  export * as camara from './src/comun/camara/camara.js';
  export * as cuadro from './src/deportes/skate/motor/cuadro.js';
  export * as signos from './src/deportes/skate/motor/signos.js';
  export * as escena from './src/comun/parque/escena.js';
  export * as esqueleto from './src/comun/avatar/esqueleto.js';
  export * as estado from './src/comun/estado/estado.js';
  export * as parques from './src/comun/parque/parques.js';
  import './src/deportes/skate/interfaz/index.js';
  export { deporte } from './src/comun/base/deporte.js';`, { pagina: true });
const { state } = estado, { camera, scene } = escena, rayo = new THREE.Raycaster(), hacia = new THREE.Vector3(), cabeza = new THREE.Vector3();
preparar.prepararSkate();
armado.rebuildAvatar();
camera.aspect = 390 / 844;
camara.encuadre.lejos = 1.6; // lo que pone acomodar() en un teléfono de pie

const LUGARES = [['kickflip', 'suelo'], ['fiftyFifty', 'ledge'], ['tailslide', 'ledge'], ['fiftyFifty', 'rail'], ['fiftyFifty', 'down_ledge'], ['fiftyFifty', 'down_rail'], ['tailslide', 'down_ledge'], ['fiftyFifty', 'kink_ledge'], ['fiftyFifty', 'kink_rail']];
const seVe = o => { for (let q = o; q; q = q.parent) if (!q.visible || q === esqueleto.pelvisGroup) return false; return true; };
/* Lo macizo del parque, ya en su lugar. Las piezas del Subterráneo son enormes y revisarlas enteras en cada cuadro tomaría un minuto:
   los triángulos por donde anda la cámara se reparten en cubos de dos metros, y cada rayo mira solo los que cruza. */
const CERCA = new THREE.Box3(new THREE.Vector3(-6, -3, -8), new THREE.Vector3(6, 4, 11)), tri = new THREE.Box3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
function loQueTapa() {
  const cubos = new Map(), lugar = new THREE.Matrix4();
  CERCA.min.x = cuadro.cuadro.tabla.pos.x - 6;
  CERCA.max.x = cuadro.cuadro.tabla.pos.x + 6;
  const repartir = ({ geometry }, lado, matriz) => {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    if (!tri.copy(geometry.boundingBox).applyMatrix4(matriz).intersectsBox(CERCA)) return;
    const { position } = geometry.attributes, indice = geometry.index, n = (indice || position).count;
    for (let i = 0; i < n; i += 3) {
      const v = [a, b, c].map((p, k) => p.fromBufferAttribute(position, indice ? indice.getX(i + k) : i + k).applyMatrix4(matriz));
      if (!tri.setFromPoints(v).intersectsBox(CERCA)) continue;
      const cual = [lado, ...[a.x, a.y, a.z].map(x => Math.floor(x / 2))].join();
      if (!cubos.has(cual)) cubos.set(cual, []);
      v.forEach(p => cubos.get(cual).push(p.x, p.y, p.z));
    }
  };
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    const m = [].concat(o.material)[0];
    if (!o.isMesh || o.isSkinnedMesh || !seVe(o) || m.transparent || m.depthWrite === false || m.side === THREE.BackSide) return;
    if (!o.isInstancedMesh) { repartir(o, m.side, o.matrixWorld); return; }
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, lugar); repartir(o, m.side, lugar.premultiply(o.matrixWorld)); }
  });
  return [...cubos].map(([cual, puntos]) => new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3)), new THREE.MeshBasicMaterial({ side: Number(cual.split(',')[0]) })));
}
function tapados(tapa) {
  const donde = [];
  for (let p = 0.02; p < 0.98; p += 0.02) {
    state.progress = p;
    deporte.dibujar(p);
    for (let i = 0; i < 4; i++) camara.updateCamera(1 / 20);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    esqueleto.headPivot.getWorldPosition(cabeza);
    if ([cuadro.cuadro.tabla.pos, esqueleto.pelvisGroup.position, cabeza].some(punto => {
      const lejos = hacia.subVectors(punto, camera.position).length();
      rayo.set(camera.position, hacia.normalize());
      Object.assign(rayo, { near: 0.05, far: Math.min(2.5, lejos - 0.75), camera });
      return rayo.intersectObjects(tapa, false).length > 0;
    })) donde.push(p.toFixed(2));
  }
  return donde;
}
for (const id of ['neon', 'azotea', 'subterraneo']) test(`Tres cuartos queda despejada toda la vuelta: ${id}`, () => {
  parques.cambiarParque(id);
  state.playing = false;
  const mal = [];
  let tapa = [], donde = '';
  for (const [truco, spot] of LUGARES) for (const pie of [1, -1]) for (const cara of spot === 'suelo' ? ['bs'] : ['fs', 'bs']) {
    Object.assign(state, { activeTrickId: truco, obstacle: spot, pie, cara, ledgeSide: signos.ledgeSideDe(cara, pie), progress: 0.02 });
    deporte.dibujar(0.02);
    hoja.ponerToma('34');
    if (donde !== spot) { donde = spot; tapa = loQueTapa(); }
    const cuando = tapados(tapa);
    if (cuando.length) mal.push(`${truco} ${spot} ${cara} ${pie === 1 ? 'regular' : 'goofy'}: ${cuando.join(' ')}`);
  }
  assert.deepEqual(mal, []);
});
