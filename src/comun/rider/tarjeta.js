/* Compartir: una imagen del rider con sus trucos, y un enlace para verlo en 3D. La foto se toma de la escena, con el personaje de pie o en la
   banca, así que solo se abre desde el perfil. */
import * as THREE from 'three';
import { devolverLienzo, prestarLienzo } from '../base/calidad.js';
import { triggerDownload } from '../base/descargar.js';
import { deporte as enganches } from '../base/deporte.js';
import { asentarEncuadre, sceneFocus, updateCamera } from '../camara/camara.js';
import { state } from '../estado/estado.js';
import { showToast } from '../interfaz/avisos.js';
import { vestidor } from '../interfaz/panel-avatar.js';
import { camera, canvas, renderer, scene } from '../parque/escena.js';
import { crear } from '../util/crear.js';
import { colaDeEnlace } from './enlace.js';
import { elRider } from './marcas.js';
import { nombreDeLista } from './nombres.js';

const $ = id => document.getElementById(id);
const ANCHO = 1080, ALTO = 1350, PISO = 948, FONDO = 990; // hasta dónde llegan los pies, y dónde parte la franja de los nombres
const DE_PIE = [3.5, 0.72, 1.05], EN_LA_BANCA = [2.55, 0.42, 0.95], DE_A_DOS = [3.05, 0.53, 1.0]; // cuánto cabe de alto, y a qué altura mira y está la cámara
const NOCHE = '#07060f', PAPEL = '#fbf8ff', CELESTE = '#00e5ff', MAGENTA = '#ff1fa8', SUAVE = '#c9c1e2', DISCO = { sale: '#00e5ff', proceso: '#ff6ec4' };
const TITULO = tam => `700 ${tam}px "Chakra Petch", "Arial Black", sans-serif`, LETRA = tam => `700 ${tam}px "Saira Condensed", "Arial Narrow", sans-serif`;
const enLaWeb = () => /^https?:$/.test(window.location.protocol);
let imagen = null; // { archivo, url }

// La escena como está, mirada de frente y con la forma de la imagen
function foto(ctx) {
  vestidor.paraFoto();
  asentarEncuadre();
  updateCamera(0); // recién sentado o parado, la cámara todavía no llega a su lugar
  const c = camera.clone(), hacia = new THREE.Vector3().subVectors(camera.position, sceneFocus).setY(0).normalize();
  const [metros, mira, ojo] = !vestidor.sentado ? DE_PIE : vestidor.deADos() ? DE_A_DOS : EN_LA_BANCA;
  try {
    prestarLienzo(ANCHO, ALTO);
    c.clearViewOffset();
    c.fov = 32;
    c.aspect = ANCHO / ALTO;
    c.position.set(sceneFocus.x, ojo, sceneFocus.z).addScaledVector(hacia, metros / 2 / Math.tan(THREE.MathUtils.degToRad(c.fov / 2)));
    c.lookAt(sceneFocus.x, mira, sceneFocus.z);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    renderer.render(scene, c);
    ctx.drawImage(canvas, 0, 0, ANCHO, ALTO); // en el mismo turno: después el navegador borra el lienzo de la escena
  } finally {
    devolverLienzo();
    enganches.alCambiarTamano();
    asentarEncuadre();
    updateCamera(0);
    renderer.render(scene, camera);
  }
}
function conFalla(ctx, texto, x, y, corre) {
  [[CELESTE, -corre], [MAGENTA, corre], [PAPEL, 0]].forEach(([color, dx]) => { ctx.fillStyle = color; ctx.fillText(texto, x + dx, y); });
}
// "Soul, Mizou, Makio y 12 más": los que quepan
export function losQueCaben(nombres, cabe) {
  for (let n = nombres.length; n > 0; n--) {
    const texto = nombres.slice(0, n).join(', ') + (n < nombres.length ? ` y ${nombres.length - n} más` : '');
    if (cabe(texto) || n === 1) return texto;
  }
  return '';
}
function pintar(listas, dibujos) {
  const lienzo = crear('canvas', { width: ANCHO, height: ALTO }), ctx = lienzo.getContext('2d', { alpha: false }), margen = 64, ancho = ANCHO - margen * 2;
  foto(ctx);
  const sombra = ctx.createLinearGradient(0, 0, 0, 210);
  sombra.addColorStop(0, 'rgba(7,6,15,0.8)');
  sombra.addColorStop(1, 'rgba(7,6,15,0)');
  ctx.fillStyle = sombra;
  ctx.fillRect(0, 0, ANCHO, 210);
  ctx.textBaseline = 'alphabetic';
  ctx.font = TITULO(56);
  conFalla(ctx, 'GRINDLAB', margen, 104, 4);

  ctx.fillStyle = NOCHE;
  ctx.fillRect(0, FONDO, ANCHO, ALTO - FONDO);
  const raya = ctx.createLinearGradient(0, 0, ANCHO, 0);
  raya.addColorStop(0, CELESTE);
  raya.addColorStop(1, MAGENTA);
  ctx.fillStyle = raya;
  ctx.fillRect(0, FONDO, ANCHO, 8);

  const apodo = (elRider().apodo || 'Mi rider').toUpperCase();
  let tam = 78;
  do ctx.font = TITULO(tam); while (ctx.measureText(apodo).width > ancho && (tam -= 3) > 30);
  const hay = ['sale', 'proceso'].filter(l => listas[l].length);
  let y = FONDO + 88;
  conFalla(ctx, apodo, margen, y, 4);
  hay.forEach(l => {
    y += 26;
    ctx.save();
    ctx.translate(margen, y);
    ctx.scale(60 / 26, 60 / 26);
    ctx.fillStyle = DISCO[l];
    ctx.beginPath();
    ctx.arc(13, 13, 12, 0, Math.PI * 2);
    ctx.fill();
    const p = new Path2D(dibujos[l]);
    if (l === 'sale') Object.assign(ctx, { strokeStyle: NOCHE, lineWidth: 2.8, lineCap: 'round', lineJoin: 'round' }), ctx.stroke(p); else { ctx.fillStyle = NOCHE; ctx.fill(p); }
    ctx.restore();
    ctx.font = LETRA(40);
    ctx.fillStyle = PAPEL;
    ctx.fillText(`${nombreDeLista(l)} · ${listas[l].length}`, margen + 80, y + 28);
    ctx.font = LETRA(36);
    ctx.fillStyle = SUAVE;
    ctx.fillText(losQueCaben(listas[l], t => ctx.measureText(t).width <= ancho - 80), margen + 80, y + 70, ancho - 80);
    y += 74;
  });
  if (enLaWeb()) {
    ctx.font = LETRA(32);
    ctx.fillStyle = '#5ceeff';
    ctx.textAlign = 'right';
    ctx.fillText(window.location.host.replace(/^www\./, ''), ANCHO - margen, ALTO - 30, 620);
  }
  return new Promise((listo, mal) => { lienzo.toBlob(b => (b ? listo(b) : mal(new Error('sin imagen'))), 'image/jpeg', 0.92); });
}

const sePuedeMandar = archivo => { try { return Boolean(navigator.share && navigator.canShare && navigator.canShare({ files: [archivo] })); } catch (_) { return false; } };
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch (_) {}
  const campo = crear('textarea', { value: texto, readOnly: true });
  $('tarjeta').append(campo); // dentro del diálogo: lo de afuera no se puede elegir
  campo.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (_) {}
  campo.remove();
  return ok;
}
function crearDialogo(elegirPose) {
  if ($('tarjeta')) return;
  const boton = (id, texto, className) => crear('button', { type: 'button', id, className, textContent: texto }), cerrar = boton('tarjeta-cerrar', '', '');
  cerrar.setAttribute('aria-label', 'Cerrar');
  cerrar.innerHTML = '<svg class="icono" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 8l16 16M24 8 8 24"/></svg>';
  const aviso = crear('p', { id: 'tarjeta-dice', aria: { live: 'polite' } });
  const d = crear('dialog', { id: 'tarjeta', aria: { labelledby: 'tarjeta-titulo' } }, crear('header', {}, crear('h2', { id: 'tarjeta-titulo', textContent: 'Compartir', tabIndex: -1 }), cerrar),
    crear('img', { id: 'tarjeta-imagen', alt: 'Tu rider con tus trucos' }),
    elegirPose(() => rehacer()), crear('div', { id: 'tarjeta-botones' }, boton('tarjeta-mandar', 'Enviar imagen', 'boton-spray'), boton('tarjeta-guardar', 'Guardar imagen', 'boton-papel'), boton('tarjeta-enlace', 'Copiar enlace', 'boton-papel')), aviso);
  document.body.append(d);
  d.addEventListener('keydown', e => e.stopPropagation()); // los atajos de la escena no van aquí. Escape cierra solo
  d.addEventListener('close', () => { if (imagen) URL.revokeObjectURL(imagen.url); imagen = null; $('tarjeta-imagen').removeAttribute('src'); });
  cerrar.addEventListener('click', () => d.close());
  // iPhone solo abre la hoja de compartir si se pide en el mismo toque: aquí no se espera nada antes
  $('tarjeta-mandar').addEventListener('click', () => navigator.share({ files: [imagen.archivo] }).catch(e => { if (!['AbortError', 'InvalidStateError'].includes(e.name)) aviso.textContent = 'No se pudo enviar. Guárdala y mándala desde tus fotos.'; }));
  $('tarjeta-guardar').addEventListener('click', () => { triggerDownload(imagen.archivo.name, imagen.archivo, imagen.archivo.type); aviso.textContent = 'La imagen quedó en tus descargas.'; });
  $('tarjeta-enlace').addEventListener('click', async () => { aviso.textContent = (await copiar(d.dataset.enlace)) ? 'Enlace copiado. Pégalo en un chat.' : 'No se pudo copiar el enlace.'; });
}
let rehacer = () => {};
async function hacerImagen(listas, dibujos) {
  if (renderer.getContext().isContextLost()) throw new Error('sin gráfica');
  const blob = await pintar(listas, dibujos);
  if (imagen) URL.revokeObjectURL(imagen.url);
  imagen = { archivo: new File([blob], 'mi-rider-grindlab.jpg', { type: 'image/jpeg' }), url: URL.createObjectURL(blob) };
  $('tarjeta-imagen').src = imagen.url;
}
let haciendo = false;
// dep: de qué deporte son los trucos. listas: { sale: [nombres], proceso: [nombres] }. dibujos: el trazo de cada lista. elegirPose: hace los botones De pie y En la banca
export async function abrirTarjeta(dep, listas, dibujos, elegirPose, pintarPose) {
  if (haciendo) return;
  haciendo = true;
  try {
    crearDialogo(elegirPose);
    pintarPose();
    await hacerImagen(listas, dibujos);
    let turno = Promise.resolve();
    rehacer = () => { turno = turno.then(() => hacerImagen(listas, dibujos)).catch(() => { $('tarjeta-dice').textContent = 'No se pudo hacer la imagen. Prueba de nuevo.'; }); };
    const puede = sePuedeMandar(imagen.archivo), d = $('tarjeta');
    d.dataset.enlace = `${window.location.origin}/${dep}/${colaDeEnlace(elRider(), state.avatar)}`;
    $('tarjeta-mandar').hidden = !puede;
    $('tarjeta-guardar').className = puede ? 'boton-papel' : 'boton-spray'; // sin la hoja de compartir del equipo, guardar pasa a ser lo principal
    $('tarjeta-enlace').hidden = !enLaWeb(); // el archivo suelto no tiene dirección
    $('tarjeta-dice').textContent = enLaWeb() ? `El enlace muestra tu apodo, tu personaje, ${nombreDeLista('sale')} y ${nombreDeLista('proceso')}. Si después cambias algo, manda uno nuevo.` : '';
    d.showModal();
    $('tarjeta-titulo').focus({ preventScroll: true });
  } catch (error) {
    console.error('[GrindLab] No se pudo hacer la imagen:', error);
    showToast('No se pudo hacer la imagen. Prueba de nuevo', true);
  } finally { haciendo = false; }
}
