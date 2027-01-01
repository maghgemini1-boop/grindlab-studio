/* La hoja de la derecha: qué pasa en la toma, dónde, quién sale y la cámara. Se dibuja entera cada vez que algo cambia; lo elegido está siempre en
   el guion. `lista` y `caras` las entrega el motor del deporte abierto (ver comun/rodaje/motor.js). */
import { crear } from '../comun/util/crear.js';
import { bloques, claseDe, ponerQuien, quien } from './reel.js';

const copia = v => JSON.parse(JSON.stringify(v));
export const CLASES = [['escena', 'Escena'], ['patin', 'Patín'], ['skate', 'Skate'], ['quads', 'Quads'], ['slide', 'Slide']];
const VISTAS_AEREO = [['lado', 'De lado'], ['otro', 'Del otro lado'], ['piso', 'De atrás'], ['cerca', 'De cerca']];

export const boton = (texto, alTocar, { puesto, clase = 'opcion', ayuda, apagado } = {}, ...mas) => {
  const b = crear('button', { type: 'button', className: clase, title: ayuda || '', disabled: Boolean(apagado) }, texto, ...mas);
  if (puesto !== undefined) b.setAttribute('aria-pressed', String(Boolean(puesto)));
  b.addEventListener('click', alTocar);
  return b;
};
const titulo = t => crear('h2', { textContent: t }), nota = t => crear('p', { className: 'nota', textContent: t });
const grupo = (nombre, clase, ...hijos) => crear('div', { className: clase, aria: { role: 'group', label: nombre } }, ...hijos);
const opciones = (nombre, lista, valor, poner, clase = 'opciones') => grupo(nombre, clase, ...lista.map(({ id, nombre: n, ayuda }) => boton(n, () => poner(id), { puesto: id === valor, ayuda })));
const si = (sirve, ...hijos) => (sirve ? hijos : []);
function dibujo(svg, caja) { const s = crear('span', { className: 'dibujo', aria: { hidden: 'true' } }); s.innerHTML = caja ? `<svg viewBox="${caja}" preserveAspectRatio="xMidYMid slice">${svg}</svg>` : svg; return s; } // los dibujos son de la app, nunca de un archivo

/* ver: lo que se recuerda de la hoja (pestaña, filtros, a quién se le cambia la acción). api: { cambiar(hacer), clase(cual), editar(), pintar() } */
export function crearHoja({ caja, pestanas, ver, api }) {
  let lista = null, caras = null, toma = null;
  let escenas = null; // la última lista que traía escenas: para nombrarlas también mientras está abierto otro deporte
  const PESTANAS = [['que', 'Qué pasa'], ['donde', 'Dónde'], ['quien', 'Quién'], ['camara', 'Cámara']];
  const caraDe = p => (!caras ? null : p === undefined || p === null ? caras.tuyo : typeof p === 'string' ? caras.todos.find(c => c.nombre === p || c.id === p) : null) || { nombre: typeof p === 'string' ? p : 'Personaje del guion', dibujo: '' };
  const cambiar = api.cambiar;

  /* --- Qué pasa --- */
  function deTruco(g) {
    const clase = claseDe(g), modo = g.aereo !== undefined || ver.modo === 'aereos' ? 'aereos' : g.combo !== undefined ? 'combos' : 'trucos', partes = [];
    if (clase === 'patin') partes.push(opciones('Tipo', [{ id: 'trucos', nombre: 'Truco' }, { id: 'combos', nombre: 'Combo' }, { id: 'aereos', nombre: 'Aéreo' }], modo, m => {
      ver.modo = m;
      if (m === 'aereos' && !lista.aereos.length) { api.pintar(); return; }
      cambiar(x => {
        const spot = x.spot;
        ['truco', 'combo', 'aereo', 'entrada', 'giro', 'salida'].forEach(k => delete x[k]);
        if (m === 'trucos') x.truco = lista.trucos[0].nombre; else if (m === 'combos') x.combo = [...lista.combos[0].trucos]; else x.aereo = lista.aereos[0].nombre;
        if (m !== 'aereos' && spot) x.spot = spot;
      });
    }, 'segmentos'));
    if (modo === 'aereos') return [...partes, ...deAereo(g)];
    if (modo === 'combos') partes.push(...deCombo(g));
    const tipos = [{ id: 'todos', nombre: 'Todos' }, ...lista.tipos.filter(t => lista.trucos.some(x => x.tipo === t.id))], niveles = [{ id: 'todos', nombre: 'Todos los niveles' }, ...lista.niveles.filter(n => lista.trucos.some(x => x.nivel === n.id))];
    if (!tipos.some(t => t.id === ver.tipo)) ver.tipo = 'todos';
    if (!niveles.some(n => n.id === ver.nivel)) ver.nivel = 'todos';
    const van = lista.trucos.filter(t => (ver.tipo === 'todos' || t.tipo === ver.tipo) && (ver.nivel === 'todos' || t.nivel === ver.nivel)), nivelDe = id => (lista.niveles.find(n => n.id === id) || {}).nombre || '';
    const elegido = modo === 'trucos' ? lista.trucos.find(t => t.nombre === g.truco || t.clave === g.truco) : null;
    if (elegido) partes.push(...deEste(g, elegido));
    const nivel = crear('select', { id: 'nivel', aria: { label: 'Nivel' } }, ...niveles.map(n => new Option(n.nombre, n.id, false, n.id === ver.nivel)));
    nivel.addEventListener('change', () => { ver.nivel = nivel.value; api.pintar(); });
    partes.push(titulo(modo === 'combos' ? 'Suma trucos al combo' : 'Todos los trucos'));
    if (tipos.length > 2) partes.push(opciones('Tipo de truco', tipos, ver.tipo, t => { ver.tipo = t; api.pintar(); }));
    if (niveles.length > 2) partes.push(nivel);
    partes.push(grupo('Trucos', 'lista', ...van.map(t => boton(t.nombre, () => cambiar(x => {
      if (modo === 'combos') { x.combo = [...trucosDelCombo(x), t.nombre].slice(0, lista.trucosPorCombo); delete x.salida; return; }
      x.truco = t.nombre;
      ['giro', 'salida', 'cara'].forEach(k => delete x[k]);
      if (t.spots && !t.spots.includes(x.spot)) delete x.spot;
    }), { clase: 'fila', puesto: t === elegido }, crear('small', { textContent: t.muestra ? 'Muestra' : [nivelDe(t.nivel), ...si(t.propio && clase !== 'patin', 'tuyo')].join(' · ') })))));
    if (!van.length) partes.push(nota('No hay trucos de ese tipo en ese nivel.'));
    if (lista.trucos.every(t => t.muestra)) partes.push(nota(`Por ahora hay solo muestras. Los trucos que crees en Estudio de ${CLASES.find(([id]) => id === clase)[1]}, en este navegador, aparecen aquí.`));
    return partes;
  }
  // Lo que se le puede cambiar al truco elegido
  function deEste(g, t) {
    const partes = [titulo(t.nombre)], grados = l => l.map(v => ({ id: v, nombre: v ? `${v}°` : 'Sin giro' })), entrada = g.entrada || 'de-frente';
    if (lista.entradas) {
      partes.push(crear('h3', { textContent: 'Cómo entra' }), opciones('Cómo entra', lista.entradas, entrada, v => cambiar(x => { x.entrada = v; delete x.giro; })));
      if (lista.entradas.find(e => e.id === entrada).conGiro) partes.push(crear('h3', { textContent: 'Giro al entrar' }), opciones('Giro al entrar', [{ id: undefined, nombre: 'El de siempre' }, ...grados(t.entradas)], g.giro, v => cambiar(x => { if (v) x.giro = v; else delete x.giro; })));
      partes.push(crear('h3', { textContent: 'Giro al salir' }), opciones('Giro al salir', grados(t.salidas), g.salida || 0, v => cambiar(x => { if (v) x.salida = v; else delete x.salida; })));
    }
    if (t.caras && t.caras.length) partes.push(crear('h3', { textContent: 'Cómo llega' }), opciones('Cómo llega', lista.caras, g.cara || t.cara, v => cambiar(x => { x.cara = v; })));
    if (lista.pies) partes.push(crear('h3', { textContent: 'Postura' }), opciones('Postura', lista.pies, g.pies || 'regular', v => cambiar(x => { x.pies = v; })));
    return partes;
  }
  const trucosDelCombo = g => (Array.isArray(g.combo) ? g.combo : (lista.combos.find(c => c.nombre === g.combo) || { trucos: [] }).trucos);
  function deCombo(g) {
    const van = trucosDelCombo(g);
    return [
      titulo('El combo'),
      grupo('Trucos del combo', 'cadena', ...van.map((n, i) => boton(n, () => cambiar(x => { const q = [...trucosDelCombo(x)]; q.splice(i, 1); if (q.length) x.combo = q; delete x.salida; }), { clase: 'eslabon', apagado: van.length < 2, ayuda: 'Sacar del combo' }, crear('i', { textContent: '×', aria: { hidden: 'true' } })))),
      crear('h3', { textContent: 'Combos listos' }),
      grupo('Combos listos', 'lista', ...lista.combos.map(c => boton(c.nombre, () => cambiar(x => { x.combo = c.listo ? c.nombre : [...c.trucos]; delete x.salida; }), { clase: 'fila', puesto: g.combo === c.nombre }, crear('small', { textContent: c.trucos.join(' → ') }))))
    ];
  }
  function deAereo(g) {
    if (!lista.aereos.length) return [nota('Todavía no hay aéreos en este navegador. Los creas en Estudio, en la pestaña Aéreos, y aparecen aquí.')];
    return [grupo('Aéreos', 'lista', ...lista.aereos.map(a => boton(a.nombre, () => cambiar(x => { ['truco', 'combo', 'spot'].forEach(k => delete x[k]); x.aereo = a.nombre; }), { clase: 'fila', puesto: g.aereo === a.nombre })))];
  }
  function deEscena(g) {
    const dos = g.riders.length > 1, i = Math.min(ver.rider, g.riders.length - 1), tipo = tipoDe(g), partes = [], b = bloques(g.riders[i], g.segundos || 8), cual = Math.min(ver.bloque, b.length - 1);
    if (dos) partes.push(crear('h3', { textContent: 'Entre los dos' }), opciones('Entre los dos', lista.juntos, g.juntos || '', v => cambiar(x => { if (v) x.juntos = v; else delete x.juntos; })));
    if (g.juntos) return [...partes, nota('Mientras hacen algo juntos, eso manda. Para que cada uno haga lo suyo, elige la primera opción.')];
    if (dos) partes.push(crear('h3', { textContent: 'A quién' }), opciones('A quién', g.riders.map((r, k) => ({ id: k, nombre: caraDe(r.personaje).nombre })), i, k => { ver.rider = k; ver.bloque = 0; api.pintar(); }, 'segmentos'));
    partes.push(titulo(b.length > 1 ? `Desde el segundo ${String(b[cual].desde).replace('.', ',')}` : 'Qué hace'));
    const tapado = caraDe(g.riders[i].personaje).cubrebocas;
    partes.push(opciones('Qué hace', lista.hace[tipo].filter(h => h.id !== 'agua' || !tapado), b[cual].hace, v => api.accion(i, cual, v), 'opciones de-dos'));
    partes.push(nota('Abajo, en la línea de tiempo, sumas otra acción después de esta.'));
    return partes;
  }
  const lugares = g => (escenas ? escenas.lugares[g.parque || 'neon'] : []);
  const tipoDe = g => (g.camina ? 'pie' : typeof g.lugar === 'object' ? 'pie' : (lugares(g).find(l => l.id === (g.lugar || 'banca')) || { tipo: 'banca' }).tipo);
  // Lo que no se puede hacer en el lugar nuevo vuelve a Automático
  function acomodar(g) {
    if (claseDe(g) !== 'escena' || !lista.hace) return;
    if (typeof g.lugar === 'string' && !lugares(g).some(l => l.id === g.lugar)) g.lugar = 'banca';
    if (typeof g.camina === 'string' && (g.camina === (g.lugar || 'banca') || !lugares(g).some(l => l.id === g.camina))) delete g.camina;
    const hay = lista.hace[tipoDe(g)].map(h => h.id), sirve = h => (hay.includes(h) ? h : 'auto');
    g.riders.forEach(r => { r.hace = Array.isArray(r.hace) ? r.hace.map(p => ({ ...p, hace: sirve(p.hace) })) : sirve(r.hace || 'auto'); });
    const movidas = (g.camina ? lista.movimientosAlCaminar : lista.movimientos).map(m => m.id);
    if (g.camara && !movidas.includes(g.camara.movimiento)) delete g.camara.movimiento;
  }

  /* --- Dónde --- */
  function donde(g) {
    const clase = claseDe(g), partes = [grupo('Parque', 'parques', ...lista.parques.map(p => boton(p.nombre, () => cambiar(x => { x.parque = p.id; if (String(x.spot).includes('_') && !/^(down|kink)/.test(x.spot)) delete x.spot; acomodar(x); soltarCamara(x); }), { clase: 'parque', puesto: p.id === (g.parque || 'neon') }, dibujo(p.dibujo, '0 0 120 70'))))];
    if (clase === 'escena') {
      const l = lugares(g).map(x => ({ id: x.id, nombre: x.nombre })), aqui = typeof g.lugar === 'object' ? null : g.lugar || 'banca';
      partes.push(titulo('Lugar'), opciones('Lugar', l, aqui, v => cambiar(x => { x.lugar = v; delete x.girar; acomodar(x); soltarCamara(x); }), 'opciones de-dos'));
      partes.push(titulo('Camina hasta'), opciones('Camina hasta', [{ id: undefined, nombre: 'Se queda ahí' }, ...l.filter(x => x.id !== aqui)], g.camina, v => cambiar(x => { if (v) x.camina = v; else delete x.camina; acomodar(x); soltarCamara(x); }), 'opciones de-dos'));
      if (g.camina) partes.push(crear('h3', { textContent: 'Cómo camina' }), opciones('Cómo camina', lista.andares, g.andar || 'relajado', v => cambiar(x => { x.andar = v; })));
      else if (tipoDe(g) === 'pie') partes.push(crear('h3', { textContent: 'Hacia dónde mira' }), deslizador('Girar', g.girar || 0, -180, 180, 5, v => `${v}°`, v => cambiar(x => { if (v) x.girar = v; else delete x.girar; }, true)));
    } else if (g.aereo === undefined) {
      const t = lista.trucos.find(x => x.nombre === g.truco), hay = t && t.spots ? lista.spots.filter(s => t.spots.includes(s.id)) : lista.spots;
      partes.push(titulo('Spot'), opciones('Spot', hay, ver.spot, v => cambiar(x => { x.spot = v; }), 'opciones de-dos'));
      if (lista.lados) partes.push(crear('h3', { textContent: 'De qué lado' }), opciones('De qué lado', lista.lados, g.lado || 'izquierda', v => cambiar(x => { x.lado = v; })));
    }
    partes.push(titulo('Luces'), opciones('Luces', [{ id: undefined, nombre: 'Como estaban' }, ...lista.luces.map(id => ({ id, nombre: { neon: 'Neón', noir: 'Noir', ocaso: 'Ocaso', luna: 'Luna clara' }[id] || id }))], g.luces, v => cambiar(x => { if (v) x.luces = v; else delete x.luces; })));
    partes.push(crear('h3', { textContent: 'Lluvia' }), opciones('Lluvia', [{ id: undefined, nombre: 'Como estaba' }, { id: true, nombre: 'Con lluvia' }, { id: false, nombre: 'Seco' }], g.lluvia, v => cambiar(x => { if (v === undefined) delete x.lluvia; else x.lluvia = v; })));
    return partes;
  }
  function deslizador(nombre, valor, min, max, paso, decir, poner) {
    const dice = crear('output', { textContent: decir(valor) }), r = crear('input', { type: 'range', min, max, step: paso, value: valor, aria: { label: nombre } });
    r.addEventListener('input', () => { dice.textContent = decir(Number(r.value)); });
    r.addEventListener('change', () => poner(Number(r.value)));
    return crear('div', { className: 'deslizador' }, r, dice);
  }

  /* --- Quién --- */
  function personas(g) {
    const clase = claseDe(g), partes = [], cuantos = clase === 'escena' ? g.riders.length : 1, i = Math.min(ver.rider, cuantos - 1), puesto = quien(g, i);
    if (clase === 'escena') partes.push(opciones('Rider', [...g.riders.map((r, k) => ({ id: k, nombre: caraDe(r.personaje).nombre })), ...si(cuantos < 2, { id: 'otro', nombre: 'Sumar otro' })], i, k => {
      if (k !== 'otro') { ver.rider = k; ver.bloque = 0; api.pintar(); return; }
      ver.rider = 1; ver.bloque = 0;
      const libre = caras.todos.find(c => c.nombre !== quien(g)) || caras.tuyo;
      cambiar(x => { x.riders.push({ personaje: libre.nombre, calzado: x.riders[0].calzado || 'patines', hace: 'auto' }); });
    }, 'segmentos'));
    partes.push(grupo('Personajes', 'caras', ...[caras.tuyo, ...caras.todos].map((c, k) => boton(crear('span', { textContent: c.nombre }), () => cambiar(x => ponerQuien(x, i, k ? c.nombre : undefined)), { clase: 'cara', puesto: k ? puesto === c.nombre || puesto === c.id : puesto === undefined }, dibujo(c.dibujo)))));
    if (typeof puesto === 'object') partes.push(nota('Esta toma usa un personaje que vino escrito en el guion.'));
    partes.push(boton('Personalizar personajes', api.editar, { clase: 'boton ancho' }), nota('Cambias el tuyo o partes de otro. Al guardarlo con nombre aparece aquí, y también en Estudio.'));
    if (clase === 'escena') {
      partes.push(titulo('En los pies'), opciones('En los pies', lista.calzado, g.riders[i].calzado || 'patines', v => cambiar(x => { x.riders[i].calzado = v; }), 'segmentos'));
      if (i) partes.push(boton('Sacar de la toma', () => { ver.rider = 0; ver.bloque = 0; cambiar(x => { x.riders.length = 1; delete x.juntos; }); }, { clase: 'boton ancho' }));
    }
    return partes;
  }

  /* --- Cámara --- */
  const MOVIDA = ['angulo', 'altura', 'zoom', 'corre'];
  function soltarCamara(g) { if (g.camara) MOVIDA.forEach(k => delete g.camara[k]); }
  function camara(g) {
    const c = g.camara || {}, poner = (k, v) => cambiar(x => { x.camara = { ...x.camara, [k]: v }; if (k !== 'movimiento') soltarCamara(x); }), partes = [], movida = MOVIDA.some(k => c[k] !== undefined);
    if (g.aereo !== undefined) return [titulo('Desde dónde se mira'), opciones('Desde dónde se mira', VISTAS_AEREO.map(([id, nombre]) => ({ id, nombre })), c.vista || 'lado', v => poner('vista', v), 'opciones de-dos')];
    if (claseDe(g) === 'escena') {
      partes.push(titulo('Qué se ve'), opciones('Qué se ve', lista.planos, c.plano || 'entero', v => poner('plano', v)));
      partes.push(titulo('Cómo se mueve'), opciones('Cómo se mueve', g.camina ? lista.movimientosAlCaminar : lista.movimientos, c.movimiento || (g.camina ? 'frente' : 'fija'), v => poner('movimiento', v), 'opciones de-dos'));
    } else partes.push(titulo('La cámara'), opciones('La cámara', lista.camaras, c.toma || 'tres-cuartos', v => poner('toma', v), 'opciones de-dos'));
    partes.push(movida ? boton('Volver al encuadre de la toma', () => cambiar(soltarCamara), { clase: 'boton ancho' }) : nota('También puedes girarla con el mouse sobre la imagen. Queda guardada en esta toma.'));
    return partes;
  }

  const HOJAS = { que: g => [opciones('Qué se graba', CLASES.filter(([id]) => api.deportes().includes(id)).map(([id, nombre]) => ({ id, nombre })), claseDe(g), api.clase, 'segmentos'), ...(claseDe(g) === 'escena' ? deEscena(g) : deTruco(g))], donde, quien: personas, camara };
  function pintar(datos = {}) {
    if ('lista' in datos) { ({ lista, caras } = datos); if (lista.hace) escenas = lista; }
    if (datos.toma) toma = datos.toma;
    pestanas.replaceChildren(...PESTANAS.map(([id, nombre]) => boton(nombre, () => { ver.pestana = id; caja.scrollTop = 0; pintar(); }, { puesto: id === ver.pestana })));
    if (!lista || !toma || lista.deporte !== (toma.guion.deporte || 'patin')) { caja.replaceChildren(nota('Abriendo la escena…')); return; }
    const arriba = caja.scrollTop, foco = document.activeElement && caja.contains(document.activeElement) ? [...caja.querySelectorAll('button, input, select')].indexOf(document.activeElement) : -1;
    caja.replaceChildren(...HOJAS[ver.pestana](copia(toma.guion)));
    caja.scrollTop = arriba;
    if (foco >= 0) { const e = caja.querySelectorAll('button, input, select')[foco]; if (e) e.focus({ preventScroll: true }); }
  }
  return { pintar, caraDe, nombreDeAccion: (g, id) => ((escenas && escenas.hace[tipoDe(g)].find(h => h.id === id)) || { nombre: id }).nombre };
}
