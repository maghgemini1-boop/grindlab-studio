// Lo que se ve encima del juego: qué toca practicar, las tarjetas de cada nivel, los puntos, la línea que va, el equilibrio, los botones y la lista de trucos
import { FAMILIAS, FLECHAS, trucosDeFamilia } from './trucos.js';
const PORQUE = { equilibrio: 'Perdiste el equilibrio', torcido: 'Caíste atravesado', muro: 'Directo al muro', golpe: 'Demasiados golpes' };
const crear = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const tecla = t => `<kbd>${t}</kbd>`, miles = n => n.toLocaleString('es-CL');

const TECLADO = { salta: 'Espacio', soul: 'A', topside: 'W', frame: 'D', negative: 'E', bs: 'Q', empuja: '↑', frena: '↓', lista: 'T' };
const FAMILIA_EN = ['soul', 'topside', 'negative', 'frame'], NOMBRE_GRUPO = { soul: 'Soul', frame: 'Frame FS', bs: 'Frame BS', topside: 'Topside', negative: 'Negative' };
const FUERZA = { mal: 30, poca: 0.3 }; // desde cuánta vida o stamina la barra avisa
const LEER = 450; // ms que una tarjeta no se puede cerrar: quien venía apretando botones alcanza a verla

// nombreDe(clave): cómo se llama un truco. niveles: qué se ha ganado (niveles.js)
// enJuego(): lo que se está jugando, { lema, titulo, metas } si es una partida, o { spots } patinando libre
export function armarPantalla(nombreDe, niveles, total, enJuego) {
  const tactil = window.matchMedia('(pointer: coarse)').matches;
  const corto = clave => nombreDe(clave).replace(/^(Neg )?(Top )?/, '').replace(/^(FS|BS) /, '').replace(/ ?\(.*$/, '').replace('FastSlide', 'Fastslide');
  const boton = (que, nombre) => `<button type="button" tabindex="-1" data-boton="${que}"><i></i><b>${nombre}</b></button>`;
  const raiz = crear(`<div id="juego"${tactil ? ' data-tactil' : ''}>
    <div class="j-zona" data-der></div><div class="j-zona" data-izq><div class="j-palo"><i></i></div></div>
    <div class="j-marca" aria-hidden="true" hidden>▼</div>
    <div class="j-botones">${boton('bs', 'FS')}${boton('topside', 'Topside')}${boton('negative', 'Negative')}${boton('soul', 'Soul')}${boton('frame', 'Frame')}${boton('salta', 'Salta')}</div>
    <div class="j-guia" aria-hidden="true"></div>
    <section class="j-mision" aria-live="polite"><small></small><h1></h1><div class="j-pasos"></div><p class="j-pista"></p></section>
    <canvas class="j-mapa" aria-hidden="true"></canvas>
    <div class="j-estado"><div class="j-reloj" role="timer"></div><div class="j-total"><b>0</b> <small>puntos</small></div>
      <div class="j-barra j-vida"><small>Vida</small><i><b></b></i></div><div class="j-barra j-aire"><small>Stamina</small><i><b></b></i></div></div>
    <button type="button" class="j-reinicia j-pausa" aria-label="Pausa y menú">≡</button>
    <button type="button" class="j-reinicia j-ver" aria-label="Ver todos los trucos">?</button>
    <button type="button" class="j-reinicia j-volver" aria-label="Volver a partir">↺</button>
    <div class="j-lado" aria-hidden="true" hidden></div>
    <div class="j-ahora" hidden>¡Ahora!<small></small></div>
    <div class="j-truco" role="status" aria-live="polite"><b></b><span></span></div>
    <div class="j-eq" hidden><i></i><b></b></div>
    <div class="j-inicio j-lista" hidden><div><h2>Trucos</h2><table><thead><tr><th></th>${FAMILIA_EN.map(f => `<th>${FAMILIAS[f].nombre}</th>`).join('')}</tr></thead><tbody></tbody></table>
      <p></p><div class="j-pie"><button type="button">Seguir</button><button type="button" class="j-otro"></button></div></div></div>
    <div class="j-inicio" data-tarjeta hidden><div><small></small><h2></h2><p></p><p class="j-como"></p><button type="button"></button><div class="j-otros"></div></div></div>
  </div>`);
  document.body.append(raiz);
  const $ = q => raiz.querySelector(q), truco = $('.j-truco'), caja = $('[data-tarjeta]'), lista = $('.j-lista'), barra = $('.j-eq'), cajaGuia = $('.j-guia'), pista = $('.j-pista'), marca = $('.j-marca'), botonDe = q => $(`[data-boton="${q}"]`);
  let reloj = 0, ocupado = 0, enLinea = '', relojGuia = 0, relojPista = 0, puesta = null, desde = 0;

  /* --- Cómo se pide cada cosa, según el mando que se esté usando --- */
  let conControl, m;
  function armarMando() {
    const l = conControl || (tactil ? null : TECLADO), palo = conControl ? 'Palanca' : 'Joystick', flecha = f => tecla(l === TECLADO ? f : `${palo} ${f}`);
    m = {
      dobla: flecha('← →'), lado: flecha('←'), empuja: l ? tecla(l.empuja) : flecha('↑'), frena: l ? tecla(l.frena) : flecha('↓'), salta: tecla(l ? l.salta : 'Salta'),
      truco(familia, d, bs = false) {
        const nombre = `<b>${nombreDe(trucosDeFamilia(familia, bs)[d])}</b>`, suyo = tecla(l ? l[familia] : FAMILIAS[familia].nombre);
        if (!l) return `${nombre}: ${bs ? `pasa ${tecla('FS')} a BS y ` : ''}${d === 'c' ? `toca ${suyo}` : `desliza ${suyo} hacia ${tecla(FLECHAS[d])}`}`;
        return `${nombre}: ${bs ? `${tecla(l.bs)} + ` : ''}${d === 'c' ? '' : `${flecha(FLECHAS[d])} + `}${suyo}`;
      }
    };
  }
  // letras: las del control de consola conectado, o null. Las instrucciones cambian solas al conectarlo
  function control(letras) {
    if (letras === conControl) return;
    conControl = letras;
    armarMando();
    const suyas = letras || (tactil ? null : TECLADO);
    raiz.toggleAttribute('data-control', Boolean(letras));
    raiz.querySelectorAll('[data-boton]').forEach(b => { b.firstChild.textContent = suyas ? suyas[b.dataset.boton] : ''; });
    actualizar();
    if (puesta) pintarTarjeta();
  }

  /* --- Qué toca ahora: el nivel, la instrucción y lo que ya se ganó --- */
  function actualizar() {
    const paso = niveles.actual(), n = niveles.nivel(), h = $('.j-mision h1'), pasos = $('.j-pasos'), va = enJuego();
    $('.j-mision small').textContent = paso ? `Nivel ${n + 1} de ${total}` : va.lema || (niveles.libre() ? 'Todo abierto' : 'Rider');
    h.innerHTML = paso ? paso.dice(m) : va.titulo || 'Parque libre';
    raiz.toggleAttribute('data-partida', Boolean(!paso && va.lema));
    const grupos = niveles.coleccion();
    pasos.innerHTML = !paso && va.metas ? va.metas.map(t => `<span class="meta${t.lleva >= t.de ? ' cerca' : ''}"><b>${t.lleva >= t.de ? '✓' : t.de > 1 ? `${t.lleva}/${t.de}` : '○'}</b> ${t.lleva >= t.de && t.de > 1 ? `${t.de} ` : ''}${t.corto}</span>`).join('') : paso ? Array.from({ length: paso.veces || 1 }, (_, i) => `<i${i < niveles.cuenta() ? ' class="lista"' : ''}></i>`).join('')
      : `<span>Spots <b>${va.spots}</b></span>${grupos.map(g => `<span${g.faltan === 1 ? ' class="cerca"' : ''}>${NOMBRE_GRUPO[g.grupo]} <b>${g.lleva}/${g.de}</b></span>`).join('')}`;
    raiz.toggleAttribute('data-libre', !paso);
    raiz.toggleAttribute('data-puntos', !paso || n >= 5);
    for (const q of ['soul', 'topside', 'negative', 'frame', 'bs']) botonDe(q).hidden = !niveles.tieneGrupo(q);
    botonDe('salta').hidden = !niveles.salta();
  }
  function avisoCorto(texto, ms = 4200) { clearTimeout(relojPista); pista.textContent = texto; relojPista = setTimeout(() => { pista.textContent = ''; }, ms); }

  /* --- Tarjetas: { lema, titulo, texto, como(m), boton, otros: [[nombre, hacer]], alCerrar } --- */
  // otros: [nombre, hacer, cerrado], donde cerrado es por qué todavía no se puede
  function pintarTarjeta() {
    caja.querySelector('small').textContent = puesta.lema; caja.querySelector('h2').textContent = puesta.titulo;
    caja.querySelector('p').textContent = puesta.texto; caja.querySelector('.j-como').innerHTML = puesta.como ? puesta.como(m) : '';
    caja.querySelector('button').textContent = puesta.boton;
  }
  function tarjeta(t) {
    puesta = t; desde = performance.now();
    pintarTarjeta();
    caja.querySelector('.j-otros').replaceChildren(...(t.otros || []).map(([nombre, hacer, cerrado]) => { const b = crear(`<button type="button" class="j-otro"${cerrado ? ' disabled' : ''}>${nombre}${cerrado ? `<small>${cerrado}</small>` : ''}</button>`); b.addEventListener('click', () => { caja.hidden = true; puesta = null; hacer(); }); return b; }));
    caja.firstElementChild.scrollTop = 0;
    caja.hidden = false;
    clearTimeout(reloj); truco.className = 'j-truco';
    caja.querySelector('button').focus({ preventScroll: true });
  }
  // Cierra lo que esté abierto. Devuelve si había algo: ese botón ya se usó en cerrarlo
  function cerrar() {
    if (!lista.hidden) { lista.hidden = true; return true; }
    if (!puesta) return false;
    if (performance.now() - desde < LEER) return true;
    const { alCerrar } = puesta;
    caja.hidden = true; puesta = null;
    alCerrar?.();
    return true;
  }
  caja.querySelector('button').addEventListener('click', e => { e.currentTarget.blur(); cerrar(); });
  // Con teclas o control: pasar de un botón a otro, y aceptar el elegido
  const abierta = () => (lista.hidden ? caja : lista), botonesDe = () => [...abierta().querySelectorAll('button:not([disabled])')];
  function mover(d) { const todos = botonesDe(), i = todos.indexOf(document.activeElement); todos[(Math.max(0, i) + d + todos.length) % todos.length].focus(); }
  function elegir() { if (performance.now() - desde < LEER) return; const todos = botonesDe(); (todos.find(b => b === document.activeElement) || todos[0]).click(); }

  function verLista(ver) {
    if (puesta) return;
    lista.hidden = !ver;
    if (!ver) return;
    const celda = clave => (clave ? `<td${niveles.tiene(clave) ? '' : ' class="cerrado"'}>${corto(clave)}</td>` : '<td>–</td>');
    lista.querySelector('tbody').innerHTML = ['c', 'n', 'o', 'e', 's', 'no', 'ne', 'so', 'se'].map(d => `<tr><th>${FLECHAS[d]}</th>${FAMILIA_EN.map(f => celda(trucosDeFamilia(f)[d])).join('')}</tr>`).join('');
    lista.querySelector('p').innerHTML = niveles.tieneGrupo('frame') && (niveles.listo() || niveles.libre()) ? `Frame sale en FS, o en BS con ${conControl || !tactil ? tecla((conControl || TECLADO).bs) : tecla('FS')}.<br>UFO: dos toques seguidos de Frame. Cowboy: ↑ y dos toques.` : 'Los apagados todavía no los ganas.';
    $('.j-lista .j-otro').textContent = niveles.libre() ? 'Volver al tutorial' : 'Abrir todos';
  }
  lista.querySelector('button').addEventListener('click', e => { verLista(false); e.currentTarget.blur(); });
  $('.j-ver').addEventListener('click', e => { verLista(true); e.currentTarget.blur(); });

  const mostrar = (titulo, debajo, clase = '') => {
    clearTimeout(reloj);
    truco.className = 'j-truco';
    truco.querySelector('b').textContent = titulo; truco.querySelector('span').textContent = debajo;
    void truco.offsetWidth; // vuelve a partir aunque el anterior no haya terminado
    truco.className = `j-truco visible ${clase}`;
    enLinea = '';
    reloj = setTimeout(() => { truco.className = 'j-truco'; }, 1900);
  };
  const marcarBs = bs => { const b = botonDe('bs'); b.lastChild.textContent = bs ? 'BS' : 'FS'; b.classList.toggle('puesto', bs); }; // en el teléfono queda puesto; en los otros, mientras se aprieta
  control(null);
  const reloj2 = $('.j-reloj'), vida = $('.j-vida'), aire = $('.j-aire'), lado = $('.j-lado');
  let puestoEstado = '';
  return {
    mapa: $('.j-mapa'), mover, elegir, alPausa: f => $('.j-pausa').addEventListener('click', e => { e.currentTarget.blur(); f(); }),
    // tiempo: segundos que quedan, o null sin reloj; vida: de 0 a 100, o null; energia: de 0 a 1, o null
    estado(tiempo, v, energia, cansado) {
      const t = tiempo === null ? null : Math.ceil(tiempo), clave = [t, v, energia === null ? '' : Math.round(energia * 50), cansado].join();
      if (clave === puestoEstado) return;
      puestoEstado = clave;
      reloj2.hidden = t === null; vida.hidden = v === null; aire.hidden = energia === null;
      if (t !== null) { reloj2.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; reloj2.classList.toggle('mal', t <= 15); }
      if (v !== null) { vida.querySelector('b').style.width = `${v}%`; vida.classList.toggle('mal', v <= FUERZA.mal); }
      if (energia !== null) { aire.querySelector('b').style.width = `${energia * 100}%`; aire.classList.toggle('mal', cansado || energia < FUERZA.poca); }
    },
    herida() { raiz.classList.remove('dolio'); void raiz.offsetWidth; raiz.classList.add('dolio'); },
    // Lo que se busca: dónde se ve (como en senal), o de qué lado queda si está fuera de la pantalla. metros: a cuánto
    busca(donde, deLado, metros) {
      if (!donde && !deLado) { lado.hidden = true; return false; }
      marca.hidden = !donde; lado.hidden = Boolean(donde);
      if (donde) { marca.style.left = `${donde[0] * 100}%`; marca.style.top = `${donde[1] * 100}%`; } else { lado.className = `j-lado ${deLado < 0 ? 'izq' : 'der'}`; lado.textContent = deLado < 0 ? `◀ ${metros} m` : `${metros} m ▶`; }
      return true;
    },
    zonas: { izquierda: $('[data-izq]'), palanca: $('.j-palo i'), derecha: $('[data-der]'), botones: [...raiz.querySelectorAll('[data-boton]')] },
    control, actualizar, tarjeta, cerrar, pista: avisoCorto, enPausa: () => Boolean(puesta) || !lista.hidden,
    cambiarLista: () => verLista(lista.hidden),
    alReiniciar: f => $('.j-volver').addEventListener('click', e => { f(); e.currentTarget.blur(); }),
    alAbrirTodo: f => $('.j-lista .j-otro').addEventListener('click', e => { verLista(false); f(); e.currentTarget.blur(); }),
    // Los trucos que se tienen de la familia que se está usando, cada uno en su dirección
    guia(familia, bs, elegida) {
      const trucos = trucosDeFamilia(familia, bs), ganados = Object.keys(trucos).filter(d => niveles.tiene(trucos[d]));
      marcarBs(bs);
      if (ganados.length > 1) {
        cajaGuia.innerHTML = Object.keys(FLECHAS).map(d => `<span${d === elegida ? ' class="elegida"' : ''}>${ganados.includes(d) ? `<i>${FLECHAS[d]}</i>${corto(trucos[d])}` : ''}</span>`).join('');
        cajaGuia.classList.add('visible');
      }
      clearTimeout(relojGuia);
      relojGuia = setTimeout(() => { cajaGuia.classList.remove('visible'); if (conControl || !tactil) marcarBs(false); }, elegida ? 1500 : 4000);
    },
    // ahora: es el momento de saltar. donde: [x, y] de 0 a 1, el obstáculo que toca
    senal(ahora, donde) {
      const cartel = $('.j-ahora'), paso = niveles.actual();
      if (ahora && cartel.hidden) cartel.lastChild.innerHTML = paso?.da ? paso.dice(m) : '';
      cartel.hidden = !ahora;
      marca.hidden = !donde || ahora;
      if (donde) { marca.style.left = `${donde[0] * 100}%`; marca.style.top = `${donde[1] * 100}%`; }
    },
    logro(titulo, debajo = '') { ocupado = performance.now() + 1400; mostrar(titulo, debajo, 'bien'); },
    total: suma => { $('.j-total b').textContent = miles(suma); },
    puntos(nombre, puntos, suma) { $('.j-total b').textContent = miles(suma); if (performance.now() > ocupado) mostrar(nombre, raiz.hasAttribute('data-puntos') ? `+${miles(puntos)}` : ''); },
    caida(porque) { mostrar('Al suelo', PORQUE[porque] || '', 'mal'); },
    // linea: lo que lleva sin aterrizar; eq: de -1 a 1, o null si no está en un borde
    linea(l, eq) {
      barra.hidden = eq === null;
      if (eq !== null) {
        barra.firstChild.style.left = `${50 + eq * 50}%`; barra.classList.toggle('peligro', Math.abs(eq) > 0.6);
        barra.lastChild.textContent = niveles.actual() && Math.abs(eq) > 0.15 ? (eq < 0 ? '→' : '←') : ''; // en el tutorial, hacia dónde empujar
        barra.lastChild.className = eq < 0 ? 'der' : 'izq';
      }
      if (!l || performance.now() < ocupado) { enLinea = ''; return; }
      const nombres = `${l.nombres.length > 2 ? '… ' : ''}${l.nombres.slice(-2).join(' + ')}`; // los últimos, para que quepa
      if (nombres !== enLinea) { clearTimeout(reloj); truco.className = 'j-truco visible linea'; truco.querySelector('b').textContent = nombres; enLinea = nombres; }
      truco.querySelector('span').textContent = raiz.hasAttribute('data-puntos') ? `${Math.round(l.suma)} × ${l.cuantos}` : '';
    }
  };
}
