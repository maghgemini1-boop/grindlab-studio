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

## Cambiar los trucos que ve el público

1. En Estudio, usa **Exportar** para descargar el archivo JSON.
2. Reemplaza con él `src/deportes/patin-agresivo/datos/mis-trucos.json` (mismo nombre) y súbelo a GitHub.

Estudio también parte con esos trucos en un navegador nuevo. Si el navegador ya tiene trucos guardados, se quedan los suyos.

## Publicar en Vercel

`vercel.json` ya trae la configuración: Vercel instala, corre `npm run construir` y publica la carpeta `dist/`.
Cada vez que subes un cambio a la rama principal en GitHub, Vercel publica la versión nueva sola, en la misma dirección.
`dist/` y `node_modules/` no se suben: se generan solos.

## Cómo está ordenado

- `src/comun/`: lo que sirve para cualquier deporte (personajes, parque, cámara, efectos, guardado).
- `src/deportes/patin-agresivo/`: lo propio del patín (trucos, patines, movimientos, Switch-Up y sus paneles).
- `src/main.js`: carga lo común y arranca el deporte.
- `src/index.html`, `src/estilos/`, `src/letras/`: estructura de la pantalla, estilos y tipografías.

| Quiero cambiar… | Dónde (dentro de `src/`) |
|---|---|
| Poses y textos de los trucos base | `deportes/patin-agresivo/datos/trucos.js` |
| Trucos que ve el público | `deportes/patin-agresivo/datos/mis-trucos.json` |
| Patines | `deportes/patin-agresivo/equipo/patines.js` |
| Movimiento de cada fase | `deportes/patin-agresivo/motor/pasos.js` |
| Cambios entre trucos (Switch-Up) | `deportes/patin-agresivo/motor/switchup.js` |
| Desvío para que las piernas no choquen | `deportes/patin-agresivo/motor/esquive.js` |
| Free ride: líneas al azar y tomas de cámara | `deportes/patin-agresivo/motor/free-ride.js` |
| Botón "Ajustar este truco" del Free ride | `deportes/patin-agresivo/interfaz/ajustar-truco.js` |
| Modo descanso: posturas y acciones (patines, celular, agua) | `deportes/patin-agresivo/motor/descanso-posturas.js` |
| Modo descanso: movimiento, respiración y miradas | `deportes/patin-agresivo/motor/descanso.js` |
| Botella y celular | `comun/avatar/objetos.js` |
| Lista de trucos, Estudio y botones | `deportes/patin-agresivo/interfaz/` |
| Opciones del panel Avatar | `comun/avatar/opciones.js` |
| Avatares guardados y generador al azar | `comun/avatar/guardados.js` |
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
| Chispas, lluvia, halos | `comun/efectos/` |

## Reglas para que siga ordenado

- **Lo común nunca importa un deporte, y un deporte no importa a otro.** `npm run construir` lo revisa y se detiene si pasa.
- Lo común avisa al deporte con los enganches de `comun/base/deporte.js`.
- `state` guarda el estado de la app; cada deporte le suma lo suyo (ver `estado/estado-patin.js`).
- El orden de los imports importa: la escena se arma al cargar cada módulo.
- Los botones se conectan dentro de una función `conectar…()`.
- Tus poses y trucos creados en la app viven en el navegador hasta que los exportas a `mis-trucos.json`. Respáldalos seguido con Exportar.

## Los skateparks

- Los trucos siempre ocurren en las mismas coordenadas. Un parque nuevo dice en `LUGARES` dónde está cada spot y hacia dónde se corre, y `parques.js` mueve el parque completo hasta dejar ese spot bajo el patinador.
- Por eso los cajones, barandas y escaleras de todos los parques tienen las mismas medidas (`medidas.js`), y la banca siempre lleva un muro atrás.
- Neon Concrete Oasis se arma al abrir la página; los demás, la primera vez que alguien los visita.

## Cuando llegue el segundo deporte

1. Crear `src/deportes/<deporte>/` con sus datos, equipo, motor e interfaz, y una función que lo inicie.
2. Lo que ambos necesiten (por ejemplo la lista de trucos o los paneles, que hoy viven en el patín) se pasa a `comun/` en ese momento, no antes.
3. `main.js` elige qué deporte arrancar.

La tecla **P** cambia de skatepark.

La tecla **B** sienta al personaje en la banca (Descanso) y lo devuelve al truco.

La tecla **H** o el botón del ojo en la ficha ocultan los controles.

`npm run construir -- --legible` genera el HTML sin comprimir, útil para buscar errores.
Las letras incluidas son libres (SIL Open Font License, ver `src/letras/LICENCIAS.txt`). El motor 3D es Three.js r158 (MIT).
