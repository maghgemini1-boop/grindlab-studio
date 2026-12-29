/* El Estudio, igual para todos los deportes: mis trucos, crear, y el editor con sus momentos. Lo propio de cada deporte llega en `taller`:
     { nombre, esquema (ver formato.js), nombres: { patin: 'patín', ... },
       grupos: [{ id, titulo, si(ficha), campos }], zonas: [{ id, titulo, campos }] (titulo y nombre pueden ser funciones),
       clases: [[id, nombre]], bases(clase): [{ nombre, detalle, crear() -> { ficha, tipo, nivel, toques } }],
       alElegir(clave, valor, ficha): lo demás que cambia con eso, o nada,
       mostrar(truco, desdeElComienzo), refrescar(truco), soltar(id): poner el truco en pantalla, volver a dibujarlo y sacarlo,
       vistas(): [{ nombre, opciones, valor, poner }]: desde dónde y cómo se mira,
       reloj: { leer(), ir(p), enMarcha(), marcha(si), velocidad(v), alternar() } }
   El editor no sabe qué es un flip ni una rueda: dibuja campos. */
import { triggerDownload } from '../base/descargar.js';
import { showToast } from '../interfaz/avisos.js';
import { icono, mostrarEnTira } from '../interfaz/iconos.js';
import { crearBiblioteca, guardarAutor, leerAutor } from './biblioteca.js';
import { boton, control, crear, grupo, segmentos, texto } from './controles.js';
import { empaquetar, nombreArchivo } from './formato.js';
import { anotarPaso, moverPaso, olvidar, puede } from './historial.js';

const dicho = v => (typeof v === 'function' ? v() : v), conNombre = c => (typeof c.nombre === 'function' ? { ...c, nombre: c.nombre() } : c); // un nombre puede depender del lado que se ve
const LENTO = 0.25, CERCA = 0.045; // al repetir un momento: a qué velocidad, y cuánto antes y después
const MUY_GRANDE = 4e6;
export function crearEstudio(taller, caja) {
  const { esquema, reloj } = taller, mis = crearBiblioteca(esquema, taller.nombres), abiertos = new Set(['que', taller.zonas[0].id]);
  let vista = 'casa', id = null, momento = null, clase = taller.clases[0][0], repite = false, borrado = null;
  let alDia = [], forma = '', gesto = false; // alDia: cómo se ponen al día los controles que hay a la vista
  mis.leer();
  const este = () => mis.uno(id), momentos = () => esquema.momentos(este().ficha);
  const hoja = () => caja.closest('#side-panel-scroll');

  /* --- Cambiar el truco --- */
  const foto = ({ nombre, autor, nivel, tipo, nota, ficha, toques }) => JSON.stringify({ nombre, autor, nivel, tipo, nota, ficha, toques });
  function cambiar(cambios, solto = true) {
    if (!gesto) anotarPaso(id, foto(este()));
    gesto = !solto;
    mis.cambiar(id, cambios, solto);
    taller.refrescar(este());
    if (formaDe() === forma) alDia.forEach(poner => poner()); else pintar();
  }
  const ponerFicha = (clave, v, solto) => { const { ficha } = este(); cambiar({ ficha: { ...ficha, [clave]: v, ...taller.alElegir(clave, v, ficha) } }, solto); };
  const ponerToque = (clave, v, solto) => { const { toques } = este(); cambiar({ toques: { ...toques, [momento]: { ...toques[momento], [clave]: v } } }, solto); };
  function volver(sentido) {
    const antes = moverPaso(id, sentido, foto(este()));
    if (!antes) return;
    mis.cambiar(id, JSON.parse(antes));
    if (momento && !momentos().some(m => m.id === momento)) momento = null;
    taller.refrescar(este());
    pintar();
  }
  // Qué controles hay a la vista: si cambia, se dibuja de nuevo; si no, basta con ponerlos al día
  const visibles = () => taller.grupos.filter(g => !g.si || g.si(este().ficha)).map(g => ({ ...g, campos: g.campos.filter(c => !c.si || c.si(este().ficha)) }));
  const formaDe = () => (vista === 'editor' ? `${momento}|${momentos().map(m => m.nombre)}|${visibles().map(g => g.campos.map(c => c.clave))}|${este().ficha.clase}` : vista);

  /* --- Ir de una pantalla a otra --- */
  function ir(cual) { vista = cual; repite = false; pintar(); hoja().scrollTop = 0; }
  function editar(cual, desdeElComienzo = true) { id = cual; momento = null; borrado = null; taller.mostrar(este(), desdeElComienzo); ir('editor'); }
  function elegirMomento(cual) {
    momento = cual;
    const m = momentos().find(x => x.id === cual);
    if (repite) velocidadDeRepetir(m); else if (m) { reloj.marcha(false); reloj.ir(m.p); } else reloj.marcha(true);
    if (!m) repetir(false);
    pintar();
    mostrarEnTira(caja.querySelector('.est-momentos'), caja.querySelector('.est-momentos [aria-pressed="true"]'));
  }

  /* --- Repetir un momento, en lento, mientras se corrige --- */
  const borde = m => [Math.max(0.001, (m.desde ?? m.p) - CERCA), Math.min(0.999, (m.hasta ?? m.p) + CERCA)];
  function velocidadDeRepetir(m) { if (m) { reloj.velocidad(LENTO); reloj.ir(borde(m)[0]); reloj.marcha(true); } }
  function repetir(si) {
    if (si === repite) return;
    repite = si;
    if (si) { velocidadDeRepetir(momentos().find(m => m.id === momento)); requestAnimationFrame(vigilar); } else reloj.velocidad(1);
  }
  function vigilar() {
    if (!repite) return;
    const m = vista === 'editor' && este() && momentos().find(x => x.id === momento);
    if (!m || !caja.offsetParent) { repetir(false); if (caja.offsetParent) pintar(); return; } // se cerró la hoja: sigue normal
    const [desde, hasta] = borde(m), p = reloj.leer();
    if (reloj.enMarcha() && (p > hasta || p < desde - 0.02)) reloj.ir(desde);
    requestAnimationFrame(vigilar);
  }

  /* --- Archivos --- */
  function enviar(trucos, nombre) { triggerDownload(nombre, empaquetar(esquema.deporte, trucos), 'application/json'); }
  function enviarEste() {
    if (!este().autor) { abiertos.add('datos'); momento = null; pintar(); caja.querySelector('[data-autor]').focus(); showToast('Falta tu nombre: va escrito en el truco', true); return; }
    enviar([este()], nombreArchivo(`GrindLab ${taller.nombre}`, este().nombre, este().autor));
  }
  const elArchivo = crear('input');
  Object.assign(elArchivo, { type: 'file', accept: '.json,application/json', multiple: true, hidden: true });
  elArchivo.addEventListener('change', async () => {
    const llegan = [...elArchivo.files], sumados = [];
    let repetidos = 0, error = '';
    elArchivo.value = '';
    for (const f of llegan) {
      const r = f.size > MUY_GRANDE ? { sumados: [], repetidos: 0, error: 'Ese archivo es demasiado grande.' } : mis.importar(await f.text());
      sumados.push(...r.sumados); repetidos += r.repetidos; error = r.error || error;
    }
    pintar();
    const cuantos = n => (n === 1 ? '1 truco' : `${n} trucos`);
    if (sumados.length === 1) editar(sumados[0].id);
    if (sumados.length) showToast(`${sumados.length === 1 ? `Llegó ${sumados[0].nombre}` : `Llegaron ${cuantos(sumados.length)}`}. Los tuyos siguen igual`);
    else showToast(error || `Ya tenías ${repetidos === 1 ? 'ese truco' : 'esos trucos'}`, Boolean(error));
  });

  /* --- Pantallas --- */
  const cabeza = (...cosas) => { const c = crear('div', 'est-cabeza'); c.append(...cosas); return c; };
  function fila(nombre, detalle, alTocar) {
    const b = boton('truco', '', alTocar), t = crear('span');
    t.append(crear('b', '', nombre), crear('small', '', detalle));
    b.append(t);
    return b;
  }
  function casa() {
    const todos = mis.todos(), tipos = Object.fromEntries(esquema.tipos), niveles = Object.fromEntries(esquema.niveles), acciones = crear('div', 'est-acciones'), partes = [];
    acciones.append(boton('boton-spray', 'Crear un truco', () => ir('crear')), boton('boton-papel', 'Abrir archivo', () => elArchivo.click()));
    if (todos.length) acciones.append(boton('boton-papel', 'Guardar todo', () => enviar(todos, nombreArchivo(`GrindLab ${taller.nombre}`, 'Mis trucos', leerAutor())), icono('bajar')));
    partes.push(acciones);
    if (borrado) partes.push(boton('boton-papel est-ancho', `Recuperar «${borrado.nombre}»`, () => { mis.devolver(borrado); borrado = null; pintar(); }, icono('deshacer')));
    partes.push(crear('h3', 'est-titulo', todos.length ? `Mis trucos: ${todos.length}` : 'Todavía no hay trucos'));
    if (!todos.length) partes.push(crear('p', 'ayuda', 'Crea uno desde cero o copia uno que ya exista y cámbialo. También puedes abrir el archivo que te mandó otra persona: se suma, y nunca borra lo tuyo.'));
    const lista = crear('div', 'est-trucos');
    lista.append(...[...todos].sort((a, b) => b.cambiado - a.cambiado).map(t => fila(t.nombre, [tipos[t.tipo], niveles[t.nivel], t.autor && `de ${t.autor}`].filter(Boolean).join(' · '), () => editar(t.id))));
    partes.push(lista, texto('Tu nombre (va escrito en los trucos que hagas)', leerAutor(), 40, v => guardarAutor(v.trim())).caja);
    if (todos.length) partes.push(crear('p', 'ayuda', 'Se guardan solos en este navegador. «Guardar todo» baja una copia, por si cambias de equipo.'));
    return partes;
  }
  function crearNuevo() {
    const lista = crear('div', 'est-trucos');
    lista.append(...taller.bases(clase).map(b => fila(b.nombre, b.detalle, () => editar(mis.crear(b.crear(), b.llamado || 'Mi truco').id))));
    return [cabeza(boton('boton-papel', 'Mis trucos', () => ir('casa'), icono('izq'))), segmentos('Dónde pasa', taller.clases, clase, v => { clase = v; pintar(); }).caja, crear('p', 'ayuda', 'Elige de dónde partir. El original no cambia.'), lista];
  }
  function editor() {
    const t = este(), partes = [], [atras, adelante] = [[-1, 'Deshacer'], [1, 'Rehacer']].map(([s, n]) => { const b = boton('boton-papel est-solo', '', () => volver(s), icono('deshacer')); b.title = n; b.setAttribute('aria-label', n); if (s > 0) b.classList.add('al-reves'); alDia.push(() => { b.disabled = !puede(id, s); }); return b; });
    const nombre = texto('Nombre', t.nombre, 40, v => cambiar({ nombre: v }));
    alDia.push(() => nombre.poner(este().nombre));
    nombre.caja.classList.add('est-llamado');
    const tira = crear('div', 'tira est-momentos');
    tira.setAttribute('role', 'group'); tira.setAttribute('aria-label', 'Qué parte del truco');
    tira.append(...[{ id: null, nombre: 'Todo el truco' }, ...momentos()].map(m => { const b = boton('chip', m.nombre, () => elegirMomento(m.id)); b.setAttribute('aria-pressed', String(m.id === momento)); alDia.push(() => b.classList.toggle('con-algo', Boolean(este().toques[m.id]))); return b; }));
    partes.push(cabeza(boton('boton-papel', 'Mis trucos', () => { reloj.marcha(true); ir('casa'); }, icono('izq')), atras, adelante), nombre.caja, tira);
    if (momento) partes.push(...unMomento()); else partes.push(...todoElTruco());
    return partes;
  }
  function mirar() {
    const g = grupo('mirar', 'Cómo lo miro', taller.vistas().map(v => segmentos(v.nombre, v.opciones, v.valor, x => { v.poner(x); pintar(); })), abiertos);
    return g.caja;
  }
  function todoElTruco() {
    const van = visibles().map(g => grupo(g.id, dicho(g.titulo), g.campos.map(c => { const k = control(conNombre(c), () => este().ficha[c.clave], (v, solto) => ponerFicha(c.clave, v, solto)); alDia.push(k.poner); return k; }), abiertos).caja);
    const t = este(), deLista = (clave, nombre, opciones) => { const k = control({ tipo: 'opciones', nombre, opciones }, () => este()[clave], v => cambiar({ [clave]: v })); alDia.push(k.poner); return k; };
    const autor = texto('Quién lo hizo', t.autor, 40, v => { cambiar({ autor: v }); if (!leerAutor()) guardarAutor(este().autor); }), nota = texto('Nota: qué hay que saber para hacerlo', t.nota, 400, v => cambiar({ nota: v }), true);
    autor.campo.dataset.autor = '';
    alDia.push(() => autor.poner(este().autor), () => nota.poner(este().nota));
    const datos = grupo('datos', 'Datos del truco', [deLista('tipo', 'Tipo', esquema.tipos), deLista('nivel', 'Nivel', esquema.niveles), autor, nota], abiertos).caja, pie = crear('div', 'est-acciones est-pie');
    let seguro = false;
    const borrar = boton('boton-papel', 'Borrar', () => {
      if (!seguro) { seguro = true; borrar.lastElementChild.textContent = '¿Borrar? Toca otra vez'; borrar.classList.add('peligro'); setTimeout(() => { seguro = false; borrar.lastElementChild.textContent = 'Borrar'; borrar.classList.remove('peligro'); }, 6000); return; }
      borrado = este(); mis.borrar(id); olvidar(id); taller.soltar(id); id = null; ir('casa');
    }, icono('basura'));
    pie.append(boton('boton-spray', 'Enviar mi truco', enviarEste, icono('compartir')), boton('boton-papel', 'Duplicar', () => editar(mis.crear(este(), este().nombre).id)), borrar);
    return [mirar(), ...van, datos, pie, crear('p', 'ayuda', '«Enviar mi truco» baja un archivo. Mándalo por WhatsApp o por correo: con «Abrir archivo» aparece en el Estudio de la otra persona.')];
  }
  function unMomento() {
    const m = momentos().find(x => x.id === momento), acciones = crear('div', 'est-acciones'), lento = boton('chip', 'Repetir en lento', () => { repetir(!repite); if (!repite) { reloj.marcha(false); reloj.ir(m.p); } pintar(); });
    lento.setAttribute('aria-pressed', String(repite));
    const aCero = boton('chip', 'Poner todo en 0', () => { const { [momento]: _, ...otros } = este().toques; cambiar({ toques: otros }); });
    alDia.push(() => { aCero.disabled = !este().toques[momento]; });
    acciones.append(lento, aCero);
    const van = taller.zonas.map(z => {
      const g = grupo(z.id, dicho(z.titulo), z.campos.map(c => { const k = control(c, () => este().toques[momento]?.[c.clave] || 0, (v, solto) => ponerToque(c.clave, v, solto), true); alDia.push(k.poner); return k; }), abiertos);
      alDia.push(() => g.marcar(z.campos.some(c => este().toques[momento]?.[c.clave])));
      return g.caja;
    });
    return [acciones, crear('p', 'ayuda', `Aquí corriges a mano solo «${m.nombre}». En 0, lo que el truco hace solo.`), mirar(), ...van];
  }
  function pintar() {
    if (vista === 'editor' && !este()) vista = 'casa';
    alDia = [];
    forma = formaDe();
    const arriba = hoja()?.scrollTop;
    caja.replaceChildren(...{ casa, crear: crearNuevo, editor }[vista](), elArchivo);
    alDia.forEach(poner => poner());
    if (arriba !== undefined) hoja().scrollTop = arriba;
  }
  caja.addEventListener('keydown', e => { if (e.code === 'Space' && e.target.type === 'range') { e.preventDefault(); reloj.alternar(); } });
  window.addEventListener('keydown', e => {
    if (vista !== 'editor' || !caja.offsetParent || !(e.ctrlKey || e.metaKey) || e.altKey || e.target.closest?.('input:not([type="range"]), textarea')) return;
    const k = e.key.toLowerCase(), s = k === 'y' || (k === 'z' && e.shiftKey) ? 1 : k === 'z' ? -1 : 0;
    if (s) { e.preventDefault(); volver(s); }
  });
  return {
    trucos: () => mis.todos(),
    // Suma los de un archivo ya leído, sin borrar ni cambiar los que hay
    sumar(contenido) { const r = mis.importar(contenido); pintar(); return r; },
    // Se abrió la hoja: vuelve a poner en pantalla el truco que se estaba editando
    abrir() { if (vista === 'editor' && este()) taller.mostrar(este(), false); pintar(); },
    cerrar() { repetir(false); },
    // En pantalla se puso otro truco: el editor no puede quedar moviendo uno que no se ve
    seVe(cual) { if (vista === 'editor' && cual !== id && caja.offsetParent) ir('casa'); }
  };
}
