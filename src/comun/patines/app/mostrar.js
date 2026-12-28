// La única puerta para cambiar de truco, de lado o de lugar: así el nombre, la cámara y lo guardado nunca quedan distintos
import { deporte } from '../../base/deporte.js';
import { revisarToma } from '../../camara/cine.js';
import { ladoDeCamara } from '../../camara/lado.js';
import { state } from '../../estado/estado.js';
import { showToast } from '../../interfaz/avisos.js';
import { repetirToma } from '../../interfaz/hoja-camara.js';
import { infoDe } from '../../parque/medidas.js';
import { guardarLugar, sePuedeEn, trucoActivo, trucos } from './estado.js';
import { pintarFicha, pintarReproduccion } from './paneles.js';

export const enganche = { alCambiar() {} }; // Estudio se entera de que en pantalla hay otro truco
const COMIENZO = { suelo: 0.30, obstaculo: 0.18 }, queLado = () => `${state.obstacle}${trucoActivo() ? ladoDeCamara() : ''}`;
export function mostrar(id, desdeElComienzo = false) {
  const t = trucos.get(id), antes = queLado();
  if (!t) return;
  state.activeTrickId = id;
  if (!sePuedeEn(t, state.obstacle)) state.obstacle = t.spot;
  if (desdeElComienzo) Object.assign(state, { playing: true, progress: infoDe(state.obstacle).libre ? COMIENZO.suelo : COMIENZO.obstaculo });
  ponerAlDia(antes !== queLado());
  enganche.alCambiar(id);
}
export function ponerAlDia(cambioElLado) {
  pintarFicha();
  pintarReproduccion();
  document.querySelectorAll('#spot-opciones .mod-btn').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.val === state.obstacle)); b.disabled = !sePuedeEn(trucoActivo(), b.dataset.val); });
  if (state.sheet !== 'avatar') deporte.dibujar(state.progress);
  if (cambioElLado) repetirToma();
  revisarToma();
}
export function irA(spot) {
  if (!sePuedeEn(trucoActivo(), spot)) { showToast('Este truco no se puede ahí. Se cambia en Estudio, en «Dónde se puede»'); return; }
  state.obstacle = spot;
  guardarLugar();
  ponerAlDia(true);
}
export function cambiarLado(lado) {
  if (state.ledgeSide === lado) return;
  state.ledgeSide = lado;
  guardarLugar();
  ponerAlDia(true);
}
