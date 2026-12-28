/* Al empujar, la cadera sube y baja suave, también en los cuerpos chicos y en los altos. No basta con cuánto se mueve por cuadro
   (skate-cuerpo.test.mjs): un hundón corto cabe en ese tope, y se nota por el cambio de sentido. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anotar, cargar, revisarTope } from './base-skate.mjs';

const { app } = await cargar(`
  export { TRUCOS } from './src/deportes/skate/datos/trucos.js';
  export { calcularCuadro, crearCuadro } from './src/deportes/skate/motor/cuadro.js';
  export { ritmoEn, VUELTAS_POR_SEGUNDO } from './src/deportes/skate/motor/fases.js';
  export { ponerCuerpo } from './src/deportes/skate/cuerpo/index.js';
  export { pelvisGroup, talla } from './src/comun/avatar/esqueleto.js';
  export { rebuildAvatar } from './src/comun/avatar/armado.js';
  export { ELENCO } from './src/comun/avatar/elenco.js';
  export { state } from './src/comun/estado/estado.js';`);
const DESDE = 0.03, HASTA = 0.20, TOPE = 12; // milímetros por cuadro, a 60 por segundo

test('empujando, la cadera no da un hundón', () => {
  const c = app.crearCuadro(), medidos = new Map(), tallas = [], de = app.state.avatar;
  try {
    for (const { id, avatar } of app.ELENCO) {
      app.state.avatar = avatar;
      app.rebuildAvatar();
      tallas.push([id, app.talla.pierna]);
      for (const t of app.TRUCOS.filter(x => ['kickflip', 'boardslide'].includes(x.id))) for (const pie of [1, -1]) {
        let y = null, v = null;
        for (let p = DESDE; p < HASTA; p += app.VUELTAS_POR_SEGUNDO * app.ritmoEn(p, t, t.spot) / 60) {
          app.calcularCuadro(p, t, { pie, lado: 1, spot: t.spot }, c);
          app.ponerCuerpo(c, 0);
          const ahora = app.pelvisGroup.position.y * 1000;
          if (v !== null) anotar(medidos, id, Math.abs(ahora - y - v), `${t.id} pie ${pie} p ${p.toFixed(3)}`);
          if (y !== null) v = ahora - y;
          y = ahora;
        }
      }
    }
  } finally { app.state.avatar = de; app.rebuildAvatar(); }
  if (process.env.MEDIR) console.log(tallas, [...medidos]);
  assert.ok(Math.max(...tallas.map(([, k]) => k)) > 1.02 && Math.min(...tallas.map(([, k]) => k)) < 0.95, 'hay cuerpos chicos y altos');
  revisarTope('cadera al empujar, cambio de velocidad en mm', medidos, TOPE);
});
