/* Lee los archivos de textos/: cada texto va debajo de su nombre entre corchetes. Lo que se escribe ahí nunca se toma como HTML. */
const limpio = t => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const conNegrita = t => limpio(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

export function leerTextos(fuente, archivo) {
  const textos = new Map();
  let clave = '', lineas = [];
  const cerrar = () => { if (clave) textos.set(clave, lineas.join('\n').trim()); lineas = []; };
  for (const linea of fuente.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (linea.startsWith('#')) continue;
    const marca = linea.match(/^\[([a-z0-9.-]+)\]\s*$/);
    if (marca) {
      cerrar();
      clave = marca[1];
      if (textos.has(clave)) throw new Error(`textos/${archivo}: [${clave}] está dos veces`);
    } else if (clave) lineas.push(linea);
    else if (linea.trim()) throw new Error(`textos/${archivo}: hay texto antes del primer [nombre]: "${linea}"`);
  }
  cerrar();

  const usadas = new Set();
  const pedir = k => {
    usadas.add(k);
    if (!textos.get(k)) throw new Error(`textos/${archivo}: falta el texto [${k}]`);
    return textos.get(k);
  };
  return {
    sobran: () => [...textos.keys()].filter(k => !usadas.has(k)),
    // Sin formato, para lo que no admite negrita ni saltos: el título de la pestaña y las descripciones de las imágenes
    plano: k => limpio(pedir(k).replaceAll('**', '').replace(/\s+/g, ' ')),
    t: k => conNegrita(pedir(k)).replaceAll('\n', '<br>'),
    parrafos: k => pedir(k).split(/\n\s*\n/).map(p => `<p>${conNegrita(p).replaceAll('\n', '<br>')}</p>`).join(''),
    // Una por línea, "Palabra: lo que significa"
    lista: k => pedir(k).split('\n').filter(l => l.trim()).map(l => {
      const corte = l.indexOf(':');
      if (corte < 1) throw new Error(`textos/${archivo}: en [${k}] a esta línea le falta ":" → "${l}"`);
      return [conNegrita(l.slice(0, corte).trim()), conNegrita(l.slice(corte + 1).trim())];
    })
  };
}
