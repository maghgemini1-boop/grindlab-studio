// Las zapatillas salen del color de los patines de cada personaje, así hacen juego sin elegir nada más
import { mezcla } from '../../../comun/avatar/paleta.js';

export const coloresDe = avatar => ({ zapatillas: avatar.skateBoot, cordones: mezcla(avatar.skateLaces, '#ffffff', 0.35) });
