# Reglas para trabajar en GrindLab

Lee `LEEME.md` antes de cambiar algo: explica el orden del código, las ramas y los interruptores.

- `main` es lo que ve el público. No subas ni unas nada a `main` sin que el dueño del proyecto diga "publícalo".
- Lo nuevo parte de la rama `laboratorio`, en una rama por idea, y vuelve a `laboratorio` con una propuesta (PR).
- Cada función nueva a la vista lleva su interruptor en `src/comun/base/novedades.js`, en `false` hasta que se lance.
- Un arreglo urgente de lo público sale de `main` y después se copia a `laboratorio`.
- No cambies las poses ni agregues trucos: `mis-trucos.json` lo sube solo su autor.
- Pregunta antes de cambiar algo dentro de Estudio.
- La transición de Savannah a Unity está aprobada: no la cambies.
- El repositorio es público: no subas claves, datos personales ni sorpresas que todavía no se deban saber.
- Antes de proponer un cambio: `npm run probar`, `npm run construir` y `npm run construir -- --publico`.
- Las personas del proyecto no son todas programadoras: explica en español simple y corto.
