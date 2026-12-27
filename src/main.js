// Punto de entrada: primero lo común, después el deporte.
// El orden importa: la escena se arma al cargar cada módulo (parque → efectos → avatar → deporte).
import './comun/base/arranque.js';
import './comun/base/deporte.js';
import './comun/interfaz/avisos.js';
import './comun/avatar/opciones.js';
import './comun/avatar/guardados.js';
import './comun/estado/almacen.js';
import './comun/estado/estado.js';
import './comun/parque/medidas.js';
import './comun/parque/escena.js';
import './comun/parque/texturas.js';
import './comun/parque/suelo.js';
import './comun/parque/entorno.js';
import './comun/parque/cajon-y-baranda.js';
import './comun/parque/bajadas.js';
import './comun/parque/kinks.js';
import './comun/parque/quarters.js';
import './comun/parque/banca.js';
import './comun/parque/flechas.js';
import './comun/util/mallas.js';
import './comun/parque/union.js';
import './comun/parque/letreros.js';
import './comun/parque/ciudad.js';
import './comun/parque/neon.js';
import './comun/parque/ambientes.js';
import './comun/parque/adelanto.js';
import './comun/efectos/contacto.js';
import './comun/efectos/chispas.js';
import './comun/efectos/clima.js';
import './comun/avatar/materiales.js';
import './comun/util/matematica.js';
import './comun/avatar/telas.js';
import './comun/util/superficies.js';
import './comun/avatar/esqueleto.js';
import './comun/avatar/cuerpos.js';
import './comun/avatar/torso.js';
import './comun/avatar/ropa.js';
import './comun/avatar/rostro-pintura.js';
import './comun/avatar/rostro-forma.js';
import './comun/avatar/implantes.js';
import './comun/avatar/cabeza.js';
import './comun/avatar/lentes.js';
import './comun/avatar/cubrebocas.js';
import './comun/avatar/pelo.js';
import './comun/avatar/gorros.js';
import './comun/avatar/extremidades.js';
import './comun/avatar/vida.js';
import './comun/avatar/armado.js';
import './comun/avatar/objetos.js';
import './comun/camara/camara.js';
import './comun/parque/parques.js';
import { conectarGestos } from './comun/camara/gestos.js';
import { conectarPanelAvatar } from './comun/interfaz/panel-avatar.js';
import { conectarCalidad } from './comun/base/calidad.js';
import { conectarMenuParque } from './comun/interfaz/menu-parque.js';
import { conectarSelectorParque } from './comun/interfaz/selector-parque.js';

import { conectarBotonDeporte } from './comun/interfaz/boton-deporte.js';
import { conectarGlitch } from './comun/interfaz/glitch.js';
import { arrancarDeporte, prepararDeporte } from './deportes.js';

// Carga el deporte elegido, conecta lo común y lo arranca
await prepararDeporte();
conectarGestos();
conectarPanelAvatar();
conectarCalidad();
conectarMenuParque();
conectarSelectorParque();
conectarBotonDeporte();

arrancarDeporte();
conectarGlitch(); // al final: así el primer nombre no cuenta como un cambio
