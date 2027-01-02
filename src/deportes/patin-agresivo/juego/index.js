/* El juego (interruptor `juego`, página /juego): una prueba de concepto. Un parque grande, un tutorial por niveles y, al terminarlo, partidas de dos minutos y medio,
   las misiones de La Mordida, o patinar libre. Guarda el avance en sus propias claves: nunca toca nada del visor.
   plano.js dice cómo es el parque, fisica.js mueve, dibujo.js muestra, mandos.js escucha, puntos.js cuenta, niveles.js es el tutorial, partida.js el reloj y la vida,
   y misiones.js la historia. */
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { pasoRostro } from '../../../comun/avatar/rostro-vivo.js';
import { applyQuality, medirCuadro, resizeRenderer } from '../../../comun/base/calidad.js';
import { quitarPortada } from '../../../comun/base/portada.js';
import { ceder } from '../../../comun/base/turnos.js';
import { updateDust } from '../../../comun/efectos/clima.js';
import { escribir, readStorageRecord } from '../../../comun/estado/almacen.js';
import { state } from '../../../comun/estado/estado.js';
import { encenderReflejos } from '../../../comun/parque/ambientes.js';
import { prepararEscena, camera, renderer, scene } from '../../../comun/parque/escena.js';
import { cambiarParque } from '../../../comun/parque/parques.js';
import { getTrickVersion } from '../estado/lista-trucos.js';
import { nombreConPostura } from '../estado/nombres.js';
import { nivelDe } from '../estado/tipos.js';
import { ponerCosas, moverCosas } from './cosas.js';
import { alAterrizar, alCambiar, alDespegar, alEnganchar, aQueLado, centrarCamara, dibujar, dibujarEnElSuelo, enPantalla, levantarse, moverCamara, prepararDibujo, seguirConCamara, soltarse } from './dibujo.js';
import { crearFisica } from './fisica.js';
import { conectarMandos, pide } from './mandos.js';
import { crearMapa } from './mapa.js';
import { crearCarrera, crearMision, MISIONES } from './misiones.js';
import { crearNiveles, FINAL, GRUPOS, grupoDe, NIVELES } from './niveles.js';
import { armarPantalla } from './pantalla.js';
import { armarParque } from './parque.js';
import { crearPartida } from './partida.js';
import { crearPuntos } from './puntos.js';
import { despertar, seguirSonido, silenciar, sonar } from './sonido.js';
import { crearTerreno } from './terreno.js';
import { FAMILIAS, partirClave, SOUL } from './trucos.js';

const CLAVE = 'grindlab-juego-avance', CLAVE_CARRERA = 'grindlab-juego-carrera', PREMIO = 3, MAPA_CADA = 0.1; // trucos que se ganan por misión; segundos entre un dibujo del mapa y otro
const LENTO = 0.35, RESPIRO = 0.9; // cuánto se frena el tiempo en el primer truco; segundos entre un logro y lo que sigue
const EN_EL_SUELO = 1.9, ANTES = 0.28; // segundos tirado; y cuánto antes de caer ya se puede pedir el salto siguiente
const fichaDe = clave => { const { id, variacion } = partirClave(clave), t = getTrickVersion(id, variacion); return { nombre: nombreConPostura(t, variacion).replace(/ ?\(.*$/, ''), nivel: nivelDe(t) }; };

export async function iniciarJuego() {
  cambiarParque('neon');
  Object.assign(state, { playing: true, studyPose: false, switchUpActive: false, startMode: 'regular', entryMode: 'direct', exitSpin: 0, legCollision: true });
  const terreno = crearTerreno(), fisica = crearFisica(terreno), { s } = fisica, puntos = crearPuntos(fichaDe);
  armarParque(terreno);
  let niveles = crearNiveles(readStorageRecord(CLAVE, 'tu avance'));
  const nombreDe = clave => fichaDe(clave).nombre, guardar = () => { if (!niveles.libre()) escribir(CLAVE, niveles.guardar(), 'tu avance', true); };
  const carrera = crearCarrera(readStorageRecord(CLAVE_CARRERA, 'tu carrera'), terreno.spots.map(o => o.id)), guardarCarrera = () => escribir(CLAVE_CARRERA, carrera.guardar(), 'tu carrera', true);
  let partida = null, mision = null; // lo que se está jugando; sin partida, se patina libre
  // La pantalla siempre le pregunta al avance de ahora: "Empezar de nuevo" lo cambia entero
  const pantalla = armarPantalla(nombreDe, new Proxy({}, { get: (_, que) => niveles[que] }), NIVELES.length, () => ({
    spots: `${carrera.spots.size}/${carrera.de}`,
    ...(partida ? { lema: mision ? `Misión ${mision.cual + 1}` : 'Partida', titulo: mision ? mision.nombre : 'Suma todo lo que puedas', metas: mision?.metas() } : {})
  })), mapa = crearMapa(pantalla.mapa, terreno);
  silenciar(carrera.c.mudo);
  let relojMapa = 0, ultimoSeg = 0, total = 0, tirado = 0, pendiente = null, lugar = null, rodando = 0, intento = false, luego = null;
  const seguro = { ...fisica.partida };
  s.truco = SOUL;

  /* --- El tutorial: dónde se practica cada paso y qué se dice al cumplirlo --- */
  const poner = donde => { fisica.poner(donde); seguirConCamara(s, terreno, 0, true); };
  function volver() { levantarse(); puntos.cae(); rodando = 0; intento = false; pendiente = null; poner(lugar || fisica.partida); }
  // Deja el parque listo para el paso de ahora. Si se practica en un obstáculo, parte frente a él
  function preparar(mover = true) {
    const paso = niveles.actual(), antes = lugar;
    lugar = paso?.en ? fisica.frenteA(paso.en) : null;
    Object.assign(fisica.ajustes, { equilibrio: paso ? paso.equilibrio ?? 0.7 : 1, parte: paso?.parte ?? fisica.parteNormal, carril: Boolean(lugar), muros: !paso, cansa: !paso });
    pantalla.actualizar();
    if (mover && (lugar || antes)) volver();
  }
  const despues = hacer => { luego = { falta: RESPIRO, hacer }; };
  function tarjetaNivel(mas = {}) {
    const n = NIVELES[niveles.nivel()];
    pantalla.tarjeta({ lema: `Nivel ${niveles.nivel() + 1}`, titulo: n.nombre, texto: n.texto, como: m => niveles.actual().dice(m), boton: 'Practicar', alCerrar: preparar, ...mas });
  }
  function avisar(e) {
    if (luego) return; // entre un logro y lo que sigue no se cuenta nada
    for (const nuevo of niveles.avisa(e)) {
      if (['avanza', 'paso', 'nivel', 'final', 'truco'].includes(nuevo.que)) sonar('logro');
      if (nuevo.que === 'avanza') { pantalla.actualizar(); pantalla.logro('¡Eso!'); }
      if (nuevo.que === 'casi') pantalla.pista(nuevo.dice);
      if (nuevo.que === 'paso') { pantalla.logro('¡Bien!'); despues(preparar); }
      if (nuevo.que === 'truco') { pantalla.logro(`Ganaste ${nombreDe(nuevo.clave)}`, FAMILIAS[grupoDe(nuevo.clave)]?.nombre || 'Frame BS'); pantalla.actualizar(); }
      if (nuevo.que === 'nivel') { pantalla.logro(`Nivel ${niveles.nivel()} listo`); despues(() => tarjetaNivel({ lema: `Nivel ${niveles.nivel() + 1} · Ganaste`, titulo: NIVELES[niveles.nivel()].gana })); }
      if (nuevo.que === 'final') despues(() => pantalla.tarjeta({ lema: 'Tutorial completo', titulo: 'Eres Rider', texto: FINAL, como: () => 'Ojo con la stamina: empujar y grindear sin parar cansa. Rueda tranquilo y vuelve.', boton: 'Ver qué hay', alCerrar() { preparar(); menu(); } }));
      if (['paso', 'nivel', 'final', 'truco'].includes(nuevo.que)) guardar();
    }
  }
  function abrirTodo(si) { niveles.abrirTodo(si); luego = null; dejar(); preparar(); if (!si && !niveles.listo()) tarjetaNivel(); else if (si) menu(); }
  const tutorialDeCero = () => { dejar(); niveles = crearNiveles(); guardar(); preparar(); tarjetaNivel({ otros: [['Ya sé jugar: abrir todo', () => abrirTodo(true)]] }); };
  function presentar() {
    const todo = ['Ya sé jugar: abrir todo', () => abrirTodo(true)];
    preparar();
    if (niveles.listo()) menu();
    else if (niveles.nivel() || niveles.paso()) tarjetaNivel({ lema: `Sigues en el nivel ${niveles.nivel() + 1}`, boton: 'Seguir', otros: [['Empezar de nuevo', tutorialDeCero], todo] });
    else tarjetaNivel({ boton: 'Empezar', otros: [todo] });
  }

  /* --- Partidas y misiones --- */
  function dejar() { partida = mision = null; ponerCosas([]); puntos.cae(); }
  function ponerTotal(n) { total = n; pantalla.total(n); }
  // cual: el número de la misión, o null para una partida suelta
  function jugar(cual = null) {
    dejar(); levantarse();
    luego = null; pendiente = null; ultimoSeg = 0;
    partida = crearPartida(); mision = cual === null ? null : crearMision(cual, terreno);
    puntos.nuevaRonda(); ponerTotal(0);
    s.energia = 1; s.cansado = false;
    preparar(false);
    poner(mision?.parte || fisica.partida); Object.assign(seguro, { x: s.x, z: s.z, rumbo: s.rumbo });
    if (mision) ponerCosas(mision.cosas, terreno.base);
    pantalla.actualizar();
  }
  function contarMision(cual) {
    const m = MISIONES[cual];
    pantalla.tarjeta({ lema: `Misión ${cual + 1}`, titulo: m.nombre, texto: m.texto, como: () => m.metas.map(x => `· ${x.dice}`).join('<br>'), boton: 'Empezar: 2:30', alCerrar: () => jugar(cual), otros: [['Volver al menú', menu]] });
  }
  function patinarLibre() { dejar(); ponerTotal(0); preparar(false); poner(fisica.partida); }
  function menu() {
    const sigue = carrera.c.hechas < MISIONES.length ? carrera.c.hechas : null, record = carrera.c.record ? ` · récord ${carrera.c.record.toLocaleString('es-CL')}` : '';
    const suelta = [`Partida de 2:30${record}`, () => jugar()];
    pantalla.tarjeta({
      lema: 'Neon Concrete Oasis', titulo: '¿Qué hacemos?', texto: `En una partida tienes 2:30 y una barra de vida. Spots conquistados: ${carrera.spots.size} de ${carrera.de}.`,
      boton: sigue === null ? suelta[0] : `Misión ${sigue + 1}: ${MISIONES[sigue].nombre}`, alCerrar: sigue === null ? suelta[1] : () => contarMision(sigue),
      otros: [...(sigue === null ? [] : [suelta]), ['Patinar libre', patinarLibre],
        ...MISIONES.map((m, i) => [`${i < carrera.c.hechas ? '✓ ' : ''}Misión ${i + 1}: ${m.nombre}`, () => contarMision(i), carrera.abierta(i) ? '' : 'Se abre al cumplir la anterior']).filter((_, i) => i !== sigue),
        niveles.libre() && !niveles.listo() ? ['Volver al tutorial', () => abrirTodo(false)] : ['Repetir el tutorial', tutorialDeCero]]
    });
  }
  const sonido = () => [carrera.c.mudo ? 'Activar el sonido' : 'Silenciar', () => { carrera.c.mudo = !carrera.c.mudo; silenciar(carrera.c.mudo); guardarCarrera(); pausar(); }];
  function pausar() {
    if (pantalla.enPausa()) { pantalla.cerrar(); return; }
    if (luego) return;
    if (niveles.actual()) { pantalla.tarjeta({ lema: 'Pausa', titulo: NIVELES[niveles.nivel()].nombre, texto: '', como: m => niveles.actual().dice(m), boton: 'Seguir', otros: [sonido(), ['Empezar el tutorial de nuevo', tutorialDeCero], ['Ya sé jugar: abrir todo', () => abrirTodo(true)]] }); return; }
    const otra = mision ? mision.cual : null;
    pantalla.tarjeta({ lema: 'Pausa', titulo: mision ? mision.nombre : partida ? 'Partida' : 'Parque libre', texto: '', como: () => (mision ? mision.metas().map(x => `${x.lleva >= x.de ? '✓' : '·'} ${x.dice}`).join('<br>') : ''), boton: 'Seguir', otros: [['Volver al punto de partida', volver], ...(partida ? [['Empezar de nuevo', () => jugar(otra)]] : []), sonido(), ['Menú', menu]] });
  }
  // Se acabó: por tiempo, por lesión o porque cumplió la misión
  function terminar() {
    const { fin, tiempo, vida, caidas } = partida.p, hecha = fin === 'mision', cual = mision ? mision.cual : null, bono = hecha ? Math.ceil(tiempo) * 10 + vida * 5 : 0;
    total += bono;
    const mejor = carrera.marcar(total), nueva = hecha && carrera.cumplir(cual), ganados = nueva ? niveles.regalar(PREMIO) : [], puntaje = `${total.toLocaleString('es-CL')} puntos`;
    guardarCarrera(); if (ganados.length) guardar();
    sonar(hecha ? 'logro' : 'fin');
    const detalle = [mejor && total ? '¡Es tu mejor puntaje!' : carrera.c.record ? `Tu récord: ${carrera.c.record.toLocaleString('es-CL')}` : '', caidas ? `Caídas: ${caidas}` : 'Sin caerte ni una vez'].filter(Boolean).join(' · ');
    const metas = mision && !hecha ? mision.metas().map(x => `${x.lleva >= x.de ? '✓' : '·'} ${x.dice}${x.de > 1 ? ` (${x.lleva} de ${x.de})` : ''}`).join('<br>') : '', m = mision;
    dejar(); preparar(false); pantalla.total(total);
    const sigue = hecha && cual + 1 < MISIONES.length ? cual + 1 : null, otra = [hecha ? 'Jugarla de nuevo' : 'Otra vez', () => jugar(cual)];
    if (hecha) pantalla.tarjeta({ lema: `Misión ${cual + 1} cumplida · ${puntaje}`, titulo: m.nombre, texto: m.fin, como: () => `${ganados.length ? `Ganaste ${ganados.map(nombreDe).join(', ')}.<br>` : ''}${detalle}`, boton: sigue === null ? 'Ver el menú' : `Seguir: ${MISIONES[sigue].nombre}`, alCerrar: sigue === null ? menu : () => contarMision(sigue), otros: [otra, ...(sigue === null ? [] : [['Menú', menu]])] });
    else pantalla.tarjeta({ lema: fin === 'lesion' ? 'Te lesionaste' : 'Se acabó el tiempo', titulo: puntaje, texto: fin === 'lesion' ? 'El cuerpo no dio más y la partida termina aquí. Hay que empezar de nuevo.' : detalle, como: () => (fin === 'lesion' ? `${detalle}${metas ? `<br>${metas}` : ''}` : metas), boton: otra[0], alCerrar: otra[1], otros: [['Menú', menu]] });
  }
  function contarle(e) { // a la misión
    if (!mision || partida.p.fin) return;
    for (const n of mision.avisa(e)) {
      if (n.que === 'pierde') pantalla.pista('Soltaste el disco: hay otro en el taller');
      else { sonar('logro'); pantalla.logro(n.que === 'mision' ? '¡Misión cumplida!' : '¡Eso!', n.de > 1 ? `${n.lleva} de ${n.de}` : ''); }
      pantalla.actualizar();
      if (n.que === 'mision') { partida.terminar('mision'); luego = { falta: 1.6, hacer: terminar }; }
    }
  }

  const pararse = () => { if (tirado > 0.5) tirado = EN_EL_SUELO; };
  // Yendo solo hacia el obstáculo, un salto antes de tiempo no sale: solo se avisa
  const muyPronto = () => { if (!lugar || s.grind || s.aire || fisica.alAlcance()) return false; if (!intento) pantalla.pista('Muy pronto: espera el “¡Ahora!”', 2200); return true; };
  function saltar(carga) {
    if (pantalla.cerrar()) return;
    if (s.caido) return pararse();
    if (!niveles.salta() || muyPronto()) return;
    if (!fisica.saltar(carga) && !lugar) pendiente = { carga, hasta: performance.now() + ANTES * 1000 }; // todavía en el aire: sale apenas caiga
  }
  // Un botón de familia rodando salta y deja elegido el truco; en el aire solo elige, y en el borde cambia
  function pedirTruco(clave, especial) {
    if (pantalla.cerrar()) return;
    if (s.caido) return pararse();
    if (muyPronto()) return;
    fisica.pedirTruco(clave, especial);
    if (!s.grind && !s.aire) fisica.saltar(0.5, true);
  }
  function familiaCerrada(familia) {
    if (pantalla.cerrar()) return;
    const nivel = NIVELES.findIndex(n => n.pasos.some(p => GRUPOS[familia].includes(p.da)));
    pantalla.pista(`${FAMILIAS[familia].nombre} se gana en el nivel ${nivel + 1}`);
  }
  const reiniciar = () => { if (pantalla.enPausa()) return; if (!luego && !partida?.p.fin) volver(); };
  const mandos = conectarMandos({ ...pantalla.zonas, tiene: clave => niveles.tiene(clave), alCerrado: familiaCerrada, alSaltar: saltar, alTruco: pedirTruco, alReiniciar: reiniciar, alMirar: moverCamara, alCentrar: centrarCamara, alLista: pantalla.cambiarLista, alGuia: pantalla.guia, enMenu: pantalla.enPausa, alMover: pantalla.mover, alElegir: pantalla.elegir, alPausa: pausar });
  pantalla.alReiniciar(reiniciar); pantalla.alPausa(pausar);
  ['pointerdown', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, despertar, { capture: true, passive: true }));
  pantalla.alAbrirTodo(() => abrirTodo(!niveles.libre()));

  const PASA = {
    salta() { alDespegar(); sonar('salta'); },
    engancha(a) { intento = true; mandos.control.vibrar(90, 0.35); puntos.engancha(a); alEnganchar(s); sonar('engancha'); },
    cambia(a) { puntos.cambia(a); alCambiar(); sonar('cambia'); },
    suelta(a) { puntos.suelta(a); alDespegar(); },
    aterriza(a) {
      alAterrizar(a.aire * 5); sonar('aterriza');
      const linea = puntos.aterriza(a);
      if (linea) { total += linea.puntos; pantalla.puntos(linea.nombres.length > 4 ? `${linea.nombres[0]} + … + ${linea.nombres.at(-1)}` : linea.nombres.join(' + '), linea.puntos, total); sonar('linea', linea.cuantos); }
      if (linea && !niveles.actual()) {
        fisica.descansar(0.04 * linea.trucos.length); partida?.limpia(linea.trucos.length);
        for (const { spot } of linea.tramos) if (spot && carrera.conquistar(spot)) { guardarCarrera(); pantalla.actualizar(); pantalla.pista(`Spot nuevo: ${terreno.spots.find(o => o.id === spot).nombre} (${carrera.spots.size} de ${carrera.de})`, 3000); }
        contarle({ que: 'linea', linea });
      }
      avisar({ ...a, que: 'aterriza' });
      if (linea?.trucos.length) { avisar({ que: 'linea', linea }); if (lugar && !luego) luego = { falta: RESPIRO, hacer: volver }; }
      if (pendiente && performance.now() < pendiente.hasta) saltar(pendiente.carga);
      pendiente = null;
    },
    cae(c) { mandos.control.vibrar(320, 0.9); tirado = 0; pendiente = null; puntos.cae(); soltarse(s, c, terreno.altura(s.x, s.z, s.y), 1 / 60); pantalla.caida(c.porque); sonar('cae'); if (partida) { partida.cae(c); pantalla.herida(); contarle({ que: 'cae' }); } },
    roza({ v }) { if (v > 2.5) sonar('golpe'); if (partida?.golpe(v)) { pantalla.herida(); mandos.control.vibrar(120, 0.5); if (partida.p.fin === 'lesion') fisica.caerse('golpe'); } },
    cansado() { if (!niveles.actual()) pantalla.pista('Estás cansado: deja de empujar y rueda tranquilo', 3200); },
    repuesto() {}
  };
  function paso(dt, segundos) {
    const ahora = Boolean(lugar && !luego && fisica.alAlcance());
    if (ahora && niveles.actual()?.lento && !niveles.cuenta()) dt *= LENTO;
    if (s.caido) {
      tirado += dt;
      dibujarEnElSuelo(dt);
      if (tirado >= EN_EL_SUELO) { if (partida?.p.fin === 'lesion') { levantarse(); poner(seguro); terminar(); } else if (lugar) volver(); else { levantarse(); poner(seguro); } }
    } else {
      fisica.avanzar(pide, dt).forEach(a => PASA[a.que](a));
      if (s.grind) puntos.desliza(dt);
      if (!s.caido) {
        if (!s.aire && !s.grind && s.normal.y > 0.999 && terreno.libre(s.x, s.z, s.y, 0.9)) Object.assign(seguro, { x: s.x, z: s.z, rumbo: s.rumbo });
        if (dt) { avisar({ que: 'cuadro', s, pide, dt }); contarle({ que: 'cuadro', s }); }
        // Se pasó del obstáculo sin engancharse: otra vez desde el comienzo
        if (lugar && !luego && !s.aire && !s.grind) { rodando += dt; if (lugar.pasado() > -1.5 && rodando > 0.5) { if (!intento) pantalla.pista('Se pasó. Otra vez: aprieta al ver el “¡Ahora!”'); volver(); } }
        dibujar(s, { empuja: Math.cos(s.vuelta) > 0.8 && !pide.frena && (s.v < 4 || (pide.empuja && s.v < 7)), carga: s.aire ? 0 : mandos.cargando() }, dt, terreno);
      }
    }
    if (partida && !partida.p.fin && dt) {
      if (partida.correr(dt, s.aire || Boolean(s.grind))) luego = { falta: 0.5, hacer: terminar };
      const seg = Math.ceil(partida.p.tiempo);
      if (seg !== ultimoSeg && seg <= 10 && seg > 0) sonar('reloj');
      ultimoSeg = seg;
    }
    if (luego && !s.caido && (luego.falta -= dt) <= 0) { const { hacer } = luego; luego = null; hacer(); }
    pantalla.linea(puntos.actual(), s.grind && !s.caido && fisica.ajustes.equilibrio ? s.grind.eq : null);
    pasoRostro(dt);
    updateDust(dt, segundos);
    const buscadas = mision && partida && !partida.p.fin ? mision.busca() : [];
    moverCosas(segundos, buscadas);
    seguirSonido(s.v, !dt || s.caido ? 'nada' : s.grind ? 'borde' : s.aire ? 'aire' : 'piso', s.grind?.spot.baranda || Boolean(s.grind?.spot.coping));
    seguirConCamara(s, terreno, dt);
    const punta = lugar && !s.grind && !s.aire && !s.caido && !luego ? lugar.punta : null;
    pantalla.senal(ahora, punta && enPantalla(punta.x, punta.y + 0.35, punta.z));
    if (!niveles.actual()) {
      const cerca = buscadas.reduce((a, c) => { const d = Math.hypot(c.x - s.x, c.z - s.z); return !a || d < a.d ? { c, d } : a; }, null), ve = cerca && enPantalla(cerca.c.x, cerca.c.y + 0.5, cerca.c.z);
      pantalla.busca(ve, cerca && !ve ? aQueLado(s, cerca.c.x, cerca.c.z) : 0, cerca ? Math.round(cerca.d) : 0);
      pantalla.estado(partida ? partida.p.tiempo : null, partida ? partida.p.vida : null, s.energia, s.cansado);
      if ((relojMapa -= dt || 0.016) <= 0) { relojMapa = MAPA_CADA; mapa.pintar(s, carrera.spots, buscadas, segundos); }
    } else { pantalla.busca(null, 0, 0); pantalla.estado(null, null, null, false); }
  }

  await ceder();
  rebuildAvatar();
  prepararDibujo();
  dibujar(s, { empuja: false, carga: 0 }, 0, terreno);
  applyQuality();
  resizeRenderer();
  seguirConCamara(s, terreno, 0, true);
  presentar();
  await ceder();
  await prepararEscena();
  encenderReflejos();
  let ultimo = performance.now();
  function animar(ahora) {
    requestAnimationFrame(animar);
    const dt = Math.min(0.05, Math.max(0, (ahora - ultimo) / 1000));
    ultimo = ahora;
    if (document.hidden || window.grindlabJuego.pausa) return;
    pantalla.control(mandos.control.leer(dt));
    paso(pantalla.enPausa() ? 0 : dt, ahora / 1000);
    medirCuadro(dt, true);
    renderer.render(scene, camera);
  }
  window.addEventListener('resize', () => { resizeRenderer(); });
  // Para las pruebas: avanzar a mano, sin depender del reloj
  window.grindlabJuego = { s, fisica, pide, saltar, pedirTruco, pausa: false, foto([x, y, z, a, b, c]) { camera.position.set(x, y, z); camera.lookAt(a, b, c); camera.fov = 55; camera.updateProjectionMatrix(); renderer.render(scene, camera); return renderer.info.render; }, jugar, menu, partida: () => partida, mision: () => mision, carrera, terreno, total: () => total, niveles: () => niveles, avanzar(seg) { for (let t = 0; t < seg - 1e-6; t += 1 / 60) paso(1 / 60, performance.now() / 1000); renderer.render(scene, camera); } };
  requestAnimationFrame(animar);
  setTimeout(quitarPortada, 120);
}
