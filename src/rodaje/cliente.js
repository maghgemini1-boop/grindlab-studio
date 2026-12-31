/* La ventana donde corre el deporte de la toma: dist/rodaje/motor/. Lleva un solo deporte a la vez, así que al pasar a otro se abre de nuevo. */
const espera = ms => new Promise(listo => setTimeout(listo, ms));
const BASE = window.location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');

export function crearCliente(caja, { alAbrir, alMover }) {
  let marco = null, deporte = '', motor = null, abriendo = null, turno = 0;
  async function abrir(cual) {
    if (cual === deporte && (motor || abriendo)) return abriendo || motor;
    if (marco) marco.remove();
    motor = null;
    deporte = cual;
    marco = Object.assign(document.createElement('iframe'), { src: `${BASE}motor/index.html#${cual}`, title: 'La toma', allow: 'autoplay' });
    caja.append(marco);
    const este = marco;
    return (abriendo = (async () => {
      for (let i = 0; i < 1200; i++) {
        await espera(100);
        if (este !== marco) return null; // mientras abría se pidió otro
        const w = este.contentWindow, d = este.contentDocument;
        if (w && d && w.grindlab && !d.getElementById('portada')) {
          motor = w.grindlab;
          abriendo = null;
          motor.alMover(alMover);
          este.contentWindow.addEventListener('keydown', e => { if (e.code === 'Space') e.preventDefault(); });
          alAbrir(motor);
          return motor;
        }
      }
      throw new Error('La escena no terminó de abrir. Recarga la página');
    })());
  }
  return {
    get motor() { return motor; }, get deporte() { return deporte; }, get marco() { return marco; },
    /* Muestra un guion. Si mientras tanto llega otro, el de antes ya no importa. Devuelve lo que dijo el motor, o null */
    async mostrar(guion) {
      const este = ++turno, m = await abrir(guion.deporte || 'patin');
      if (!m || este !== turno) return null;
      const r = await m.poner(guion);
      return este === turno ? r : null;
    },
    async para(guion) { turno++; const m = await abrir(guion.deporte || 'patin'); if (!m) throw new Error('cancelada'); return m; }
  };
}
