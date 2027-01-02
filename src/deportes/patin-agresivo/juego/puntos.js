/* Los puntos. Una línea junta todo lo que pasa desde que despega hasta que vuelve a rodar: cada truco suma, y el total se multiplica por cuántos fueron.
   Si se cae, la línea se pierde. Repetir un truco en la ronda vale la mitad, y después un cuarto. */
const VALE = { basico: 100, intermedio: 150, avanzado: 250, pro: 350 }, POR_SEGUNDO = 80, POR_GIRO = 60, FAKIE = 50, ESCALERA = 150;
export function crearPuntos(fichaDe) {
  const vistos = new Map();
  let linea = null;
  const abrir = () => { linea ??= { trucos: [], nombres: [], suma: 0, cuantos: 0, tramos: [] }; return linea; };
  const girar = (l, giro) => { if (giro) { l.suma += giro / 180 * POR_GIRO; l.cuantos++; l.nombres.push(`${giro}`); } };
  // antes: cómo entró («Fakie», «180»), que va pegado al nombre del truco
  function sumar(id, antes = []) {
    const { nombre, nivel } = fichaDe(id), veces = vistos.get(id) || 0, l = abrir();
    vistos.set(id, veces + 1);
    l.ultimo = (VALE[nivel] || 150) * (veces === 0 ? 1 : veces === 1 ? 0.5 : 0.25);
    l.suma += l.ultimo; l.cuantos++; l.trucos.push(id); l.nombres.push([...antes, nombre].join(' '));
    l.antes = antes;
  }
  function quitar(l) { const id = l.trucos.pop(); vistos.set(id, vistos.get(id) - 1); l.nombres.pop(); l.cuantos--; l.suma -= l.ultimo; }
  return {
    engancha({ truco, giro, fakie }) {
      const l = abrir(), antes = [];
      if (fakie) { antes.push('Fakie'); l.suma += FAKIE; }
      if (giro) { antes.push(`${giro}`); l.suma += giro / 180 * POR_GIRO; l.cuantos++; }
      l.tramos.push({ cambios: 0 }); sumar(truco, antes);
    },
    cambia({ truco, corrige }) {
      const l = abrir();
      const antes = corrige ? l.antes : [];
      if (corrige) quitar(l); // los dos toques son un solo truco
      if (!corrige) l.tramos[l.tramos.length - 1].cambios++;
      sumar(truco, antes);
    },
    desliza(dt) { if (linea) linea.suma += POR_SEGUNDO * dt; },
    suelta(a) { const l = abrir(); Object.assign(l.tramos[l.tramos.length - 1], a); },
    // Volvió a rodar: devuelve la línea completa, o null si no hizo nada que valga
    aterriza({ salto, giro, desde, hasta }) {
      const gap = salto && desde > 1.3 && hasta < 0.3 && !linea, l = linea || giro || gap ? abrir() : null;
      linea = null;
      if (!l) return null;
      girar(l, giro);
      if (gap) { l.suma += ESCALERA; l.cuantos++; l.nombres.push('Escalera'); }
      return { ...l, puntos: Math.round(l.suma * l.cuantos / 5) * 5 };
    },
    cae() { linea = null; },
    nuevaRonda() { linea = null; vistos.clear(); },
    actual: () => linea
  };
}
