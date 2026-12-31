/* window.grindlab: maneja la app con guiones. Lo usan la página /rodaje y `npm run metraje` (ver METRAJE.md). Nunca está en la página pública.
   Lo común a todos los deportes va aquí: el parque, el personaje, la cámara y la toma. Lo de cada uno llega en `suyo`:
     id, lista()                 los trucos y lo que se les puede poner
     leer(guion)                 lo propio de un guion de truco, ya revisado
     poner(leido)                deja ese truco en pantalla, desde el principio
     congelar()                  la escena deja de avanzar sola; devuelve cómo soltarla
     caer                        pide que esta vuelta termine en el suelo, o null si aquí no se cae
     hojas: { abrir, limpiar }   abre o cierra la hoja de una sección, y deja la pantalla sin botones
     aparte                      opcional: [{ es(guion), poner, dejar, grabar, camara, ver, segundos }], lo que no es un truco (escenas, aéreos) */
import * as THREE from 'three';
import { devolver, elegibles, prestar } from '../duelo/avatares.js';
import { triggerDownload } from '../base/descargar.js';
import { activeCamKeys, applyCameraPreset, cam, desplazamiento, setCameraFixed } from '../camara/camara.js';
import { dejarQuieta } from '../camara/cine.js';
import { ladoDeCamara } from '../camara/lado.js';
import { isPlainRecord } from '../estado/almacen.js';
import { state } from '../estado/estado.js';
import { ponerToma } from '../interfaz/hoja-camara.js';
import { DIBUJO_DEL_PARQUE, elegirParque } from '../interfaz/selector-parque.js';
import { canvas } from '../parque/escena.js';
import { infoDe } from '../parque/medidas.js';
import { PARQUES, parque, spotsDelParque } from '../parque/parques.js';
import { grabarLienzo } from '../video/grabador.js';
import { FORMATOS } from '../video/rotulo.js';
import { copiarPantalla, tomarEscena } from '../video/toma-video.js';
import { fichaDe } from './caras.js';
import { CAMARAS, leerBase, luces, personajes } from './guion.js';
import { EN_RODAJE } from './modo.js';

const $ = id => document.getElementById(id), { degToRad: rad, radToDeg: deg, euclideanModulo } = THREE.MathUtils;
const vuelta = a => euclideanModulo(a + Math.PI, Math.PI * 2) - Math.PI, redondo = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
const elMio = () => elegibles()[0]; // el tuyo, aunque la toma lleve puesto otro
const copia = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const espera = ms => new Promise(listo => setTimeout(listo, ms));
export async function hasta(sirve, que) {
  for (let i = 0; i < 600; i++) { if (sirve()) return; await espera(100); }
  throw new Error(`Se demoró demasiado: ${que}`);
}
export async function irAlParque({ parque: id, luces: luz, lluvia }) {
  const telon = () => $('telon').classList.contains('visible');
  await hasta(() => !telon(), 'el parque');
  if (id !== parque.id) { elegirParque(id); await hasta(() => parque.id === id && !telon(), 'el parque'); }
  if (luz) document.querySelector(`#opciones-luces [data-luces="${luz}"]`).click();
  if (lluvia !== null && ($('btn-lluvia').getAttribute('aria-checked') === 'true') !== lluvia) $('btn-lluvia').click();
}
export const vestir = quien => { if (quien) prestar(quien.avatar); else devolver(); };

/* --- La cámara de un truco. Lo que se mueve con el mouse se cuenta desde la toma, así sirve igual en otro lado o en otro spot */
const NO_SE_AJUSTA = ['cine', 'dron', 'rostro'];
let base = { radius: 3.15 }, tomaPuesta = 'tres-cuartos';
const lado = () => (state.camFixed ? 1 : -ladoDeCamara());
function ponerCamara({ toma, angulo, altura, zoom, corre }) {
  tomaPuesta = toma;
  setCameraFixed(false);
  if (toma === 'quieta') { applyCameraPreset('34'); dejarQuieta(); } else ponerToma(CAMARAS.find(([id]) => id === toma)[2]);
  base = { ...cam };
  if (NO_SE_AJUSTA.includes(toma)) return;
  if (angulo !== undefined) cam.theta = lado() * rad(angulo);
  if (altura !== undefined) cam.phi = rad(90 - altura);
  if (zoom !== undefined) cam.radius = base.radius / zoom;
  if (corre) desplazamiento.fromArray(corre);
}
// Cómo quedó después de moverla, para escribirla en el guion. Cine, el dron y la cara mandan solos: al moverlas pasan a Tres cuartos
function leerCamaraPuesta() {
  const libre = NO_SE_AJUSTA.includes(tomaPuesta), c = {
    toma: libre ? 'tres-cuartos' : tomaPuesta, angulo: redondo(deg(vuelta(cam.theta * lado()))), altura: redondo(90 - deg(cam.phi)), zoom: redondo((libre ? 3.15 : base.radius) / cam.radius, 2),
    ...(!libre && desplazamiento.lengthSq() > 1e-4 ? { corre: desplazamiento.toArray().map(v => redondo(v, 2)) } : {})
  };
  if (libre) ponerCamara(c);
  return c;
}

/* --- Qué hay para poner hoy --- */
const nombreDeSpot = id => { const i = infoDe(id), b = document.querySelector(`#spot-opciones [data-val="${id}"]`); return i.rampa ? i.label : i.libre ? 'El piso' : (b && b.textContent.trim()) || i.label; };
function listaComun() {
  return {
    parques: Object.entries(PARQUES).map(([id, p]) => ({ id, nombre: p.nombre, dibujo: DIBUJO_DEL_PARQUE[id] })), personajes: personajes().map(a => a.nombre), luces: luces(), formatos: Object.entries(FORMATOS).map(([id, f]) => ({ id, nombre: f.nombre })),
    camaras: CAMARAS.map(([id, nombre]) => ({ id, nombre }))
  };
}

export function conectarMotor(suyo) {
  const aparte = suyo.aparte || [], spots = () => suyo.spots ? suyo.spots() : spotsDelParque();
  let puesto = null, antes = 1, alPasar = null, alMover = null, editando = null, cola = Promise.resolve();
  const enFila = hacer => { const turno = cola.then(hacer); cola = turno.catch(() => {}); return turno; }; // de a uno: poner algo a medio poner otra cosa los mezcla

  async function ponerlo(guion) {
    if (!isPlainRecord(guion)) throw new Error('El guion tiene que ser un objeto');
    if (guion.deporte && guion.deporte !== suyo.id) throw new Error(`Guion: es de ${guion.deporte}, y está abierto ${suyo.id}`);
    const otro = aparte.find(a => a.es(guion));
    aparte.forEach(a => { if (a !== otro) a.dejar(); });
    if (otro) {
      puesto = { otro, guion: await otro.poner(guion) };
      return { segundos: otro.segundos(), camara: null };
    }
    const g = leerBase(guion), truco = suyo.leer(guion); // antes de mover nada: si está mal escrito, todo queda igual
    puesto = null;
    if (suyo.antes) suyo.antes();
    await irAlParque(g);
    const donde = guion.spot === undefined ? truco.spot : guion.spot, hay = spots().filter(s => truco.spots.includes(s));
    if (!hay.includes(donde)) throw new Error(`Guion: ese truco no se puede en "${donde}". Puede ser: ${hay.join(', ')}`);
    vestir(g.personaje);
    state.playing = true;
    suyo.poner({ ...truco, spot: donde });
    ponerCamara(g.camara);
    antes = 1; // si se tiene que caer, desde la primera vuelta
    puesto = { guion: g };
    return { segundos: redondo(suyo.segundos()), spot: donde };
  }
  // Devuelve el video (un Blob mp4). alAvanzar recibe de 0 a 1
  async function grabarlo(guion, { alAvanzar = () => {}, liviano = false, senal = new AbortController().signal } = {}) {
    await ponerlo(guion);
    const { otro, guion: g } = puesto, { medida } = FORMATOS[g.formato], menor = medida.map(n => Math.round(n * 2 / 3)), lienzo = document.createElement('canvas');
    if (otro && otro.antesDeGrabar) otro.antesDeGrabar();
    const soltar = suyo.congelar();
    grabando = true;
    try {
      return await grabarLienzo({
        lienzo, senal, tamanos: liviano ? [menor] : [medida, menor],
        preparar: (ancho, alto) => (otro ? otro.tomar({ lienzo, ancho, alto, alAvanzar }) : tomarEscena({ lienzo, formato: g.formato, ancho, alto, lenta: g.lenta, tomas: {}, alAvanzar, limpia: true, cae: g.cae, alPartir: () => { if (g.cae && suyo.caer) suyo.caer(); } }))
      });
    } finally { grabando = false; soltar(); }
  }
  let grabando = false;
  /* Mientras se mira: en cada vuelta vuelve a pedir la caída, y cuenta por dónde va */
  requestAnimationFrame(function mirar() {
    requestAnimationFrame(mirar);
    if (!puesto || puesto.otro || grabando) return;
    const p = state.progress;
    if (p < antes - 0.3 && puesto.guion.cae && suyo.caer) suyo.caer();
    antes = p;
    if (alPasar) alPasar(p);
  });

  // La cámara movida a mano: al soltar el mouse, o un momento después de la rueda, avisa cómo quedó
  let reloj = 0, desde = null;
  const quien = () => (puesto && puesto.otro ? puesto.otro.camara : leerCamaraPuesta);
  const tomar = () => { if (puesto && !desde && !editando) { if (puesto.otro && puesto.otro.antesDeMover) puesto.otro.antesDeMover(); desde = JSON.stringify([cam.theta, cam.phi, cam.radius, desplazamiento.toArray()]); } };
  const soltar = () => {
    clearTimeout(reloj);
    reloj = setTimeout(() => {
      const movio = desde && desde !== JSON.stringify([cam.theta, cam.phi, cam.radius, desplazamiento.toArray()]);
      desde = null;
      if (movio && puesto && alMover) alMover(quien()());
    }, 220);
  };
  if (EN_RODAJE) {
    canvas.addEventListener('pointerdown', tomar, true);
    canvas.addEventListener('wheel', () => { tomar(); soltar(); }, { capture: true, passive: true });
    ['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, soltar));
    // Los atajos de la app son de sus botones, que aquí no están
    ['keydown', 'keyup'].forEach(t => window.addEventListener(t, e => { if (!editando) { e.stopImmediatePropagation(); activeCamKeys.clear(); } }, true));
    suyo.hojas.limpiar();
  }

  window.grindlab = {
    deporte: suyo.id,
    lista: () => ({ deporte: suyo.id, ...listaComun(), spots: spots().map(id => ({ id, nombre: nombreDeSpot(id) })), ...suyo.lista() }),
    // Una copia: el guion puede venir de otra ventana, y ahí sus objetos son de otra clase
    poner: guion => enFila(() => ponerlo(copia(guion))),
    grabar: (guion, opciones) => enFila(() => grabarlo(copia(guion), opciones)),
    async descargar(guion, nombre = 'escena') {
      const video = await this.grabar(guion), archivo = `${String(nombre).replace(/[^\w-]+/g, '-')}.${video.type.includes('webm') ? 'webm' : 'mp4'}`;
      triggerDownload(archivo, video, video.type);
      return archivo;
    },
    salir() { aparte.forEach(a => a.dejar()); puesto = null; devolver(); },
    // Lo que sigue es para la página Rodaje
    ver(si, alAvanzar) { // corre la toma tal como va a salir
      alPasar = si ? alAvanzar : null;
      if (puesto && puesto.otro) puesto.otro.ver(si, alAvanzar);
      else if (puesto) state.playing = si;
    },
    alMover(avisar) { alMover = avisar; },
    foto(ancho, alto) { const l = document.createElement('canvas'); copiarPantalla(l, ancho, alto); return l.toDataURL('image/jpeg', 0.72); },
    caras: () => ({ tuyo: fichaDe(elMio()), todos: personajes().map(fichaDe) }),
    // Los personajes completos, para que un guion sirva en otro computador
    avatarDe: nombre => { const a = personajes().find(x => x.nombre === nombre); return a ? { ...a.avatar } : nombre ? null : { ...elMio().avatar }; },
    editarPersonaje(alCerrar) {
      return enFila(() => {
        aparte.forEach(a => a.dejar());
        if (suyo.antes) suyo.antes();
        puesto = null;
        devolver();
        document.documentElement.dataset.rodaje = 'personaje';
        suyo.hojas.abrir('avatar');
        editando = setInterval(() => { if (state.sheet !== 'avatar') { this.dejarPersonaje(); alCerrar(); } }, 150);
      });
    },
    dejarPersonaje() {
      if (!editando) return;
      clearInterval(editando);
      editando = null;
      if (state.sheet === 'avatar') suyo.hojas.abrir('avatar'); // la misma sección la cierra
      document.documentElement.dataset.rodaje = '';
      suyo.hojas.limpiar();
    }
  };
}
