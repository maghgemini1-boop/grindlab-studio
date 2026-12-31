// La cara de cada personaje, para elegirlo en la página Rodaje. Son los mismos dibujos del Elenco
import { ELENCO } from '../avatar/elenco.js';
import { retrato } from '../interfaz/dibujos.js';

export const fichaDe = ({ id, nombre, avatar }) => ({ id, nombre, delElenco: ELENCO.some(e => e.id === id), dibujo: retrato(avatar), cubrebocas: avatar.mask !== 'none' });
