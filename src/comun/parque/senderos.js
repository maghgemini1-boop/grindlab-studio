/* Por dónde caminar de un punto a otro del parque, sin atravesar nada. Trabaja sobre el plano (mapa.js), en las coordenadas del parque.
   Es distinto de rutas.js: ahí se patina, con curvas y quarters; aquí se va a pie, por el camino corto. */
const CELDA = 0.4, SUBE = 0.17; // metros; y cuánto puede cambiar el piso de una celda a otra (una escalera sí, el borde de la plataforma no)

/* a y b: { x, z }. ancho: radio de lo que tiene que caber. Cerca de las puntas se permite menos, porque un lugar puede estar junto a un muro.
   escaleras: si puede usarlas. Devuelve puntos parejos cada PASO metros, o null si no hay por dónde */
export const PASO = 0.1;
export function buscarSendero(mapa, a, b, { ancho = 0.45, escaleras = true } = {}) {
  const cerca = (x, z) => Math.min(Math.hypot(x - a.x, z - a.z), Math.hypot(x - b.x, z - b.z));
  // Alrededor el piso tiene que ser parejo: ni el borde de la plataforma ni el pie de una curva donde irían a dar los pies
  const cabe = (x, z) => {
    const r = Math.min(ancho, 0.22 + cerca(x, z) * 0.6);
    if (!mapa.libre(x, z, r) || mapa.quarterEn(x, z, 0.25) || (mapa.curvaEn && mapa.curvaEn(x, z)) || (!escaleras && mapa.escaleraEn(x, z, 0.1))) return false;
    const y = mapa.altura(x, z);
    return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => Math.abs(mapa.altura(x + dx, z + dz) - y) < 0.05 + r * 0.32);
  };
  const [x0, x1, z0, z1] = mapa.limites, nx = Math.ceil((x1 - x0) / CELDA), nz = Math.ceil((z1 - z0) / CELDA), n = nx * nz;
  const px = i => x0 + (i % nx + 0.5) * CELDA, pz = i => z0 + (Math.floor(i / nx) + 0.5) * CELDA, celda = p => Math.min(nx - 1, Math.max(0, Math.floor((p.x - x0) / CELDA))) + nx * Math.min(nz - 1, Math.max(0, Math.floor((p.z - z0) / CELDA)));
  const alto = new Float32Array(n).fill(NaN), sirve = new Int8Array(n), libre = i => { if (!sirve[i]) { const ok = cabe(px(i), pz(i)); sirve[i] = ok ? 1 : -1; alto[i] = mapa.altura(px(i), pz(i)); } return sirve[i] > 0; };
  const sale = celda(a), llega = celda(b), costo = new Float64Array(n).fill(Infinity), desde = new Int32Array(n).fill(-1), falta = i => Math.hypot(px(i) - b.x, pz(i) - b.z);
  // Una fila ordenada con un montículo
  const fila = [], meter = (i, f) => { let k = fila.push([f, i]) - 1; while (k) { const p = (k - 1) >> 1; if (fila[p][0] <= fila[k][0]) break; [fila[p], fila[k]] = [fila[k], fila[p]]; k = p; } };
  const sacar = () => { const [primero] = fila, ultimo = fila.pop(); if (fila.length) { fila[0] = ultimo; for (let k = 0; ;) { let m = k; for (const h of [2 * k + 1, 2 * k + 2]) if (h < fila.length && fila[h][0] < fila[m][0]) m = h; if (m === k) break; [fila[m], fila[k]] = [fila[k], fila[m]]; k = m; } } return primero[1]; };
  libre(sale); libre(llega);
  costo[sale] = 0;
  meter(sale, falta(sale));
  while (fila.length) {
    const i = sacar();
    if (i === llega) break;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const cx = i % nx + dx, cz = Math.floor(i / nx) + dz, j = cx + cz * nx;
      if ((!dx && !dz) || cx < 0 || cz < 0 || cx >= nx || cz >= nz || (j !== llega && !libre(j)) || Math.abs(alto[j] - alto[i]) > SUBE) continue;
      const c = costo[i] + Math.hypot(dx, dz) * CELDA;
      if (c < costo[j] - 1e-9) { costo[j] = c; desde[j] = i; meter(j, c + falta(j)); }
    }
  }
  if (sale !== llega && desde[llega] < 0) return null;
  const gruesos = [{ x: b.x, z: b.z }];
  for (let i = desde[llega]; i >= 0 && i !== sale; i = desde[i]) gruesos.push({ x: px(i), z: pz(i) });
  gruesos.push({ x: a.x, z: a.z });
  gruesos.reverse();
  // Derecho donde se pueda: salta las vueltas que deja la cuadrícula
  const derecho = (p, q) => {
    const d = Math.hypot(q.x - p.x, q.z - p.z), m = Math.ceil(d / 0.2);
    for (let k = 0, antes = mapa.altura(p.x, p.z); k <= m; k++) { const x = p.x + (q.x - p.x) * k / m, z = p.z + (q.z - p.z) * k / m, y = mapa.altura(x, z); if (!cabe(x, z) || Math.abs(y - antes) > SUBE * 0.7) return false; antes = y; }
    return true;
  };
  const tirante = [gruesos[0]];
  for (let i = 0; i < gruesos.length - 1;) { let j = gruesos.length - 1; while (j > i + 1 && !derecho(gruesos[i], gruesos[j])) j--; tirante.push(gruesos[j]); i = j; }
  return redondear(tirante, cabe);
}
function parejo(p, paso = PASO) {
  const out = [{ ...p[0] }];
  let sobra = 0;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z);
    for (let s = paso - sobra; s <= d; s += paso) out.push({ x: p[i - 1].x + (p[i].x - p[i - 1].x) * s / d, z: p[i - 1].z + (p[i].z - p[i - 1].z) * s / d });
    sobra = (sobra + d) % paso;
  }
  const fin = p[p.length - 1], u = out[out.length - 1];
  if (Math.hypot(fin.x - u.x, fin.z - u.z) > paso * 0.3 || out.length < 2) out.push({ ...fin }); else Object.assign(u, fin);
  return out;
}
/* Nadie dobla en una esquina: la curva parte más o menos un metro antes y termina un metro después, mientras no se acerque a algo.
   Primero a grandes rasgos, revisando que quepa, y al final se alisa lo fino */
function redondear(p, cabe) {
  const g = parejo(p, 0.3), f = 0.5;
  for (let vez = 0; vez < 60; vez++) for (let i = 1; i < g.length - 1; i++) {
    const x = (g[i - 1].x + g[i + 1].x) / 2 * f + g[i].x * (1 - f), z = (g[i - 1].z + g[i + 1].z) / 2 * f + g[i].z * (1 - f);
    if (cabe(x, z)) { g[i].x = x; g[i].z = z; }
  }
  const fino = parejo(g);
  for (let vez = 0; vez < 14; vez++) for (let i = 1; i < fino.length - 1; i++) { fino[i].x = (fino[i - 1].x + fino[i + 1].x) / 4 + fino[i].x / 2; fino[i].z = (fino[i - 1].z + fino[i + 1].z) / 4 + fino[i].z / 2; }
  return parejo(fino);
}
