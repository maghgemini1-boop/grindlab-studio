/* Género y medidas del cuerpo en el vestidor: el selector Mujer / Hombre y los controles Estatura, Contextura y Cabeza.
   Mientras se arrastra, el cuerpo se amolda en vivo; al soltar se arma de verdad. Un arrastre es un solo Deshacer. */
import { deporte } from '../base/deporte.js';
import { amoldar, empezarMolde } from '../avatar/amoldar.js';
import { cambiosDeGenero, normalizeAvatarConfig } from '../avatar/opciones.js';
import { state } from '../estado/estado.js';

const CONTROLES = { estatura: ['Estatura', 'baja', 'alta'], contextura: ['Contextura', 'delgada', 'robusta'], cabeza: ['Cabeza', 'chica', 'grande'] };
const CIEN = 100, IMAN = 7; // con el dedo, cerca del medio se queda en Normal
const ESPERA_PASOS = 700; // los pasos seguidos (flechas o lector de pantalla) cuentan como un solo cambio
const ESPERA_TOQUE = 400; // al levantar el dedo, el navegador todavía puede mandar el valor de ese toque

const enPalabras = (prop, v) => {
  const [, menos, mas] = CONTROLES[prop], palabra = v < 0 ? menos : mas, n = Math.abs(v);
  if (!n) return 'Normal';
  return n < 0.5 ? `Algo ${palabra}` : n < 0.95 ? palabra[0].toUpperCase() + palabra.slice(1) : `Muy ${palabra}`;
};
const campos = {};

function pintar(prop) {
  const v = state.avatar[prop], { barra, texto } = campos[prop], palabra = enPalabras(prop, v);
  if (Number(barra.value) !== Math.round(v * CIEN)) barra.value = Math.round(v * CIEN);
  barra.setAttribute('aria-valuetext', v ? `${palabra}, ${Math.round(Math.abs(v) * CIEN)} de 100` : palabra);
  texto.textContent = palabra;
}
export function pintarMedidas() {
  document.querySelectorAll('[data-genero]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.genero === state.avatar.gender)));
  Object.keys(CONTROLES).forEach(pintar);
}

let moviendo = '', espera = 0, cuadro = 0, alSoltar = () => {};
// Deja firme lo que se estaba moviendo. Se puede llamar siempre: si no hay nada pendiente no hace nada
export function soltarMedida() {
  if (!moviendo) return;
  moviendo = '';
  clearTimeout(espera);
  cancelAnimationFrame(cuadro);
  cuadro = 0;
  alSoltar();
}
function dibujarCuadro() { // a lo más una vez por cuadro, por rápido que vaya el dedo
  cuadro = 0;
  amoldar();
  deporte.dibujar(state.progress);
}

/* cambiar(cambios): aplica y guarda. alEmpezar: antes del primer movimiento. alTerminar: al soltar. */
export function conectarMedidas({ cambiar, alEmpezar, alTerminar }) {
  alSoltar = alTerminar;
  document.querySelectorAll('[data-genero]').forEach(b => b.addEventListener('click', () => {
    const gender = b.dataset.genero;
    if (gender !== state.avatar.gender) cambiar(cambiosDeGenero(state.avatar, gender));
  }));
  // Si se recarga o se cierra la página a medio cambio, queda guardado
  window.addEventListener('pagehide', soltarMedida);
  document.addEventListener('visibilitychange', () => { if (document.hidden) soltarMedida(); });

  document.getElementById('avatar-medidas').append(...Object.entries(CONTROLES).map(([prop, [nombre, menos, mas]]) => {
    const fila = document.createElement('div'), etiqueta = document.createElement('label'), barra = document.createElement('input'), texto = document.createElement('span');
    fila.className = 'medida';
    etiqueta.htmlFor = barra.id = `medida-${prop}`;
    etiqueta.textContent = nombre;
    Object.assign(barra, { type: 'range', className: 'scrubber', min: -CIEN, max: CIEN, step: 5, value: 0, title: `De ${menos} a ${mas}` });
    texto.setAttribute('aria-hidden', 'true'); // la barra ya lo dice
    fila.append(etiqueta, barra, texto);
    campos[prop] = { barra, texto };

    /* Con el dedo no se sabe al tocar si va a mover la barra o a deslizar la hoja: hasta que se mueva de lado no cambia nada.
       Si era para deslizar, el navegador se queda con el gesto (pointercancel) y la barra vuelve a su lugar. */
    let toque = null, olvido = 0; // { x, y, firme } mientras el dedo está puesto; 'hoja' = era para deslizar; null = teclas o lector de pantalla
    const olvidarToque = () => { clearTimeout(olvido); olvido = setTimeout(() => { toque = null; }, ESPERA_TOQUE); };
    const mover = () => {
      let v = Number(barra.value);
      if (toque && Math.abs(v) < IMAN) barra.value = v = 0;
      if (v === Math.round(state.avatar[prop] * CIEN)) return;
      if (moviendo !== prop) { soltarMedida(); moviendo = prop; empezarMolde(); alEmpezar(); }
      clearTimeout(espera);
      state.avatar = normalizeAvatarConfig({ ...state.avatar, [prop]: v / CIEN });
      pintar(prop);
      if (!cuadro) cuadro = requestAnimationFrame(dibujarCuadro);
    };
    barra.addEventListener('keydown', () => { toque = null; });
    barra.addEventListener('pointerdown', e => {
      clearTimeout(olvido);
      toque = { x: e.clientX, y: e.clientY, firme: e.pointerType !== 'touch' };
    });
    barra.addEventListener('pointermove', e => {
      if (!toque || toque.firme) return;
      const dx = Math.abs(e.clientX - toque.x);
      toque.firme = dx > 4 && dx > Math.abs(e.clientY - toque.y);
    });
    barra.addEventListener('pointerup', olvidarToque);
    barra.addEventListener('pointercancel', () => {
      olvidarToque();
      if (!toque) return;
      if (toque.firme) soltarMedida(); else toque = 'hoja';
      pintar(prop);
    });
    barra.addEventListener('input', () => { if (!toque || toque.firme) mover(); });
    barra.addEventListener('change', () => {
      if (toque === 'hoja') { pintar(prop); return; }
      mover(); // un toque sin arrastrar llega solo hasta aquí
      if (toque) soltarMedida();
      else if (moviendo) { clearTimeout(espera); espera = setTimeout(soltarMedida, ESPERA_PASOS); }
    });
    barra.addEventListener('blur', soltarMedida);
    return fila;
  }));
}
