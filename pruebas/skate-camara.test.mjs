// La cámara del skate con el bucle de verdad: Cine corta, "Dejar quieta" sigue al truco, y siempre se mira por el lado que toca
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cargar } from './base-skate.mjs';

const { app: { armado, bucle, camara, cine, deporte, escena, estado, hoja, medidas, preparar, sorpresa, ui } } = await cargar(`
  export * as preparar from './src/deportes/skate/preparar.js';
  export * as armado from './src/comun/avatar/armado.js';
  export * as bucle from './src/deportes/skate/base/bucle.js';
  export * as ui from './src/deportes/skate/interfaz/index.js';
  export * as hoja from './src/deportes/skate/interfaz/hoja-camara.js';
  export * as sorpresa from './src/deportes/skate/interfaz/sorprendeme.js';
  export * as camara from './src/comun/camara/camara.js';
  export * as cine from './src/comun/camara/cine.js';
  export * as medidas from './src/comun/parque/medidas.js';
  export * as escena from './src/comun/parque/escena.js';
  export * as estado from './src/comun/estado/estado.js';
  export { deporte } from './src/comun/base/deporte.js';`, { pagina: true });
const { state } = estado, { cam } = camara, { camera } = escena;
preparar.prepararSkate();
armado.rebuildAvatar();
camera.aspect = 1.6;
state.playing = true;
deporte.dibujar(state.progress);
const ladoActual = () => -Math.sign(cam.theta); // 1 = la cámara está hacia -x, como getSideSign()

// Avanza una cantidad de segundos y anota en qué momento cambió la toma de golpe
let hora = 0;
function correr(segundos) {
  const cortes = [], toma = () => [cam.theta, cam.phi, cam.radius, cam.yOffset].join();
  for (let i = 0; i < segundos * 30; i++) { const antes = toma(); bucle.pasoEscena(1 / 30, hora += 1 / 30); if (toma() !== antes) cortes.push(state.progress); }
  return cortes;
}

test('Cine corta dos veces por vuelta: al empezar y justo antes del salto', () => {
  for (const [id, spot] of [['kickflip', 'suelo'], ['fiftyFifty', 'ledge'], ['boardslide', 'rail'], ['manual', 'suelo']]) {
    ui.mostrarTruco(id, { spot });
    state.progress = 0.005;
    hoja.ponerToma('cine');
    const { salto } = deporte.momentos(), vuelta = bucle.segundosEntre(0, 1), cortes = correr(vuelta * 1.9);
    if (process.env.MEDIR) console.log(id, cortes);
    assert.equal(cortes.length, 3, `${id}: corta en ${cortes}`); // salto, vuelta nueva y salto
    cortes.forEach((p, i) => assert.ok(i % 2 ? p < 0.012 : p > salto && p < salto + 0.012, `${id}: corta en ${p}`));
  }
});
test('Sorpréndeme cambia de truco y también corta en el salto', () => {
  sorpresa.iniciarSorpresa();
  assert.equal(state.camPreset, 'cine');
  const partio = state.activeTrickId;
  let trucos = 0, antes = `${state.activeTrickId}${state.obstacle}`, cortes = 0;
  for (let i = 0; i < 52; i++) { cortes += correr(0.25).length; const ahora = `${state.activeTrickId}${state.obstacle}`; if (ahora !== antes) trucos++; antes = ahora; }
  sorpresa.pararSorpresa();
  assert.ok(trucos >= 2, `partió en ${partio} y cambió ${trucos} veces`);
  assert.ok(cortes >= trucos * 2 - 1, `${cortes} cortes con ${trucos} trucos`);
});
test('smith, feeble y crooked se miran desde donde se nota cuál es', () => {
  hoja.ponerToma('34');
  const angulo = () => Math.abs(cam.theta);
  for (const pie of [1, -1]) {
    ui.cambiarPostura(pie);
    ui.mostrarTruco('nosegrind', { cara: 'bs', spot: 'ledge' });
    assert.ok(Math.abs(angulo() - 0.92) < 1e-9);
    ui.mostrarTruco('crooked'); // mismo lugar, misma cara y mismo lado: solo cambia el ángulo
    assert.ok(Math.abs(angulo() - 0.45) < 1e-9, 'el BS crooked, más de frente');
    ui.mostrarTruco('feeble', { cara: 'bs', spot: 'rail' });
    assert.ok(Math.abs(angulo() - 0.45) < 1e-9, 'el BS feeble, igual');
    ui.mostrarTruco('feeble', { cara: 'fs', spot: 'rail' });
    assert.ok(Math.abs(angulo() - 0.92) < 1e-9, 'en FS la nariz viene hacia la cámara');
    for (const cara of ['fs', 'bs']) for (const spot of ['rail', 'ledge']) {
      ui.mostrarTruco('smith', { cara, spot });
      assert.equal(ladoActual(), medidas.getSideSign(), `${cara} smith en ${spot}: por donde cuelga la nariz`);
      assert.ok(Math.abs(angulo() - 0.92) < 1e-9);
    }
  }
  ui.cambiarPostura(1);
});
test('en la baranda, el smith se mira por donde cuelga; los demás, por el pecho', () => {
  for (const pie of [1, -1]) for (const cara of ['fs', 'bs']) for (const id of ['smith', 'feeble', 'boardslide', 'lipslide', 'fiftyFifty']) {
    ui.cambiarPostura(pie);
    ui.mostrarTruco(id, { cara, spot: 'rail' });
    hoja.ponerToma('34');
    assert.equal(ladoActual(), id === 'smith' && cara === 'fs' ? -pie : pie, `${id} ${cara} ${pie}`);
  }
  ui.cambiarPostura(1);
});
test('de regular a goofy, Cine vuelve a mostrar el pecho', () => {
  ui.mostrarTruco('kickflip', { spot: 'suelo' });
  hoja.ponerToma('cine');
  for (const pie of [-1, 1, -1, 1]) { ui.cambiarPostura(pie); assert.equal(ladoActual(), pie); }
});
test('"Dejar quieta" se acomoda al lugar nuevo', () => {
  ui.mostrarTruco('kickflip', { spot: 'suelo' });
  cine.dejarQuieta();
  correr(0.1);
  const antes = camera.position.clone();
  ui.mostrarTruco('fiftyFifty', { spot: 'ledge' });
  correr(0.1);
  assert.ok(camera.position.distanceTo(antes) > 1, 'sigue mirando el piso');
  camara.setCameraFixed(false);
});
test('al pasar a un truco que cuelga del cajón, y al volver, la cámara cambia de lado sola', () => {
  for (const toma of ['34', 'cine']) for (const pie of [1, -1]) {
    ui.cambiarPostura(pie);
    ui.mostrarTruco('fiftyFifty', { cara: 'fs', spot: 'ledge' });
    hoja.ponerToma(toma);
    for (const id of ['noseslide', 'fiftyFifty', 'boardslide', 'nosegrind', 'tailslide', 'fiftyFifty']) {
      ui.mostrarTruco(id);
      assert.equal(state.obstacle, 'ledge');
      assert.equal(ladoActual(), deporte.ladoCamara(), `${toma}, pie ${pie}: ${id}`);
    }
  }
  ui.cambiarPostura(1);
});
