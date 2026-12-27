/* El botón Atrás del teléfono: cierra lo que está abierto y no sale del deporte. Con un historial de mentira que, como el del
   navegador, retrocede recién un momento después de pedírselo. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const codigo = (await readFile(new URL('../src/deportes/skate/interfaz/atras.js', import.meta.url), 'utf8')).replace(/^export /gm, '');
const turno = () => new Promise(r => setTimeout(r, 1));

async function abrir(estados = [{ desdeInicio: true }]) {
  let en = estados.length - 1, clic, popstate;
  const lista = [...estados], abierto = [];
  const mover = n => { const a = en + n; if (a < 0) { en = -1; return; } if (a >= lista.length) return; en = a; popstate(); };
  const history = { get state() { return lista[en] ?? null; }, pushState(s) { lista.splice(en + 1, 99, s); en++; }, go: n => setTimeout(() => mover(n), 0) };
  const document = { addEventListener: (_, f) => { clic = f; } };
  const window = { history, addEventListener: (_, f) => { popstate = f; } };
  const app = new Function('window', 'document', `${codigo}; return { ponerCapa, quitarCapa, conectarAtras };`)(window, document);
  app.conectarAtras();
  await turno();
  const deporte = { veces: 0, click() { this.veces++; } };
  return {
    abierto, deporte, atras: async () => { mover(-1); await turno(); await turno(); }, adelante: async () => { mover(1); await turno(); await turno(); }, quedan: () => en, salio: () => en < 0,
    abre: n => { abierto.push(n); app.ponerCapa(n, () => abierto.splice(abierto.indexOf(n), 1)); }, cierra: async n => { abierto.splice(abierto.indexOf(n), 1); app.quitarCapa(n); await turno(); await turno(); },
    tocarDeporte: async () => { let frenado = false; const e = { target: { closest: () => deporte }, preventDefault() {}, stopImmediatePropagation() { frenado = true; } }; clic(e); await turno(); await turno(); return frenado; }
  };
}

test('Atrás cierra la hoja, o el video y después la hoja; sin nada abierto, sale', async () => {
  const p = await abrir();
  p.abre('hoja');
  await p.atras();
  assert.deepEqual([p.abierto, p.quedan()], [[], 0]);
  p.abre('hoja');
  p.abre('hoja'); // pasar de una hoja a otra no suma otra entrada
  p.abierto.pop();
  p.abre('grabar');
  await p.atras();
  assert.deepEqual(p.abierto, ['hoja'], 'primero el video');
  await p.atras();
  assert.deepEqual([p.abierto, p.salio()], [[], false]);
  await p.atras();
  assert.ok(p.salio(), 'nadie queda atrapado en la página');
});
test('cerrar con la X saca su entrada, y Adelante no la vuelve a abrir', async () => {
  const p = await abrir();
  for (let i = 0; i < 5; i++) { p.abre('hoja'); await p.cierra('hoja'); }
  assert.equal(p.quedan(), 0);
  await p.adelante();
  assert.deepEqual([p.abierto, p.quedan()], [[], 0]);
});
test('cerrar y abrir antes de que el navegador alcance a retroceder deja una sola entrada', async () => {
  const p = await abrir();
  p.abre('hoja');
  const cerrando = p.cierra('hoja');
  p.abre('hoja');
  await cerrando;
  assert.deepEqual([p.abierto, p.quedan()], [['hoja'], 1]);
  await p.atras();
  assert.deepEqual([p.abierto, p.quedan()], [[], 0]);
});
test('al recargar con algo abierto no queda una entrada suelta', async () => {
  const p = await abrir([{ desdeInicio: true }, { desdeInicio: true, capa: 1 }]);
  assert.equal(p.quedan(), 0);
});
test('"Deporte" con algo abierto lo cierra, y recién entonces vuelve al inicio', async () => {
  const p = await abrir();
  assert.equal(await p.tocarDeporte(), false, 'sin nada abierto no se mete');
  p.abre('hoja');
  assert.equal(await p.tocarDeporte(), true);
  assert.deepEqual([p.abierto, p.quedan(), p.deporte.veces], [[], 0, 1]);
});
