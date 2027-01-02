/* Las misiones: la historia de La Mordida contada patinando. Cada una se juega en una partida. Los textos salen de textos/historia.txt y textos/la-mordida.txt.
   No dibuja: dice qué falta (metas), dónde está lo que hay que buscar (cosas) y qué novedad hubo. */
import { SPOTS } from './plano.js';

export const MISIONES = [
  { id: 'seco', nombre: 'Entrena en seco', texto: 'Primero se rueda por gusto, por técnica o para desahogarse. Alguien del circuito te mira desde la terraza.',
    metas: [{ id: 'spots', de: 4, dice: 'Grindea 4 spots distintos', corto: 'spots distintos' }, { id: 'linea', de: 1, dice: 'Junta 3 trucos en una línea', corto: '3 trucos seguidos' }, { id: 'bajada', de: 1, dice: 'Grindea una bajada entera', corto: 'Una bajada entera' }],
    fin: '“Ruedas bien. ¿Has oído hablar de La Mordida?” Sin chips, sin batería, sin señal. No hay tienda que la venda lista.' },
  { id: 'plano', nombre: 'El plano', texto: 'Nadie guarda los planos de La Mordida en un archivo conectado. Este va en papel plastificado, roto en cinco pedazos y escondido en el parque.',
    metas: [{ id: 'pedazos', de: 5, dice: 'Junta los 5 pedazos del plano', corto: 'pedazos' }],
    // en: el obstáculo sobre el que flota, a tantos metros de su medio (u a lo largo, w hacia una orilla); alto: sobre su borde o sobre el piso
    cosas: [{ tipo: 'plano', en: 'ledge', alto: 1.5 }, { tipo: 'plano', en: 'jardinera', alto: 1.5, w: 1.8 }, { tipo: 'plano', x: 15.2, z: 6.5, alto: 1.5 }, { tipo: 'plano', x: 39, z: -17, alto: 1 }, { tipo: 'plano', x: -29, z: 23.2, alto: 1 }],
    fin: 'Plano completo. En un taller de los niveles medios pueden fresar la pieza, si antes les haces un favor.' },
  { id: 'corredor', nombre: 'Corredor de datos', texto: 'Lo que viaja por señal le pertenece a la IA. Lleva este disco por cable: grindea las tres barandas marcadas y entrégalo en la terraza. Si te caes, vuelve al taller.',
    metas: [{ id: 'disco', de: 1, dice: 'Recoge el disco', corto: 'Recoge el disco' }, { id: 'cables', de: 3, dice: 'Grindea las 3 barandas', corto: 'barandas' }, { id: 'entrega', de: 1, dice: 'Entrégalo en la terraza', corto: 'Entrégalo arriba' }],
    parte: { x: -14, z: 27, rumbo: Math.PI }, taller: { x: -14, z: 20, alto: 1 }, cables: ['rail', 'rail_diagonal', 'rail_paso'], destino: { x: 41, z: -20, alto: 1 },
    fin: 'El disco llegó sin tocar el Éter. En el taller sacan acero y bronce: tu Mordida está en camino. Continuará.' }
];
const LEJOS = 1.25, ALTO = 1.1, CUERPO = 0.9; // a cuánto se recoge algo, medido desde el medio del cuerpo

export function crearMision(cual, terreno) {
  const m = MISIONES[cual], lleva = Object.fromEntries(m.metas.map(x => [x.id, 0])), vistos = new Set();
  const lugar = ({ en, x, z, u = 0, w = 0, alto }) => { if (!en) return { x, z, y: terreno.base(x, z) + alto }; const o = terreno.spots.find(s => s.id === en), p = terreno.punto(o, u, w); return { ...p, y: terreno.canto(o, u) + alto }; };
  const cosas = (m.cosas || []).map(c => ({ ...c, ...lugar(c), lista: false }));
  if (m.taller) cosas.push({ tipo: 'disco', ...lugar(m.taller), lista: false }, ...m.cables.map(en => ({ tipo: 'cable', en, ...lugar({ en, alto: 1.1 }), lista: false })), { tipo: 'entrega', ...lugar(m.destino), lista: false });
  const sumar = (id, cuanto = 1) => { const meta = m.metas.find(x => x.id === id); if (!meta || lleva[id] >= meta.de) return []; lleva[id] = Math.min(meta.de, lleva[id] + cuanto); return [{ que: lista() ? 'mision' : 'avanza', id, lleva: lleva[id], de: meta.de }]; };
  const lista = () => m.metas.every(x => lleva[x.id] >= x.de), toca = (c, s) => !c.lista && Math.hypot(c.x - s.x, c.z - s.z) < LEJOS && Math.abs(c.y - s.y - CUERPO) < ALTO;
  const conDisco = () => m.id === 'corredor' && lleva.disco === 1;
  return {
    ...m, cual, lista, conDisco,
    metas: () => m.metas.map(x => ({ dice: x.dice, corto: x.corto, lleva: lleva[x.id], de: x.de })),
    cosas, // lo que se dibuja
    // Lo que toca buscar ahora: para la flecha y el mapa
    busca() {
      if (m.id === 'plano') return cosas.filter(c => !c.lista);
      if (m.id !== 'corredor') return [];
      if (!conDisco()) return cosas.filter(c => c.tipo === 'disco');
      const cables = cosas.filter(c => c.tipo === 'cable' && !c.lista);
      return cables.length ? cables : cosas.filter(c => c.tipo === 'entrega' && !c.lista);
    },
    avisa(e) {
      if (lista()) return [];
      if (e.que === 'cuadro') {
        const c = cosas.find(x => (x.tipo === 'plano' || (x.tipo === 'disco' && !conDisco()) || (x.tipo === 'entrega' && conDisco() && lleva.cables >= 3)) && toca(x, e.s));
        if (!c) return [];
        c.lista = true;
        return sumar({ plano: 'pedazos', disco: 'disco', entrega: 'entrega' }[c.tipo]);
      }
      if (e.que === 'cae' && conDisco()) { lleva.disco = 0; cosas.find(c => c.tipo === 'disco').lista = false; return [{ que: 'pierde' }]; }
      if (e.que !== 'linea') return [];
      const nuevas = [];
      for (const t of e.linea.tramos) {
        if (m.id === 'seco') { if (t.spot && !vistos.has(t.spot)) { vistos.add(t.spot); nuevas.push(...sumar('spots')); } if (t.baja && t.hastaElFinal) nuevas.push(...sumar('bajada')); }
        const cable = conDisco() && cosas.find(c => c.tipo === 'cable' && c.en === t.spot && !c.lista);
        if (cable) { cable.lista = true; nuevas.push(...sumar('cables')); }
      }
      if (m.id === 'seco' && e.linea.trucos.length >= 3) nuevas.push(...sumar('linea'));
      return nuevas;
    }
  };
}
export const nombreDeSpot = id => SPOTS.find(o => o.id === id)?.nombre;

/* Lo que se guarda de la carrera: cuántas misiones van, el mejor puntaje de una partida y los spots ya grindeados */
export function crearCarrera(antes, ids) {
  const a = antes && typeof antes === 'object' ? antes : {}, c = { hechas: Number.isInteger(a.hechas) ? Math.max(0, Math.min(MISIONES.length, a.hechas)) : 0, record: Number.isFinite(a.record) ? Math.max(0, a.record) : 0, mudo: a.mudo === true };
  const spots = new Set((Array.isArray(a.spots) ? a.spots : []).filter(id => ids.includes(id)));
  return {
    c, spots, de: ids.length,
    abierta: cual => cual <= c.hechas,
    cumplir(cual) { const nueva = cual === c.hechas; if (nueva) c.hechas++; return nueva; },
    marcar(puntos) { const mejor = puntos > c.record; if (mejor) c.record = puntos; return mejor; },
    conquistar(id) { if (!ids.includes(id) || spots.has(id)) return false; spots.add(id); return true; },
    guardar: () => ({ ...c, spots: [...spots] })
  };
}
