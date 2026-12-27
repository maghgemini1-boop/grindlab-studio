// Skate: conecta sus botones y arranca. Antes, src/deportes.js ya llamó a preparar.js
import { abrir } from './base/inicio.js';
import { conectarInterfaz } from './interfaz/index.js';

export async function iniciarSkate() {
  conectarInterfaz();
  await abrir();
}
