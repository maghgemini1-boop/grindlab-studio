// Lo que comun/estudio necesita saber de un truco de skate para guardarlo, enviarlo y recibirlo
import { FAMILIAS, NIVELES } from '../estado/lista.js';
import { CAMPOS, CONTROLES } from './campos.js';
import { momentosDe } from './ficha.js';

export const ESQUEMA_SKATE = { deporte: 'skate', tipos: Object.entries(FAMILIAS), niveles: Object.entries(NIVELES), campos: CAMPOS, controles: CONTROLES, momentos: momentosDe };
