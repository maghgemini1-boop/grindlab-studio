/* Una vuelta para grabar: toma prestada la escena tal como está (truco o combo, patinador, parque, luces y cámara), la hace
   correr una vez con la forma del video y al soltarla deja todo donde estaba. Va de la aproximación a la salida, sin llegar
   al cambio de vuelta. Quien codifica está en grabador.js. */
import * as THREE from 'three';
import { deporte } from '../base/deporte.js';
import { devolverLienzo, prestarLienzo } from '../base/calidad.js';
import { altoDeTalla, headPivot, talla } from '../avatar/esqueleto.js';
import { activeCamKeys, asentarEncuadre, cam, copiarCamara, encuadre, pies, updateCamera, volverCamara } from '../camara/camara.js';
import { distanciaQueCabe } from '../camara/cabe.js';
import { camaraQuieta, cineParaVideo, copiarCine, volverCine } from '../camara/cine.js';
import { copiarDron, dronParaVideo, volverDron } from '../camara/dron.js';
import { state } from '../estado/estado.js';
import { camera, canvas, renderer, scene } from '../parque/escena.js';
import { smoothstep } from '../util/matematica.js';
import { crearRotulo, FORMATOS } from './rotulo.js';

/* Lo que pone el deporte (ver conectarGrabar en grabar.js):
   pasoEscena(dt, seg, ritmo)          avanza la escena un cuadro, sin dibujarla
   segundosEntre(desde, hasta, ritmo)  cuánto demora ese tramo de la vuelta
   leerFicha()                         { nombre, nivel, cadena }, lo que dice la ficha en este momento
   prestar()                           apaga lo que no debe pasar en un video; devuelve cómo dejarlo igual que antes */
export const enVideo = { pasoEscena() {}, segundosEntre: () => 1, leerFicha: () => ({ nombre: '', nivel: null, cadena: [] }), prestar: () => () => {}, banca: null };
const dibujarEscena = () => renderer.render(scene, camera);

const SIN_LETRAS = { leer: () => 0, pintar() {} };
const DESDE = 0.06, HASTA = 0.965;           // parte de la vuelta que se graba
// Los momentos de la vuelta (cámara lenta, y con la cámara quieta cuándo entra y sale del cuadro) son de cada deporte: deporte.momentos()
const BORDE = 0.07;                          // en cuánto se frena y en cuánto se suelta la cámara lenta
const LENTO = 0.4, MENOS_LENTO = 0.85, TOPE = 12; // cámara lenta: cuánto baja, y segundos que no conviene pasar (un combo largo se frena menos)
const BAJA = 0.05;                           // con la cámara quieta y de pie, cuánto se baja la imagen (parte del alto)
const AIRE = 0.012;                          // aire bajo el nombre (parte del alto)
const CORONA = 0.3, SUELA = 0.12, PUNTA = 0.16, CANA = 0.22; // en metros: de la cabeza hacia arriba, y del patín hacia abajo, hacia la cámara y hacia arriba
const CABEZA = 0.63, RUEDAS = 0.05;          // en el cuadrado, a qué parte del ancho va la cabeza, al lado del nombre; y aire extra bajo los patines en la toma de los pies
const LADO = 0.04, BAJADA = 0.87, MAS_CHICO = 0.6; // con la cámara quieta: orilla libre a cada lado, hasta dónde bajan los patines al salir (de pie), y cuánto se puede achicar
const DE_SIEMPRE = 1.015;                    // altoDeTalla() del cuerpo de siempre
const CORTE = 0.6;                           // si la cámara se mueve más que esto en un cuadro, cambió de toma

/* Hasta dónde llega el patinador en la imagen, de 0 a 1 (0 = arriba y a la izquierda): la coronilla y la rueda que se ve
   más abajo. Cada patín se mira por separado: de cerca, el de adelante cae mucho más abajo que el otro. */
const _punto = new THREE.Vector3(), _hacia = new THREE.Vector3(), _camara = new THREE.Vector3();
function medirCuerpo(soloPies = false) {
  const caja = { arriba: 9, abajo: -9, izq: 9, der: -9, cabeza: 0, delante: true };
  const sumar = () => {
    _punto.project(camera);
    const x = (_punto.x + 1) / 2, y = (1 - _punto.y) / 2;
    if (Math.abs(_punto.z) > 1) caja.delante = false;
    caja.arriba = Math.min(caja.arriba, y); caja.abajo = Math.max(caja.abajo, y);
    caja.izq = Math.min(caja.izq, x); caja.der = Math.max(caja.der, x);
    return x;
  };
  camera.updateMatrixWorld();
  pies.leer();
  if (!soloPies) { headPivot.getWorldPosition(_punto).y += CORONA * talla.cabeza; caja.cabeza = sumar(); }
  [pies.a, pies.b].forEach(pie => {
    _hacia.subVectors(camera.position, pie).setY(0).setLength(PUNTA);
    _punto.copy(pie).add(_hacia).y -= SUELA;
    sumar();
    if (soloPies) { _punto.copy(pie).y += CANA; sumar(); }
  });
  return caja;
}

/* El patinador entero en lo que dejan libre el nombre y las orillas del formato. La imagen sube o baja sola para que quede
   al medio de ese espacio: según el obstáculo y la toma, el cuerpo cae más arriba o más abajo. Si no cabe, se achica. */
function crearEncuadre(formato, ancho, alto, rotulo) {
  const { abajo, arriba, marca } = FORMATOS[formato], depie = alto > ancho, piso = 1 - abajo - marca;
  const fondo = depie ? 1 - abajo : piso; // de aquí no bajan los patines ni al caer; de pie pueden pasar un instante junto a la marca
  // De pie el nombre va encima del patinador; en los otros formatos queda a un lado y le pasa por el costado
  const techo = () => { const hasta = rotulo.leer(); return depie ? hasta + AIRE : arriba + 0.03; };
  const { clamp } = THREE.MathUtils, achicar = (v, cuanto) => 0.5 + (v - 0.5) * cuanto;
  const poner = () => { asentarEncuadre(); updateCamera(0); };
  Object.assign(encuadre, { video: [ancho, alto], lejos: depie ? 1.2 : 1.15, corre: 0, escala: 1, achica: 1, cabe: distanciaQueCabe((piso - techo()) * alto, alto) * Math.max(1, altoDeTalla() / DE_SIEMPRE), sube: 0 });

  /* Con la cámara quieta la imagen no se mueve. Se mira antes la vuelta, de la llegada a la salida, y se elige un encuadre
     que sirva para toda: la cabeza bajo el nombre, los patines sobre la orilla y nada fuera por los lados. De pie, al salir puede pasar por la
     franja de abajo: dejarlo entero sobre ella lo haría ver demasiado chico. */
  function acomodarQuieta() {
    const base = depie ? BAJADA : fondo, { entra, sale } = deporte.momentos();
    const todo = { arriba: 9, abajo: -9, izq: 9, der: -9 };
    let alto0 = 0;
    for (let p = DESDE; p <= sale; p += 0.02) {
      deporte.dibujar(p);
      const c = medirCuerpo();
      alto0 = Math.max(alto0, techo());
      if (!c.delante || (p < entra && (c.izq < 0 || c.der > 1))) continue; // al llegar puede venir de fuera del cuadro
      ['arriba', 'izq'].forEach(k => { todo[k] = Math.min(todo[k], c[k]); });
      ['abajo', 'der'].forEach(k => { todo[k] = Math.max(todo[k], c[k]); });
    }
    deporte.dibujar(0);
    if (todo.arriba > 1) return;
    const cuanto = clamp(Math.min((base - alto0) / (todo.abajo - todo.arriba), (1 - LADO * 2) / (todo.der - todo.izq)), MAS_CHICO, 1);
    const [a, b, i, d] = [todo.arriba, todo.abajo, todo.izq, todo.der].map(v => achicar(v, cuanto));
    encuadre.achica = cuanto;
    encuadre.sube = Math.min(Math.max(depie ? -BAJA : 0, b - base), a - alto0) * alto;
    encuadre.corre = Math.min(Math.max(0, d - (1 - LADO)), i - LADO) * ancho;
  }
  function acomodar(dt) {
    if (state.camFixed) {
      if (dt) { rotulo.leer(); return; }
      if (camaraQuieta()) acomodarQuieta();
      else encuadre.sube = depie ? -BAJA * alto : 0; // en Estudio, quieta para mirar una pose: se respeta tal cual
      poner();
      return;
    }
    const corte = !dt || _camara.distanceTo(camera.position) > CORTE, dePies = state.camPreset === 'feet', deCara = state.camPreset === 'face';
    _camara.copy(camera.position);
    if (corte) { encuadre.achica = 1; poner(); }
    const cuerpo = medirCuerpo(dePies), cielo = techo(), { offsetX = 0, offsetY = 0 } = (camera.view && camera.view.enabled && camera.view) || {}, ya = offsetY / alto;
    const suelo = fondo - (dePies && !depie ? RUEDAS : 0), seguir = (va, meta) => (corte ? meta : va + (meta - va) * (1 - Math.pow(0.93, dt * 60)));
    // Si no cabe se achica al tiro, y después vuelve de a poco
    const antes = encuadre.achica, justo = deCara ? 1 : Math.min(1, antes * (suelo - cielo) / (cuerpo.abajo - cuerpo.arriba));
    encuadre.achica = Math.min(justo, antes + (justo - antes) * (1 - Math.pow(0.97, dt * 60)));
    const a = achicar(cuerpo.arriba + ya, encuadre.achica / antes), b = achicar(cuerpo.abajo + ya, encuadre.achica / antes);
    // Al medio de lo libre (o los patines abajo, si la toma es de los pies), sin apuro; pero nunca pasa del nombre ni del fondo
    const meta = deCara ? 0 : dePies ? b - (depie ? piso : suelo) : (a + b) / 2 - (cielo + piso) / 2, sube = seguir(encuadre.sube / alto, meta);
    encuadre.sube = Math.min(deCara ? sube : Math.max(sube, b - suelo), a - cielo) * alto;
    if (ancho === alto && !dePies) encuadre.corre = seguir(encuadre.corre / ancho, achicar(cuerpo.cabeza + offsetX / ancho, encuadre.achica / antes) - CABEZA) * ancho;
    poner();
  }
  return Object.assign(acomodar, { techo });
}
const direccionWeb = () => (/^https?:$/.test(window.location.protocol) && !window.claude ? window.location.host.replace(/^www\./, '') : '');

// Lo que se ve ahora mismo, recortado a la forma del video: ocupa el avance mientras se prepara la grabación
export function copiarPantalla(lienzo, ancho, alto) {
  lienzo.width = ancho;
  lienzo.height = alto;
  dibujarEscena();
  const e = Math.max(ancho / canvas.width, alto / canvas.height), w = canvas.width * e, h = canvas.height * e;
  const ctx = lienzo.getContext('2d', { alpha: false });
  if (ctx) ctx.drawImage(canvas, (ancho - w) / 2, (alto - h) / 2, w, h);
}

/* Con la cámara quieta: ¿se ve entero, y sin pasar detrás del nombre? Antes del salto se espera a que entre, y después de la
   salida se corta apenas se va: el video se repite, y terminaría con el parque vacío. */
const seVe = ({ arriba, abajo, izq, der, delante }, cielo) => delante && izq > 0.02 && der < 0.98 && arriba > cielo && abajo < 0.98;

/* Una toma de la banca, para usar de metraje: sin letras encima, con el encuadre que se ve en pantalla, durante los segundos pedidos. Todo
   parte de nuevo al grabar, así cada acción sale completa. Lo del deporte llega en enVideo.banca: activa(), empezar(), segundos(),
   ancho() en metros, y cuadro(u, segundos), que se llama antes de cada cuadro y puede mover la cámara (u: de 0 a 1) */
export function tomarBanca({ lienzo, ancho, alto, lenta, alAvanzar, de = enVideo.banca }) {
  const antes = { camara: copiarCamara(), encuadre: { ...encuadre } }, total = de.segundos(), ritmo = lenta ? 0.5 : 1;
  let pasado = 0, seg = performance.now() / 1000, partio = false;
  const soltar = () => {
    Object.assign(encuadre, antes.encuadre);
    volverCamara(antes.camara);
    devolverLienzo();
    asentarEncuadre();
    enVideo.pasoEscena(0, seg);
    dibujarEscena();
  };
  try {
    activeCamKeys.clear();
    prestarLienzo(ancho, alto);
    Object.assign(encuadre, { video: [ancho, alto], ...(de.comoSeVe ? { limpia: true } : { lejos: 1, sube: 0, corre: 0, piso: 0, cabe: 0, escala: 1, achica: 1 }) });
    // Angosto, se aleja lo que haga falta para que quepan los dos; si no, se respeta lo que se ve
    cam.radius = Math.max(cam.radius, de.ancho() / 2 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * ancho / alto) + 0.35);
    de.empezar();
    de.cuadro(0, 0);
    enVideo.pasoEscena(0, seg);
    asentarEncuadre();
    updateCamera(1);
    const ctx = lienzo.getContext('2d', { alpha: false });
    return {
      avanzar(dt) {
        if (partio) de.cuadro(Math.min(1, (pasado + dt) / total), (pasado + dt) * ritmo);
        if (partio) enVideo.pasoEscena(dt * ritmo, seg += dt * ritmo);
        partio = true;
        pasado += dt;
        alAvanzar(Math.min(0.99, pasado / total));
        return pasado < total;
      },
      pintar() { dibujarEscena(); ctx.drawImage(canvas, 0, 0, ancho, alto); },
      soltar
    };
  } catch (error) {
    soltar();
    throw error;
  }
}
/* limpia: para usarla de metraje (Rodaje): sin letras, y con el mismo encuadre que se ve en pantalla. alPartir: se llama al empezar la vuelta.
   tomas: objeto donde quedan las tomas de Cine, para repetirlas si se graba de nuevo. alAvanzar(parte): de 0 a 1. */
export function tomarEscena({ lienzo, formato, ancho, alto, lenta, tomas, alAvanzar, limpia = false, cae = false, alPartir = () => {} }) {
  const antes = { estado: {}, camara: copiarCamara(), cine: copiarCine(), dron: copiarDron(), devolver: enVideo.prestar() };
  let acomodar = null;
  ['progress', 'playing', 'studyPose', 'speed', 'freeRide'].forEach(k => { antes.estado[k] = state[k]; });
  let freno = 1, seg = performance.now() / 1000, pasado = 0, total = 1, partio = false;
  // Se frena durante el salto y se suelta al bajarse
  const { entra, sale, lentoDesde, lentoHasta } = deporte.momentos();
  const ritmo = p => 1 - (1 - freno) * smoothstep(lentoDesde, lentoDesde + BORDE, p) * (1 - smoothstep(lentoHasta - BORDE, lentoHasta, p));
  const paso = dt => {
    const r = ritmo(state.progress);
    state.speed = r;
    enVideo.pasoEscena(dt, seg += dt * r, r);
    acomodar(dt);
  };
  const soltar = () => {
    Object.assign(state, antes.estado);
    antes.devolver();
    Object.assign(encuadre, { video: null, achica: 1, limpia: false, cae: false });
    volverCine(antes.cine);
    volverDron(antes.dron);
    volverCamara(antes.camara);
    devolverLienzo(); // calcula de nuevo el encuadre de la pantalla
    asentarEncuadre();
    document.getElementById('time-scrubber').value = Math.round(state.progress * 1000);
    deporte.dibujar(state.progress);
    enVideo.pasoEscena(0, seg);
    dibujarEscena();
  };
  try {
    activeCamKeys.clear();
    Object.assign(state, { progress: 0, playing: true, studyPose: false, speed: 1, freeRide: false });
    prestarLienzo(ancho, alto);
    deporte.dibujar(0); // también pone el nombre con que parte un combo
    const rotulo = limpia ? SIN_LETRAS : crearRotulo({ formato, ancho, alto, leer: enVideo.leerFicha, direccion: direccionWeb() });
    if (limpia) Object.assign(encuadre, { video: [ancho, alto], limpia, cae });
    acomodar = limpia ? Object.assign(() => {}, { techo: () => 0 }) : crearEncuadre(formato, ancho, alto, rotulo);
    if (!limpia || !state.camFixed) cineParaVideo(tomas); // quieta, ya está donde se la dejó
    alPartir();
    dronParaVideo(tomas);
    asentarEncuadre();
    updateCamera(1); // un segundo de una vez: llega ya acomodada al punto de partida, sin deslizarse
    acomodar(0);
    // Unos pasos sin grabar, para que la cámara y el cuerpo ya vengan en movimiento
    while (state.progress < DESDE) paso(1 / 30);
    while (state.camFixed && state.progress < entra && !seVe(medirCuerpo(), 0)) paso(1 / 30);
    const parte = state.progress;
    if (lenta) {
      const grind = enVideo.segundosEntre(lentoDesde + 0.04, lentoHasta - 0.04);
      freno = THREE.MathUtils.clamp(grind / Math.max(0.1, TOPE - enVideo.segundosEntre(parte, HASTA) + grind), LENTO, MENOS_LENTO);
    }
    total = enVideo.segundosEntre(parte, HASTA, ritmo);
    const ctx = lienzo.getContext('2d', { alpha: false });
    return {
      avanzar(dt) {
        if (partio) paso(dt);
        partio = true;
        pasado += dt;
        alAvanzar(Math.min(0.99, pasado / total));
        return state.progress < HASTA && !(state.camFixed && state.progress > sale && !seVe(medirCuerpo(), acomodar.techo()));
      },
      pintar() {
        dibujarEscena();
        ctx.drawImage(canvas, 0, 0, ancho, alto); // en el mismo turno: después el navegador borra el lienzo de la escena
        rotulo.pintar(ctx);
      },
      soltar
    };
  } catch (error) {
    soltar();
    throw error;
  }
}
