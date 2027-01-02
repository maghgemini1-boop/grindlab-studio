# GrindLab v2

Se abre con doble clic y funciona sin internet. Al construir quedan dos archivos que se abren solos:

- `dist/index.html`: la página que ve la gente. En el laboratorio parte eligiendo deporte: patín agresivo o skate.
- `dist/GrindLab_v2.html`: Estudio, para configurar los trucos del patín. No lleva el skate adentro.

En el laboratorio salen además `dist/patin/` y `dist/skate/` (la misma página, para esas direcciones) y `dist/inicio/` (los dibujos de la
página de inicio).

En la web hay estas direcciones:

| Dirección | Qué es |
|---|---|
| `/` | La página pública, de solo lectura: ver trucos, armar Switch-Ups, cambiar spot, cámara y avatar. Con el interruptor `skate` encendido, primero se elige el deporte. |
| `/patin` y `/skate` | Directo a cada deporte. Existen solo con ese interruptor encendido. |
| `/historia`, `/la-mordida`, `/ciudad`, `/grinds` (con `/grinds-soul` y `/grinds-frame`), `/guia`, `/privacidad` y `/quienes-somos` | Páginas de contenido. Existen solo con el interruptor `paginas`, que además pone la portada nueva en `/`. |
| `/visor` | El visor, eligiendo deporte. Ahí llevan "Abrir visor 3D" y el botón Switch. Existe solo con el interruptor `paginas`; sin él, eso está en `/`. |
| `/patin#ver=fs-royale` | El visor, abierto en ese truco. Es lo que usa el ▶ de las páginas de Grinds (`estado/pedido.js` del patín). Si le cambias el nombre a un truco, cámbialo también en `EN_VISOR`, en `src/paginas/armar.mjs`: las pruebas avisan. |
| `/sitemap.xml` y `/robots.txt` | La lista de páginas para los buscadores. Se arman solas al construir en Vercel; una página nueva entra sin hacer nada. |
| `/estudio` | Estudio completo, para configurar. No es secreta, pero lo que alguien edite ahí queda solo en su navegador. |
| `/rodaje` | Rodaje: armar reels y grabarlos, con todos los deportes (interruptor `rodaje`). Cómo usarlo: `METRAJE.md`. |
| `/juego` | El juego, una prueba de concepto: un tutorial por niveles, partidas de 2:30 con vida y stamina, y las tres primeras misiones de La Mordida, en un Neon más grande que el del visor (interruptor `juego`). |

El código está repartido en `src/`. Un comando junta todo y genera esos archivos.

## Para cambiar el código

1. Instala [Node.js](https://nodejs.org) (versión 20 o más nueva). Una sola vez.
2. Abre una terminal en esta carpeta y escribe `npm install`. Una sola vez, con internet.
3. `npm run construir` genera la carpeta `dist/`, con lo de arriba.
   `npm run trabajar` hace lo mismo y lo rehace solo cada vez que guardas un cambio; recarga la página para verlo.
4. `npm run probar` revisa en cerca de medio minuto, sin abrir el navegador, que guardar, exportar e importar siga funcionando y que
   los trucos del skate estén bien hechos.
   Úsalo antes de subir un cambio.

## Portada y páginas de contenido

Van con el interruptor `paginas` (necesita `skate`). Las palabras están en la carpeta `textos/` y se cambian desde GitHub, sin tocar código: ver `textos/LEEME.md`.

- En los enlaces de prueba de Vercel, la portada nueva ocupa `/`.
- En tu computador quedan en `dist/portada/`, `dist/historia/`, `dist/la-mordida/`, `dist/ciudad/`, `dist/grinds/`, `dist/grinds-soul/`, `dist/grinds-frame/`, `dist/guia/`, `dist/privacidad/` y `dist/quienes-somos/`; `dist/index.html` sigue trayendo los deportes.

## Cambiar los trucos que ve el público

1. En Estudio, usa **Exportar** para descargar el archivo JSON.
2. Reemplaza con él `src/deportes/patin-agresivo/datos/mis-trucos.json` (mismo nombre) y súbelo a GitHub.

Estudio también parte con esos trucos en un navegador nuevo. Si el navegador ya tiene trucos guardados, se quedan los suyos.

## Laboratorio y versión pública

| Rama | Qué es | Dirección |
|---|---|---|
| `main` | Lo que ve el público | https://grindlab.tech |
| `laboratorio` | Donde se juntan las funciones nuevas para probarlas | https://grindlab-studio-git-laboratorio-urbantrickopedia.vercel.app |

1. **Una idea, una rama.** Cada función nueva parte de `laboratorio`, en su propia rama, y vuelve a `laboratorio` con una propuesta (PR).
2. **`main` no se toca** hasta que el dueño del proyecto diga "publícalo".
3. **Cada función nueva lleva su interruptor** en `src/comun/base/novedades.js`. En el laboratorio está siempre encendida; en `main`
   puede estar guardada y apagada, sin que nadie la vea.
4. **Lanzar una función:** se pasa a `main` y su interruptor cambia de `false` a `true`. Las demás siguen apagadas.
5. **Arreglo urgente de lo público:** se hace desde `main`, se publica, y enseguida se copia a `laboratorio`.
6. **Contra los choques:** cada vez que cambie `main`, se une a `laboratorio` ese mismo día. Dos personas no trabajan a la vez en el
   mismo archivo sin avisarse.
7. **Los trucos** (`mis-trucos.json`) los sube solo su autor.

`npm run construir` arma la versión de laboratorio, y `npm run construir -- --publico` la misma que ve el público.

## Publicar en Vercel

`vercel.json` ya trae la configuración: Vercel instala, corre `npm run construir -- --vercel` y publica la carpeta `dist/`.
Cada vez que subes un cambio a la rama principal en GitHub, Vercel publica la versión nueva sola, en la misma dirección.
Las demás ramas reciben su propio enlace de prueba, con lo nuevo encendido; no cambian la página pública.
`dist/` y `node_modules/` no se suben: se generan solos.

## Instalar la página en el teléfono

La página pública (`/`) se puede instalar como app: en Android, menú del navegador y "Instalar app"; en iPhone, Compartir y
"Agregar a inicio". Después de abrirla una vez, también funciona sin internet. Estudio y `GrindLab_v2.html` no llevan nada de esto.

- Todo está en `src/publico/`: iconos, `compartir.png` (la imagen que se ve al pegar el enlace en un chat), `manifest.webmanifest`,
  `sw.js` (lo que permite abrir sin internet) y `plantillas/` con la portada de carga y la ficha para buscadores.
- La página se pide siempre primero a internet, así que al publicar todos ven la versión nueva. No hay que cambiar ningún número:
  `construir.mjs` lo calcula del contenido.
- `inicio/` tiene las dos figuras de la página para elegir deporte y la imagen para compartir el skate. Se copian solo con el
  interruptor `skate` encendido. Si cambia mucho la tabla o el personaje, hay que rehacerlas.
- El logo está en `plantillas/logo.svg` (interruptor `logo`). `portada.html` guarda el de antes, que sigue usando Estudio.
- Leaks es el personaje de portada: sale en la portada de carga (`plantillas/leaks.webp`, que va dentro de la página) y en
  `compartir.png`.
- Los iconos y esas dos son imágenes fijas. Si cambia mucho el aspecto del personaje, reemplaza `compartir.png` por otra de
  1200 x 630 con el mismo nombre.
- El enlace completo de esa imagen usa la dirección que entrega Vercel (`VERCEL_PROJECT_PRODUCTION_URL`).

## Cómo está ordenado

- `src/comun/`: lo que sirve para cualquier deporte (personajes, parque, cámara, efectos, guardado).
- `src/deportes/patin-agresivo/`: lo propio del patín (trucos, patines, movimientos, Switch-Up y sus paneles).
- `src/deportes/skate/`: lo propio del skate (trucos, tabla, zapatillas, movimientos y sus paneles).
- `src/deportes.js`: qué deportes hay y cómo se carga cada uno. Solo se arma el que se eligió.
- `src/main.js`: carga lo común y arranca el deporte. Cuál, lo decide `src/deportes.js`.
- `src/index.html`, `src/estilos/`, `src/letras/`: estructura de la pantalla, estilos y tipografías. Las letras de la app (Chakra Petch y
  Saira Condensed, interruptor `letras`) se eligen al final de `estilos/letras.css`; Estudio sigue con Barlow Condensed.
  La ciudad de noche de la portada y de la página de inicio la dibuja `publico/plantillas/ciudad.js` (interruptor `colores`).
  Los colores del logo (el mismo interruptor) están en `estilos/tema-rayo.css`, y el golpe de glitch de los títulos lo dispara
  `comun/interfaz/glitch.js`. Estudio sigue con el papel y el naranjo.

| Quiero cambiar… | Dónde (dentro de `src/`) |
|---|---|
| Encender o apagar una función nueva para el público | `comun/base/novedades.js` |
| Textos de la portada y las páginas de contenido | `textos/` (fuera de `src/`) |
| Orden de esas páginas, sus estilos, fotos y dibujos | `paginas/armar.mjs`, `estilos/paginas.css`, `publico/paginas/` y `paginas/dibujos/` |
| Estudio compartido: pantallas y botones | `comun/estudio/panel.js` y `comun/estudio/controles.js` |
| Estudio compartido: el archivo que se envía, guardar e importar | `comun/estudio/formato.js` y `comun/estudio/biblioteca.js` |
| Estudio del skate: qué se puede mover, con sus topes y nombres | `deportes/skate/estudio/campos.js` |
| Estudio del skate: los momentos y cómo pasa al motor | `deportes/skate/estudio/ficha.js` |
| Deportes de patines (quads y slide): cómo se mueven los patines y el cuerpo | `comun/patines/cuadro.js` y `comun/patines/cuerpo.js` |
| Deportes de patines: qué se puede mover en su Estudio | `comun/patines/estudio/campos.js` |
| Deportes de patines: pantallas, vestidor y arranque | `comun/patines/app/` |
| Deportes de patines: la bota, que comparten | `comun/patines/bota.js` |
| Slide: las rayas y el polvo | `comun/efectos/derrape.js` |
| Quads y slide: el patín en 3D y sus colores | `deportes/quads/equipo/` y `deportes/slide/equipo/` |
| Quads y slide: de qué posturas se parte en Estudio | `deportes/quads/datos/muestras.js` y `deportes/slide/datos/muestras.js` |
| Poses y textos de los trucos base | `deportes/patin-agresivo/datos/trucos.js` |
| Trucos que ve el público | `deportes/patin-agresivo/datos/mis-trucos.json` |
| Filtros de la lista: qué trucos van en cada tipo y nivel | `deportes/patin-agresivo/estado/tipos.js` |
| Lo que explica cada tipo, y el glosario | `deportes/patin-agresivo/interfaz/palabras.js` |
| Nombre de un truco en Topside o Negative | `deportes/patin-agresivo/estado/nombres.js` |
| Patines: armado y colores | `deportes/patin-agresivo/equipo/patines.js` |
| Patines: la bota, y el chasis con sus ruedas | `deportes/patin-agresivo/equipo/bota.js` y `chasis.js` |
| Movimiento de cada fase | `deportes/patin-agresivo/motor/pasos.js` |
| Peso del cuerpo (carga, salto, caída) y avance por el parque | `deportes/patin-agresivo/motor/peso.js` |
| Ritmo de cada fase | `deportes/patin-agresivo/motor/ritmo.js` |
| Vida al reproducir: rebote y respiración | `comun/avatar/vida.js` |
| Equilibrio sobre el spot, y hacia dónde mira | `deportes/patin-agresivo/motor/equilibrio.js` y `mirada.js` |
| Versiones Topside y Negative: quitar, ordenar y ficha propia | `deportes/patin-agresivo/estado/lista-trucos.js` |
| Cambios entre trucos (Switch-Up) | `deportes/patin-agresivo/motor/switchup.js` |
| Combos listos | `deportes/patin-agresivo/interfaz/combos.js` |
| Combos: el giro de 90° al entrar o salir de Frame (interruptor `giro90`) | `cuartoDe`, `sentidoDelCambio` y `dirOutDe90`, en `deportes/patin-agresivo/motor/switchup.js` |
| Desvío para que las piernas no choquen | `deportes/patin-agresivo/motor/esquive.js` |
| Free ride: líneas al azar. Los spots salen de `spotsDelParque` (`comun/parque/parques.js`): donde hay rampas para deslizar, también van | `deportes/patin-agresivo/motor/free-ride.js` y `interfaz/free-ride.js` |
| Modo SKATE (o BLADE): las reglas, qué truco sale, la hoja y el marcador (interruptor `duelo`) | `comun/duelo/` |
| Modo SKATE: qué trucos tiene cada deporte y cómo se muestran | `duelo/`, en cada deporte |
| La banca (interruptor `banca`): el largo; dónde se sienta y qué hace cada uno; el segundo rider; los botones | `comun/parque/banca.js`; `motor/descanso.js`, `motor/companero.js` e `interfaz/banca.js`, del patín |
| Mi rider: los nombres de la sección y de las tres listas (Me sale, En eso estoy, Algún día) | `textos/rider.txt` (fuera de `src/`) |
| Mi rider (interruptor `rider`): lo que se guarda, y la copia | `comun/rider/marcas.js` |
| Mi rider: el perfil, las marcas y la hoja del truco | `comun/rider/index.js` y `estilos/rider.css` |
| Mi rider, compartir: la imagen; lo que lleva el enlace; lo que ve quien lo abre | `tarjeta.js`, `enlace.js` y `visita.js`, en `comun/rider/` |
| Mi rider: qué trucos se marcan en cada deporte | `interfaz/rider.js`, en cada deporte |
| "Al terminar": repetir o seguir patinando; cómo elige el truco que viene | `deportes/patin-agresivo/interfaz/seguir.js` |
| Recorrido entre trucos: cuerpo, luces y empalmes | `deportes/patin-agresivo/motor/recorrido.js` |
| Recorrido: zancadas, curvas, pasos en la escalera, vueltas y 360 | `deportes/patin-agresivo/motor/recorrido-guion.js` |
| Quarters: por dónde pasan los patines, cuánto vuela y dónde cae | `comun/parque/aire.js` |
| Quarters: qué hace el cuerpo (agacharse, recoger las piernas, el 180, la caída). Aquí se suman los trucos aéreos | `deportes/patin-agresivo/motor/recorrido-quarter.js` |
| Aéreos (interruptor `aereos`): cómo se ven en Estudio, la cámara y la práctica en el quarter | `deportes/patin-agresivo/interfaz/aereos.js` |
| Aéreos: qué se puede mover, con sus topes y nombres, y los momentos | `deportes/patin-agresivo/aereos/campos.js` |
| Aéreos: qué hace el cuerpo en el aire, y los agarres | `deportes/patin-agresivo/motor/recorrido-aereo.js` |
| Aéreos: a qué ritmo gira, el mortal, cuánto recoge las piernas y cuánta altura pide | `deportes/patin-agresivo/motor/acrobacia.js` |
| Aéreos: en qué quarter se practica y por dónde pasa | `lugarDePractica` y `rutaDePractica`, en `comun/parque/aire.js` |
| Recorrido: cámara | `deportes/patin-agresivo/motor/recorrido-camara.js` |
| Recorrido: por dónde va, cuánto dura, a qué velocidad | `comun/parque/rutas.js` |
| Recorrido: qué estorba en cada parque | `comun/parque/mapa.js` |
| Botón "Ajustar este truco" del Free ride | `deportes/patin-agresivo/interfaz/ajustar-truco.js` |
| Modo descanso: posturas y acciones (patines, celular, agua) | `deportes/patin-agresivo/motor/descanso-posturas.js` |
| Modo descanso: movimiento, respiración y miradas | `deportes/patin-agresivo/motor/descanso.js` |
| Botella y celular | `comun/avatar/objetos.js` |
| Lista de trucos, Estudio y botones | `deportes/patin-agresivo/interfaz/` |
| Opciones del personaje y pestañas del vestidor | `comun/avatar/opciones.js` |
| Personajes listos (elenco) y personaje al azar | `comun/avatar/elenco.js` |
| Personajes guardados | `comun/avatar/guardados.js` |
| Hoja Patinador: elenco y pestañas | `comun/interfaz/panel-avatar.js` |
| Selector Mujer / Hombre y controles de medidas | `comun/interfaz/medidas-avatar.js` |
| Vestidor: dónde se para y desde dónde se mira | `deportes/patin-agresivo/interfaz/vestidor.js` |
| Miniaturas de las fichas | `comun/interfaz/miniaturas.js` |
| Parpadeo | `comun/avatar/rostro-vivo.js` |
| Cuánto cambian el cuerpo Estatura, Contextura y Cabeza | `comun/avatar/proporciones.js` |
| Cuerpo de cada género en su punto normal | `comun/avatar/cuerpos.js` |
| El cuerpo en vivo mientras se arrastra un control | `comun/avatar/amoldar.js` |
| Rostro, pelo, ropa | `comun/avatar/` |
| Obstáculos, piso, luces base | `comun/parque/` |
| Publicidad de neón (textos y dibujos) | `comun/parque/letreros.js` |
| Neon: murales y rayados (textos, monos, colores) | `comun/parque/grafitis.js` |
| Neon: drones que cruzan el parque | `comun/parque/drones.js` |
| Localhost Skatepub: drones (cuántos, cada cuánto) y por dónde vuelan | `comun/parque/neon-nuevo/drones.js` y `vuelos.js` |
| Skyhood: shows de drones (figuras y tiempos) | `comun/parque/azotea/show.js` |
| Wiredville: ratones con neón | `comun/parque/subterraneo/ratones.js` |
| Wiredville: letreros pintados a mano (textos y dibujos) | `comun/parque/subterraneo/letreros.js` |
| Banca del modo descanso, mochila y stickers | `comun/parque/banca.js` |
| Cambiar de skatepark, y dónde queda cada spot | `comun/parque/parques.js` |
| Wireless Skyhood: distribución (`LUGARES`), muros, quarters, agua, jardín | `comun/parque/azotea/estructura.js` |
| Wireless Skyhood: materiales | `comun/parque/azotea/materiales.js` |
| Wireless Skyhood: la ciudad desde arriba | `comun/parque/azotea/vista.js` |
| Wireless Skyhood: los cuatro ambientes de luz | `comun/parque/azotea/luces.js` |
| Cajones, barandas, escaleras y quarters de los parques nuevos (compartidos) | `comun/parque/piezas/spots.js` |
| Underground Wiredville: niveles y dónde queda cada spot (`LUGARES`) | `comun/parque/subterraneo/trazado.js` |
| Underground Wiredville: calle, canal, río, portón, banca y faroles | `comun/parque/subterraneo/calle.js` |
| Underground Wiredville: tiendas, miradores y cúpulas | `comun/parque/subterraneo/fachadas.js` |
| Underground Wiredville: arcos, puentes, tuberías y cables | `comun/parque/subterraneo/hierro.js` |
| Underground Wiredville: vitrales, letreros y materiales | `comun/parque/subterraneo/materiales.js` |
| Underground Wiredville: los cuatro ambientes de luz | `comun/parque/subterraneo/luces.js` |
| Botones para elegir skatepark y nombre al llegar | `comun/interfaz/selector-parque.js` |
| Neon nuevo (interruptor `neonNuevo`, en construcción): medidas y dónde va cada cosa | `comun/parque/neon-nuevo/trazado.js` |
| Deslizar en el coping de los quarters y del bowl (interruptor `rampas`): por dónde pasa cada borde y qué parte le toca a cada botón. El truco puede ir en cualquier punto: `state.sitio` | `comun/parque/neon-nuevo/bordes.js` |
| Lo mismo: cómo cruza el piso, sube, salta, desliza 7 metros y baja. Arriba usa las mismas poses del cajón | `deportes/patin-agresivo/motor/coping.js` (el camino) y `por-rampa.js` (el cuerpo) |
| Que la cámara dé la vuelta con las curvas, y que no se note el corte al repetir | `giroDelBorde` en `coping.js`, `deVuelta` en `por-rampa.js` y `asomarse` en `comun/camara/camara.js` |
| Entrar y salir del bowl saltando el borde, al seguir patinando | `comun/parque/neon-nuevo/trazado.js` (`puntaDelBowl`) |
| Cuántas veces hace un combo al seguir patinando (interruptor `combosAlSeguir`) | `deportes/patin-agresivo/interfaz/seguir.js` |
| Combo que recorre el bowl (interruptor `bowlLargo`): cuántos metros y a qué velocidad | `deportes/patin-agresivo/motor/tramo-largo.js` (los números) y `deslizamiento.js` |
| Botones de los grupos Quarters y Bowl, en Parque y en Estudio | `deportes/patin-agresivo/interfaz/obstaculos.js` |
| Doblar por la pared: esquinas curvas y bowl (altura, velocidad, saltos para entrar y salir) | `comun/parque/tallar.js` |
| Localhost Skatepub (antes "Neon nuevo"; por dentro sigue como `neonNuevo`): formas y pintura del piso | `comun/parque/neon-nuevo/formas.js` |
| Localhost Skatepub: materiales, y el color de cada zona (`ZONA`) | `comun/parque/neon-nuevo/materiales.js` |
| Localhost Skatepub: edificios, pasarelas y lo que quedó de la azotea | `comun/parque/neon-nuevo/torres.js` |
| Localhost Skatepub: el bar, el DJ, el Root Lounge, la escoba trofeo y las guirnaldas | `comun/parque/neon-nuevo/pub.js` |
| Localhost Skatepub: letreros de neón (textos en inglés) | `comun/parque/neon-nuevo/letreros.js`, y se colocan en `pub.js` |
| Localhost Skatepub: grafitis (textos en inglés). Los dibujos son los de Neon | `comun/parque/neon-nuevo/murales.js` y `comun/parque/grafitis.js` |
| Localhost Skatepub: los cuatro ambientes de luz | `comun/parque/neon-nuevo/luces.js` |
| Quarter pipes del fondo | `comun/parque/quarters.js` |
| Edificios y dónde va cada letrero | `comun/parque/ciudad.js` |
| Ambientes de luz (Neón, Noir, Ocaso, Luna clara) | `comun/parque/ambientes.js` |
| Menú de lluvia y luces | `comun/interfaz/menu-parque.js` |
| Cámara | `comun/camara/` |
| Cámara Cine: cuándo cambia de toma | `comun/camara/cine.js` |
| Tomas de Cine y de Sorpréndeme: ángulo, distancia y cuáles salen más | `comun/camara/tomas.js` |
| Cámara Dron: vuelos y vista amplia | `comun/camara/dron.js` |
| Cámara Dron: por dónde puede volar en cada parque | `comun/parque/parques.js` (VUELO) |
| La caída: cuándo pasa y las maneras de caerse | `deportes/patin-agresivo/motor/caida.js` |
| La caída en los quarters y el bowl (interruptor `caidaRampas`): la forma de las curvas con que choca | `perfil`, en `comun/parque/neon-nuevo/trazado.js` |
| La caída: física del muñeco | `comun/avatar/muneco.js` |
| La caída: con qué choca en cada parque | `comun/parque/choques.js` |
| La caída: cuántas hay, si no se eligió otra cosa en Estudio | `deportes/patin-agresivo/datos/constantes.js` (SUERTE_DE_SIEMPRE) |
| Cuándo se esconden los botones | `deportes/patin-agresivo/interfaz/mirando.js` |
| Botón Grabar y pantalla "Tu video" | `comun/video/grabar.js` y `estilos/grabar.css` |
| Video: qué parte de la vuelta se graba, encuadre y cámara lenta | `comun/video/toma-video.js` |
| Video: nombre, marca, formatos y zonas libres | `comun/video/rotulo.js` |
| Video: codificar (tamaño, calidad) y armar el MP4 | `comun/video/grabador.js` y `mp4.js` |
| Portada de carga (logo, barra y frases) | `publico/plantillas/portada.html` y `estilos/portada.css` |
| Título y texto para buscadores y para compartir | `publico/plantillas/cabeza.html` |
| Luces y sombras del botón HD | `comun/base/calidad.js` |
| Cuándo sube o baja la nitidez sola | `comun/base/resolucion.js` |
| Qué se guarda y se comparte de los trucos | `deportes/patin-agresivo/estado/paquete.js` |
| Completar poses incompletas | `deportes/patin-agresivo/estado/pose.js` |
| Chispas, lluvia, halos | `comun/efectos/` |

### Skate (dentro de `src/deportes/skate/`)

| Quiero cambiar… | Dónde |
|---|---|
| Los trucos: nombre, nivel, dónde se hacen, ángulos sobre el obstáculo y si se muestran (`listo`) | `datos/trucos.js` |
| Dónde va cada pie en cada truco | `datos/puestas.js` |
| Descripciones, otros nombres y glosario | `datos/textos.js` |
| Cuándo pasa cada cosa: carga, pop, vuelo, caída | `motor/fases.js` |
| La tabla en el aire, y sobre el obstáculo | `motor/vuelo.js` y `apoyos.js` |
| Los pies: raspar, patear, atrapar, empujar | `motor/pies.js` |
| Hacia qué lado gira cada cosa | `motor/signos.js`. Ningún otro archivo decide un signo |
| Altura de la cadera | `cuerpo/caderas.js` |
| Brazos, y el toque propio de cada truco | `cuerpo/estilo.js` |
| Dibujos y colores de la tabla y las zapatillas (su forma está en `comun/avatar/zapatillas.js`) | `equipo/dibujos.js` y `colores.js` |
| Cómo se elige en Sorpréndeme, y qué entiende el buscador | `estado/sorteo.js` y `buscador.js` |
| Pantallas y botones | `interfaz/` y `estilos/skate.css` |
| Desde qué lado se mira, y qué tan de frente (`ladoCamara` y `tresCuartos`) | `motor/dibujar.js` |
| La caída (interruptor `caidaSkate`): cuándo pasa, cuántas hay y las maneras de caerse. La física es la misma del patín | `cuerpo/caida.js` |
| La tabla suelta: cuánto pesa, rueda y raspa | `cuerpo/tabla-suelta.js` |
| Que nada del parque tape la cámara | `base/despejado.js` |
| Qué cierra el botón Atrás del teléfono | `interfaz/atras.js` |
| Página para elegir deporte | `publico/plantillas/inicio.html` y `estilos/inicio.css` |

- En el skate manda la tabla: primero se calcula ella, después los pies y al final el cuerpo. Un truco nuevo es una fila más en `datos/trucos.js`; el motor no conoce nombres.
- Goofy es el espejo exacto de regular, y Frontside o Backside cambia por qué lado del obstáculo se llega. Eso lo revisan las pruebas.
- `listo: true` se pone solo después de mirar el truco de costado y de frente, en regular y en goofy. Los que faltan se ven solo en el laboratorio, agregando `?borradores=1` a `/skate`.
- Los colores de la tabla se guardan en su propia clave, nunca dentro del personaje. El personaje y el parque son los mismos en todos los deportes.

## Reglas para que siga ordenado

- **Lo común nunca importa un deporte, y un deporte no importa a otro.** `npm run construir` lo revisa y se detiene si pasa.
- Lo común avisa al deporte con los enganches de `comun/base/deporte.js`.
- `state` guarda el estado de la app; cada deporte le suma lo suyo (ver `estado/estado-patin.js`).
- El orden de los imports importa: la escena se arma al cargar cada módulo. `construir.mjs` convierte la lista de `src/main.js` en la misma lista por turnos, para que la portada no se congele; por eso ahí van solo imports de una pieza cada uno, y lo que se conecta, al final.
- Los botones se conectan dentro de una función `conectar…()`.
- Todo dato que venga de afuera (un archivo importado o lo guardado en el navegador) pasa por `normalizarPose` y compañía antes de usarse. Una pose nueva con más campos los declara en `estado/pose.js`.
- La página pública guarda el avatar, la lista de avatares y el Switch-Up de cada visita con claves propias (terminan en `_publico_v1`), sin tocar lo de Estudio.
- Tus poses y trucos creados en la app viven en el navegador hasta que los exportas a `mis-trucos.json`. Respáldalos seguido con Exportar.

## Mi rider

- Es de la página pública: en Estudio no va. No hay cuentas; todo queda en el navegador de cada persona (`grindlab_rider_v1`), y "Guardar copia" lo baja en un archivo.
- Las listas son de lo que a la persona le sale en la vida real. Un truco está en una sola lista, y FS y BS se marcan por separado.
- Los nombres se cambian en `textos/rider.txt`. Los ids `sale`, `proceso` y `dia` no se cambian nunca: están en lo que la gente ya guardó. Tampoco los ids de los trucos.
- El enlace lleva todo adentro (apodo, personaje, Me sale y En eso estoy), después del `#`: no pasa por ningún servidor, y no se actualiza solo. Los enlaces ya mandados tienen que seguir abriendo: si cambia su forma, se sube `VERSION` en `enlace.js` y se siguen leyendo los anteriores.
- De pie o en la banca se elige en el perfil o en Compartir (`vestidor.sentar`, en `interfaz/vestidor.js` de cada deporte). En el patín es el mismo descanso de siempre; en el skate, una postura propia. Ninguna toca las poses de los trucos.
- Quien abre un enlace ve al personaje de su amigo, prestado: el suyo no se toca.
- Al lanzarlo, hay que decir en `textos/privacidad.txt` que el navegador guarda también el apodo y las listas, y qué muestra el enlace al compartirlo.

## Dos en la banca

- Por ahora es solo del patín, que tiene el modo "Descansar en la banca". La banca más larga se ve en todos los parques.
- El público elige con quién sentarse, y cada uno hace lo suyo. Qué hace cada uno, cambiar de lado y grabar la toma son solo de Estudio (`IS_READ_ONLY`, en `interfaz/banca.js`).
- El personaje está escrito para ser uno solo. El segundo es otra copia de esos mismos módulos, que hace `doble.mjs` al construir cuando un import termina en `?dos`. No hay código repetido: lo que se cambie en `comun/avatar`, `equipo` o el descanso vale para los dos. Se arma recién cuando alguien se sienta al lado.
- Un movimiento nuevo se agrega en `ACCIONES` (`motor/descanso-posturas.js`) y su nombre en `MODOS` (`motor/descanso.js`). Con `aPedido: true` solo sale si se elige en Estudio.
- Las manos: qué hace cada dedo en cada forma (puño, abierta, apuntar...) está en `motor/descanso-gestos.js`, y cada postura dice cuál usa con `forma`. Los mueve `comun/avatar/dedos.js`. En los trucos la mano sigue siendo la de siempre.
- Lo que hacen entre los dos (chocar las manos, mostrar el celular) está en `JUNTOS`, en el mismo archivo, y sus nombres en `ENTRE_DOS` (`interfaz/banca.js`). Sus tiempos son fijos e iguales para ambos: si uno llega antes, las manos no se encuentran.
- La toma sale sin letras ni marca, con el encuadre de la pantalla, y parte siempre desde el comienzo del movimiento.

## El Modo escena

- Solo en Estudio (interruptor `escena`): los riders de pie en lugares del parque, con patines o zapatillas, y la cámara que se mueve sola al grabar. Cómo usarlo, a mano o con guiones: `METRAJE.md`.
- La página Rodaje (`src/rodaje/`) lleva adentro la app sin botones (`comun/rodaje/motor.js`). Cada deporte se conecta en su `rodaje.js`.
- El juego vive en `src/deportes/patin-agresivo/juego/`: `fisica.js` mueve (se prueba sola, en `pruebas/juego.test.mjs`), `dibujo.js` usa las poses del visor y las lleva a su lugar en el parque, `mandos.js` lee dedos, teclas y un control de consola, `trucos.js` dice qué truco sale con cada familia y dirección (si creas uno en Estudio, agrégalo ahí: una prueba avisa si falta), `puntos.js` cuenta y `niveles.js` es el tutorial: diez niveles de Rider, qué se practica en cada uno y qué se gana. El avance se guarda en el navegador de cada persona. Si cambia una pose en Estudio, cambia también en el juego.
- El parque del juego es aparte del que se ve en el visor: está escrito en `plano.js` (pisos, quarters, cajones, barandas, en metros) y de ahí salen el choque (`terreno.js`), el dibujo (`parque.js` y `ciudad.js`) y el mapa (`mapa.js`). Para mover o agregar un spot, cambia solo `plano.js`: las pruebas avisan si queda encima de otro, si no se puede enganchar o si no se llega al final.
- Terminado el tutorial se elige qué jugar. `partida.js` lleva el reloj y la vida (las caídas y los golpes fuertes la bajan; en cero, el patinador se lesiona y hay que empezar de nuevo; una línea limpia de tres trucos devuelve un poco). `misiones.js` tiene las misiones: sus textos, qué hay que cumplir y dónde está lo que se busca (`cosas.js` lo dibuja). La stamina está en `fisica.js` (`CANSA`): cansado se empuja menos, se salta más bajo y cuesta más el equilibrio. Los sonidos se hacen en el navegador, sin archivos (`sonido.js`).
- Giros y fakie (en `fisica.js`): en el aire se gira manteniendo la dirección, y se engancha al soltarla o al llegar al borde. Hasta 45° de cruce se acomoda (`CRUZADO`); más, es caída. De espaldas, los Soul, Topside y Negative usan la postura que el visor arma para entrar con 180; en Frame el cuerpo ya va de lado y FS o BS lo elige el botón. Al salir saltando hay que soltar la dirección y volver a apretarla para girar.
- Es el mismo motor de la banca (`motor/descanso.js`): ahí `JUEGOS` dice qué se puede hacer sentado, de pie y apoyado. Las posturas de pie están en `motor/descanso-depie.js`; no son poses de trucos.
- Un lugar nuevo es una línea en `motor/lugares.js`. La prueba `escena.test.mjs` revisa que quepan dos y que no pisen nada.
- Caminar: el camino lo busca `comun/parque/senderos.js` sobre el plano de `mapa.js`; dónde va cada pie y la cámara que acompaña están en `motor/caminata.js`. Las maneras de caminar son los números de `ESTILOS`, ahí mismo. Lo de arriba del cuerpo sigue siendo la postura elegida. `caminata.test.mjs` recorre todos los caminos y revisa que ningún pie resbale.
- Los controles, la cámara y los guiones están en `interfaz/escena.js`; el comando, en `herramientas/metraje.mjs`.

## Los aéreos

- Los crea su autor en Estudio > Aéreos. Se guardan en su propia lista del navegador, sin tocar las poses ni los trucos de siempre.
- Viajan en el mismo archivo de **Exportar** (`mis-trucos.json`), en el campo `aereos`. Al importar o al recuperar un respaldo se suman: nunca borran los que ya hay.
- Las claves de `campos.js` no se cambian: están en los archivos ya guardados.
- Todavía no salen en la lista de trucos ni en Seguir patinando.

## Los tipos de truco

- El nombre y el orden de cada tipo son los de Estudio (se guardan en `categories`). Al público le llegan por `mis-trucos.json`; ahí `groove` se llama "Frame".
- **Antes de volver a exportar:** un navegador que ya había abierto Estudio conserva sus nombres, y en él `groove` sigue siendo "Groove". Lo exportado desde ahí le devuelve ese nombre al público. Cámbialo una vez a "Frame" en Estudio (el lápiz junto al nombre) y recién entonces exporta.
- Qué trucos y qué versiones se pueden elegir lo decide un solo lugar: `trucosParaElegir()`, en `estado/lista-trucos.js`. De ahí salen la lista, sus filtros, Seguir patinando y Sorpréndeme.
- Un truco Soul aparece además en Topside o en Negative solo si esa versión tiene su pose guardada y no se quitó de ese tipo en Estudio. La versión tiene su nombre y su nivel; lo que no tenga propio lo toma de su truco Soul.
- Custom son los trucos creados en Estudio, que además salen en su tipo.
- **Los giros entre trucos de un combo** (`giro90`): entrar o salir de Frame cuenta como 90°, aunque la pose quede un poco antes o después. Al entrar, el truco manda (Frontside mira al obstáculo, Backside hacia afuera): se llega con 90° o 450° por un lado, y con 270° o 630° por el otro. Los cambios guardados antes de esta regla no tienen la marca `ladoDelTruco` y se mueven como antes, hasta que se toca su giro. Al salir se elige el lado, y de eso depende si el que viene queda de frente o en alley-oop. Entre Soul y Topside no hay 90°: solo cambian los pies. Entre dos de Frame, Frontside con Frontside (o Backside con Backside) va sin giro o con 360°, y de Frontside a Backside son 180° o 540°. El panel muestra los tres giros: si se toca uno que no calza, el truco que sigue pasa a su otra versión (FS Royale a BS Royale), o el botón sale apagado si no la tiene (`girosEntreFrames` y `otraVersion`, en `motor/switchup-giros.js`). La entrada con giro sigue la misma regla, en el truco solo, en los combos y en Free ride: si deja el truco mirando al otro lado, pasa a su otra versión, porque con los pies fijos un Royale girado 180° queda con los bordes de un Farv (`caeAlOtroLado`, en `estado/giros.js`).
- Con un filtro puesto, los botones anterior y siguiente, y también Seguir patinando, pasan solo por los trucos filtrados. Sin filtro, anterior y siguiente van por los trucos en el orden de Estudio, y mantienen Topside o Negative si el que viene también está ahí. Si el truco en pantalla no es de esa lista, siguiente entra por el primero y anterior por el último.
- El truco que se marca en la lista es también desde donde parten anterior y siguiente: los dos usan `filaEnPantalla`.
- El buscador mira todos los tipos y niveles; un nivel elegido con algo escrito se suma a la búsqueda. Entiende además el nivel, otros nombres de cada tipo ("negativo", "groove") y "frontside" o "backside": están en `TAMBIEN` y `LADO`, en `palabras.js`.

## El cuerpo del patinador

- El cuerpo elegido no cambia los trucos: los pies, el desvío y la cadera de cada truco se calculan con los largos de siempre (`THIGH_LEN` y los demás de `esqueleto.js`), y recién al ubicar la cadera (`placePelvis`) entra la `talla` de quien patina. Los patines no crecen. Lo nuevo que mueva piernas o brazos multiplica esos largos por `talla`.
- Las prendas del torso miden el cuerpo cada vez que se llama a su función. Si una guarda algo ya medido, lo vuelve a medir desde `torsoActivo.alMedir`.
- Un avatar guarda `estatura`, `contextura` y `cabeza` de -1 a 1. `build` se sigue escribiendo solo para que la versión anterior abra el archivo.
- La barba que se quita al pasar a Mujer queda en el mismo avatar (`barbaGuardada`), así vuelve al pasar a Hombre y nunca le toca a otro personaje.

## Los skateparks

- Los trucos siempre ocurren en las mismas coordenadas. Un parque nuevo dice en `LUGARES` dónde está cada spot y hacia dónde se corre, y `parques.js` mueve el parque completo hasta dejar ese spot bajo el patinador.
- Por eso los cajones, barandas y escaleras de todos los parques tienen las mismas medidas (`medidas.js`), y la banca siempre lleva un muro atrás.
- Neon Concrete Oasis se arma al abrir la página; los demás, la primera vez que alguien los visita.
- `mapa.js` es el plano para andar entre trucos (cajas, postes, escaleras y quarters de cada parque) y está escrito a mano. **Si mueves o agregas algo que estorbe, anótalo ahí**, o el patinador lo atravesará al seguir patinando. Un parque nuevo necesita su plano.
- Un parque puede tener una rampa recta para subir de nivel (`rampa`, en `mapa.js`): al seguir patinando se prefiere a la escalera. Hoy la tiene solo Neon nuevo.
- Al seguir patinando, el parque se acomoda para el spot que viene apenas parte el recorrido, y el patinador se dibuja lejos de ahí hasta que llega. Para bajar de nivel no usa las escaleras: baja haciendo un truco.

## Para que ande bien en teléfonos

- La nitidez se ajusta sola mientras se reproduce: parte en 1,5 y se mueve entre 1 y 2 según lo que aguante el equipo. El botón HD solo cambia luces y sombras. Para que funcione, `bucle.js` llama a `medirCuadro()` justo antes de dibujar; si falta, `npm run construir` avisa.
- Con calidad baja solo hay un skatepark en memoria: al cambiar de parque, o al bajar la calidad, se sueltan los demás. Un parque nuevo no debe guardar referencias a sus piezas fuera de su propio grupo.
- Los materiales se preparan antes de mostrar la escena (`prepararEscena` en `comun/parque/escena.js`), para que no se trabe al aparecer. Los del parque se encargan apenas está armado (`adelanto.js`), mientras se arma el personaje.
- Todo trabajo largo al abrir se corta con `await ceder()` (`comun/base/turnos.js`).
- La página pública ocupa la pantalla completa, muesca incluida, solo si los estilos usan `env(safe-area-inset-*)`; si no, `npm run construir` avisa y deja los márgenes del navegador.
- Si el equipo corta el 3D, la escena vuelve sola; si no vuelve en 3 segundos, aparece un aviso con el botón Recargar.

## Grabar un video

- El botón Grabar (tecla **G**) graba una vuelta de lo que hay en pantalla: truco o combo, patinador, parque, luces y toma. Sale en vertical;
  desde "Tu video" se graba de nuevo en cuadrado, en horizontal o con cámara lenta.
- Va cuadro por cuadro, sin apuro: un equipo lento demora más, pero el video sale igual de parejo. Son 30 cuadros por segundo, a 1080 x 1920,
  o a 720 x 1280 con calidad baja, que es la normal en teléfonos. No lleva sonido.
- La escena avanza con `pasoEscena()` de `base/bucle.js`, el mismo paso que se usa al mirar. Algo nuevo que se mueva va ahí, no en `animate()`,
  o no saldrá en el video.
- Al terminar, cancelar o fallar, `soltar()` de `toma-video.js` deja todo como estaba. Si la cámara suma algo que se suaviza de un cuadro
  a otro, agrégalo a `copiarCamara()`.
- En cada cuadro, `crearEncuadre()` de `toma-video.js` mide la cabeza y los dos patines y mueve o achica la imagen para que quepan entre el nombre
  y la orilla. En el cuadrado el patinador va a la derecha del nombre. Con la cámara quieta se mira la vuelta antes y se elige un solo encuadre;
  el video se corta apenas el patinador se va.
- Si el navegador no puede codificar así, se graba en vivo con `MediaRecorder`; si tampoco puede, el botón no aparece.
- La dirección que sale en el video es la de la página abierta. Con doble clic en el archivo no sale ninguna.

## Cómo agregar otro deporte

El skate sirve de ejemplo. Hoy hay que tocar todo esto:

1. `src/deportes/<deporte>/`: sus datos, equipo, motor e interfaz, con un `preparar.js` y un `index.js`. Lo que necesiten varios deportes
   se pasa a `comun/` en ese momento, no antes. Lo común nunca importa un deporte: usa los enganches de `comun/base/deporte.js`.
2. `src/comun/base/novedades.js`: su interruptor, en `false`.
3. `src/deportes.js`: cómo se prepara y cómo se inicia, detrás de una constante como `__SKATE__`, para que apagado no entre a la página.
4. `construir.mjs`: esa constante; su ficha en `FICHAS` (dirección, título y descripción); cómo se describe la app; dejar fuera sus clases y
   sus estilos si está apagado; y borrar su carpeta de `dist/`.
5. `src/publico/plantillas/inicio.html`: su franja en la página de inicio, y quitarlo de "Cookin'".
6. `src/estilos/inicio.css`: dónde se corta cada franja, de pie y acostada. Los cortes de hoy son para dos: con tres hay que repartirlos de
   nuevo, o la franja nueva tapa a las otras.
7. `src/estilos/<deporte>.css`, con cada línea bajo `body[data-deporte="<deporte>"]`.
8. `vercel.json`: sumar su dirección a la lista `patin|skate`.
9. `src/publico/plantillas/portada-skate.html`: si su portada de carga lleva otro dibujo.
10. `src/publico/inicio/`: su figura para el afiche.

**Si es sobre patines** (dos patines sueltos, como los quads o los derrapes), casi todo está hecho en `comun/patines/`: el movimiento, el cuerpo, el Estudio, el
vestidor y las pantallas. El deporte pone su patín, con los puntos por donde puede apoyar, sus colores y dos o tres posturas de partida: mira
`deportes/quads/index.js`. Hacen falta los puntos 2, 3 y 8, y en `construir.mjs` basta una línea en `NUEVOS`. Un deporte que recién parte se abre desde "Cookin'", en la página de
inicio, sin franja propia: en `inicio.html` su nombre lleva `data-llega`.

Su Estudio no se programa de nuevo: `comun/estudio/panel.js` dibuja las pantallas con una lista de campos. El deporte pone esa lista
(`campos.js`), los momentos del truco y cómo se pasa todo a su motor (`ficha.js`), y de qué trucos se puede partir (`index.js`). El skate
sirve de ejemplo, en `deportes/skate/estudio/`. El patín sigue con el suyo.

Antes del tercero conviene juntar en una sola lista el nombre, el interruptor, los textos y los estilos de cada deporte, y que
`construir.mjs` saque de ahí los puntos 3, 4 y 8. También decidir si cada uno va en su propio archivo: hoy viajan todos en la misma página.

La tecla **P** cambia de skatepark.

La tecla **T** elige qué pasa al terminar el truco: repetirlo, o seguir patinando hasta otro spot y hacer uno al azar. Con Variar, Estudio o Combos abiertos el truco se repite igual, porque se está trabajando en él; y en pleno camino la barra de tiempo solo muestra cuánto falta.

La tecla **B** sienta al personaje en la banca (Descanso) y lo devuelve al truco.

La tecla **H** o el botón del ojo en la ficha ocultan los controles.

`npm run construir -- --legible` genera el HTML sin comprimir, útil para buscar errores.
Las letras incluidas son libres (SIL Open Font License, ver `src/letras/LICENCIAS.txt`). El motor 3D es Three.js r158 (MIT).
