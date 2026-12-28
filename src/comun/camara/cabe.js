// Cuánto se aleja la cámara para que el cuerpo entre completo
import { camera } from '../parque/escena.js';

const CUERPO = 2.153; // metros que ocupa de alto en toda la vuelta
// A qué distancia el cuerpo de siempre, entero, ocupa `libre` puntos de una pantalla de `alto`. Lo que otro sobresale lo suma la cámara
export const distanciaQueCabe = (libre, alto) => CUERPO * alto / (2 * Math.tan(camera.fov * Math.PI / 360) * libre);
