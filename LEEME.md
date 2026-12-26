# GrindLab v2

La app se usa con un solo archivo: `dist/GrindLab_v2.html`. Se abre con doble clic y funciona sin internet.
En la web hay dos direcciones:

| Dirección | Qué es |
|---|---|
| `/` | La página pública, de solo lectura: ver trucos, armar Switch-Ups, cambiar spot, cámara y avatar. |
| `/estudio` | Estudio completo, para configurar. No es secreta, pero lo que alguien edite ahí queda solo en su navegador. |

El código está repartido en `src/`. Un comando junta todo y genera ese archivo.

## Para cambiar el código

1. Instala [Node.js](https://nodejs.org) (versión 20 o más nueva). Una sola vez.
2. Abre una terminal en esta carpeta y escribe `npm install`. Una sola vez, con internet.
3. `npm run construir` genera `dist/GrindLab_v2.html`.
   `npm run trabajar` hace lo mismo y lo rehace solo cada vez que guardas un cambio; recarga la página para verlo.
4. `npm run probar` revisa en un segundo, sin abrir el navegador, que guardar, exportar e importar siga funcionando.
   Úsalo antes de subir un cambio.

## Cambiar los trucos que ve el público

1. En Estudio, usa **Exportar** para descargar el archivo JSON.
2. Reemplaza con él `src/deportes/patin-agresivo/datos/mis-trucos.json` (mismo nombre) y súbelo a GitHub.

Estudio también parte con esos trucos en un navegador nuevo. Si el navegador ya tiene trucos guardados, se quedan los suyos.

## Publicar en Vercel

`vercel.json` ya trae la configuración: Vercel instala, corre `npm run construir` y publica la carpeta `dist/`.
Cada vez que subes un cambio a la rama principal en GitHub, Vercel publica la versión nueva sola, en la misma dirección.
`dist/` y `node_modules/` no se suben: se generan solos.

## Instalar la página en el teléfono

La página pública (`/`) se puede instalar como app: en Android, menú del navegador y "Instalar app"; en iPhone, Compartir y
"Agregar a inicio". Después de abrirla una vez, también funciona sin internet. Estudio y `GrindLab_v2.html` no llevan nada de esto.

- Todo está en `src/publico/`: iconos, `compartir.png` (la imagen que se ve al pegar el enlace en un chat), `manifest.webmanifest`,
  `sw.js` (lo que permite abrir sin internet) y `plantillas/` con la portada de carga y la ficha para buscadores.
- La página se pide siempre primero a internet, así que al publicar todos ven la versión nueva. No hay que cambiar ningún número:
  `construir.mjs` lo calcula del contenido.
- Los iconos y `compartir.png` son imágenes fijas. Si cambia mucho el aspecto del personaje, reemplaza `compartir.png` por otra de
  1200 x 630 con el mismo nombre.
- El enlace completo de esa imagen usa la dirección que entrega Vercel (`VERCEL_PROJECT_PRODUCTION_URL`).

## Cómo está ordenado

- `src/comun/`: lo que sirve para cualquier deporte (personajes, parque, cámara, efectos, guardado).
- `src/deportes/patin-agresivo/`: lo propio del patín (trucos, patines, movimientos, Switch-Up y sus paneles).
- `src/main.js`: carga lo común y arranca el deporte.
- `src/index.html`, `src/estilos/`, `src/letras/`: estructura de la pantalla, estilos y tipografías.

| Quiero cambiar… | Dónde (dentro de `src/`) |
|---|---|
| Poses y textos de los trucos base | `deportes/patin-agresivo/datos/trucos.js` |
| Trucos que ve el público | `deportes/patin-agresivo/datos/mis-trucos.json` |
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
| Desvío para que las piernas no choquen | `deportes/patin-agresivo/motor/esquive.js` |
| Free ride: líneas al azar y tomas de cámara | `deportes/patin-agresivo/motor/free-ride.js` |
| Botón "Ajustar este truco" del Free ride | `deportes/patin-agresivo/interfaz/ajustar-truco.js` |
| Modo descanso: posturas y acciones (patines, celular, agua) | `deportes/patin-agresivo/motor/descanso-posturas.js` |
| Modo descanso: movimiento, respiración y miradas | `deportes/patin-agresivo/motor/descanso.js` |
| Botella y celular | `comun/avatar/objetos.js` |
| Lista de trucos, Estudio y botones | `deportes/patin-agresivo/interfaz/` |
| Opciones del personaje y pestañas del vestidor | `comun/avatar/opciones.js` |
| Personajes listos (elenco) y personaje al azar | `comun/avatar/elenco.js` |
| Personajes guardados | `comun/avatar/guardados.js` |
| Hoja Patinador: elenco y pestañas | `comun/interfaz/panel-avatar.js` |
| Vestidor: dónde se para y desde dónde se mira | `deportes/patin-agresivo/interfaz/vestidor.js` |
| Miniaturas de las fichas | `comun/interfaz/miniaturas.js` |
| Parpadeo | `comun/avatar/rostro-vivo.js` |
| Cuerpos, rostro, pelo, ropa | `comun/avatar/` |
| Obstáculos, piso, luces base | `comun/parque/` |
| Publicidad de neón (textos y dibujos) | `comun/parque/letreros.js` |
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
| Quarter pipes del fondo | `comun/parque/quarters.js` |
| Edificios y dónde va cada letrero | `comun/parque/ciudad.js` |
| Ambientes de luz (Neón, Noir, Ocaso, Luna clara) | `comun/parque/ambientes.js` |
| Menú de lluvia y luces | `comun/interfaz/menu-parque.js` |
| Cámara | `comun/camara/` |
| Cámara Cine: tomas y cuándo cambian | `deportes/patin-agresivo/interfaz/cine.js` |
| Cámara Dron: vuelos y vista amplia | `deportes/patin-agresivo/interfaz/dron.js` |
| Cámara Dron: por dónde puede volar en cada parque | `comun/parque/parques.js` (VUELO) |
| Cuándo se esconden los botones | `deportes/patin-agresivo/interfaz/mirando.js` |
| Portada de carga (logo, barra y frases) | `publico/plantillas/portada.html` y `estilos/portada.css` |
| Título y texto para buscadores y para compartir | `publico/plantillas/cabeza.html` |
| Luces y sombras del botón HD | `comun/base/calidad.js` |
| Cuándo sube o baja la nitidez sola | `comun/base/resolucion.js` |
| Qué se guarda y se comparte de los trucos | `deportes/patin-agresivo/estado/paquete.js` |
| Completar poses incompletas | `deportes/patin-agresivo/estado/pose.js` |
| Chispas, lluvia, halos | `comun/efectos/` |

## Reglas para que siga ordenado

- **Lo común nunca importa un deporte, y un deporte no importa a otro.** `npm run construir` lo revisa y se detiene si pasa.
- Lo común avisa al deporte con los enganches de `comun/base/deporte.js`.
- `state` guarda el estado de la app; cada deporte le suma lo suyo (ver `estado/estado-patin.js`).
- El orden de los imports importa: la escena se arma al cargar cada módulo. `construir.mjs` convierte la lista de `src/main.js` en la misma lista por turnos, para que la portada no se congele; por eso ahí van solo imports de una pieza cada uno, y lo que se conecta, al final.
- Los botones se conectan dentro de una función `conectar…()`.
- Todo dato que venga de afuera (un archivo importado o lo guardado en el navegador) pasa por `normalizarPose` y compañía antes de usarse. Una pose nueva con más campos los declara en `estado/pose.js`.
- La página pública guarda el avatar, la lista de avatares y el Switch-Up de cada visita con claves propias (terminan en `_publico_v1`), sin tocar lo de Estudio.
- Tus poses y trucos creados en la app viven en el navegador hasta que los exportas a `mis-trucos.json`. Respáldalos seguido con Exportar.

## Los skateparks

- Los trucos siempre ocurren en las mismas coordenadas. Un parque nuevo dice en `LUGARES` dónde está cada spot y hacia dónde se corre, y `parques.js` mueve el parque completo hasta dejar ese spot bajo el patinador.
- Por eso los cajones, barandas y escaleras de todos los parques tienen las mismas medidas (`medidas.js`), y la banca siempre lleva un muro atrás.
- Neon Concrete Oasis se arma al abrir la página; los demás, la primera vez que alguien los visita.

## Para que ande bien en teléfonos

- La nitidez se ajusta sola mientras se reproduce: parte en 1,5 y se mueve entre 1 y 2 según lo que aguante el equipo. El botón HD solo cambia luces y sombras. Para que funcione, `bucle.js` llama a `medirCuadro()` justo antes de dibujar; si falta, `npm run construir` avisa.
- Con calidad baja solo hay un skatepark en memoria: al cambiar de parque, o al bajar la calidad, se sueltan los demás. Un parque nuevo no debe guardar referencias a sus piezas fuera de su propio grupo.
- Los materiales se preparan antes de mostrar la escena (`prepararEscena` en `comun/parque/escena.js`), para que no se trabe al aparecer. Los del parque se encargan apenas está armado (`adelanto.js`), mientras se arma el personaje.
- Todo trabajo largo al abrir se corta con `await ceder()` (`comun/base/turnos.js`).
- La página pública ocupa la pantalla completa, muesca incluida, solo si los estilos usan `env(safe-area-inset-*)`; si no, `npm run construir` avisa y deja los márgenes del navegador.
- Si el equipo corta el 3D, la escena vuelve sola; si no vuelve en 3 segundos, aparece un aviso con el botón Recargar.

## Cuando llegue el segundo deporte

1. Crear `src/deportes/<deporte>/` con sus datos, equipo, motor e interfaz, y una función que lo inicie.
2. Lo que ambos necesiten (por ejemplo la lista de trucos o los paneles, que hoy viven en el patín) se pasa a `comun/` en ese momento, no antes.
3. `main.js` elige qué deporte arrancar.

La tecla **P** cambia de skatepark.

La tecla **B** sienta al personaje en la banca (Descanso) y lo devuelve al truco.

La tecla **H** o el botón del ojo en la ficha ocultan los controles.

`npm run construir -- --legible` genera el HTML sin comprimir, útil para buscar errores.
Las letras incluidas son libres (SIL Open Font License, ver `src/letras/LICENCIAS.txt`). El motor 3D es Three.js r158 (MIT).
