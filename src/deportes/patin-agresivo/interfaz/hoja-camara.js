// Hoja Cámara: desde dónde mirar. Cada ficha lleva un dibujo de lo que se verá.
import { alEncuadrar, applyCameraPreset, pies, setCameraFixed, syncCameraModeUI } from '../../../comun/camara/camara.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { crearBoton } from '../../../comun/interfaz/iconos.js';
import { state } from '../../../comun/estado/estado.js';
import { skateL, skateR } from '../equipo/patines.js';
import { conectarCine, dejarQuieta, ponerCine } from './cine.js';
import { conectarDron, ponerDron } from './dron.js';

// Dibujos de 72 x 54: cajón y patinador en plano, vistos como quedan en cada toma
const CAJON = 'M4 42h64v8H4z';
const persona = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><circle class="luz" cx="0" cy="-23" r="5"/><path class="luz" d="M-5-17h10l3 9-4 1-1 6 5 8-4 3-6-8-6 7-4-3 6-9v-6l-3 5-4-2z"/></g>`;
const DIBUJOS = {
  cine: `<path d="M8 20h56v26H8z"/><path class="luz" d="m8 20-3-9 55-7 3 9z"/><path class="linea" d="m16 9 7 9M31 7l7 9M46 5l7 9M28 27l16 7-16 7z"/>`,
  dron: `<path class="linea" d="M8 44c10 8 46 8 56-2"/><path class="linea" d="m58 38 7 3-3 7M22 22l-8-6M50 22l8-6M26 30l-4 5M46 30l4 5"/><path class="luz" d="M22 18h28v12H22z"/><path d="M31 21h10v9H31z"/><path class="linea" d="M4 14h20M48 14h20"/>`,
  34: `<path d="M2 50 28 34h42L58 50z"/><path class="linea" d="M2 50 28 34h42"/>${persona(40, 32, 1)}`,
  feet: `<path d="${CAJON}"/><path class="linea" d="M4 42h64"/><path class="luz" d="M18 8h14l2 12 17 6c4 2 5 4 5 8H18z"/><path class="linea" d="M16 36h42"/><circle class="luz" cx="24" cy="39" r="4"/><circle class="luz" cx="34" cy="39" r="4"/><circle class="luz" cx="44" cy="39" r="4"/><circle class="luz" cx="54" cy="39" r="4"/>`,
  front: `<path d="M22 42h28l6 10H16z"/><path class="linea" d="M22 42h28"/>${persona(36, 37, 1.25)}`,
  top: `<path d="M27 2h18v50H27z"/><path class="linea" d="M27 2v50M45 2v50"/><circle class="luz" cx="36" cy="26" r="7"/><path class="luz" d="M20 23h10v6H20zM42 23h10v6H42z"/>`,
  ciudad: `<path d="M2 50V24h10V12h12v18h8V6h14v26h8V16h12v34z"/><path class="linea" d="M36 12h4M36 18h4M16 18h4M58 22h4"/><path class="linea" d="M2 50h68"/>${persona(30, 47, 0.72)}`,
  face: `<path d="M12 52c2-9 11-12 24-12s22 3 24 12z"/><path class="luz" d="M23 21c0-10 5-16 13-16s13 6 13 16-5 20-13 20-13-10-13-20z"/><path class="linea" d="M29 22h4M39 22h4M31 32c3 2 7 2 10 0"/>`,
  fija: `<path d="M20 8h26v18H20z"/><path class="luz" d="m46 17 10-6v14z"/><path class="linea" d="M33 26v8M33 34 21 52M33 34l12 18M33 34v18"/>`
};
const TOMAS = [['cine', 'Cine', 'Tomas automáticas'], ['dron', 'Dron', 'Vuela alrededor del patinador en una sola toma'], ['34', 'Tres cuartos'], ['feet', 'Pies'], ['front', 'Frente'], ['top', 'Arriba'], ['ciudad', 'Ciudad'], ['face', 'Rostro']];

export function ponerToma(id) {
  setCameraFixed(false);
  if (id === 'cine') ponerCine(); else if (id === 'dron') ponerDron(); else applyCameraPreset(id);
}
export function alternarQuieta() {
  if (!state.camFixed) dejarQuieta();
  else if (state.camPreset === 'cine') ponerCine();
  else setCameraFixed(false);
}
export function conectarHojaCamara() {
  const caja = document.getElementById('tomas-camara');
  const ficha = (id, nombre, ayuda) => {
    const b = crearBoton('toma', nombre, `<svg viewBox="0 0 72 54" aria-hidden="true" focusable="false">${DIBUJOS[id]}</svg>`);
    if (ayuda) b.title = ayuda;
    caja.append(b);
    return b;
  };
  const conDron = hayNovedad('dron');
  caja.classList.toggle('nueve', conDron);
  TOMAS.filter(([id]) => id !== 'dron' || conDron).forEach(([id, nombre, ayuda]) => {
    const b = ficha(id, nombre, ayuda);
    b.dataset.toma = id;
    if (id === 'face') b.id = 'btn-avatar-face';
    b.addEventListener('click', () => ponerToma(id));
  });
  const fija = ficha('fija', 'Dejar quieta', 'La cámara se queda en un lugar y ves pasar todo el truco (C)');
  fija.classList.add('cam-mode-btn');
  fija.dataset.camMode = 'fixed';
  fija.addEventListener('click', alternarQuieta);
  pies.leer = () => { pies.a.copy(skateL.root.position); pies.b.copy(skateR.root.position); };
  conectarCine();
  if (conDron) conectarDron();
  alEncuadrar.push(() => caja.querySelectorAll('[data-toma]').forEach(b => b.setAttribute('aria-pressed', String(!state.camFixed && b.dataset.toma === state.camPreset))));
  syncCameraModeUI();
}
