/* Lo que se ve desde la azotea: torres, calles encendidas al fondo, capas de bruma, tráfico aéreo y el cielo.
   Todo sin luces propias y unido en pocas mallas. Allá abajo, en un hueco entre edificios, brilla el Neon Concrete Oasis. */
import * as THREE from 'three';
import { createGlowTexture } from '../texturas.js';
import { AZOTEA } from './estructura.js';
import { azar, entre } from '../piezas/taller.js';

const SUELO = -235, MANZANA = 47;
const OASIS = { i: 1, j: 4 }; // la manzana escondida, hacia el sur

function lienzo(w, h, pintar, repetir = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
let T_FACHADA, T_VIDRIO, T_CALLES, T_BRUMA, T_PUNTO, T_OASIS;
function pintarTexturas() {
  // Fachada de noche: pisos a oscuras, oficinas en hilera y ventanas sueltas. 16 ventanas x 16 pisos.
  T_FACHADA = lienzo(512, 512, x => {
    x.fillStyle = '#0d1018'; x.fillRect(0, 0, 512, 512);
    for (let f = 0; f < 16; f++) {
      const hilera = azar() > 0.80, tono = azar() > 0.55 ? '255,214,160' : '178,214,255';
      x.fillStyle = 'rgba(120,135,165,0.10)'; x.fillRect(0, f * 32, 512, 3);
      for (let k = 0; k < 16; k++) {
        const v = azar(), luz = hilera ? entre(0.35, 0.8) : v > 0.86 ? entre(0.5, 1) : v > 0.74 ? entre(0.12, 0.3) : 0;
        x.fillStyle = luz ? `rgba(${hilera ? tono : azar() > 0.4 ? '255,206,146' : '196,222,255'},${luz})` : 'rgba(6,8,13,0.8)';
        x.fillRect(k * 32 + 5, f * 32 + 9, 22, 17);
      }
    }
  });
  // Fachada de vidrio de las torres nuevas: casi sin luz, solo costillas verticales
  T_VIDRIO = lienzo(256, 256, x => {
    const g = x.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, '#151b28'); g.addColorStop(0.5, '#232c3f'); g.addColorStop(1, '#151b28');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 16; k++) { x.fillStyle = k % 4 ? 'rgba(150,175,215,0.07)' : 'rgba(190,212,245,0.22)'; x.fillRect(k * 16, 0, 2, 256); }
    for (let f = 0; f < 16; f++) {
      x.fillStyle = 'rgba(6,9,15,0.55)'; x.fillRect(0, f * 16, 256, 2);
      if (azar() > 0.62) { // un piso con gente: luces parejas entre costillas
        const desde = Math.floor(azar() * 9), cuantas = 3 + Math.floor(azar() * 6), color = azar() > 0.3 ? '255,218,170' : '205,226,255';
        for (let k = desde; k < desde + cuantas; k++) { x.fillStyle = `rgba(${color},${entre(0.10, 0.5)})`; x.fillRect((k % 16) * 16 + 3, f * 16 + 5, 12, 7); }
      }
    }
  });
  // Una manzana vista desde arriba: calles con luces y letreros reflejados
  T_CALLES = lienzo(512, 512, x => {
    x.fillStyle = '#06070d'; x.fillRect(0, 0, 512, 512);
    const ancho = 76, tira = (vertical, color, desde, grosor) => { x.fillStyle = color; vertical ? x.fillRect(desde, 0, grosor, 512) : x.fillRect(0, desde, 512, grosor); };
    [true, false].forEach(v => {
      const g = v ? x.createLinearGradient(0, 0, ancho, 0) : x.createLinearGradient(0, 0, 0, ancho);
      g.addColorStop(0, 'rgba(255,120,60,0.55)'); g.addColorStop(0.5, 'rgba(255,196,120,0.75)'); g.addColorStop(1, 'rgba(120,90,255,0.45)');
      tira(v, g, 0, ancho);
      for (let i = 0; i < 46; i++) { const p = azar() * 512, l = entre(4, 13), c = i % 2 ? 'rgba(255,248,230,0.95)' : 'rgba(255,60,50,0.95)', q = i % 2 ? 24 : 48; x.fillStyle = c; v ? x.fillRect(q, p, 4, l) : x.fillRect(p, q, l, 4); }
    });
    ['rgba(0,229,255,0.7)', 'rgba(255,46,160,0.7)', 'rgba(255,178,56,0.6)', 'rgba(150,90,255,0.6)'].forEach((c, i) => { for (let k = 0; k < 5; k++) { x.fillStyle = c; const p = 90 + azar() * 400; i % 2 ? x.fillRect(ancho + 2, p, 7, entre(12, 46)) : x.fillRect(p, ancho + 2, entre(12, 46), 7); } });
  });
  T_BRUMA = lienzo(512, 512, x => {
    for (let i = 0; i < 70; i++) {
      const a = azar() * 512, b = azar() * 512, r = entre(50, 150), alfa = entre(0.05, 0.22);
      [-512, 0, 512].forEach(p => [-512, 0, 512].forEach(q => {
        const g = x.createRadialGradient(a + p, b + q, 0, a + p, b + q, r);
        g.addColorStop(0, `rgba(255,255,255,${alfa})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(a + p - r, b + q - r, r * 2, r * 2);
      }));
    }
  });
  T_PUNTO = createGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.35)');

  // El primer parque visto desde arriba, chiquito
  T_OASIS = lienzo(256, 256, x => {
    x.fillStyle = '#071a24'; x.fillRect(0, 0, 256, 256);
    const mancha = (a, b, r, c) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); };
    mancha(70, 90, 110, 'rgba(0,229,255,0.9)'); mancha(190, 170, 120, 'rgba(232,56,255,0.85)'); mancha(200, 60, 70, 'rgba(0,229,255,0.7)'); mancha(60, 210, 70, 'rgba(255,46,147,0.7)');
    x.fillStyle = 'rgba(16,20,34,0.9)'; x.fillRect(120, 20, 118, 96);
    x.fillStyle = '#e8fbff'; [[30, 60, 9, 62], [66, 60, 4, 62], [140, 118, 9, 52], [168, 118, 4, 52], [200, 104, 9, 70], [226, 104, 4, 70]].forEach(r => x.fillRect(...r));
  }, false);
}

function acumulador() {
  const pos = [], uv = [], col = [], idx = [];
  return {
    cuadro(p, u, c) { // 4 puntos, 4 uv, color abajo y arriba
      const n = pos.length / 3;
      p.forEach((q, i) => { pos.push(...q); uv.push(...u[i]); const k = i < 2 ? c[0] : c[1]; col.push(k.r, k.g, k.b); });
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    malla(mat, orden = 0) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat);
      m.renderOrder = orden;
      return m;
    }
  };
}
const puntos = (lista, tam, opacity = 1) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lista.flatMap(p => p.slice(0, 3)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(lista.flatMap(p => new THREE.Color(p[3]).toArray()), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: T_PUNTO, size: tam, vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.frustumCulled = false;
  return m;
};

export function armarVista(g) {
  pintarTexturas();
  const fachadaMat = new THREE.MeshBasicMaterial({ map: T_FACHADA, vertexColors: true }), vidrioMat = new THREE.MeshBasicMaterial({ map: T_VIDRIO, vertexColors: true });
  const luzMat = new THREE.MeshBasicMaterial({ vertexColors: true }), haloMat = new THREE.MeshBasicMaterial({ map: T_PUNTO, vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const fachadas = acumulador(), vidrios = acumulador(), luces = acumulador(), halos = acumulador(), balizas = [];
  const C = c => new THREE.Color(c), plano = [[0, 0], [1, 0], [1, 1], [0, 1]];

  // Torre: cuatro caras y techo. Abajo recibe el resplandor de la calle; arriba, la noche.
  const torre = (ac, x, z, w, d, base, alto, tono, metros) => {
    const abajo = tono.clone().multiplyScalar(1.7), arriba = tono.clone().multiplyScalar(0.85), u0 = Math.floor(azar() * 16) / 16, v0 = Math.floor(azar() * 16) / 16, h = (alto - base) / metros;
    [[1, 0, d], [-1, 0, d], [0, 1, w], [0, -1, w]].forEach(([nx, nz, ancho]) => {
      const cx = x + nx * w / 2, cz = z + nz * d / 2, rx = nz * ancho / 2, rz = -nx * ancho / 2, a = ancho / metros;
      ac.cuadro([[cx - rx, base, cz - rz], [cx + rx, base, cz + rz], [cx + rx, alto, cz + rz], [cx - rx, alto, cz - rz]], [[u0, v0], [u0 + a, v0], [u0 + a, v0 + h], [u0, v0 + h]], [abajo, arriba]);
    });
    const t = C(0x141923).multiplyScalar(1.6);
    luces.cuadro([[x - w / 2, alto, z + d / 2], [x + w / 2, alto, z + d / 2], [x + w / 2, alto, z - d / 2], [x - w / 2, alto, z - d / 2]], plano, [t, t]);
  };
  // Marco de luz alrededor de una torre
  const corona = (x, z, w, d, y, alto, color) => {
    const c = C(color), a = w / 2 + 0.15, b = d / 2 + 0.15;
    [[[-a, b], [a, b]], [[a, b], [a, -b]], [[a, -b], [-a, -b]], [[-a, -b], [-a, b]]].forEach(([[ax, az], [bx, bz]]) =>
      luces.cuadro([[x + ax, y, z + az], [x + bx, y, z + bz], [x + bx, y + alto, z + bz], [x + ax, y + alto, z + az]], plano, [c, c]));
  };
  const TONOS = [0x8d9bbd, 0xa793b4, 0x86a4b2, 0xb39d92, 0x9aa3b8].map(C), ANUNCIOS = [0x27e1ff, 0xff3fa4, 0xffb238, 0xa974ff, 0xff4b3a];

  for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) {
    const x = i * MANZANA + 24, z = j * MANZANA + 24, r = Math.hypot(x, z);
    if (r > 700 || (Math.abs(x) < 62 && Math.abs(z) < 56) || (i === OASIS.i && j === OASIS.j)) { azar(); continue; }
    const junto = Math.abs(i - OASIS.i) <= 1 && j >= OASIS.j - 2 && j <= OASIS.j + 1, suerte = azar();
    let alto = r < 130 ? entre(-165, -62) : r < 300 ? entre(-160, -28) : entre(-140, 6);
    if (junto) alto = Math.min(alto, entre(-190, -150)); // deja ver el oasis
    else if (r > 170 && suerte > 0.93) alto = entre(12, 78);
    else if (r > 330 && suerte > 0.86) alto = entre(4, 60);
    const w = entre(20, 32), d = entre(20, 32), tono = TONOS[Math.floor(azar() * 5)], nueva = r < 165 || (alto > 0 && azar() > 0.4);
    torre(nueva ? vidrios : fachadas, x, z, w, d, SUELO, alto, tono, nueva ? 26 : 48);
    if (alto > -110 && azar() > 0.45) torre(nueva ? vidrios : fachadas, x + entre(-3, 3), z + entre(-3, 3), w * entre(0.45, 0.7), d * entre(0.45, 0.7), alto, alto + entre(8, 24), tono, nueva ? 26 : 48);
    if (alto > 0) {
      if (nueva) corona(x, z, w, d, alto - 1.2, 0.8, azar() > 0.5 ? 0xffe2b8 : 0xcfe2ff);
      balizas.push([x, alto + 26, z, 0xff3a30]);
      luces.cuadro([[x - 0.35, alto, z], [x + 0.35, alto, z], [x + 0.12, alto + 26, z], [x - 0.12, alto + 26, z]], plano, [C(0x2b3242), C(0x2b3242)]);
    } else if (r < 420 && azar() > 0.5) { // publicidad: queda abajo, lejos
      const color = C(ANUNCIOS[Math.floor(azar() * 5)]), al = entre(10, 26), an = entre(2.4, 5), y = Math.min(alto - al - 4, entre(-170, -95)), lado = azar() > 0.5 ? 1 : -1, cx = x + lado * (w / 2 + 0.4);
      luces.cuadro([[cx, y, z + lado * an], [cx, y, z - lado * an], [cx, y + al, z - lado * an], [cx, y + al, z + lado * an]], plano, [color, color]);
      halos.cuadro([[cx + lado, y - al * 0.6, z + lado * an * 4], [cx + lado, y - al * 0.6, z - lado * an * 4], [cx + lado, y + al * 1.6, z - lado * an * 4], [cx + lado, y + al * 1.6, z + lado * an * 4]], plano, [color, color]);
    }
  }
  // Tres torres vecinas, de los mismos dueños: están a la altura de esta
  [[-168, -205, 34, 34, 22, 0xffe2b8], [232, -96, 30, 40, 46, 0xcfe2ff], [150, 238, 36, 30, 12, 0xffe2b8]].forEach(([x, z, w, d, alto, color]) => {
    torre(vidrios, x, z, w, d, SUELO, alto, C(0xaebbd4), 26);
    torre(vidrios, x, z, w * 0.7, d * 0.7, alto, alto + 17, C(0xaebbd4), 26);
    [alto - 1, alto - 15, alto + 16].forEach((y, i) => corona(x, z, i === 2 ? w * 0.7 : w, i === 2 ? d * 0.7 : d, y, 0.9, color));
    const aro = new THREE.Mesh(new THREE.TorusGeometry(w * 0.52, 0.35, 6, 60), new THREE.MeshBasicMaterial({ color }));
    aro.rotation.x = Math.PI / 2; aro.position.set(x, alto + 27, z);
    g.add(aro);
    balizas.push([x, alto + 31, z, 0xff3a30]);
  });
  // El propio edificio, bajo la losa
  torre(vidrios, 0, 0.5, AZOTEA.x1 - AZOTEA.x0 - 3, AZOTEA.z1 - AZOTEA.z0 - 3, SUELO, -0.75, C(0x9fb0cc), 26);
  g.add(fachadas.malla(fachadaMat), vidrios.malla(vidrioMat), luces.malla(luzMat), halos.malla(haloMat, 1));

  const callesMat = new THREE.MeshBasicMaterial({ map: T_CALLES }), calles = new THREE.Mesh(new THREE.PlaneGeometry(MANZANA * 34, MANZANA * 34), callesMat);
  T_CALLES.repeat.set(34, 34); T_CALLES.offset.set(0.08, 0.92);
  calles.rotation.x = -Math.PI / 2; calles.position.y = SUELO;
  g.add(calles);
  const oasis = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), new THREE.MeshBasicMaterial({ map: T_OASIS, fog: false }));
  oasis.rotation.x = -Math.PI / 2; oasis.position.set(OASIS.i * MANZANA + 24, SUELO + 3, OASIS.j * MANZANA + 24);
  const brilloOasis = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: T_PUNTO, color: 0x6fc8ff, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  brilloOasis.rotation.x = -Math.PI / 2; brilloOasis.position.copy(oasis.position).setY(SUELO + 46); brilloOasis.renderOrder = 3;
  g.add(oasis, brilloOasis);
  // Y el resplandor que se le escapa entre las torres: así se lo ubica desde la azotea
  const T_ESCAPE = lienzo(128, 128, x => {
    for (let k = 0; k < 128; k++) for (let y = 0; y < 128; y++) { const a = Math.sin(Math.PI * k / 127) ** 2.4 * Math.min(1, y / 96) ** 1.15; x.fillStyle = `rgba(${Math.round(40 + 200 * k / 127)},${Math.round(215 - 150 * k / 127)},255,${a})`; x.fillRect(k, y, 1, 1); }
  }, false);
  const escape = new THREE.Mesh(new THREE.PlaneGeometry(104, 345), new THREE.MeshBasicMaterial({ map: T_ESCAPE, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  escape.position.set(oasis.position.x, SUELO + 172, oasis.position.z); escape.rotation.y = Math.atan2(-oasis.position.x, -oasis.position.z); escape.renderOrder = 3;
  g.add(escape);

  // Bruma en capas, entre la ciudad y la azotea
  const brumas = [[-196, 0.5], [-150, 0.42], [-104, 0.32]].map(([y, op], i) => {
    const t = T_BRUMA.clone(); t.repeat.set(5 + i, 5 + i); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 2; m.userData.op = op;
    g.add(m);
    return m;
  });

  // Tráfico aéreo: filas de luces que cruzan entre las torres, muy por debajo
  const RUTAS = [[-74, 'x', 96, 1], [-81, 'x', 104, -1], [-58, 'z', -118, 1], [-66, 'z', -109, -1], [-96, 'x', -132, 1], [-36, 'z', 176, 1], [-42, 'z', 184, -1]];
  const naves = [];
  RUTAS.forEach(([y, eje, lado, sentido], k) => { for (let i = 0; i < 17; i++) naves.push({ y: y + entre(-1.5, 1.5), eje, lado: lado + entre(-1.6, 1.6), sentido, vel: 15 + k * 1.6, en: entre(0, 900), color: sentido > 0 ? 0xeaf4ff : 0xff5a46 }); });
  const trafico = puntos(naves.map(n => [0, n.y, 0, n.color]), 4.2, 0.95), luzRoja = puntos(balizas, 9);
  g.add(trafico, luzRoja);

  // Astro: luna o sol, según la luz elegida
  const T_LUNA = lienzo(256, 256, x => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
    [[96, 88, 46], [148, 70, 30], [120, 136, 38], [74, 142, 26], [176, 118, 22], [160, 180, 18], [200, 88, 12], [104, 200, 12], [58, 96, 14]].forEach(([a, b, r]) => {
      const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(120,130,155,0.42)'); g.addColorStop(0.7, 'rgba(130,140,165,0.26)'); g.addColorStop(1, 'rgba(140,150,175,0)');
      x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2);
    });
  }, false);
  const astro = new THREE.Group(), disco = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ map: T_LUNA, toneMapped: false, fog: false, depthWrite: false, transparent: true }));
  const aura = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: T_PUNTO, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  disco.renderOrder = aura.renderOrder = -5;
  astro.add(aura, disco);
  g.add(astro);

  // Resplandor de la ciudad en el horizonte, y estrellas de verdad en vez de pintadas
  const T_HORIZONTE = lienzo(8, 256, x => {
    const d = x.createLinearGradient(0, 0, 0, 256);
    d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.30, 'rgba(255,255,255,0.10)'); d.addColorStop(0.48, 'rgba(255,255,255,0.45)'); d.addColorStop(0.62, 'rgba(255,255,255,0.9)'); d.addColorStop(0.72, 'rgba(255,255,255,0.8)'); d.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = d; x.fillRect(0, 0, 8, 256);
  });
  const horizonte = new THREE.Mesh(new THREE.CylinderGeometry(900, 900, 620, 48, 1, true), new THREE.MeshBasicMaterial({ map: T_HORIZONTE, transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  horizonte.position.y = 60; horizonte.renderOrder = -7;
  // Cielo propio, pintado por altura: sin costuras ni manchas
  const boveda = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 96), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, dithering: true }));
  boveda.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(boveda.geometry.attributes.position.count * 3), 3));
  boveda.renderOrder = -10;
  g.add(boveda);
  const pintarBoveda = paradas => {
    const lista = paradas.map(([en, c]) => [en, new THREE.Color(c)]), { position: p, color: q } = boveda.geometry.attributes, c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const v = Math.acos(p.getY(i) / 1400) / Math.PI, k = Math.max(1, lista.findIndex(([en]) => en >= v)), [a, ca] = lista[k - 1], [b, cb] = lista[k];
      c.lerpColors(ca, cb, THREE.MathUtils.clamp((v - a) / (b - a), 0, 1));
      q.setXYZ(i, c.r, c.g, c.b);
    }
    q.needsUpdate = true;
  };
  const cielo = [];
  for (let i = 0; i < 700; i++) { const a = azar() * Math.PI * 2, s = 0.10 + 0.88 * azar(), c = Math.sqrt(1 - s * s); cielo.push([Math.cos(a) * c * 1150, s * 1150, Math.sin(a) * c * 1150, new THREE.Color(azar() > 0.7 ? 0xffe9cf : 0xdbe8ff).multiplyScalar(0.25 + 0.75 * azar() ** 3)]); }
  const estrellas = puntos(cielo, 1.9);
  Object.assign(estrellas.material, { sizeAttenuation: false, fog: false }); estrellas.renderOrder = -8;
  g.add(horizonte, estrellas);

  const pos = trafico.geometry.attributes.position;
  return {
    pintar({ ciudad: c, cielo: { cielo: paradas } }) {
      pintarBoveda(paradas);
      fachadaMat.color.setHex(c.tinte).multiplyScalar(c.fachada);
      vidrioMat.color.setHex(c.tinte).multiplyScalar(c.vidrio);
      luzMat.color.setScalar(c.brillo); haloMat.opacity = 0.55 * c.brillo; escape.material.opacity = 0.7 * c.brillo * (c.estrellas ? 1 : 0.6); callesMat.color.setHex(c.calles || 0xffffff).multiplyScalar(c.brillo * 1.5);
      brumas.forEach(b => { b.material.color.setHex(c.bruma); b.material.opacity = b.userData.op * c.espesor; });
      horizonte.material.color.setHex(c.horizonte[0]); horizonte.material.opacity = c.horizonte[1];
      estrellas.material.opacity = c.estrellas;
      const [x, y, z, r, color, fuerza] = c.astro;
      astro.position.set(x, y, z); astro.scale.setScalar(r); astro.lookAt(0, 0, 0);
      disco.material.color.setHex(color); aura.material.color.setHex(color); aura.material.opacity = fuerza;
    },
    animar(t) {
      naves.forEach((n, i) => {
        const a = ((n.en + t * n.vel) % 900 - 450) * n.sentido;
        pos.setXYZ(i, n.eje === 'x' ? a : n.lado, n.y, n.eje === 'x' ? n.lado : a);
      });
      pos.needsUpdate = true;
      luzRoja.material.opacity = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.1)) ** 3;
      brumas.forEach((b, i) => b.material.map.offset.set(t * 0.0016 * (i + 1), t * 0.0010 * (i - 1)));
    }
  };
}
