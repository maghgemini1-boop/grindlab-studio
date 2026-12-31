/* Los aéreos creados, para quien los necesita sin conocer Estudio: Exportar, Importar y Respaldos. Los guarda el editor
   (comun/estudio/biblioteca.js), que se inscribe aquí al conectarse; apagado el interruptor, no hay ninguno.
   sumar(lista): agrega los que falten. Nunca borra ni cambia los que ya estaban. */
export const aereos = { todos: () => [], sumar() {} };
// Lo que se agrega al archivo de Exportar: nada, si no hay
export const paraExportar = () => { const van = aereos.todos(); return van.length ? { aereos: van } : {}; };
