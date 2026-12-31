/* Un deporte de patines completo. El deporte pone lo suyo (su patín, sus colores, sus muestras) y llama a prepararPatines() y a
   iniciarPatines(); ver deportes/quads. Parte por Estudio: los trucos los crean los riders. */
import './estado.js';
import { rebuildAvatar } from '../../avatar/armado.js';
import { applyQuality, resizeRenderer } from '../../base/calidad.js';
import { deporte } from '../../base/deporte.js';
import { hayNovedad } from '../../base/novedades.js';
import { quitarPortada } from '../../base/portada.js';
import { ceder } from '../../base/turnos.js';
import { activeCamKeys, applyCameraPreset, resetCameraPan, updateCamera } from '../../camara/camara.js';
import { cineSuelto, dejarQuieta } from '../../camara/cine.js';
import { activePointers, gesto } from '../../camara/gestos.js';
import { state } from '../../estado/estado.js';
import { conectarAtras, ponerCapa, quitarCapa } from '../../interfaz/atras.js';
import { alternarQuieta, conectarHojaCamara, ponerToma } from '../../interfaz/hoja-camara.js';
import { conectarObstaculos } from '../../interfaz/obstaculos.js';
import { syncAvatarUI } from '../../interfaz/panel-avatar.js';
import { siguienteParque } from '../../interfaz/selector-parque.js';
import { encenderReflejos } from '../../parque/ambientes.js';
import { prepararEscena } from '../../parque/escena.js';
import { infoDe } from '../../parque/medidas.js';
import { conectarGrabar } from '../../video/grabar.js';
import { puedeGrabar } from '../../video/grabador.js';
import { camposDe } from '../estudio/campos.js';
import { filaDe } from '../estudio/ficha.js';
import { conectarEstudio } from '../estudio/index.js';
import { usarModelo } from '../modelo.js';
import { arrancarBucle, detenerBucle, pasoEscena, segundosEntre } from './bucle.js';
import { conectarMotor } from './dibujar.js';
import { crearEquipo } from './equipo.js';
import { conectarRodaje } from './rodaje.js';
import { recuperarLugar, sePuedeEn, suyo, trucos } from './estado.js';
import { enganche, irA, ponerAlDia } from './mostrar.js';
import { acomodar, alAbrir, conectarPaneles, controlesOcultos, leerFicha, mostrarControles, setSheet } from './paneles.js';
import { abrirVestidor, cerrarVestidor, encuadrarVestidor } from './vestidor.js';

const $ = id => document.getElementById(id);
// Antes de armar los paneles comunes (lo llama src/deportes.js a través del deporte)
export function prepararPatines(del) {
  Object.assign(suyo, del);
  suyo.campos = camposDe(suyo.clases);
  usarModelo(del.modelo);
  deporte.id = suyo.id;
  document.body.dataset.deporte = suyo.id;
  document.body.classList.add('is-readonly', 'de-patines');
  document.body.classList.toggle('sin-obstaculos', !suyo.clases.includes('obstaculo'));
  suyo.muestras.forEach(m => trucos.set(m.id, { ...filaDe({ id: m.id, nombre: suyo.nombre, nota: '', nivel: 'basico', tipo: m.tipo, ficha: { ...suyo.campos.fabrica, ...m.ficha }, toques: {} }), muestra: true }));
  state.activeTrickId = suyo.muestras[0].id;
  recuperarLugar();
  const t = trucos.get(state.activeTrickId);
  if (!sePuedeEn(t, state.obstacle)) state.obstacle = t.spot;
  deporte.equipo = crearEquipo();
  conectarMotor();
}
const ATAJOS = [['Espacio', 'Reproducir o pausar'], ['M', 'Estudio'], ...(puedeGrabar() ? [['G', 'Grabar un video']] : []), ['V', 'Patinador'], ['P', 'Otro lugar'], ['1 a 6', 'Cambiar la cámara'], ['C', 'Dejar quieta la cámara'], ['R', 'Centrar al personaje'], ['H', 'Ver sin botones']];
function conectarAjustes() {
  const llenar = (dl, pares) => dl.replaceChildren(...pares.map(([a, b]) => { const f = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; f.append(dt, dd); return f; }));
  llenar($('glosario'), suyo.palabras);
  llenar(document.querySelector('#atajos dl'), ATAJOS);
}
const TOMAS = { 1: '34', 2: 'feet', 3: 'front', 4: 'top', 5: 'ciudad', 6: 'cine', ...(hayNovedad('dron') ? { 7: 'dron' } : {}) }, BOTONES = { v: 'btn-sheet-avatar', m: 'btn-sheet-studio', g: 'btn-grabar' };
const MUEVEN = ['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'pageup', 'pagedown'];
function conectarTeclado() {
  document.addEventListener('click', e => { const b = e.detail > 0 && e.target.closest && e.target.closest('button'); if (b) b.blur(); });
  window.addEventListener('keydown', e => {
    if ($('grabadora').open) return;
    if (e.key === 'Escape') { if (state.sheet) setSheet(state.sheet); else if (controlesOcultos()) mostrarControles(true); return; }
    const donde = e.target && e.target.closest ? e.target : null, k = e.key.toLowerCase();
    if (donde && donde.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (state.sheet === 'avatar' && !BOTONES[k] && k !== 'p') return;
    if (MUEVEN.includes(k)) { if (k.startsWith('arrow') || k.startsWith('page')) e.preventDefault(); activeCamKeys.add(k); cineSuelto(); }
    else if (e.code === 'Space') { if (donde && donde.closest('button, a, summary, label')) return; e.preventDefault(); $('btn-play-pause').click(); }
    else if (BOTONES[k]) $(BOTONES[k]).click();
    else if (k === 'p') siguienteParque();
    else if (k === 'h') mostrarControles(controlesOcultos());
    else if (k === 'r') { if (state.camFixed) dejarQuieta(); else resetCameraPan(); }
    else if (k === 'c') alternarQuieta();
    else if (TOMAS[e.key]) ponerToma(TOMAS[e.key]);
  });
  window.addEventListener('keyup', e => activeCamKeys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => { activeCamKeys.clear(); activePointers.clear(); gesto.pinchDist = 0; });
}
let creados = () => [];
function conectarInterfaz() {
  conectarObstaculos();
  document.querySelectorAll('#spot-opciones .mod-btn').forEach(b => b.addEventListener('click', () => irA(b.dataset.val)));
  const estudio = conectarEstudio();
  creados = estudio.trucos;
  enganche.alCambiar = id => estudio.seVe(id);
  Object.assign(alAbrir, { avatar: [abrirVestidor, cerrarVestidor, encuadrarVestidor], estudio: [estudio.abrir, estudio.cerrar] });
  conectarPaneles();
  conectarHojaCamara();
  conectarAjustes();
  conectarTeclado();
  gesto.alTocar = () => { if (controlesOcultos()) mostrarControles(true); }; // en Estudio se trabaja: un toque en la escena no cierra nada
  conectarGrabar({ detener() { const seguir = detenerBucle(); ponerCapa('grabar', () => $('grabadora').close()); return seguir; }, pasoEscena, segundosEntre, leerFicha, prestar: () => () => {} });
  $('grabadora').addEventListener('close', () => quitarCapa('grabar'));
  conectarAtras();
}
export async function iniciarPatines() {
  conectarInterfaz();
  const partida = infoDe(state.obstacle).libre ? 0.36 : 0.22;
  Object.assign(state, { progress: partida, playing: true });
  await ceder();
  rebuildAvatar();
  syncAvatarUI();
  await ceder();
  ponerAlDia(false);
  applyQuality();
  resizeRenderer();
  acomodar();
  applyCameraPreset('34');
  updateCamera(0);
  await ceder();
  await prepararEscena();
  encenderReflejos();
  await ceder();
  arrancarBucle();
  conectarRodaje(creados);
  await new Promise(listo => { let faltan = 4; requestAnimationFrame(function contar() { state.progress = partida; if (--faltan > 0) requestAnimationFrame(contar); else listo(); }); });
  quitarPortada();
}
