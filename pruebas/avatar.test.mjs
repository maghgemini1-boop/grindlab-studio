import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AVATAR_VALID, COLORES_PRENDA, COLORES_SUELTOS, DEFAULT_AVATAR, normalizeAvatarConfig } from '../src/comun/avatar/opciones.js';

test('un avatar vacío o roto queda en el de base', () => {
  [undefined, null, 3, 'x', {}, { hair: 'no existe', skin: 5, hoodUp: 'si', skateBoot: 'rojo' }].forEach(a => assert.deepEqual(normalizeAvatarConfig(a), DEFAULT_AVATAR));
});
test('cada opción válida se conserva', () => {
  Object.entries(AVATAR_VALID).forEach(([k, valores]) => valores.forEach(v => assert.equal(normalizeAvatarConfig({ [k]: v })[k], v, `${k}: ${v}`)));
});
test('los colores libres se limpian y los que no son color vuelven al de base', () => {
  assert.equal(normalizeAvatarConfig({ skateBoot: ' #AABBCC ' }).skateBoot, '#aabbcc');
  assert.equal(normalizeAvatarConfig({ skateBoot: 'url(x)' }).skateBoot, DEFAULT_AVATAR.skateBoot);
});
test('no deja pasar campos desconocidos, y repetirlo no cambia nada', () => {
  const a = normalizeAvatarConfig({ gender: 'female', script: '<img>', hoodUp: false });
  assert.deepEqual(Object.keys(a).sort(), Object.keys(DEFAULT_AVATAR).sort());
  assert.deepEqual(normalizeAvatarConfig(a), a);
});
test('el color por prenda: sin elegir sigue la paleta, y uno propio se guarda limpio', () => {
  COLORES_SUELTOS.forEach(p => {
    assert.equal(DEFAULT_AVATAR[p], 'auto');
    assert.equal(normalizeAvatarConfig({ [p]: ' #A1B2C3 ' })[p], '#a1b2c3');
    ['rojo', 'url(x)', 7, null].forEach(v => assert.equal(normalizeAvatarConfig({ [p]: v })[p], 'auto', `${p}: ${v}`));
  });
  Object.values(COLORES_PRENDA).forEach(({ de, menos }) => menos.forEach(v => assert.ok(AVATAR_VALID[de].includes(v), `${de}: ${v}`)));
});
