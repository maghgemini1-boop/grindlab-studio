/* Rodaje: arma un reel, toma por toma, con todos los deportes. Las tomas (reel.js) son guiones, los mismos que usa `npm run metraje`: por eso lo que
   se arma aquí lo puede grabar otro programa, y al revés. La escena corre en su propia ventana (cliente.js). */
import { crear } from '../comun/util/crear.js';
import { crearCliente } from './cliente.js';
import { boton, CLASES, crearHoja } from './hoja.js';
import { abrirReels, bloques, cambiarBloque, claseDe, DE_FABRICA, durar, moverBorde, ponerQuien, quien, quitarBloque, sumarBloque } from './reel.js';

/* global __DEPORTES__ */ // lo pone construir.mjs: los que están encendidos
const DEPORTES = ['escena', ...__DEPORTES__];
const $ = id => document.getElementById(id), copia = v => JSON.parse(JSON.stringify(v)), coma = v => String(Math.round(v * 10) / 10).replace('.', ',');
const FORMAS = { vertical: ['Vertical', 9 / 16], cuadrado: ['Cuadrado', 1], horizontal: ['Horizontal', 16 / 9] };
const apodo = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'toma';
let almacen = null;
try { almacen = window.localStorage; } catch (_) { almacen = { getItem: () => null, setItem() {} }; }
const reels = abrirReels(almacen);
const ver = { pestana: 'que', rider: 0, bloque: 0, tipo: 'todos', nivel: 'todos', spot: '', modo: '' };
const dichos = new Map(); // toma -> { segundos }, lo que contó el motor
const antes = new Map();  // toma y clase -> el guion que tenía, para volver a él al pasar de un deporte a otro
let andando = true, editando = false, grabando = null, avance = 0, plazo = 0, plazoFoto = 0;

/* --- Avisos --- */
let reloj = 0;
function avisar(texto, mal = false) {
  clearTimeout(reloj);
  $('aviso').textContent = texto;
  $('aviso').className = mal ? 'visible mal' : 'visible';
  reloj = setTimeout(() => { $('aviso').className = ''; }, mal ? 9000 : 4500);
}
const limpio = e => String(e && e.message || e).replace(/^Guion: /, '').replace(/^\p{Ll}/u, l => l.toUpperCase());

/* --- La escena --- */
const cliente = crearCliente($('cuadro'), {
  alAbrir(motor) { hoja.pintar({ lista: motor.lista(), caras: motor.caras(), toma: reels.toma }); },
  // La cámara se movió con el mouse: queda en la toma
  alMover(camara) {
    if (!camara || editando || grabando) return;
    reels.cambiar(g => { const { corre: _, ...resto } = g.camara || {}; g.camara = { ...resto, ...camara }; });
    correr();
    pintarTodo();
    fotografiar();
  }
});
const conFormato = (t = reels.toma) => ({ ...copia(t.guion), formato: reels.reel.formato });
async function mostrar() {
  const t = reels.toma;
  document.body.classList.add('esperando');
  try {
    const r = await cliente.mostrar(conFormato(t));
    if (!r) return;
    dichos.set(t.id, r);
    const suTruco = t.guion.truco !== undefined && cliente.motor.lista().trucos.find(x => x.clave === t.guion.truco);
    if (suTruco && suTruco.nombre !== t.guion.truco) { t.guion.truco = suTruco.nombre; reels.guardar(); } // con su nombre se lee mejor en el guion
    ver.spot = r.spot || '';
    hoja.pintar({ lista: cliente.motor.lista(), caras: cliente.motor.caras(), toma: reels.toma });
    pintarTiempo();
    pintarTomas();
    correr();
    fotografiar();
  } catch (e) { avisar(limpio(e), true); }
  document.body.classList.remove('esperando');
}
const pronto = () => { clearTimeout(plazo); plazo = setTimeout(mostrar, 90); };
function correr() {
  if (!cliente.motor || editando || grabando) return;
  cliente.motor.ver(andando, u => { avance = u; const a = $('aguja'); if (a) a.style.setProperty('--u', u); });
}
function fotografiar() {
  clearTimeout(plazoFoto);
  const { id } = reels.toma;
  plazoFoto = setTimeout(() => {
    if (!cliente.motor || editando || grabando || reels.toma.id !== id || document.hidden) return;
    const forma = FORMAS[reels.reel.formato][1], alto = forma > 1 ? 96 : 150;
    try { reels.foto(id, cliente.motor.foto(Math.round(alto * forma), alto)); pintarTomas(); } catch (_) { /* sin foto, la toma sirve igual */ }
  }, 1500);
}
// La ventana de la escena, del tamaño más grande que quepa con la forma del video
function acomodar() {
  const caja = $('escenario').getBoundingClientRect(), forma = FORMAS[reels.reel.formato][1], aire = 24, ancho = caja.width - aire * 2, alto = caja.height - aire * 2 - 26;
  const w = Math.min(ancho, alto * forma);
  Object.assign($('cuadro').style, editando ? { width: '', height: '' } : { width: `${Math.round(w)}px`, height: `${Math.round(w / forma)}px` });
}

/* --- Cambios --- */
// Un cambio en el guion de la toma. callado: solo se guarda, porque ya se ve
function cambiar(hacer) {
  if (grabando) return;
  if (!reels.cambiar(hacer)) avisar('No se pudo guardar: este navegador no tiene espacio. Baja el guion para no perderlo', true);
  pintarTodo();
  pronto();
}
const hoja = crearHoja({
  caja: $('hoja'), pestanas: $('pestanas'), ver,
  api: {
    cambiar, pintar: () => hoja.pintar(), deportes: () => DEPORTES,
    accion(rider, bloque, hace) { cambiar(g => cambiarBloque(g.riders[rider], g.segundos || 8, bloque, hace)); },
    editar: editarPersonaje,
    // De escena a truco, o a otro deporte: cada uno recuerda lo que tenía, y el personaje y el parque siguen
    clase(cual) {
      const t = reels.toma, g = t.guion, de = claseDe(g);
      if (cual === de) return;
      antes.set(`${t.id}:${de}`, copia(g));
      const vuelve = antes.get(`${t.id}:${cual}`), personaje = quien(g);
      const nuevo = vuelve ? copia(vuelve) : cual === 'escena' ? copia(DE_FABRICA) : { deporte: cual, truco: { patin: 'makio:normal', skate: 'kickflip', quads: 'muestraAtravesado', slide: 'muestraParalelo' }[cual] };
      ['parque', 'luces', 'lluvia'].forEach(k => { if (g[k] !== undefined) nuevo[k] = g[k]; else delete nuevo[k]; });
      ponerQuien(nuevo, 0, personaje);
      if (cual === 'escena' && !vuelve && nuevo.parque && nuevo.parque !== 'neon') { nuevo.lugar = 'banca'; nuevo.riders[0].hace = 'auto'; }
      Object.assign(ver, { modo: '', tipo: 'todos', nivel: 'todos', bloque: 0, rider: 0 });
      cambiar((_, __, toma) => { toma.guion = nuevo; });
    }
  }
});
function editarPersonaje() {
  if (!cliente.motor || grabando) return;
  editando = true;
  document.body.classList.add('editando');
  acomodar();
  cliente.motor.ver(false);
  cliente.motor.editarPersonaje(terminarDeEditar);
}
function terminarDeEditar() {
  if (!editando) return;
  editando = false;
  cliente.motor.dejarPersonaje();
  document.body.classList.remove('editando');
  acomodar();
  mostrar();
}

/* --- Nombres --- */
function nombreDe(t) {
  if (t.nombre) return t.nombre;
  const g = t.guion;
  if (g.truco !== undefined) { const l = cliente.motor && cliente.motor.deporte === (g.deporte || 'patin') ? cliente.motor.lista().trucos.find(x => x.clave === g.truco || x.nombre === g.truco) : null; return l ? l.nombre : String(g.truco).split(':')[0]; }
  if (g.combo !== undefined) return Array.isArray(g.combo) ? g.combo.join(' + ') : g.combo;
  if (g.aereo !== undefined) return g.aereo;
  const primero = bloques(g.riders[0], g.segundos || 8)[0].hace;
  return g.camina ? 'Camina' : g.juntos ? 'Juntos' : primero === 'auto' ? 'Escena' : hoja.nombreDeAccion(g, primero);
}

/* --- La lista de tomas --- */
let arrastrada = null;
function pintarTomas() {
  const { tomas, formato } = reels.reel;
  $('lista-tomas').dataset.formato = formato;
  $('lista-tomas').replaceChildren(...tomas.map((t, i) => {
    const elegida = t === reels.toma, clase = CLASES.find(([id]) => id === claseDe(t.guion))[1], dice = dichos.get(t.id), dura = t.guion.segundos || (claseDe(t.guion) === 'escena' ? 8 : dice && dice.segundos);
    const foto = crear('span', { className: 'foto' });
    if (t.foto) foto.style.backgroundImage = `url("${t.foto}")`;
    const li = crear('li', { className: elegida ? 'elegida' : '', draggable: true }, boton(foto, () => { if (elegida) return; reels.elegir(t.id); Object.assign(ver, { rider: 0, bloque: 0, modo: '' }); pintarTodo(); mostrar(); }, { clase: 'toma', puesto: elegida },
      crear('span', { className: 'dice' }, crear('b', { textContent: `${i + 1}. ${nombreDe(t)}` }), crear('small', { textContent: `${clase}${dura ? ` · ${coma(dura)} s` : ''}` }))));
    if (elegida) li.append(crear('div', { className: 'de-la-toma' },
      boton('Nombre', () => ponerNombre(t), { clase: 'enlace' }), boton('Duplicar', () => { reels.duplicar(t.id); pintarTodo(); mostrar(); }, { clase: 'enlace' }),
      boton('Borrar', () => { if (reels.borrar(t.id)) { pintarTodo(); mostrar(); avisar('Toma borrada. Con Deshacer vuelve'); } }, { clase: 'enlace', apagado: tomas.length < 2 })));
    li.addEventListener('dragstart', e => { arrastrada = t.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.id); });
    li.addEventListener('dragover', e => { if (arrastrada) { e.preventDefault(); li.classList.add('aqui'); } });
    li.addEventListener('dragleave', () => li.classList.remove('aqui'));
    li.addEventListener('drop', e => { e.preventDefault(); if (arrastrada) reels.mover(arrastrada, i); arrastrada = null; pintarTomas(); pintarArriba(); });
    li.addEventListener('dragend', () => { arrastrada = null; document.querySelectorAll('.aqui').forEach(x => x.classList.remove('aqui')); });
    return li;
  }));
}
function ponerNombre(t) {
  const li = document.querySelector('#lista-tomas .elegida .dice b'), campo = crear('input', { type: 'text', maxLength: 60, value: t.nombre, placeholder: nombreDe({ ...t, nombre: '' }), aria: { label: 'Nombre de la toma' } });
  li.replaceWith(campo);
  campo.focus();
  campo.select();
  let listo = false;
  const fin = guardar => { if (listo) return; listo = true; if (guardar && campo.value.trim() !== t.nombre) reels.cambiar((g, r, toma) => { toma.nombre = campo.value.trim(); }); pintarTodo(); };
  campo.addEventListener('blur', () => fin(true));
  campo.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); });
  campo.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); });
  campo.addEventListener('keyup', e => { if (e.code === 'Space') e.preventDefault(); }); // va dentro de un botón, y el espacio lo apretaría
}

/* --- Arriba: el reel, la forma del video y grabar --- */
function pintarArriba() {
  const { reel } = reels, elige = crear('select', { aria: { label: 'Reel' } }, ...reels.reels.map(r => new Option(r.nombre, r.id, false, r === reel)), new Option('Nuevo reel…', '+'));
  elige.addEventListener('change', () => { if (elige.value === '+') reels.nuevoReel(); else reels.abrirReel(elige.value); Object.assign(ver, { rider: 0, bloque: 0 }); acomodar(); pintarTodo(); mostrar(); });
  $('el-reel').replaceChildren(elige, boton('Cambiar nombre', () => {
    const campo = crear('input', { type: 'text', maxLength: 60, value: reel.nombre, aria: { label: 'Nombre del reel' } });
    elige.replaceWith(campo); campo.focus(); campo.select();
    let listo = false;
    const fin = si => { if (listo) return; listo = true; if (si && campo.value.trim()) reels.cambiar((g, r) => { r.nombre = campo.value.trim(); }); pintarArriba(); };
    campo.addEventListener('blur', () => fin(true));
    campo.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); });
  }, { clase: 'enlace' }), boton('Borrar reel', () => { if (reels.borrarReel()) { pintarTodo(); mostrar(); avisar('Reel borrado. Con Deshacer vuelve'); } }, { clase: 'enlace', apagado: reels.reels.length < 2 }));
  $('formatos').replaceChildren(...Object.entries(FORMAS).map(([id, [nombre]]) => boton(nombre, () => { reels.cambiar((g, r) => { r.formato = id; }); acomodar(); pintarTodo(); pronto(); }, { puesto: reel.formato === id })));
  $('acciones-reel').replaceChildren(
    boton('Deshacer', () => volver(reels.deshacer), { clase: 'enlace', apagado: !reels.sePuedeDeshacer, ayuda: 'Ctrl + Z' }),
    boton('Abrir guion', () => $('archivo').click(), { clase: 'enlace', ayuda: 'Un archivo .json, como los que escribe Antigravity' }), boton('Guardar guion', guardarGuion, { clase: 'enlace', ayuda: 'Un archivo .json con todo el reel, para Antigravity' }),
    boton('Grabar todo el reel', () => grabar(reel.tomas), { clase: 'boton grabar' }));
}
function volver(como) { if (!grabando && !editando && como()) { acomodar(); pintarTodo(); mostrar(); } }

/* --- Abajo: la toma en el tiempo --- */
function pintarTiempo() {
  const t = reels.toma, g = t.guion, clase = claseDe(g), dice = dichos.get(t.id), partes = [
    boton(andando ? 'Pausar' : 'Ver la toma', () => { andando = !andando; correr(); pintarTiempo(); }, { clase: 'boton', ayuda: 'Espacio' })
  ];
  const pista = crear('div', { id: 'pistas' }, crear('i', { id: 'aguja' }));
  if (clase === 'escena') {
    const dura = g.segundos || 8;
    g.riders.forEach((r, k) => {
      const b = bloques(r, dura), fila = crear('div', { className: 'pista' });
      b.forEach((x, i) => {
        const pieza = boton(hoja.nombreDeAccion(g, x.hace), () => { Object.assign(ver, { rider: k, bloque: i, pestana: 'que' }); pintarTiempo(); hoja.pintar(); }, { clase: 'bloque', puesto: !g.juntos && ver.rider === k && ver.bloque === i, apagado: Boolean(g.juntos), ayuda: 'Tócalo para cambiar lo que hace' });
        pieza.style.flexGrow = x.dura;
        fila.append(pieza);
        if (i < b.length - 1) fila.append(borde(k, i, dura, fila));
      });
      pista.append(crear('span', { className: 'nombre', textContent: hoja.caraDe(r.personaje).nombre }), fila);
      if (!g.juntos) pista.append(crear('span', { className: 'de-la-pista' }, boton('+', () => { ver.rider = k; ver.bloque = b.length; cambiar(x => { x.segundos = sumarBloque(x.riders[k], dura, 'auto'); }); }, { clase: 'chico', ayuda: 'Sumar otra acción al final' }),
        boton('×', () => { const i = ver.rider === k ? Math.min(ver.bloque, b.length - 1) : b.length - 1; ver.bloque = 0; cambiar(x => quitarBloque(x.riders[k], dura, i)); }, { clase: 'chico', apagado: b.length < 2, ayuda: 'Quitar la acción elegida' })));
      else pista.append(crear('span'));
    });
    const segundos = crear('input', { type: 'number', min: 1, max: 120, step: 0.5, value: dura, aria: { label: 'Segundos que dura la toma' } });
    segundos.addEventListener('change', () => { if (Number(segundos.value) > 0) cambiar(x => { x.segundos = dura; durar(x, Number(segundos.value)); }); });
    partes.push(pista, crear('label', { className: 'dura' }, segundos, 'segundos'));
  } else {
    pista.append(crear('span', { className: 'nombre', textContent: 'Truco' }), crear('div', { className: 'pista' }, crear('span', { className: 'bloque solo', textContent: nombreDe(t) })), crear('span'));
    const enciende = (nombre, clave, ayuda) => boton(nombre, () => cambiar(x => { if (x[clave]) delete x[clave]; else x[clave] = true; }), { puesto: Boolean(g[clave]), ayuda });
    const lista = cliente.motor && cliente.motor.deporte === (g.deporte || 'patin') ? cliente.motor.lista() : null;
    partes.push(pista, crear('div', { className: 'opciones' }, ...(g.aereo === undefined ? [enciende('Cámara lenta', 'lenta', 'Se nota en el video, no en la vista')] : []), ...(lista && lista.seCae && g.aereo === undefined ? [enciende('Se cae', 'cae', 'Termina en el suelo')] : [])), crear('span', { className: 'dura', textContent: dice ? `${coma(dice.segundos)} segundos` : '' }));
  }
  partes.push(boton('Grabar esta toma', () => grabar([t]), { clase: 'boton grabar' }));
  $('tiempo').replaceChildren(...partes);
  const a = $('aguja');
  if (a) a.style.setProperty('--u', avance);
}
// El borde entre dos acciones se arrastra; con el teclado, las flechas
function borde(rider, i, dura, fila) {
  const b = crear('span', { className: 'borde', tabIndex: 0, title: 'Arrastra para alargar o acortar', aria: { role: 'separator', label: 'Mover el cambio de acción', orientation: 'vertical' } });
  const guion = () => reels.toma.guion.riders[rider], donde = () => bloques(guion(), dura)[i + 1].desde;
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    const caja = fila.getBoundingClientRect(), piezas = [...fila.querySelectorAll('.bloque')], prueba = copia(guion());
    let hasta = donde();
    const mueve = m => { hasta = (m.clientX - caja.left) / caja.width * dura; const r = copia(prueba); moverBorde(r, dura, i, hasta); bloques(r, dura).forEach((x, k) => { piezas[k].style.flexGrow = x.dura; }); };
    b.addEventListener('pointermove', mueve);
    b.addEventListener('pointerup', () => { b.removeEventListener('pointermove', mueve); if (hasta !== donde()) cambiar(x => moverBorde(x.riders[rider], dura, i, hasta)); }, { once: true });
  });
  b.addEventListener('keydown', e => { const paso = { ArrowLeft: -0.5, ArrowRight: 0.5 }[e.key]; if (paso) { e.preventDefault(); cambiar(x => moverBorde(x.riders[rider], dura, i, donde() + paso)); } });
  return b;
}

/* --- Grabar --- */
function bajar(nombre, blob) {
  const a = crear('a', { href: URL.createObjectURL(blob), download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function grabar(tomas) {
  if (grabando || editando) return;
  const van = tomas.map(t => ({ t, nombre: `${String(reels.reel.tomas.indexOf(t) + 1).padStart(2, '0')}-${apodo(nombreDe(t))}`, guion: conFormato(t) })), malas = [];
  grabando = new AbortController();
  document.body.classList.add('grabando');
  $('grabando').hidden = false;
  let hechas = 0;
  for (const { nombre, guion } of van) {
    if (grabando.signal.aborted) break;
    const barra = $('grabando-barra').firstElementChild, decir = u => { barra.style.transform = `scaleX(${(hechas + u) / van.length})`; };
    $('grabando-texto').textContent = van.length > 1 ? `Grabando ${hechas + malas.length + 1} de ${van.length}: ${nombre}` : `Grabando ${nombre}`;
    decir(0);
    try {
      const motor = await cliente.para(guion), video = await motor.grabar(guion, { alAvanzar: decir, senal: grabando.signal });
      if (grabando.signal.aborted) break;
      bajar(`${nombre}.${video.type.includes('webm') ? 'webm' : 'mp4'}`, video);
      hechas++;
      await new Promise(listo => setTimeout(listo, 350)); // el navegador se salta las descargas que llegan juntas
    } catch (e) { if (grabando.signal.aborted) break; malas.push(`${nombre}: ${limpio(e)}`); }
  }
  const cortada = grabando.signal.aborted;
  grabando = null;
  document.body.classList.remove('grabando');
  $('grabando').hidden = true;
  avisar(malas.length ? `No resultó ${malas.join('. ')}` : cortada ? 'Grabación cancelada' : hechas === 1 ? 'Listo: el video quedó en tus descargas' : `Listo: ${hechas} videos en tus descargas, numerados en orden`, malas.length > 0);
  mostrar();
}

/* --- Guiones --- */
async function guardarGuion() {
  try {
    const m = await cliente.para(reels.toma.guion);
    // Los del elenco van por su nombre; el tuyo y los que guardaste, completos: en otro computador no existen
    const d = reels.exportar(t => apodo(nombreDe(t)), (p, i) => (typeof p === 'object' ? undefined : p !== undefined && m.caras().todos.find(c => c.nombre === p)?.delElenco ? undefined : m.avatarDe(p) || undefined));
    bajar(`${apodo(reels.reel.nombre)}.json`, new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
    avisar('Guion guardado en tus descargas. Antigravity lo graba con: npm run metraje -- archivo.json');
  } catch (e) { avisar(limpio(e), true); }
}
$('archivo').addEventListener('change', async e => {
  const [archivo] = e.target.files;
  e.target.value = '';
  if (!archivo) return;
  try {
    const n = reels.importar(JSON.parse(await archivo.text()), archivo.name.replace(/\.json$/i, ''));
    acomodar(); pintarTodo(); mostrar();
    avisar(n === 1 ? 'Guion abierto, con una toma' : `Guion abierto, con ${n} tomas`);
  } catch (error) { avisar(error instanceof SyntaxError ? 'Ese archivo no se puede leer: no es un guion .json' : limpio(error), true); }
});

/* --- Todo --- */
function pintarTodo() { pintarArriba(); pintarTomas(); hoja.pintar({ toma: reels.toma }); pintarTiempo(); }
$('nueva-toma').addEventListener('click', () => { reels.nueva(); Object.assign(ver, { rider: 0, bloque: 0, pestana: 'que' }); pintarTodo(); mostrar(); $('lista-tomas').lastElementChild.scrollIntoView({ block: 'nearest' }); });
$('cancelar').addEventListener('click', () => { if (grabando) { grabando.abort(new Error('cancelar')); $('grabando-texto').textContent = 'Cancelando…'; } });
window.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input, select, textarea')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); volver(e.shiftKey ? reels.rehacer : reels.deshacer); }
  if (e.code === 'Space' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); andando = !andando; correr(); pintarTiempo(); }
});
new ResizeObserver(acomodar).observe($('escenario'));
$('listo-personaje').addEventListener('click', terminarDeEditar);
acomodar();
pintarTodo();
// Abierta como archivo, el navegador no deja que la página maneje la escena que lleva adentro
if (window.location.protocol === 'file:') $('cuadro').append(crear('p', { className: 'nota', textContent: 'Rodaje no funciona abriendo el archivo con doble clic. Ábrelo desde su dirección web (termina en /rodaje).' }));
else mostrar();
