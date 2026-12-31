/* Los reels: cada uno es una lista de tomas en orden, y cada toma es un guion (METRAJE.md) con su nombre y su foto. Se guardan solos en este
   navegador. Aquí no se toca la pantalla: lo usan index.js y las pruebas. */
const CLAVE = 'grindlab_rodaje_v1', HISTORIA = 80;
const nuevoId = () => `t${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;
const copia = v => JSON.parse(JSON.stringify(v));
const esObjeto = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export const DE_FABRICA = { deporte: 'patin', parque: 'neon', lugar: 'plaza', riders: [{ personaje: 'Leaks', calzado: 'zapatillas', hace: [{ desde: 0, hace: 'saludo' }, { desde: 3, hace: 'hablar' }] }], camara: { plano: 'medio', movimiento: 'acerca' }, segundos: 8 };
export const claseDe = g => (g.deporte && g.deporte !== 'patin' ? g.deporte : ['truco', 'combo', 'aereo'].some(k => g[k] !== undefined) ? 'patin' : 'escena');

/* Quién sale: en una escena van en `riders`; en un truco, uno solo en `personaje` */
export const quien = (g, i = 0) => (claseDe(g) === 'escena' ? g.riders[i] && g.riders[i].personaje : i ? undefined : g.personaje);
export function ponerQuien(g, i, personaje) {
  if (claseDe(g) !== 'escena') { if (personaje === undefined) delete g.personaje; else g.personaje = personaje; return; }
  if (g.riders[i]) { if (personaje === undefined) delete g.riders[i].personaje; else g.riders[i].personaje = personaje; }
}

/* --- Lo que hace cada rider, como bloques seguidos: [{ hace, desde, dura }]. En el guion solo va el segundo en que parte cada uno --- */
export function bloques(rider, segundos) {
  const pasos = (Array.isArray(rider.hace) ? rider.hace : [{ desde: 0, hace: rider.hace || 'auto' }]).filter(p => p.desde < segundos);
  if (!pasos.length || pasos[0].desde > 0) pasos.unshift({ desde: 0, hace: 'auto' });
  return pasos.map((p, i) => ({ hace: p.hace, desde: p.desde, dura: (pasos[i + 1] ? pasos[i + 1].desde : segundos) - p.desde }));
}
const MINIMO = 1, medio = v => Math.round(v * 2) / 2;
const aHace = lista => (lista.length === 1 ? lista[0].hace : lista.map(({ hace, desde }) => ({ desde, hace })));
export function cambiarBloque(rider, segundos, i, hace) { const b = bloques(rider, segundos); if (b[i]) b[i].hace = hace; rider.hace = aHace(b); }
export function quitarBloque(rider, segundos, i) {
  const b = bloques(rider, segundos);
  if (b.length < 2) return;
  if (i === 0) b[1].desde = 0; // el que sigue toma su lugar
  b.splice(i, 1);
  rider.hace = aHace(b);
}
// Suma uno al final y alarga la toma. Devuelve cuánto dura ahora
export function sumarBloque(rider, segundos, hace, dura = 3) { rider.hace = aHace([...bloques(rider, segundos), { hace, desde: segundos }]); return Math.min(120, segundos + dura); }
// Corre el borde entre el bloque i y el que sigue
export function moverBorde(rider, segundos, i, hasta) {
  const b = bloques(rider, segundos), sigue = b[i + 1];
  if (!sigue) return;
  sigue.desde = Math.max(b[i].desde + MINIMO, Math.min(sigue.desde + sigue.dura - MINIMO, medio(hasta)));
  rider.hace = aHace(b);
}
// Al acortar la toma se van los bloques que ya no caben
export function durar(g, segundos) {
  g.segundos = Math.max(MINIMO, Math.min(120, medio(segundos)));
  g.riders.forEach(r => { r.hace = aHace(bloques(r, g.segundos)); });
}

/* --- Los reels --- */
const sanarToma = t => (esObjeto(t) && esObjeto(t.guion) ? { id: typeof t.id === 'string' ? t.id : nuevoId(), nombre: typeof t.nombre === 'string' ? t.nombre.slice(0, 60) : '', guion: conRiders(t.guion), foto: typeof t.foto === 'string' && t.foto.startsWith('data:image/') ? t.foto : '' } : null);
const conRiders = g => (claseDe(g) === 'escena' && !(Array.isArray(g.riders) && g.riders.length) ? { ...g, riders: [{}] } : g);
const nuevoReel = (nombre, tomas) => ({ id: nuevoId(), nombre, formato: 'vertical', tomas });
const tomaNueva = (guion, nombre = '') => ({ id: nuevoId(), nombre, guion, foto: '' });

export function abrirReels(almacen) {
  let d = null;
  try { d = JSON.parse(almacen.getItem(CLAVE)); } catch (_) { /* no había, o está roto: se parte de nuevo */ }
  let reels = (esObjeto(d) && Array.isArray(d.reels) ? d.reels : []).filter(r => esObjeto(r) && Array.isArray(r.tomas)).map(r => ({ id: String(r.id || nuevoId()), nombre: String(r.nombre || 'Reel').slice(0, 60), formato: ['vertical', 'cuadrado', 'horizontal'].includes(r.formato) ? r.formato : 'vertical', tomas: r.tomas.map(sanarToma).filter(Boolean) }));
  reels.forEach(r => { if (!r.tomas.length) r.tomas.push(tomaNueva(copia(DE_FABRICA))); });
  if (!reels.length) reels = [nuevoReel('Reel 1', [tomaNueva(copia(DE_FABRICA))])];
  let reel = reels.find(r => r.id === d?.reel) || reels[0], toma = reel.tomas.find(t => t.id === d?.toma) || reel.tomas[0], falla = false;
  const pasado = [], futuro = [];

  const guardar = () => { try { almacen.setItem(CLAVE, JSON.stringify({ reel: reel.id, toma: toma.id, reels })); falla = false; } catch (_) { falla = true; } return !falla; };
  const retrato = () => JSON.stringify({ reels, reel: reel.id, toma: toma.id });
  const recordar = () => { const ahora = retrato(); if (pasado.at(-1) === ahora) return; pasado.push(ahora); if (pasado.length > HISTORIA) pasado.shift(); futuro.length = 0; };
  function volverA(de, a) {
    if (!de.length) return false;
    a.push(retrato());
    const v = JSON.parse(de.pop());
    reels = v.reels;
    reel = reels.find(r => r.id === v.reel) || reels[0];
    toma = reel.tomas.find(t => t.id === v.toma) || reel.tomas[0];
    return guardar();
  }
  const libre = base => { const usados = new Set(reels.map(r => r.nombre)); for (let i = 1; ; i++) if (!usados.has(`${base} ${i}`)) return `${base} ${i}`; };
  return {
    get reels() { return reels; }, get reel() { return reel; }, get toma() { return toma; },
    guardar,
    // Un cambio que se puede deshacer
    cambiar(hacer) { recordar(); hacer(toma.guion, reel, toma); return guardar(); },
    deshacer: () => volverA(pasado, futuro), rehacer: () => volverA(futuro, pasado), get sePuedeDeshacer() { return pasado.length > 0; },
    elegir(id) { toma = reel.tomas.find(t => t.id === id) || toma; guardar(); },
    /* Una toma nueva parte en el mismo parque, con el mismo personaje y las mismas luces: así el reel queda parejo */
    nueva() {
      recordar();
      const g = toma.guion, hace = copia(DE_FABRICA), personaje = quien(g);
      ['parque', 'luces', 'lluvia'].forEach(k => { if (g[k] !== undefined) hace[k] = g[k]; });
      ponerQuien(hace, 0, personaje);
      hace.lugar = claseDe(g) === 'escena' && typeof g.lugar === 'string' ? g.lugar : g.parque && g.parque !== 'neon' ? 'banca' : 'plaza';
      if (hace.lugar === 'banca') hace.riders[0].hace = 'auto';
      toma = tomaNueva(hace);
      reel.tomas.push(toma);
      guardar();
    },
    duplicar(id) { recordar(); const i = reel.tomas.findIndex(t => t.id === id); toma = { ...copia(reel.tomas[i]), id: nuevoId() }; reel.tomas.splice(i + 1, 0, toma); guardar(); },
    borrar(id) {
      if (reel.tomas.length < 2) return false;
      recordar();
      const i = reel.tomas.findIndex(t => t.id === id);
      reel.tomas.splice(i, 1);
      if (toma.id === id) toma = reel.tomas[Math.min(i, reel.tomas.length - 1)];
      return guardar();
    },
    mover(id, a) { const i = reel.tomas.findIndex(t => t.id === id), [t] = reel.tomas.slice(i, i + 1); if (!t || a < 0 || a >= reel.tomas.length || a === i) return; recordar(); reel.tomas.splice(i, 1); reel.tomas.splice(a, 0, t); guardar(); },
    foto(id, foto) { const t = reel.tomas.find(x => x.id === id); if (t) { t.foto = foto; guardar(); } },
    abrirReel(id) { reel = reels.find(r => r.id === id) || reel; toma = reel.tomas[0]; guardar(); },
    nuevoReel() { recordar(); reel = nuevoReel(libre('Reel'), [tomaNueva(copia(DE_FABRICA))]); reels.push(reel); toma = reel.tomas[0]; guardar(); },
    borrarReel() { if (reels.length < 2) return false; recordar(); reels = reels.filter(r => r !== reel); reel = reels[0]; toma = reel.tomas[0]; return guardar(); },
    /* Un guion de archivo: una escena, una lista, o { nombre, comun, escenas }. Entra como un reel nuevo */
    importar(d, archivo = 'Guion') {
      const lista = (Array.isArray(d) ? d : esObjeto(d) ? d.escenas || [d] : []).filter(esObjeto), comun = esObjeto(d) && esObjeto(d.comun) ? d.comun : {};
      if (!lista.length) throw new Error('Ese archivo no parece un guion');
      recordar();
      const formato = [comun.formato, lista[0].formato].find(f => ['vertical', 'cuadrado', 'horizontal'].includes(f)) || 'vertical';
      const tomas = lista.map(({ nombre, ...g }) => { const { formato: _, ...guion } = { ...comun, ...g, ...(comun.camara || g.camara ? { camara: { ...comun.camara, ...g.camara } } : {}) }; return sanarToma({ nombre: typeof nombre === 'string' ? nombre : '', guion: copia(guion) }); });
      reel = { ...nuevoReel(String((esObjeto(d) && d.nombre) || archivo).slice(0, 60), tomas), formato };
      reels.push(reel);
      toma = reel.tomas[0];
      guardar();
      return tomas.length;
    },
    // Lo mismo, de vuelta. completar(personaje): para los que solo existen en este navegador, el personaje completo
    exportar(nombreDe, completar) {
      const lleno = t => { const g = copia(t.guion); [0, 1].forEach(i => { if (claseDe(g) === 'escena' ? g.riders[i] : !i) { const p = completar(quien(g, i), i); if (p !== undefined) ponerQuien(g, i, p); } }); return g; };
      return { nombre: reel.nombre, comun: { formato: reel.formato }, escenas: reel.tomas.map((t, i) => ({ nombre: `${String(i + 1).padStart(2, '0')}-${nombreDe(t)}`, ...lleno(t) })) };
    }
  };
}
