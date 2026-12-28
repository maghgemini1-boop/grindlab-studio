// Hoja Cámara: las mismas tomas del patín, cada una con un dibujo de lo que se verá
import { alEncuadrar, applyCameraPreset, setCameraFixed, syncCameraModeUI } from '../../../comun/camara/camara.js';
import { conectarCine, dejarQuieta, ponerCine } from '../../../comun/camara/cine.js';
import { conectarDron, ponerDron } from '../../../comun/camara/dron.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { state } from '../../../comun/estado/estado.js';
import { crearBoton } from '../../../comun/interfaz/iconos.js';

// Dibujos de 72 x 54: el patinador va de lado sobre su tabla
const TABLA = '<path class="linea" d="M-15 11c2 3 4 3 6 3H9c2 0 4 0 6-3M-8 17h.1M8 17h.1"/>';
const persona = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><circle class="luz" cx="1" cy="-20" r="5"/><path class="luz" d="M-4-14h9l8 5-2 3-6-3v6l6 7-1 7h-4v-6l-6-4-5 4v6h-4v-9l5-6v-6l-6 4-2-3z"/>${TABLA}</g>`;
const DIBUJOS = {
  cine: '<path d="M8 20h56v26H8z"/><path class="luz" d="m8 20-3-9 55-7 3 9z"/><path class="linea" d="m16 9 7 9M31 7l7 9M46 5l7 9M28 27l16 7-16 7z"/>',
  dron: '<path class="linea" d="M8 44c10 8 46 8 56-2"/><path class="linea" d="m58 38 7 3-3 7M22 22l-8-6M50 22l8-6M26 30l-4 5M46 30l4 5"/><path class="luz" d="M22 18h28v12H22z"/><path d="M31 21h10v9H31z"/><path class="linea" d="M4 14h20M48 14h20"/>',
  34: `<path d="M2 52 28 40h42L58 52z"/>${persona(38, 28, 1)}`,
  feet: '<path class="luz" d="M9 32V20c3 2 7 2 10-1l8 6c5 .5 8 2.5 8 7zM38 32V20c3 2 7 2 10-1l8 6c5 .5 8 2.5 8 7z"/><path class="linea" d="M9 28.5h25M38 28.5h25" style="stroke-width:1.6"/><path d="M2 27c4 4 7 5 12 5h44c5 0 8-1 12-5v4c-4 5-7 6-12 6H14c-5 0-8-1-12-6z" style="fill:var(--tinta)"/><path class="linea" d="M18 38v3M54 38v3"/><circle class="luz" cx="18" cy="44" r="4"/><circle class="luz" cx="54" cy="44" r="4"/>',
  front: `<path d="M22 46h28l6 6H16z"/>${persona(36, 28, 1.15)}`,
  top: '<path d="M27 2h18v50H27z"/><path class="linea" d="M27 11c0-12 18-12 18 0v32c0 12-18 12-18 0z"/><circle class="luz" cx="36" cy="26" r="7"/><path class="luz" d="M30 10h12v6H30zM30 37h12v6H30z"/>',
  ciudad: `<path d="M2 50V24h10V12h12v18h8V6h14v26h8V16h12v34z"/><path class="linea" d="M36 12h4M36 18h4M16 18h4M58 22h4"/><path class="linea" d="M2 50h68"/>${persona(30, 38, 0.72)}`,
  face: '<path d="M12 52c2-9 11-12 24-12s22 3 24 12z"/><path class="luz" d="M23 21c0-10 5-16 13-16s13 6 13 16-5 20-13 20-13-10-13-20z"/><path class="linea" d="M29 22h4M39 22h4M31 32c3 2 7 2 10 0"/>',
  fija: '<path d="M20 8h26v18H20z"/><path class="luz" d="m46 17 10-6v14z"/><path class="linea" d="M33 26v8M33 34 21 52M33 34l12 18M33 34v18"/>'
};
const TOMAS = [['cine', 'Cine', 'Tomas automáticas'], ['dron', 'Dron', 'Vuela alrededor del personaje en una sola toma'], ['34', 'Tres cuartos'], ['feet', 'Pies'], ['front', 'Frente'], ['top', 'Arriba'], ['ciudad', 'Ciudad'], ['face', 'Rostro']];

export function ponerToma(id) {
  setCameraFixed(false);
  if (id === 'cine') ponerCine(); else if (id === 'dron') ponerDron(); else applyCameraPreset(id);
}
export const tomaPuesta = () => (state.camFixed ? 'fija' : state.camPreset);
export function alternarQuieta() {
  if (!state.camFixed) dejarQuieta();
  else if (state.camPreset === 'cine') ponerCine();
  else setCameraFixed(false);
}
// Al cambiar de lugar, de cara, de postura o a un truco que cuelga, cambia el lado que se mira: se pone de nuevo la toma elegida
export function repetirToma() {
  if (!state.camFixed && !['cine', 'dron', 'vestidor'].includes(state.camPreset)) applyCameraPreset(state.camPreset);
}
export function conectarHojaCamara() {
  const caja = document.getElementById('tomas-camara'), conDron = hayNovedad('dron');
  const ficha = (id, nombre, ayuda) => {
    const b = crearBoton('toma', nombre, `<svg viewBox="0 0 72 54" aria-hidden="true" focusable="false">${DIBUJOS[id]}</svg>`);
    if (ayuda) b.title = ayuda;
    caja.append(b);
    return b;
  };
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
  conectarCine();
  if (conDron) conectarDron();
  alEncuadrar.push(() => caja.querySelectorAll('[data-toma]').forEach(b => b.setAttribute('aria-pressed', String(!state.camFixed && b.dataset.toma === state.camPreset))));
  syncCameraModeUI();
}
