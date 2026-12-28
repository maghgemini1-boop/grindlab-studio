/* Los trucos que hay en este Estudio. Se guardan solos en el navegador, a cada cambio. Sumar un archivo nunca borra ni cambia lo que
   ya estaba: si llega otra versión de un truco, quedan las dos. */
import { escribir, readStorageRecord } from '../estado/almacen.js';
import { desempaquetar, huella, nuevoId, sanear } from './formato.js';

const AUTOR = 'grindlab_estudio_autor_v1';
export function crearBiblioteca(esquema, nombres) {
  const CLAVE = `grindlab_estudio_${esquema.deporte}_v1`;
  let trucos = [];
  const leer = () => { const d = readStorageRecord(CLAVE, 'tus trucos'); trucos = (Array.isArray(d.trucos) ? d.trucos : []).map(t => sanear(t, esquema)).filter(Boolean); return trucos; };
  const guardar = () => escribir(CLAVE, { trucos }, 'tus trucos');
  const libre = nombre => { const usados = new Set(trucos.map(t => t.nombre.toLowerCase())); if (!usados.has(nombre.toLowerCase())) return nombre; for (let i = 2; ; i++) if (!usados.has(`${nombre} ${i}`.toLowerCase())) return `${nombre} ${i}`; };
  const sumar = t => { trucos.push(t); guardar(); return t; };
  return {
    leer, guardar,
    todos: () => trucos,
    uno: id => trucos.find(t => t.id === id),
    crear: (base, nombre) => sumar(sanear({ ...base, id: nuevoId(), nombre: libre(nombre), autor: base.autor || leerAutor(), creado: Date.now(), cambiado: Date.now(), deporte: esquema.deporte }, esquema)),
    // Cambia un truco entero por otro igual con cambios. Devuelve el que quedó, ya saneado
    cambiar(id, cambios, guardarYa = true) {
      const i = trucos.findIndex(t => t.id === id);
      if (i < 0) return null;
      trucos[i] = sanear({ ...trucos[i], ...cambios, id, cambiado: Date.now() }, esquema);
      if (guardarYa) guardar(); // mientras se arrastra un control no: se guarda al soltarlo
      return trucos[i];
    },
    borrar(id) { trucos = trucos.filter(t => t.id !== id); guardar(); },
    devolver(t) { if (!trucos.some(x => x.id === t.id)) sumar(t); },
    /* { sumados, repetidos, error } */
    importar(contenido) {
      const { trucos: llegan, error } = desempaquetar(contenido, esquema, nombres), sumados = [];
      let repetidos = 0;
      for (const t of llegan) {
        if (trucos.some(x => huella(x) === huella(t))) { repetidos++; continue; }
        if (trucos.some(x => x.id === t.id)) t.id = nuevoId();
        t.nombre = libre(t.nombre);
        trucos.push(t);
        sumados.push(t);
      }
      if (sumados.length) guardar();
      return { sumados, repetidos, error };
    }
  };
}
export const leerAutor = () => { const { autor } = readStorageRecord(AUTOR, 'tu nombre'); return typeof autor === 'string' ? autor : ''; };
export const guardarAutor = autor => escribir(AUTOR, { autor }, 'tu nombre', true);
