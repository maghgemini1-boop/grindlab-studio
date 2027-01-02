/* El tutorial: diez niveles de Rider. Cada uno enseña una sola cosa, se practica, y al cumplirlo se gana la siguiente. Al terminar queda el parque libre:
   cada dos trucos caídos de una familia se gana uno más de ella. No sabe de pantallas ni de botones: recibe lo que pasa y devuelve las novedades.
   La historia sale de textos/la-mordida.txt ("Del seco al cable"). */
import { FAMILIAS, SOUL } from './trucos.js';

const { soul, topside, negative, frame } = FAMILIAS, POR_TRUCO = 2;
// En qué orden se ganan. BS va aparte: son los mismos de Frame, hacia el otro lado
export const GRUPOS = {
  soul: Object.values(soul.trucos), frame: [...Object.values(frame.trucos), ...Object.values(frame.doble)], bs: Object.values(frame.bs),
  topside: Object.values(topside.trucos), negative: Object.values(negative.trucos)
};
export const grupoDe = clave => Object.keys(GRUPOS).find(g => GRUPOS[g].includes(clave));

/* Un paso: dice(m) es la instrucción, con los botones del mando que se esté usando (m, en pantalla.js). mira(e, memo) dice cuánto avanza con lo que pasó.
   da: el truco que se gana al llegar a él. en: el obstáculo donde se practica; ahí el patinador va solo hasta el borde, y vuelve a partir cada vez.
   equilibrio: 0 no se cae, 1 normal. parte: qué tan chueco queda al enganchar. lento: cámara lenta justo cuando hay que saltar */
const linea = f => e => (e.que === 'linea' && f(e.linea) ? 1 : 0), cae = clave => linea(l => l.trucos.includes(clave));
const truco = (da, familia, d, mas = {}) => ({ id: da, da, en: 'ledge', equilibrio: 0.5, dice: m => m.truco(familia, d, mas.bs), mira: cae(da), casi: e => e.que === 'linea' && 'Salió otro truco: apunta la dirección justo antes de apretar', ...mas });
const cambios = n => linea(l => l.tramos.some(t => t.cambios >= n));

export const NIVELES = [
  { nombre: 'Rodar', gana: 'Rodar', texto: 'El patinador avanza solo. Tú decides hacia dónde va y qué tan rápido.', pasos: [
    { id: 'dobla', veces: 2, dice: m => `${m.dobla} Dobla hacia los dos lados`, mira(e, memo) {
      if (e.que !== 'cuadro' || Math.abs(e.pide.dobla) < 0.3) return 0;
      const lado = e.pide.dobla > 0 ? 'der' : 'izq', antes = memo[lado] || 0;
      memo[lado] = antes + e.dt;
      return antes < 0.4 && memo[lado] >= 0.4 ? 1 : 0;
    } },
    { id: 'empuja', dice: m => `Mantén ${m.empuja} para tomar velocidad`, mira: e => (e.que === 'cuadro' && e.s.v > 5.8 ? 1 : 0) },
    { id: 'frena', dice: m => `Mantén ${m.frena} hasta parar`, mira: e => (e.que === 'cuadro' && e.pide.frena && e.s.v < 0.1 ? 1 : 0) }
  ] },
  { nombre: 'Saltar', gana: 'Saltar', abre: 'salta', texto: 'Todos los trucos parten con un salto. Mientras más aprietas, más alto sales.', pasos: [
    { id: 'salta', veces: 2, dice: m => `Toca ${m.salta} para saltar`, mira: e => (e.que === 'aterriza' && e.salto ? 1 : 0) },
    { id: 'alto', dice: m => `Mantén ${m.salta} y suelta: salto alto`, mira: e => (e.que === 'aterriza' && e.salto && e.aire > 0.92 ? 1 : 0), casi: e => e.que === 'aterriza' && 'Mantén un poco más antes de soltar' }
  ] },
  { nombre: 'Tu primer truco', gana: 'Soul', texto: 'Grindear es deslizarse por un borde. Cuando aparezca “¡Ahora!”, aprieta el botón y el patinador salta y se engancha solo.', pasos: [
    truco(SOUL, 'soul', 'c', { veces: 2, equilibrio: 0, lento: true }),
    { id: 'sal', en: 'ledge', equilibrio: 0, dice: m => `Engánchate y sal antes del final con ${m.salta}`, mira: linea(l => l.tramos.some(t => t.hastaElFinal === false)), casi: e => e.que === 'linea' && 'Salta mientras todavía vas en el borde' }
  ] },
  { nombre: 'Equilibrio', gana: 'Equilibrio', texto: 'Desde ahora te puedes caer. Si la barra se va a un lado, empuja hacia el otro hasta dejarla al centro.', pasos: [
    { id: 'final', veces: 2, en: 'ledge', equilibrio: 1, parte: 0.3, dice: m => `Grindea hasta el final. ${m.dobla} deja la barra al centro`, mira: linea(l => l.tramos.some(t => t.hastaElFinal)) }
  ] },
  { nombre: 'Direcciones', gana: 'Elegir el truco', texto: 'Un mismo botón tiene varios trucos. La dirección elige cuál sale.', pasos: [truco('makio', 'soul', 'n'), truco('mizou', 'soul', 'o'), truco('acid', 'soul', 'e')] },
  { nombre: 'Combos', gana: 'Cambiar de truco', texto: 'En el borde puedes pasar de un truco a otro sin bajarte. Mientras más trucos juntas, más se multiplican los puntos.', pasos: [
    { id: 'cambio', en: 'ledge', equilibrio: 0.5, dice: m => `Engánchate y, en el borde, haz otro: ${m.truco('soul', 'n')}`, mira: cambios(1), casi: e => e.que === 'linea' && 'Falta el segundo truco antes de bajarte' },
    { id: 'combo', en: 'ledge', equilibrio: 0.5, dice: () => 'Junta tres trucos en el mismo borde', mira: cambios(2), casi: e => e.que === 'linea' && 'Tienen que ser tres sin bajarte' }
  ] },
  { nombre: 'Frame', gana: 'Frame', texto: 'Ahora se desliza el chasis, entre las ruedas. Tiene dos lados: FS, de frente al borde, y BS, de espaldas.', pasos: [truco('frontside', 'frame', 'c'), truco('royale', 'frame', 'n'), truco('backside', 'frame', 'c', { bs: true })] },
  { nombre: 'Giros y bajadas', gana: 'Girar', texto: 'En el aire, la misma dirección con que doblas te hace girar. Suéltala a media vuelta para caer derecho.', pasos: [
    { id: 'giro', dice: m => `${m.salta} y en el aire mantén ${m.lado}: media vuelta`, mira: e => (e.que === 'aterriza' && e.giro >= 180 ? 1 : 0), casi: e => e.que === 'aterriza' && 'Salta más alto y gira apenas despegues' },
    { id: 'bajada', en: 'down_ledge', equilibrio: 0.7, dice: () => 'Grindea la bajada hasta el final, con el truco que quieras', mira: linea(l => l.tramos.some(t => t.baja && t.hastaElFinal)) }
  ] },
  { nombre: 'Topside', gana: 'Topside', texto: 'El pie de adelante pasa por encima del borde. Las direcciones son las mismas que ya sabes.', pasos: [truco(topside.trucos.c, 'topside', 'c', { equilibrio: 0.6 }), truco(topside.trucos.o, 'topside', 'o', { equilibrio: 0.6 })] },
  { nombre: 'Negative', gana: 'Negative', texto: 'Se apoya el lado de adentro del pie. Es la última familia, y la más difícil.', pasos: [
    truco(negative.trucos.c, 'negative', 'c', { equilibrio: 0.6 }),
    { id: 'mezcla', en: 'ledge', equilibrio: 0.6, dice: () => 'Junta dos familias en el mismo borde', mira: linea(l => new Set(l.trucos.map(grupoDe)).size > 1), casi: e => e.que === 'linea' && 'Haz un truco y cambia con el botón de otra familia' }
  ] }
];
export const FINAL = 'Ya eres Rider, y el parque completo es tuyo. En el circuito, alguien te habla de La Mordida…';
const TODOS = Object.values(GRUPOS).flat();

/* antes: lo guardado, o {}. Las novedades que devuelve avisa(): { que: 'avanza' } sumó una; 'paso' cumplió el paso; 'nivel' cumplió el nivel; 'final' terminó
   el tutorial; 'truco' ganó uno; 'casi' lo intentó, y por qué no contó */
export function crearNiveles(antes = {}) {
  const entero = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);
  let nivel = entero(antes.nivel, NIVELES.length), paso = entero(antes.paso, (NIVELES[nivel]?.pasos.length || 1) - 1), cuenta = 0, memo = {}, libre = false;
  const trucos = new Set((Array.isArray(antes.trucos) ? antes.trucos : []).filter(t => TODOS.includes(t))), practica = {};
  for (const g in GRUPOS) practica[g] = entero(antes.practica?.[g], POR_TRUCO - 1);
  const listo = () => nivel >= NIVELES.length, actual = () => (libre || listo() ? null : NIVELES[nivel].pasos[paso]);
  const ganar = clave => { if (!clave || trucos.has(clave)) return false; trucos.add(clave); return true; };
  // Lo de los niveles pasados siempre está ganado, aunque lo guardado venga incompleto
  NIVELES.forEach((n, i) => n.pasos.forEach((p, j) => { if (i < nivel || (i === nivel && j <= paso)) ganar(p.da); }));

  const tiene = clave => libre || trucos.has(clave), siguiente = grupo => GRUPOS[grupo].find(t => !trucos.has(t));
  function avisa(e) {
    const p = actual();
    if (!p) return libre || e.que !== 'linea' ? [] : practicar(e.linea);
    const suma = p.mira(e, memo);
    if (!suma) { const casi = p.casi?.(e); return casi ? [{ que: 'casi', dice: casi }] : []; }
    cuenta += suma;
    if (cuenta < (p.veces || 1)) return [{ que: 'avanza' }];
    cuenta = 0; memo = {};
    if (++paso < NIVELES[nivel].pasos.length) { const nuevo = actual().da; return [{ que: 'paso' }, ...(ganar(nuevo) ? [{ que: 'truco', clave: nuevo }] : [])]; }
    paso = 0; nivel++;
    if (listo()) return [{ que: 'final' }];
    ganar(actual().da);
    return [{ que: 'nivel' }];
  }
  function practicar(l) {
    const nuevos = [];
    for (const g of l.trucos.map(grupoDe)) {
      if (!siguiente(g) || ++practica[g] < POR_TRUCO) continue;
      practica[g] = 0;
      const clave = siguiente(g);
      ganar(clave);
      nuevos.push({ que: 'truco', clave });
    }
    return nuevos;
  }
  return {
    avisa, tiene, actual, listo,
    tieneGrupo: grupo => GRUPOS[grupo].some(tiene),
    salta: () => libre || nivel >= 1,
    nivel: () => nivel, paso: () => paso, cuenta: () => cuenta, libre: () => libre,
    // El premio de una misión: los próximos trucos, uno de cada familia que más falte. Devuelve cuáles ganó
    regalar(cuantos) {
      const nuevos = [];
      while (!libre && nuevos.length < cuantos) {
        const g = Object.keys(GRUPOS).filter(siguiente).sort((a, b) => GRUPOS[a].filter(tiene).length / GRUPOS[a].length - GRUPOS[b].filter(tiene).length / GRUPOS[b].length)[0];
        if (!g) break;
        const clave = siguiente(g); ganar(clave); nuevos.push(clave);
      }
      return nuevos;
    },
    abrirTodo(si) { libre = si; cuenta = 0; memo = {}; },
    // Cuántos lleva de cada familia, y cuántos faltan caer para el próximo
    coleccion: () => Object.keys(GRUPOS).map(g => ({ grupo: g, lleva: GRUPOS[g].filter(tiene).length, de: GRUPOS[g].length, faltan: !libre && siguiente(g) ? POR_TRUCO - practica[g] : 0 })),
    guardar: () => ({ nivel, paso, trucos: [...trucos], practica: { ...practica } })
  };
}
