# Sacar metraje de GrindLab

Dos maneras. Las dos usan lo mismo por dentro.

- **A mano:** la página **Rodaje** (`/rodaje`).
- **Con un guion:** un archivo de texto (`.json`) dice qué pasa en cada toma, y un comando deja los videos en una carpeta. Es lo que conviene
  para que otro programa (Antigravity, un editor con código, un script) pida las tomas.

## La página Rodaje

| Parte | Para qué |
|---|---|
| Izquierda | Las tomas del reel. Se ordenan arrastrando, se duplican y se les pone nombre |
| Centro | La toma, con la forma exacta del video. Arrastra para girar la cámara; con la rueda te acercas |
| Derecha | **Qué pasa** (escena, patín, skate, quads o slide), **Dónde**, **Quién** y **Cámara** |
| Abajo | La línea de tiempo: en una escena sumas acciones y las alargas arrastrando el borde |

- **Grabar esta toma** o **Grabar todo el reel**: los videos quedan en tus descargas, numerados en orden.
- **Guardar guion** baja el reel como archivo, y **Abrir guion** trae uno (por ejemplo, uno que escribió Antigravity).
- Los reels se guardan solos en tu navegador. Desde Rodaje no se puede cambiar un truco ni una pose.
- No funciona abriendo el archivo con doble clic: se usa desde su dirección web.

## Con un guion

Hace falta Node 20 o más nuevo, y Chrome instalado. La primera vez:

```
npm ci
npm run construir
```

Después, cada vez:

```
npm run metraje -- guiones/ejemplo.json
```

Los videos quedan en `metraje/`, uno por toma: mp4, 30 cuadros por segundo, sin letras ni marca y **sin sonido**.

| Opción | Para qué |
|---|---|
| `--rapido` | Más liviano (720 en vez de 1080), para probar |
| `--escena muro` | Solo la escena con ese nombre |
| `--salida carpeta` | Otra carpeta |
| `--chrome "ruta"` | Si no encuentra Chrome |
| `--lista` | Muestra todo lo que se puede poner hoy, en los cuatro deportes. `--lista skate`: solo ese |

## Cómo se escribe

```json
{
  "comun": { "parque": "neon", "formato": "vertical", "segundos": 6 },
  "escenas": [
    {
      "nombre": "muro",
      "lugar": "muro",
      "riders": [{ "personaje": "Bolt", "calzado": "zapatillas", "hace": "celular" }],
      "camara": { "plano": "entero", "movimiento": "lado", "angulo": 25 }
    }
  ]
}
```

Lo de `comun` vale para todas las escenas. Lo que no se dice queda como de fábrica. Si algo está mal escrito, el comando dice qué se puede poner.

| Campo | Qué es |
|---|---|
| `nombre` | El nombre del archivo de video |
| `parque` | `neon`, `azotea`, `subterraneo` o `neonNuevo` |
| `lugar` | `banca`, `muro`, o uno de los del parque (ver `--lista`). También un punto propio: `{ "x": 2, "z": -5, "mira": 90 }` |
| `camina` | Hasta dónde camina: otro lugar del parque, o un punto propio. Sale de `lugar` ya caminando, y al llegar se queda ahí de pie |
| `andar` | Cómo camina: `relajado`, `flow` o `apurado` |
| `girar` | Grados, de -180 a 180: hacia dónde quedan mirando |
| `riders` | Uno o dos. El segundo queda al lado |
| `riders[].personaje` | El nombre de alguien del elenco (`Leaks`, `Bolt`...). Sin él, el primero es el personaje de Estudio |
| `riders[].calzado` | `patines` o `zapatillas` |
| `riders[].hace` | Qué hace. Depende del lugar: `banca`, `pie` o `muro` (ver `--lista`) |
| `juntos` | Con dos: `charla`, `choque` (las palmas), `punos`, `muestra`, `muestran` o `risa`. Manda sobre `hace` |
| `camara.plano` | `entero`, `medio` (de la cintura arriba) o `cerca` (la cara del primero) |
| `camara.movimiento` | Quietos: `fija`, `acerca`, `aleja`, `lado`, `rodea` o `sube`. Caminando: `frente` (retrocede frente a él), `lado`, `atras` o `pasar` (quieta, lo mira pasar) |
| `camara.angulo`, `altura`, `zoom` | Grados desde el frente, grados hacia arriba, y cuánto se acerca (1 = normal) |
| `luces`, `lluvia` | `neon`, `noir`...; `true` o `false` |
| `segundos` | De 1 a 120 |
| `formato` | `vertical` (1080 x 1920), `cuadrado` u `horizontal` (1920 x 1080) |

Para que haga varias cosas en la misma toma, `hace` puede ser una lista con el segundo en que empieza cada una:

```json
"hace": [{ "desde": 0, "hace": "saludo" }, { "desde": 3, "hace": "hablar" }]
```

## Trucos, combos y aéreos

Una toma con `truco`, `combo` o `aereo` muestra un deporte en vez de una escena. `guiones/reel.json` tiene un ejemplo de cada cosa.

```json
{ "nombre": "grind", "deporte": "patin", "truco": "FS Royale", "spot": "rail", "entrada": "alley-oop", "camara": { "toma": "ciudad" } }
```

| Campo | Qué es |
|---|---|
| `deporte` | `patin` (si no se dice), `skate`, `quads` o `slide` |
| `truco` | El nombre del truco, como sale en `--lista` |
| `combo` | Solo patín: una lista de trucos, o el nombre de un combo listo |
| `aereo` | Solo patín: el nombre de un aéreo. Con `camara.vista`: `lado`, `otro`, `piso` o `cerca` |
| `spot` | Dónde: `ledge`, `rail`... (los de cada truco, en `--lista`) |
| `personaje` | Quién patina |
| `entrada`, `giro`, `salida` | Patín: `de-frente`, `fakie`, `alley-oop` o `truespin`, y los grados al entrar y al salir |
| `lado` | Patín, quads y slide: `izquierda` o `derecha` |
| `cara`, `pies` | Skate: `fs` o `bs`, y `regular` o `goofy` |
| `lenta`, `cae` | `true` para cámara lenta, o para que termine en el suelo (patín y skate) |
| `camara.toma` | `tres-cuartos`, `cine`, `dron`, `frente`, `ciudad`, `pies`, `rostro`, `arriba` o `quieta` |

La toma dura lo que dura el truco. `parque`, `luces`, `lluvia` y `formato` funcionan igual que en las escenas.

## Caminar

```json
{ "nombre": "camina", "parque": "azotea", "lugar": "mirador", "camina": "muro", "segundos": 10,
  "riders": [{ "personaje": "Leaks", "calzado": "zapatillas", "hace": "hablar" }], "camara": { "movimiento": "frente", "plano": "medio" } }
```

- `hace` manda de la cintura arriba: puede caminar con las manos en los bolsillos, mirando el celular, hablando a la cámara o conversando con el otro.
- Con zapatillas camina a poco más de un metro por segundo (apurado, a 1,65), y puede usar las escaleras. Con patines rueda, más rápido, y no usa escaleras.
- El camino lo busca solo, sin atravesar nada, y la cámara se corre si un muro le estorba.
- Si la toma es más corta que el camino, termina caminando.

Dos tomas del mismo guion no salen idénticas: las miradas y algunos gestos cambian, como en una persona.

**Lo que solo existe en tu navegador.** El comando abre un Chrome limpio: usa los trucos del proyecto (`mis-trucos.json`). Un aéreo, un truco o una
pose que creaste en Estudio y no están ahí no salen en los videos del comando; para esos, graba desde la página Rodaje. Los personajes propios sí
sirven, porque **Guardar guion** los escribe completos.

## Para un agente (Antigravity u otro)

1. Corre `npm run metraje -- --lista` y usa solo lo que aparece ahí.
2. Escribe un archivo nuevo en `guiones/`. No cambies nada de `src/`.
3. Prueba con `--rapido`, mira los videos, y al final graba sin esa opción.
4. Edita los mp4 de `metraje/` con las herramientas de siempre. La voz, la música y los textos se agregan en la edición.

Si prefieres manejar la página abierta (Estudio o Rodaje, no la pública), en la consola de Estudio está `window.grindlab`: `lista()`, `await poner(guion)` para verla,
`await descargar(guion, 'nombre')` para bajar el video, `await grabar(guion)` para recibirlo como Blob, y `salir()`.
