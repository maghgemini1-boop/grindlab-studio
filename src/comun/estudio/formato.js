/* Un truco hecho en Estudio, igual para todos los deportes. Es lo que se guarda en el navegador y lo que viaja en el archivo:
     { id, deporte, nombre, autor, nivel, tipo, nota, creado, cambiado,
       ficha: { 'clave': número o palabra },                qué truco es. Las claves las define cada deporte
       toques: { momento: { 'clave': número } } }           lo que se corrige a mano en un momento, sumado a lo que hace solo
   Aquí no hay pantalla. Todo lo que llega de un archivo pasa por sanear(): lo escribió otra persona, en otro equipo. */
export const ESQUEMA = 'grindlab-trucos/1';
const TOPE = { nombre: 40, autor: 40, nota: 400 }, A_LO_MAS = 500;

const texto = (v, tope) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, tope) : '');
const esObjeto = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const fecha = v => (Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
export const nuevoId = (azar = Math.random) => `r${Date.now().toString(36)}${Math.floor(azar() * 1e9).toString(36)}`;
const ID = /^r[a-z0-9]{6,24}$/;

const redondo = (v, paso) => { const n = Math.round(v / paso) * paso; return Number(n.toFixed(4)); };
// El valor de un campo, dentro de lo que ese campo permite. Si no sirve, el de fábrica
export function valorDe(campo, v) {
  if (campo.tipo === 'opciones') return campo.opciones.some(([o]) => o === v) ? v : campo.base;
  if (campo.tipo === 'varias') { const van = Array.isArray(v) ? campo.opciones.map(([o]) => o).filter(o => v.includes(o)) : []; return van.length ? van : [...campo.base]; }
  return Number.isFinite(v) ? redondo(Math.min(campo.max, Math.max(campo.min, v)), campo.paso) : campo.base;
}
/* esquema: { deporte, tipos, niveles, campos: todos los de la ficha, controles: todos los de los toques, momentos(ficha) } */
export function sanear(crudo, esquema) {
  if (!esObjeto(crudo) || crudo.deporte !== esquema.deporte || !esObjeto(crudo.ficha)) return null;
  const ficha = {}, toques = {};
  for (const c of esquema.campos) ficha[c.clave] = valorDe(c, crudo.ficha[c.clave]);
  const suyos = esObjeto(crudo.toques) ? crudo.toques : {};
  for (const { id } of esquema.momentos(ficha)) {
    if (!Object.hasOwn(suyos, id) || !esObjeto(suyos[id])) continue;
    const van = {};
    for (const c of esquema.controles) { const v = Object.hasOwn(suyos[id], c.clave) ? valorDe(c, suyos[id][c.clave]) : 0; if (v) van[c.clave] = v; }
    if (Object.keys(van).length) toques[id] = van;
  }
  const uno = (lista, v) => (lista.some(([id]) => id === v) ? v : lista[0][0]);
  return {
    id: ID.test(crudo.id) ? crudo.id : nuevoId(), deporte: esquema.deporte, nombre: texto(crudo.nombre, TOPE.nombre) || 'Sin nombre', autor: texto(crudo.autor, TOPE.autor),
    nivel: uno(esquema.niveles, crudo.nivel), tipo: uno(esquema.tipos, crudo.tipo), nota: texto(crudo.nota, TOPE.nota),
    creado: fecha(crudo.creado), cambiado: fecha(crudo.cambiado), ficha, toques
  };
}
// Lo que hace distinto a un truco de otro, sin las fechas ni el número que se le agrega al nombre repetido
export const huella = ({ nombre, autor, nivel, tipo, nota, ficha, toques }) => JSON.stringify([nombre.replace(/ \d+$/, ''), autor, nivel, tipo, nota, ficha, toques]);

export const empaquetar = (deporte, trucos) => `${JSON.stringify({ esquema: ESQUEMA, deporte, trucos }, null, 1)}\n`;
/* Lee un archivo. Devuelve { trucos, error }: error es una frase para la persona, y con ella no entra nada. */
export function desempaquetar(contenido, esquema, nombres = {}) {
  let d;
  try { d = JSON.parse(contenido); } catch (_) { return { trucos: [], error: 'Ese archivo no es de GrindLab, o llegó cortado.' }; }
  if (!esObjeto(d) || d.esquema !== ESQUEMA || !Array.isArray(d.trucos)) return { trucos: [], error: String(d && d.schema).startsWith('grindlab-base') ? 'Ese archivo es del Estudio de patín. Ábrelo ahí.' : 'Ese archivo no es de un truco de GrindLab.' };
  if (d.deporte !== esquema.deporte) return { trucos: [], error: `Ese truco es de ${nombres[d.deporte] || 'otro deporte'}. Ábrelo en su Estudio.` };
  const trucos = d.trucos.slice(0, A_LO_MAS).map(t => sanear(t, esquema)).filter(Boolean);
  return { trucos, error: trucos.length ? '' : 'Ese archivo viene sin trucos.' };
}
// Nombre del archivo: solo letras, números, espacios y guiones, para que ningún equipo lo cambie
export const nombreArchivo = (...partes) => `${partes.map(p => p.replace(/[^\p{L}\p{N} _-]/gu, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' - ')}.json`;

/* Los toques, listos para el motor: { clave: [[p, valor], ...] }. Cada momento manda solo cerca de él: en los demás vale lo suyo, o 0.
   Un momento con `desde` y `hasta` dura todo ese tramo. entra y sale: antes y después no se corrige nada. */
export function curvasDe(toques, momentos, [entra, sale]) {
  const claves = new Set(Object.values(toques).flatMap(Object.keys)), curvas = {};
  for (const clave of claves) {
    const filas = [[0, 0], [entra, 0]];
    for (const { id, p, desde = p, hasta = p } of momentos) {
      const v = toques[id]?.[clave] || 0;
      filas.push([desde, v]);
      if (hasta > desde) filas.push([hasta, v]);
    }
    curvas[clave] = [...filas, [sale, 0], [1, 0]];
  }
  return Object.keys(curvas).length ? curvas : null;
}
