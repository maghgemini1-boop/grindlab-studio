/* Lo que debe existir antes de armar los paneles comunes (lo llama src/deportes.js): el panel del personaje lee `deporte.equipo` al
   conectarse, y la cámara y el parque leen el lugar y el lado. */
import './estado/estado-skate.js';
import { angosto } from '../../comun/avatar/cel.js';
import { deporte } from '../../comun/base/deporte.js';
import { conectarDespejado } from './base/despejado.js';
import { prepararEquipo } from './equipo/panel-tabla.js';
import { recuperarSkate } from './estado/guardado.js';
import { conectarMotor } from './motor/dibujar.js';

export function prepararSkate() {
  deporte.id = 'skate';
  document.body.dataset.deporte = 'skate';
  document.body.classList.add('is-readonly'); // el Estudio de la página es el del patín; el del skate va aparte (estudio/index.js)
  angosto.value = 1; // en skate se anda agachado: sin esto los muslos se tiñen enteros con la luz del parque
  recuperarSkate();
  prepararEquipo();
  conectarMotor();
  conectarDespejado();
}
