/* El sonido, hecho con el navegador y sin archivos: las ruedas, el metal al grindear, los saltos, las caídas y los avisos.
   Los navegadores no dejan sonar nada hasta que la persona toca algo: por eso parte con despertar(). */
let ctx = null, salida = null, mudo = false, ruedas = null, metal = null, zumbido = null;
function ruido() {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let ruidoHecho = null;
function continuo(tipo, hz, q) {
  const f = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ctx.createGain();
  f.buffer = ruidoHecho; f.loop = true; filtro.type = tipo; filtro.frequency.value = hz; filtro.Q.value = q; g.gain.value = 0;
  f.connect(filtro).connect(g).connect(salida); f.start();
  return { f, filtro, g };
}
export function despertar() {
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); return; }
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    ctx = new Audio();
    salida = ctx.createGain(); salida.gain.value = mudo ? 0 : 0.5; salida.connect(ctx.destination);
    ruidoHecho = ruido();
    ruedas = continuo('bandpass', 320, 0.7); metal = continuo('bandpass', 2600, 5); zumbido = continuo('bandpass', 760, 9);
  } catch { ctx = null; }
}
export function silenciar(si) { mudo = si; if (ctx) salida.gain.setTargetAtTime(si ? 0 : 0.5, ctx.currentTime, 0.03); }
// Cada cuadro. v: a cuánto va; en: 'piso', 'aire' o 'borde'; baranda: suena más agudo
export function seguirSonido(v, en, baranda) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, a = (nodo, g, hz) => { nodo.g.gain.setTargetAtTime(g, t, 0.05); if (hz) nodo.filtro.frequency.setTargetAtTime(hz, t, 0.08); };
  a(ruedas, en === 'piso' ? Math.min(0.34, v * 0.05) : 0, 220 + v * 55);
  a(metal, en === 'borde' ? 0.3 : 0, (baranda ? 3300 : 2100) + v * 90); a(zumbido, en === 'borde' ? 0.34 : 0, (baranda ? 980 : 620) + v * 26);
}
function soplo(hz, hasta, dura, fuerza, tipo = 'bandpass') {
  const f = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  f.buffer = ruidoHecho; filtro.type = tipo; filtro.Q.value = 0.8; filtro.frequency.setValueAtTime(hz, t); filtro.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  g.gain.setValueAtTime(fuerza, t); g.gain.exponentialRampToValueAtTime(0.001, t + dura);
  f.connect(filtro).connect(g).connect(salida); f.start(t, Math.random()); f.stop(t + dura);
}
function nota(hz, cuando, dura, fuerza, tipo = 'triangle', hasta = hz) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + cuando;
  o.type = tipo; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g).connect(salida); o.start(t); o.stop(t + dura + 0.02);
}
const SUENA = {
  salta() { soplo(500, 1500, 0.16, 0.3); nota(150, 0, 0.09, 0.3, 'sine', 90); },
  cae() { soplo(900, 120, 0.32, 0.7, 'lowpass'); nota(110, 0, 0.3, 0.7, 'sine', 42); },
  aterriza() { soplo(700, 180, 0.13, 0.45, 'lowpass'); nota(120, 0, 0.12, 0.45, 'sine', 60); },
  engancha() { nota(1900, 0, 0.16, 0.1, 'square', 1400); soplo(3600, 2200, 0.1, 0.3); },
  cambia() { nota(1500, 0, 0.08, 0.07, 'square', 1900); },
  golpe() { soplo(500, 110, 0.18, 0.6, 'lowpass'); },
  linea(n = 1) { [0, 4, 7, 12, 16].slice(0, Math.min(5, n + 1)).forEach((s, i) => nota(440 * 2 ** (s / 12), i * 0.06, 0.22, 0.13)); },
  logro() { [0, 7, 12].forEach((s, i) => nota(523 * 2 ** (s / 12), i * 0.09, 0.34, 0.16)); },
  reloj() { nota(980, 0, 0.07, 0.12, 'square'); },
  fin() { [0, -5, -12].forEach((s, i) => nota(330 * 2 ** (s / 12), i * 0.16, 0.5, 0.18, 'sawtooth')); }
};
export function sonar(que, dato) { if (ctx && !mudo && ctx.state === 'running') SUENA[que](dato); }
document.addEventListener('visibilitychange', () => { if (!ctx) return; (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
