/* Las reglas del modo SKATE (o BLADE), sin pantalla. Dos riders patinando de verdad: la app elige el truco y ellos marcan quién cayó.
   - Un intento cada uno. Si cae uno solo, gana una letra. Si los dos lo hacen, o los dos caen, no hay letra. En los tres casos sale otro truco.
   - Se alternan quién parte.
   - Última oportunidad (opcional): al que le falta una letra para perder se le deja intentar el mismo truco una vez más.
   - Quien completa la palabra pierde.
   Una partida es un objeto simple, que se guarda tal cual. Las funciones devuelven otra: así Deshacer es volver a la anterior. */
export function nuevaPartida({ palabra, nombres, ultima = true, parte = 0 }) {
  return { palabra, nombres: [...nombres], ultima, letras: [0, 0], parte, turno: 0, hizo: [null, null], salva: null, pierde: null, aviso: null };
}
export const quien = p => (p.salva !== null ? p.salva : (p.parte + p.turno) % 2); // a quién le toca: 0 o 1

const otraRonda = (p, aviso) => ({ ...p, parte: 1 - p.parte, turno: 0, hizo: [null, null], salva: null, aviso });
function darLetra(p, a) {
  const letras = p.letras.map((n, i) => n + (i === a ? 1 : 0)), pierde = letras[a] >= p.palabra.length ? a : null;
  const sigue = { ...otraRonda(p, { que: 'letra', a, letra: p.palabra[letras[a] - 1] }), letras };
  return pierde === null ? sigue : { ...sigue, pierde, aviso: { que: 'final', a, letra: p.palabra } };
}
// Lo que hizo el rider al que le toca. Devuelve [la partida, si hay que mostrar otro truco]
export function marcar(p, cayo) {
  if (p.pierde !== null) return [p, false];
  const a = quien(p);
  if (p.salva !== null) { const sigue = cayo ? darLetra(p, a) : otraRonda(p, { que: 'salvo', a }); return [sigue, sigue.pierde === null]; }
  const hizo = p.hizo.map((h, i) => (i === a ? !cayo : h));
  if (p.turno === 0) return [{ ...p, turno: 1, hizo, aviso: { que: cayo ? 'cayo' : 'hizo', a } }, false];
  if (hizo[0] === hizo[1]) return [otraRonda(p, { que: hizo[0] ? 'ambos' : 'ninguno' }), true];
  const cae = hizo.indexOf(false);
  if (p.ultima && p.letras[cae] === p.palabra.length - 1) return [{ ...p, hizo, salva: cae, aviso: { que: 'ultima', a: cae } }, false];
  const sigue = darLetra(p, cae);
  return [sigue, sigue.pierde === null];
}
// Otro truco sin que nadie gane letra: los dos parten de nuevo, y empieza el mismo
export const saltarTruco = p => (p.pierde === null ? { ...p, turno: 0, hizo: [null, null], salva: null, aviso: { que: 'otro' } } : p);

// Lo que se lee sobre los botones: [qué pasó, a quién le toca]
const PASO = {
  hizo: (n, _, otro) => `${n} la hizo. Si ${otro} cae, gana una letra`, cayo: (n, _, otro) => `${n} cayó. Si ${otro} la hace, letra para ${n}`,
  letra: (n, l) => `Letra para ${n}: ${l}`, ambos: () => 'Los dos la hicieron. Va otro truco', ninguno: () => 'Cayeron los dos: sin letra. Va otro truco',
  ultima: n => `${n} se juega la última letra`, salvo: n => `${n} se salvó. Va otro truco`, otro: () => 'Va otro truco', final: (n, l) => `${n} completó ${l}`
};
export function decir(p) {
  const { aviso, nombres } = p, toca = p.pierde !== null ? `¡Ganó ${nombres[1 - p.pierde]}!` : p.salva !== null ? `Última oportunidad: ${nombres[quien(p)]}` : `Le toca a ${nombres[quien(p)]}`;
  return [aviso ? PASO[aviso.que](nombres[aviso.a], aviso.letra, nombres[1 - aviso.a]) : `Parte ${nombres[quien(p)]}`, toca];
}
