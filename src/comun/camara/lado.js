// Por qué lado mira la cámara: 1 o -1, con el mismo sentido que getSideSign(). Solo para el ángulo: dónde está el canto lo dice medidas.js
import { deporte } from '../base/deporte.js';
import { getSideSign } from '../parque/medidas.js';

export const ladoDeCamara = () => (deporte.ladoCamara ? deporte.ladoCamara() : getSideSign());
