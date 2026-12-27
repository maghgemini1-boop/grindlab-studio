// El dron se movió a comun: lo usan todos los deportes. Aquí solo se le avisa cuando el patinador se cae
import { deporte } from '../../../comun/base/deporte.js';
import { estaCayendo } from '../motor/caida.js';
export * from '../../../comun/camara/dron.js';

deporte.estaCayendo = estaCayendo;
