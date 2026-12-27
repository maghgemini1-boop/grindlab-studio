import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armarMp4 } from '../src/comun/video/mp4.js';

const avcC = new Uint8Array([1, 100, 0, 40, 255, 225, 0, 1, 103, 1, 0, 1, 104]);
const us = i => Math.round(i * 1e6 / 30);
// Cada cuadro lleva su número en todos sus bytes, para reconocerlo después en el archivo
const cuadro = (n, clave = false) => ({ datos: new Uint8Array(5 + n % 7).fill(n + 1), clave, us: us(n) });
function pegar(partes) {
  const f = new Uint8Array(partes.reduce((s, p) => s + p.byteLength, 0));
  let en = 0;
  partes.forEach(p => { f.set(p, en); en += p.byteLength; });
  return f;
}
// Lee las cajas: { nombre: { cuerpo, cajas... } }. Las que llevan otras adentro parten a cierta distancia
const DENTRO = { moov: 0, trak: 0, mdia: 0, minf: 0, stbl: 0, edts: 0, dinf: 0, stsd: 8, avc1: 78 };
function leer(f, desde = 0, hasta = f.length) {
  const v = new DataView(f.buffer, f.byteOffset), cajas = {};
  let i = desde;
  while (i < hasta) {
    const largo = v.getUint32(i), nombre = String.fromCharCode(...f.subarray(i + 4, i + 8));
    assert.ok(largo >= 8 && i + largo <= hasta, `la caja ${nombre} se sale`);
    cajas[nombre] = { inicio: i, u32: k => v.getUint32(i0(k)), cuerpo: f.subarray(i + 8, i + largo) };
    const base = i + 8, i0 = k => base + k * 4;
    if (nombre in DENTRO) Object.assign(cajas[nombre], leer(f, base + DENTRO[nombre], i + largo));
    i += largo;
  }
  assert.equal(i, hasta);
  return cajas;
}
// Tabla con versión, cantidad de filas y filas de `columnas` números
const filas = (c, columnas, desde = 1) => Array.from({ length: c.u32(desde) }, (_, i) => Array.from({ length: columnas }, (_, k) => c.u32(desde + 1 + i * columnas + k)));
const armar = (cuadros, extra = {}) => pegar(armarMp4({ ancho: 1080, alto: 1920, fps: 30, avcC, cuadros, ...extra }));

test('el índice va antes que los datos y cada cuadro está donde dice', () => {
  const cuadros = Array.from({ length: 70 }, (_, i) => cuadro(i, i % 60 === 0)), f = armar(cuadros), a = leer(f);
  assert.deepEqual(Object.keys(a), ['ftyp', 'moov', 'mdat']);
  const t = a.moov.trak.mdia.minf.stbl, pesos = filas(t.stsz, 1, 2).flat(), trozos = filas(t.stco, 1).flat(), reparto = filas(t.stsc, 3);
  assert.equal(pesos.length, 70);
  assert.deepEqual(reparto, [[1, 30, 1], [3, 10, 1]]);
  assert.deepEqual(filas(t.stss, 1), [[1], [61]]);
  assert.deepEqual(filas(t.stts, 2), [[70, 1000]]);
  assert.equal(t.ctts, undefined);
  let n = 0;
  trozos.forEach((lugar, k) => {
    for (let j = 0; j < (k < 2 ? 30 : 10); j++, n++) {
      assert.deepEqual(f.slice(lugar, lugar + pesos[n]), cuadros[n].datos, `cuadro ${n}`);
      lugar += pesos[n];
    }
  });
  assert.equal(n, 70);
});
test('anota tamaño, duración, descripción y color', () => {
  const { moov } = leer(armar(Array.from({ length: 45 }, (_, i) => cuadro(i, !i)))), { avc1 } = moov.trak.mdia.minf.stbl.stsd;
  assert.equal(moov.mvhd.u32(4) / moov.mvhd.u32(3), 1.5);
  assert.deepEqual([moov.trak.tkhd.u32(19) >>> 16, moov.trak.tkhd.u32(20) >>> 16], [1080, 1920]);
  assert.equal(avc1.u32(6), 1080 << 16 | 1920);
  assert.deepEqual(avc1.avcC.cuerpo, avcC);
  assert.deepEqual([...avc1.colr.cuerpo], [110, 99, 108, 120, 0, 1, 0, 1, 0, 1, 0]);
  const otro = leer(armar([cuadro(0, true)], { color: { primaries: 'smpte170m', matrix: 'smpte170m', fullRange: true } }));
  assert.deepEqual([...otro.moov.trak.mdia.minf.stbl.stsd.avc1.colr.cuerpo.slice(4)], [0, 6, 0, 1, 0, 6, 128]);
});
test('con cuadros reordenados, cada uno se muestra a su hora', () => {
  const orden = [0, 3, 1, 2, 6, 4, 5], { moov } = leer(armar(orden.map(n => cuadro(n, !n)))), t = moov.trak.mdia.minf.stbl;
  const dura = filas(t.stts, 2).flatMap(([n, d]) => Array(n).fill(d)), corre = filas(t.ctts, 2).flatMap(([n, d]) => Array(n).fill(d));
  const [[total, atraso]] = filas(moov.trak.edts.elst, 3);
  let reloj = 0;
  orden.forEach((n, i) => { assert.equal(reloj + corre[i] - atraso, n * 1000); reloj += dura[i]; });
  assert.equal(total, 7000);
  assert.ok(corre.every(c => c >= 0));
});
test('un cuadro que se demoró más queda con su tiempo', () => {
  const t = leer(armar([0, 1, 4, 5].map(n => cuadro(n, !n)))).moov.trak.mdia.minf.stbl;
  assert.deepEqual(filas(t.stts, 2), [[1, 1000], [1, 3000], [2, 1000]]);
});
test('sin cuadros, o si no parte con uno completo, avisa', () => {
  assert.throws(() => armar([]));
  assert.throws(() => armar([cuadro(0)]));
  assert.throws(() => armarMp4({ ancho: 2, alto: 2, fps: 30, avcC: null, cuadros: [cuadro(0, true)] }));
});
