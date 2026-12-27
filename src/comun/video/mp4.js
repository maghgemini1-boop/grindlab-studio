/* Arma un archivo MP4 con una sola pista de video H.264 ya codificada. No conoce el navegador ni el codificador:
   recibe los cuadros en el orden en que salieron y devuelve las partes del archivo, listas para un Blob.
   El índice (moov) va antes que los datos: así el video parte sin haber bajado entero, y las redes lo aceptan sin quejas. */
const letras = t => [...t].map(c => c.charCodeAt(0));
const u16 = n => [n >>> 8 & 255, n & 255];
const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const ceros = n => new Array(n).fill(0);

// Una caja: largo, nombre y contenido. El contenido son listas de bytes (sueltas o de otras cajas)
function caja(nombre, ...partes) {
  const cuerpo = [];
  partes.forEach(p => { for (const b of p) cuerpo.push(b); });
  return [...u32(cuerpo.length + 8), ...letras(nombre), ...cuerpo];
}
const completa = (nombre, banderas, ...partes) => caja(nombre, u32(banderas), ...partes); // versión 0
const tabla = filas => [...u32(filas.length), ...filas.flatMap(f => f.flatMap(u32))];
const MATRIZ = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32); // sin girar ni agrandar

// Junta los iguales seguidos: [3, 3, 5] pasa a [[2, 3], [1, 5]]
function seguidos(valores) {
  const filas = [];
  valores.forEach(v => { const f = filas[filas.length - 1]; if (f && f[1] === v) f[0]++; else filas.push([1, v]); });
  return filas;
}

const POR_SEGUNDO = 30000; // unidades de tiempo del archivo
const POR_TROZO = 30;      // cuadros seguidos entre una posición anotada y otra
const COLOR_709 = { primaries: 'bt709', matrix: 'bt709', fullRange: false };

/* cuadros: [{ datos: Uint8Array, clave, us }] en el orden en que se decodifican; us = en qué microsegundo se muestra.
   avcC: la descripción que entrega el codificador. color: el que declaró (decoderConfig.colorSpace). */
export function armarMp4({ ancho, alto, fps, avcC, cuadros, color }) {
  if (!cuadros.length || !cuadros[0].clave || !avcC || !avcC.length) throw new Error('El video quedó sin datos');
  const paso = Math.round(POR_SEGUNDO / fps), muestra = cuadros.map(c => Math.round(c.us * POR_SEGUNDO / 1e6));
  const cero = Math.min(...muestra), en = muestra.map(t => t - cero);
  /* Si el codificador reordenó cuadros, el orden de decodificar no es el de mostrar: se decodifican al ritmo de siempre,
     todo se corre lo justo para que ninguno se muestre antes de estar listo, y la lista de edición descuenta ese atraso. */
  const turnos = [...en].sort((a, b) => a - b), dura = turnos.map((t, i) => (i + 1 < turnos.length ? turnos[i + 1] - t : paso));
  const atraso = Math.max(...en.map((t, i) => turnos[i] - t)), corrimientos = en.map((t, i) => t - turnos[i] + atraso);
  const total = turnos[turnos.length - 1] + paso;

  const { primaries, matrix, fullRange } = { ...COLOR_709, ...color };
  const nclx = caja('colr', letras('nclx'), u16(primaries === 'smpte170m' ? 6 : 1), u16(1), u16(matrix === 'smpte170m' ? 6 : 1), [fullRange ? 128 : 0]);
  const avc1 = caja('avc1', ceros(6), u16(1), ceros(16), u16(ancho), u16(alto), u32(0x480000), u32(0x480000), u32(0), u16(1), ceros(32), u16(24), u16(65535),
    caja('avcC', avcC), nclx, caja('pasp', u32(1), u32(1)));

  const pesos = cuadros.map(c => c.datos.byteLength), claves = cuadros.flatMap((c, i) => (c.clave ? [[i + 1]] : []));
  const trozos = [];
  for (let i = 0; i < pesos.length; i += POR_TROZO) trozos.push(pesos.slice(i, i + POR_TROZO));
  const reparto = seguidos(trozos.map(t => t.length)); // cada fila: desde qué trozo, cuántos cuadros trae
  let desde = 1;
  const stsc = reparto.map(([cuantos, largo]) => { const f = [desde, largo, 1]; desde += cuantos; return f; });

  const ftyp = caja('ftyp', letras('isom'), u32(512), letras('isomiso2avc1mp41'));
  const moov = inicio => {
    let lugar = inicio;
    const lugares = trozos.map(t => { const aqui = lugar; lugar += t.reduce((s, n) => s + n, 0); return [aqui]; });
    const stbl = caja('stbl',
      completa('stsd', 0, u32(1), avc1),
      completa('stts', 0, tabla(seguidos(dura))),
      ...(atraso ? [completa('ctts', 0, tabla(seguidos(corrimientos)))] : []),
      completa('stss', 0, tabla(claves)),
      completa('stsc', 0, tabla(stsc)),
      completa('stsz', 0, u32(0), tabla(pesos.map(n => [n]))),
      completa('stco', 0, tabla(lugares)));
    const minf = caja('minf', completa('vmhd', 1, ceros(8)), caja('dinf', completa('dref', 0, u32(1), completa('url ', 1))), stbl);
    const mdia = caja('mdia',
      completa('mdhd', 0, ceros(8), u32(POR_SEGUNDO), u32(total), u16(0x55c4), u16(0)), // sin idioma
      completa('hdlr', 0, u32(0), letras('vide'), ceros(12), letras('GrindLab'), [0]), minf);
    const trak = caja('trak',
      completa('tkhd', 3, ceros(8), u32(1), u32(0), u32(total), ceros(16), MATRIZ, u16(ancho), u16(0), u16(alto), u16(0)),
      caja('edts', completa('elst', 0, tabla([[total, atraso, 0x10000]]))), mdia);
    return caja('moov', completa('mvhd', 0, ceros(8), u32(POR_SEGUNDO), u32(total), u32(0x10000), u16(0x100), ceros(10), MATRIZ, ceros(24), u32(2)), trak);
  };
  // El índice mide lo mismo con cualquier posición: se arma una vez para saber dónde parten los datos
  const antes = ftyp.length + moov(0).length + 8, peso = pesos.reduce((s, n) => s + n, 0);
  if (antes + peso > 0xffffffff) throw new Error('El video quedó demasiado grande'); // más de 4 GB pediría otra tabla (co64)
  return [new Uint8Array([...ftyp, ...moov(antes), ...u32(peso + 8), ...letras('mdat')]), ...cuadros.map(c => c.datos)];
}
