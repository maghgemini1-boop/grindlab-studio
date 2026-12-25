# GrindLab v2

La app se usa con un solo archivo: `dist/GrindLab_v2.html`. Se abre con doble clic y funciona sin internet.
El código está repartido en `src/`. Un comando junta todo y genera ese archivo.

## Para cambiar el código

1. Instala [Node.js](https://nodejs.org) (versión 20 o más nueva). Una sola vez.
2. Abre una terminal en esta carpeta y escribe `npm install`. Una sola vez, con internet.
3. `npm run construir` genera `dist/GrindLab_v2.html`.
   `npm run trabajar` hace lo mismo y lo rehace solo cada vez que guardas un cambio; recarga la página para verlo.

## Publicar en Vercel

`vercel.json` ya trae la configuración: Vercel instala, corre `npm run construir` y publica la carpeta `dist/`.
Cada vez que subes un cambio a la rama principal en GitHub, Vercel publica la versión nueva sola, en la misma dirección.
`dist/` y `node_modules/` no se suben: se generan solos.

## Dónde está cada cosa

| Quiero cambiar… | Carpeta o archivo |
|---|---|
| Poses y textos de los trucos base | `src/datos/trucos.js` |
| Opciones del panel Avatar (nombres, colores) | `src/datos/opciones-avatar.js` |
| Lo que se guarda en el navegador | `src/estado/guardado.js` |
| Obstáculos, piso, luces, letreros | `src/parque/` |
| Chispas, lluvia, halos | `src/efectos/` |
| Medidas de cada cuerpo | `src/avatar/cuerpos.js` |
| Rostro, implantes, neón | `src/avatar/rostro-pintura.js`, `rostro-forma.js`, `implantes.js` |
| Pelo, gorros, ropa, telas, patines | `src/avatar/` |
| Movimiento de cada fase | `src/motor/pasos.js` |
| Cambios entre trucos | `src/motor/switchup.js` |
| Desvío para que las piernas no choquen | `src/motor/esquive.js` |
| Cámara | `src/camara/` |
| Paneles y botones | `src/interfaz/` |
| Textos y estructura de la pantalla | `src/index.html` |
| Estilos | `src/estilos/app.css` y clases de Tailwind en el HTML |

## Reglas para que siga ordenado

- `src/main.js` importa los módulos en un orden que importa: datos, parque, avatar, motor, interfaz. La escena se arma al cargarlos.
- El motor no importa paneles. Si un panel necesita enterarse de cada cuadro, se inscribe en `alMover` (`src/motor/mover.js`).
- En los paneles, los botones se conectan dentro de una función `conectar…()` que llama `main.js`.
- Los datos que cambian desde varios lugares viven en un objeto compartido: `state` (la app), `guardado` (lo que se guarda).
- Tus poses y trucos creados en la app **no están en esta carpeta**: viven en el navegador. Respáldalos con Exportar.

La tecla **H** o el botón del ojo en la ficha ocultan los controles.

`npm run construir -- --legible` genera el HTML sin comprimir, útil para buscar errores.
Las letras incluidas son libres (SIL Open Font License, ver `src/letras/LICENCIAS.txt`). El motor 3D es Three.js r158 (MIT).
