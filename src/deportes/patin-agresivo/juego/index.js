/* El juego (interruptor `juego`, página /juego): una prueba de concepto. Un parque, un tutorial por niveles y, al terminarlo, moverse libre y grindear con las cuatro familias de trucos.
   Guarda solo el avance del tutorial, en su propia clave: nunca toca nada del visor.
   fisica.js mueve, dibujo.js muestra, mandos.js escucha, puntos.js cuenta y niveles.js dice qué se practica y qué se gana. */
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
import { animarParque, cambiarParque } from '../../../comun/parque/parques.js';
import { getTrickVersion } from '../estado/lista-trucos.js';
import { nombreConPostura } from '../estado/nombres.js';
import { nivelDe } from '../estado/tipos.js';
import { alAterrizar, alCambiar, alDespegar, alEnganchar, centrarCamara, dibujar, dibujarEnElSuelo, enPantalla, levantarse, moverCamara, prepararDibujo, seguirConCamara, soltarse } from './dibujo.js';
import { crearFisica } from './fisica.js';
import { conectarMandos, pide } from './mandos.js';
import { crearNiveles, FINAL, GRUPOS, grupoDe, NIVELES } from './niveles.js';
import { armarPantalla } from './pantalla.js';
import { crearPuntos } from './puntos.js';
import { crearTerreno } from './terreno.js';
import { FAMILIAS, partirClave, SOUL } from './trucos.js';

const CLAVE = 'grindlab-juego-avance', LENTO = 0.35, RESPIRO = 0.9; // cuánto se frena el tiempo en el primer truco; segundos entre un logro y lo que sigue
const EN_EL_SUELO = 1.9, ANTES = 0.28; // segundos tirado; y cuánto antes de caer ya se puede pedir el salto siguiente
const fichaDe = clave => { const { id, variacion } = partirClave(clave), t = getTrickVersion(id, variacion); return { nombre: nombreConPostura(t, variacion).replace(/ ?\(.*$/, ''), nivel: nivelDe(t) }; };

export async function iniciarJuego() {
  cambiarParque('neon');
  Object.assign(state, { playing: true, studyPose: false, switchUpActive: false, startMode: 'regular', entryMode: 'direct', exitSpin: 0, legCollision: true });
  const terreno = crearTerreno(), fisica = crearFisica(terreno), { s } = fisica, puntos = crearPuntos(fichaDe);
  let niveles = crearNiveles(readStorageRecord(CLAVE, 'tu avance'));
  const nombreDe = clave => fichaDe(clave).nombre, guardar = () => { if (!niveles.libre()) escribir(CLAVE, niveles.guardar(), 'tu avance', true); };
  // La pantalla siempre le pregunta al avance de ahora: "Empezar de nuevo" lo cambia entero
  const pantalla = armarPantalla(nombreDe, new Proxy({}, { get: (_, que) => niveles[que] }), NIVELES.length);
  let total = 0, tirado = 0, pendiente = null, lugar = null, rodando = 0, intento = false, luego = null;
  const seguro = { ...fisica.partida };
  s.truco = SOUL;

  /* --- El tutorial: dónde se practica cada paso y qué se dice al cumplirlo --- */
  const poner = donde => { fisica.poner(donde); seguirConCamara(s, terreno, 0, true); };
  function volver() { levantarse(); puntos.cae(); rodando = 0; intento = false; pendiente = null; poner(lugar || fisica.partida); }
  // Deja el parque listo para el paso de ahora. Si se practica en un obstáculo, parte frente a él
  function preparar(mover = true) {
    const paso = niveles.actual(), antes = lugar;
    lugar = paso?.en ? fisica.frenteA(paso.en) : null;
    Object.assign(fisica.ajustes, { equilibrio: paso ? paso.equilibrio ?? 0.7 : 1, parte: paso?.parte ?? fisica.parteNormal, carril: Boolean(lugar), muros: !paso });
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
      if (nuevo.que === 'avanza') { pantalla.actualizar(); pantalla.logro('¡Eso!'); }
      if (nuevo.que === 'casi') pantalla.pista(nuevo.dice);
      if (nuevo.que === 'paso') { pantalla.logro('¡Bien!'); despues(preparar); }
      if (nuevo.que === 'truco') { pantalla.logro(`Ganaste ${nombreDe(nuevo.clave)}`, FAMILIAS[grupoDe(nuevo.clave)]?.nombre || 'Frame BS'); pantalla.actualizar(); }
      if (nuevo.que === 'nivel') { pantalla.logro(`Nivel ${niveles.nivel()} listo`); despues(() => tarjetaNivel({ lema: `Nivel ${niveles.nivel() + 1} · Ganaste`, titulo: NIVELES[niveles.nivel()].gana })); }
      if (nuevo.que === 'final') despues(() => pantalla.tarjeta({ lema: 'Tutorial completo', titulo: 'Eres Rider', texto: FINAL, como: () => 'El parque es tuyo. Cada dos trucos que caigas de una familia, ganas uno nuevo.', boton: 'Patinar libre', alCerrar: preparar }));
      if (['paso', 'nivel', 'final', 'truco'].includes(nuevo.que)) guardar();
    }
  }
  function abrirTodo(si) { niveles.abrirTodo(si); luego = null; preparar(); if (!si && !niveles.listo()) tarjetaNivel(); }
  function presentar() {
    const todo = ['Ya sé jugar: abrir todo', () => abrirTodo(true)], cero = ['Empezar de nuevo', () => { niveles = crearNiveles(); guardar(); preparar(); tarjetaNivel({ otros: [todo] }); }];
    preparar();
    if (niveles.listo()) pantalla.tarjeta({ lema: 'Rider', titulo: 'Parque libre', texto: 'Cada dos trucos que caigas de una familia, ganas uno nuevo.', boton: 'Patinar', alCerrar: preparar, otros: [['Repetir el tutorial', cero[1]], todo] });
    else if (niveles.nivel() || niveles.paso()) tarjetaNivel({ lema: `Sigues en el nivel ${niveles.nivel() + 1}`, boton: 'Seguir', otros: [cero, todo] });
    else tarjetaNivel({ boton: 'Empezar', otros: [todo] });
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
    if (!s.grind && !s.aire) fisica.saltar(0.5);
  }
  function familiaCerrada(familia) {
    if (pantalla.cerrar()) return;
    const nivel = NIVELES.findIndex(n => n.pasos.some(p => GRUPOS[familia].includes(p.da)));
    pantalla.pista(`${FAMILIAS[familia].nombre} se gana en el nivel ${nivel + 1}`);
  }
  const reiniciar = () => { if (!pantalla.cerrar() && !luego) volver(); };
  const mandos = conectarMandos({ ...pantalla.zonas, tiene: clave => niveles.tiene(clave), alCerrado: familiaCerrada, alSaltar: saltar, alTruco: pedirTruco, alReiniciar: reiniciar, alMirar: moverCamara, alCentrar: centrarCamara, alLista: pantalla.cambiarLista, alGuia: pantalla.guia });
  pantalla.alReiniciar(reiniciar);
  pantalla.alAbrirTodo(() => abrirTodo(!niveles.libre()));

  const PASA = {
    salta() { alDespegar(); },
    engancha(a) { intento = true; mandos.control.vibrar(90, 0.35); puntos.engancha(a); alEnganchar(s); },
    cambia(a) { puntos.cambia(a); alCambiar(); },
    suelta(a) { puntos.suelta(a); alDespegar(); },
    aterriza(a) {
      alAterrizar(a.aire * 5);
      const linea = puntos.aterriza(a);
      if (linea) { total += linea.puntos; pantalla.puntos(linea.nombres.join(' + '), linea.puntos, total); }
      avisar({ ...a, que: 'aterriza' });
      if (linea?.trucos.length) { avisar({ que: 'linea', linea }); if (lugar && !luego) luego = { falta: RESPIRO, hacer: volver }; }
      if (pendiente && performance.now() < pendiente.hasta) saltar(pendiente.carga);
      pendiente = null;
    },
    cae(c) { mandos.control.vibrar(320, 0.9); tirado = 0; pendiente = null; puntos.cae(); soltarse(s, c, terreno.altura(s.x, s.z, s.y), 1 / 60); pantalla.caida(c.porque); },
    roza() {}
  };
  function paso(dt, segundos) {
    const ahora = Boolean(lugar && !luego && fisica.alAlcance());
    if (ahora && niveles.actual()?.lento && !niveles.cuenta()) dt *= LENTO;
    if (s.caido) {
      tirado += dt;
      dibujarEnElSuelo(dt);
      if (tirado >= EN_EL_SUELO) { if (lugar) volver(); else { levantarse(); poner(seguro); } }
    } else {
      fisica.avanzar(pide, dt).forEach(a => PASA[a.que](a));
      if (s.grind) puntos.desliza(dt);
      if (!s.caido) {
        if (!s.aire && !s.grind && s.normal.y > 0.999 && terreno.libre(s.x, s.z, s.y, 0.9)) Object.assign(seguro, { x: s.x, z: s.z, rumbo: s.rumbo });
        if (dt) avisar({ que: 'cuadro', s, pide, dt });
        // Se pasó del obstáculo sin engancharse: otra vez desde el comienzo
        if (lugar && !luego && !s.aire && !s.grind) { rodando += dt; if (lugar.dir * (s.z - lugar.fin) > -1.5 && rodando > 0.5) { if (!intento) pantalla.pista('Se pasó. Otra vez: aprieta al ver el “¡Ahora!”'); volver(); } }
        dibujar(s, { empuja: Math.cos(s.vuelta) > 0.8 && !pide.frena && (s.v < 4 || (pide.empuja && s.v < 7)), carga: s.aire ? 0 : mandos.cargando() }, dt);
      }
    }
    if (luego && !s.caido && (luego.falta -= dt) <= 0) { const { hacer } = luego; luego = null; hacer(); }
    pantalla.linea(puntos.actual(), s.grind && !s.caido && fisica.ajustes.equilibrio ? s.grind.eq : null);
    pasoRostro(dt);
    updateDust(dt, segundos);
    animarParque(segundos);
    seguirConCamara(s, terreno, dt);
    const punta = lugar && !s.grind && !s.aire && !s.caido && !luego ? lugar.dir > 0 ? lugar.spot.z0 + 0.6 : lugar.spot.z1 - 0.6 : null;
    pantalla.senal(ahora, punta === null ? null : enPantalla(lugar.spot.x, terreno.canto(lugar.spot, punta) + 0.35, punta));
  }

  await ceder();
  rebuildAvatar();
  prepararDibujo();
  dibujar(s, { empuja: false, carga: 0 }, 0);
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
  window.grindlabJuego = { s, fisica, pide, saltar, pedirTruco, pausa: false, total: () => total, niveles: () => niveles, avanzar(seg) { for (let t = 0; t < seg - 1e-6; t += 1 / 60) paso(1 / 60, performance.now() / 1000); renderer.render(scene, camera); } };
  requestAnimationFrame(animar);
  setTimeout(quitarPortada, 120);
}
