/* Los mandos, iguales en los tres: la izquierda mueve y apunta, un botón por familia de trucos, uno para saltar, uno para BS, y la cámara aparte.
   Teléfono: joystick, botones (se desliza desde el botón para apuntar) y arrastrar en lo libre para la cámara. Computador: flechas, letras y mouse.
   Control de consola: palancas y botones. Deja en `pide` lo que se quiere, y avisa con alSaltar(carga) y alTruco(clave, especial). */
import { elegirTruco } from './trucos.js';

export const pide = { dobla: 0, empuja: false, frena: false };
const TECLAS = { KeyA: 'soul', KeyW: 'topside', KeyD: 'frame', KeyE: 'negative' };
const CARGA = 420, LARGO = 22, RADIO = 52, SEGUIDO = 380, FRENO = 180; // ms hasta el salto más alto; px que ya apuntan; px del joystick; ms entre dos toques; ms antes de que ↓ frene
const GIRO_DEDO = 0.0075, GIRO_PALANCA = 2.8; // radianes por px, y por segundo

export function conectarMandos({ izquierda, palanca, derecha, botones, alSaltar, alTruco, alReiniciar, alMirar, alCentrar, alLista, alGuia, alCerrado, tiene, enMenu, alMover, alElegir, alPausa }) {
  const teclas = new Set();
  let desde = 0, palo = null, frenar = 0, bsFijo = false, ultimo = { familia: '', cuando: 0 };
  const cargar = () => { desde = performance.now(); }, cuanto = () => (desde ? Math.min(1, (performance.now() - desde) / CARGA) : 0);
  const soltar = () => { if (desde) alSaltar(cuanto()); desde = 0; }, olvidar = () => { desde = 0; };
  function grindear(familia, dx, dy, bs) {
    const ahora = performance.now(), doble = ultimo.familia === familia && ahora - ultimo.cuando < SEGUIDO, sale = elegirTruco(familia, dx, dy, { bs, doble, tiene });
    if (!sale) { olvidar(); alCerrado(familia); return; } // esa familia todavía no se gana
    const { clave, especial, direccion } = sale;
    ultimo = { familia: especial ? '' : familia, cuando: ahora };
    olvidar();
    alGuia(familia, bs, especial ? null : direccion);
    alTruco(clave, especial);
  }
  const quietoElPalo = () => { palo = null; palanca.style.transform = ''; Object.assign(pide, { dobla: 0, empuja: false, frena: false }); };

  /* --- Teclado y mouse --- */
  const flecha = (a, b) => (teclas.has(a) ? 1 : 0) - (teclas.has(b) ? 1 : 0);
  function leerTeclas() {
    pide.dobla = flecha('ArrowRight', 'ArrowLeft'); pide.empuja = teclas.has('ArrowUp');
    if (!teclas.has('ArrowDown')) { clearTimeout(frenar); pide.frena = false; }
  }
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Con una tarjeta abierta, las flechas eligen y Espacio o Enter aceptan
    if (enMenu() && ['ArrowUp', 'ArrowDown', 'Space', 'Enter'].includes(e.code)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.code.startsWith('Arrow')) alMover(e.code === 'ArrowDown' ? 1 : -1); else if (!e.repeat) alElegir();
      return;
    }
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) alPausa(); return; }
    if (!(e.code.startsWith('Arrow') || ['Space', 'KeyR', 'KeyQ', 'KeyC', 'KeyT'].includes(e.code) || TECLAS[e.code])) return;
    e.preventDefault(); e.stopImmediatePropagation(); // los atajos del visor no van aquí
    if (e.repeat) return;
    teclas.add(e.code);
    if (e.code === 'Space') cargar();
    else if (e.code === 'KeyR') alReiniciar();
    else if (e.code === 'KeyQ') alGuia('frame', true, null);
    else if (e.code === 'KeyC') alCentrar();
    else if (e.code === 'KeyT') alLista();
    else if (e.code === 'ArrowDown') { clearTimeout(frenar); frenar = setTimeout(() => { pide.frena = true; }, FRENO); } // un toque solo apunta
    else if (TECLAS[e.code]) grindear(TECLAS[e.code], flecha('ArrowRight', 'ArrowLeft'), flecha('ArrowDown', 'ArrowUp'), teclas.has('KeyQ'));
    leerTeclas();
  }, true);
  window.addEventListener('keyup', e => { teclas.delete(e.code); if (e.code === 'Space') soltar(); leerTeclas(); }, true);
  window.addEventListener('blur', () => { teclas.clear(); clearTimeout(frenar); olvidar(); quietoElPalo(); });

  /* --- Dedos --- */
  izquierda.addEventListener('pointerdown', e => { if (palo) return; palo = { id: e.pointerId, x: e.clientX, y: e.clientY }; izquierda.setPointerCapture(e.pointerId); });
  izquierda.addEventListener('pointermove', e => {
    if (!palo || palo.id !== e.pointerId) return;
    const dx = e.clientX - palo.x, dy = e.clientY - palo.y, k = Math.min(1, RADIO / (Math.hypot(dx, dy) || 1)), x = dx * k / RADIO, y = dy * k / RADIO;
    palanca.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    pide.dobla = Math.abs(x) < 0.16 ? 0 : x; pide.empuja = y < -0.55; pide.frena = y > 0.6;
  });
  ['pointerup', 'pointercancel'].forEach(t => izquierda.addEventListener(t, e => { if (palo && palo.id === e.pointerId) quietoElPalo(); }));

  let arrastre = null;
  derecha.addEventListener('pointerdown', e => { if (arrastre) return; arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY }; derecha.setPointerCapture(e.pointerId); });
  derecha.addEventListener('pointermove', e => {
    if (!arrastre || arrastre.id !== e.pointerId) return;
    alMirar((e.clientX - arrastre.x) * GIRO_DEDO, (e.clientY - arrastre.y) * GIRO_DEDO);
    arrastre.x = e.clientX; arrastre.y = e.clientY;
  });
  ['pointerup', 'pointercancel'].forEach(t => derecha.addEventListener(t, e => { if (arrastre && arrastre.id === e.pointerId) arrastre = null; }));
  derecha.addEventListener('dblclick', alCentrar);

  // Cada botón sigue a su propio dedo. Sale apenas se sabe hacia dónde va, o al soltarlo si no se movió
  for (const boton of botones) {
    const { boton: que } = boton.dataset;
    let dedo = null;
    boton.addEventListener('contextmenu', e => e.preventDefault());
    boton.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (que === 'bs') { bsFijo = !bsFijo; alGuia('frame', bsFijo, null); return; }
      if (dedo) return;
      dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, hecho: false };
      boton.setPointerCapture(e.pointerId); boton.classList.add('apretado');
      if (que === 'salta') cargar(); else alGuia(que, bsFijo, null);
    });
    boton.addEventListener('pointermove', e => {
      if (!dedo || dedo.id !== e.pointerId || dedo.hecho || que === 'salta') return;
      const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y, largo = Math.hypot(dx, dy);
      if (largo < LARGO) return;
      dedo.hecho = true;
      grindear(que, dx / largo, dy / largo, bsFijo);
    });
    const termina = (e, vale) => {
      if (!dedo || dedo.id !== e.pointerId) return;
      const { hecho } = dedo;
      dedo = null; boton.classList.remove('apretado');
      if (que === 'salta') { if (vale) soltar(); else olvidar(); } else if (vale && !hecho) grindear(que, 0, 0, bsFijo);
    };
    boton.addEventListener('pointerup', e => termina(e, true));
    boton.addEventListener('pointercancel', e => termina(e, false));
  }
  const control = conectarControl({ enMenu, alMover, alElegir, alPausa, alMirar, alCentrar, alLista, alGuia, grindear, cargar, soltar, olvidar });
  return { cargando: cuanto, control };
}

/* El control de consola. El navegador no avisa cuando se aprieta algo: hay que mirarlo en cada cuadro, con leer().
   Los botones van por su lugar y no por su letra: abajo, derecha, izquierda y arriba son 0, 1, 2 y 3 en todas las marcas. */
const MUERTA = 0.22;
const MARCAS = [
  [/057e|nintendo|joy-con|pro controller/i, { salta: 'B', frame: 'A', soul: 'Y', topside: 'X', negative: 'R', bs: 'L', frena: 'ZL', empuja: 'ZR', lista: '−' }],
  [/054c|playstation|dualshock|dualsense|^wireless controller/i, { salta: '✕', frame: '○', soul: '□', topside: '△', negative: 'R1', bs: 'L1', frena: 'L2', empuja: 'R2', lista: 'Share' }],
  [/./, { salta: 'A', frame: 'B', soul: 'X', topside: 'Y', negative: 'RB', bs: 'LB', frena: 'LT', empuja: 'RT', lista: 'View' }]
];
const DE_FAMILIA = { 1: 'frame', 2: 'soul', 3: 'topside', 5: 'negative' };
function conectarControl({ enMenu, alMover, alElegir, alPausa, alMirar, alCentrar, alLista, alGuia, grindear, cargar, soltar, olvidar }) {
  let antes = [], mandando = false, actual = null, inclinada = 0;
  function elegido() {
    let todos = [];
    try { todos = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.axes.length >= 2 && g.buttons.length >= 4); } catch { /* la página que lo contiene no deja usarlo */ }
    return todos.find(g => g.mapping === 'standard') || todos[0] || null;
  }
  const eje = (v = 0) => (Math.abs(v) < MUERTA ? 0 : Math.max(-1, Math.min(1, Math.sign(v) * (Math.abs(v) - MUERTA) / (1 - MUERTA))));
  return {
    // Devuelve las letras de sus botones, o null si no hay ninguno conectado
    leer(dt) {
      actual = elegido();
      if (!actual) {
        if (mandando) Object.assign(pide, { dobla: 0, empuja: false, frena: false });
        if (antes[0]) olvidar();
        antes = []; mandando = false;
        return null;
      }
      const { axes, buttons } = actual, fuerza = n => buttons[n]?.value || 0, baja = n => Boolean(buttons[n]?.pressed), recien = n => baja(n) && !antes[n];
      const x = (baja(15) ? 1 : 0) - (baja(14) ? 1 : 0) || eje(axes[0]), y = (baja(13) ? 1 : 0) - (baja(12) ? 1 : 0) || eje(axes[1]);
      const quiere = { dobla: x, empuja: y < -0.55 || fuerza(7) > 0.3, frena: fuerza(6) > 0.3 }, algo = Boolean(x || quiere.empuja || quiere.frena);
      if (algo || mandando) Object.assign(pide, quiere); // quieto no le quita el mando al dedo ni al teclado
      mandando = algo;
      const sube = y > 0.55 ? 1 : y < -0.55 ? -1 : 0, movio = sube && sube !== inclinada;
      inclinada = sube;
      if (enMenu()) { // en una tarjeta: arriba y abajo eligen, el botón de saltar acepta
        if (movio) alMover(sube);
        if (recien(0)) alElegir(); else if (recien(1) || recien(9)) alPausa();
        antes = buttons.map(b => b.pressed);
        return MARCAS.find(([cual]) => cual.test(actual.id || ' '))[1];
      }
      const cx = eje(axes[2]), cy = eje(axes[3]);
      if (cx || cy) alMirar(cx * Math.abs(cx) * GIRO_PALANCA * dt, cy * Math.abs(cy) * GIRO_PALANCA * 0.7 * dt);
      for (const n in DE_FAMILIA) if (recien(n)) grindear(DE_FAMILIA[n], x, y, baja(4));
      if (recien(4)) alGuia('frame', true, null);
      if (recien(0)) cargar();
      if (!baja(0) && antes[0]) soltar();
      if (recien(8)) alLista();
      if (recien(9)) alPausa();
      if (recien(11)) alCentrar();
      antes = buttons.map(b => b.pressed);
      return MARCAS.find(([cual]) => cual.test(actual.id || ' '))[1];
    },
    vibrar(ms, fuerte) { try { actual?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: fuerte, weakMagnitude: fuerte })?.catch?.(() => {}); } catch { /* no vibra */ } }
  };
}
