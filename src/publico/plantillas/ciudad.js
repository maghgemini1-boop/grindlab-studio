/* La ciudad de noche de la portada de carga y de la página de inicio. Se dibuja aquí mismo, al tamaño de la pantalla: pesa menos que
   una foto y sirve de pie, acostada o en computador. construir.mjs la pone antes que esas dos (interruptor "colores").
   Uso: <canvas data-ciudad="doble">; "doble" mezcla magenta y celeste, y "magenta" o "celeste" la tiñen de uno solo. */
(function () {
  var TONOS = {
    doble: { cielo: ['#04030b', '#0d0722', '#2a0d47', '#5c1160'], bruma: [[0.16, '255,31,168', 0.5], [0.86, '0,200,235', 0.42], [0.5, '124,60,255', 0.4]], capas: ['#2a1650', '#170d33', '#0a0618'], neon: ['#ff1fa8', '#00e5ff', '#9d5cff', '#ff5ec4', '#46f0ff', '#ffb84d', '#5dffb0'] },
    magenta: { cielo: ['#06030c', '#16061f', '#3a0b3c', '#6a0f56'], bruma: [[0.72, '255,31,168', 0.55], [0.2, '150,40,255', 0.4]], capas: ['#381243', '#1d0a2a', '#0c0514'], neon: ['#ff1fa8', '#ff5ec4', '#c05cff', '#ff1fa8', '#fbf8ff', '#00e5ff', '#ffb84d'] },
    celeste: { cielo: ['#02050c', '#04101f', '#062a42', '#07506a'], bruma: [[0.3, '0,229,255', 0.42], [0.85, '60,90,255', 0.4]], capas: ['#0b2f4a', '#071b30', '#030b16'], neon: ['#00e5ff', '#46f0ff', '#4d8dff', '#00e5ff', '#fbf8ff', '#ff1fa8', '#5dffb0'] }
  };
  function azar(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  function dibujar(lienzo) {
    var tono = TONOS[lienzo.dataset.ciudad], caja = lienzo.getBoundingClientRect(), W = Math.round(caja.width) || innerWidth, H = Math.round(caja.height) || innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75), x = lienzo.getContext('2d'), R = azar(+lienzo.dataset.semilla || 7), piso = H * (+lienzo.dataset.piso || 0.82), u = Math.max(0.62, Math.min(1.35, H / (piso < H ? 844 : 560)));
    lienzo.width = W * dpr; lienzo.height = H * dpr; x.scale(dpr, dpr);
    var entre = function (a, b) { return a + (b - a) * R(); }, de = function (l) { return l[Math.floor(R() * l.length)]; };
    function luz(cx, cy, r, rgb, a) { var g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }).join(','); }

    // Cielo, bruma de neón y nubes en franjas
    var g = x.createLinearGradient(0, 0, 0, piso);
    [0, 0.42, 0.78, 1].forEach(function (p, i) { g.addColorStop(p, tono.cielo[i]); });
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    tono.bruma.forEach(function (b) { luz(W * b[0], piso - H * (H > W ? 0.34 : 0.10), Math.max(W * 0.55, H * 0.46), b[1], b[2]); });
    for (var i = 0; i < 26; i++) { x.fillStyle = 'rgba(251,248,255,' + entre(0.012, 0.04) + ')'; x.fillRect(entre(-0.2, 0.9) * W, entre(0.04, 0.62) * piso, entre(0.12, 0.5) * W, entre(1, 5) * u); }
    for (i = 0; i < 60; i++) { x.fillStyle = 'rgba(251,248,255,' + entre(0.1, 0.55) + ')'; x.fillRect(R() * W, R() * piso * 0.45, 1.2, 1.2); }

    function ventanas(bx, by, bw, bh, tam, pren, tenue) {
      var paso = tam * 2.1, alto = tam * 2.4, color = de(tono.neon), otro = de(['#ffe2b0', '#b9a6ff', color]);
      for (var yy = by + tam * 2; yy < by + bh - tam; yy += alto) {
        var piso1 = R() < 0.10; // un piso entero prendido
        for (var xx = bx + tam * 1.3; xx < bx + bw - tam * 1.6; xx += paso) {
          if (piso1 || R() < pren) { x.globalAlpha = tenue * entre(0.35, 1); x.fillStyle = R() < 0.62 ? otro : color; x.fillRect(xx, yy, tam * (piso1 ? 1.7 : 1), tam * 1.25); }
        }
      }
      x.globalAlpha = 1;
    }
    // Un letrero parado, con signos inventados
    function letrero(lx, ly, lw, lh) {
      var c = de(tono.neon);
      luz(lx + lw / 2, ly + lh / 2, lh * 0.85, rgb(c), 0.42);
      x.fillStyle = '#07040f'; x.fillRect(lx, ly, lw, lh); x.strokeStyle = c; x.lineWidth = 1.6 * u; x.strokeRect(lx, ly, lw, lh);
      x.strokeStyle = R() < 0.5 ? '#fbf8ff' : c; x.lineWidth = 1.7 * u; x.beginPath();
      for (var yy = ly + lw * 0.28; yy < ly + lh - lw * 0.7; yy += lw * 0.92) {
        var a = lx + lw * 0.24, b = lx + lw * 0.76, t = lw * 0.52;
        for (var k = 0; k < 3; k++) { var q = Math.floor(R() * 5); if (q === 0) { x.moveTo(a, yy); x.lineTo(b, yy); } else if (q === 1) { x.moveTo(a, yy + t); x.lineTo(b, yy + t); } else if (q === 2) { x.moveTo((a + b) / 2, yy); x.lineTo((a + b) / 2, yy + t); } else if (q === 3) { x.moveTo(a, yy); x.lineTo(b, yy + t); } else { x.moveTo(b, yy); x.lineTo(a, yy + t); } }
      }
      x.stroke();
    }
    // Una pantalla en el techo o en la fachada
    function pantalla(lx, ly, lw, lh) {
      var c = de(tono.neon), d = de(tono.neon), p = x.createLinearGradient(lx, ly, lx + lw, ly + lh);
      luz(lx + lw / 2, ly + lh / 2, lw * 0.95, rgb(c), 0.4);
      p.addColorStop(0, c); p.addColorStop(1, d); x.globalAlpha = 0.86; x.fillStyle = p; x.fillRect(lx, ly, lw, lh); x.globalAlpha = 1;
      x.fillStyle = 'rgba(4,3,11,0.45)'; for (var yy = ly; yy < ly + lh; yy += 3) x.fillRect(lx, yy, lw, 1.2);
      x.fillStyle = '#fbf8ff'; x.globalAlpha = 0.9; for (var k = 0; k < 3; k++) x.fillRect(lx + lw * 0.1, ly + lh * (0.24 + k * 0.22), lw * entre(0.25, 0.75), lh * 0.09); x.globalAlpha = 1;
      x.strokeStyle = '#07040f'; x.lineWidth = 2 * u; x.strokeRect(lx, ly, lw, lh);
    }
    function capa(n, alto, ancho, tam, pren, tenue) {
      var bx = -entre(0, 40) * u;
      while (bx < W) {
        var bw = entre(ancho[0], ancho[1]) * u, bh = piso * entre(alto[0], alto[1]), by = piso - bh, f = x.createLinearGradient(0, by, 0, piso);
        f.addColorStop(0, tono.capas[n]); f.addColorStop(1, n === 2 ? '#04030a' : tono.capas[Math.min(2, n + 1)]);
        x.fillStyle = f; x.fillRect(bx, by, bw + 1, bh);
        if (R() < 0.4) x.fillRect(bx + bw * 0.2, by - 12 * u, bw * 0.5, 13 * u); // remate del techo
        if (R() < 0.5) { var ax = bx + bw * entre(0.2, 0.8), al = entre(16, 46) * u; x.fillRect(ax, by - al, 2 * u, al); if (n) { x.fillStyle = '#ff3b5c'; x.fillRect(ax - 1 * u, by - al - 2 * u, 4 * u, 4 * u); luz(ax + u, by - al, 13 * u, '255,59,92', 0.6); } }
        ventanas(bx, by, bw, bh, tam * u, pren * entre(0.4, 1.4), tenue);
        // El canto iluminado por la calle
        x.globalAlpha = 0.55; x.fillStyle = de(tono.neon); x.fillRect(bx, by, 1.3 * u, bh * entre(0.3, 1)); x.globalAlpha = 1;
        if (n === 1 && R() < 0.6) letrero(bx + bw * entre(0.05, 0.7), by + bh * entre(0.10, 0.4), entre(13, 20) * u, entre(62, 130) * u);
        if (n === 1 && R() < 0.3) pantalla(bx + bw * 0.12, by + bh * entre(0.05, 0.2), bw * 0.7, bw * 0.42);
        if (n === 2 && R() < 0.55) letrero(bx + bw * entre(0.1, 0.7), by + bh * entre(0.12, 0.35), entre(17, 25) * u, entre(56, 104) * u);
        bx += bw + (R() < 0.3 ? entre(2, 16) * u : 0);
      }
      // Bruma entre una fila y otra
      var b = x.createLinearGradient(0, piso * 0.5, 0, piso); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(' + tono.bruma[n % tono.bruma.length][1] + ',' + [0.30, 0.17, 0][n] + ')'); x.fillStyle = b; x.fillRect(0, piso * 0.5, W, piso * 0.5);
    }
    capa(0, [0.42, 0.74], [34, 78], 2.1, 0.30, 0.5);
    capa(1, [0.24, 0.56], [48, 104], 3, 0.34, 0.85);
    capa(2, [0.10, 0.27], [70, 150], 4.2, 0.20, 0.95);
    // Cables de lado a lado
    x.strokeStyle = '#04030a';
    for (i = 0; i < 7; i++) { var y1 = piso * entre(0.36, 0.72), y2 = piso * entre(0.36, 0.72); x.lineWidth = entre(1, 2.4) * u; x.beginPath(); x.moveTo(-5, y1); x.quadraticCurveTo(W * entre(0.3, 0.7), Math.max(y1, y2) + entre(30, 90) * u, W + 5, y2); x.stroke(); }

    // La calle mojada: la ciudad dada vuelta, estirada y corrida por el agua
    var alto = H - piso;
    if (alto > 2) {
      x.fillStyle = '#04030a'; x.fillRect(0, piso, W, alto);
      x.globalAlpha = 0.62;
      for (var f = 0; f < alto; f += 2) { var de0 = piso - 2 - (f / alto) * piso * 0.42; x.drawImage(lienzo, 0, de0 * dpr, W * dpr, 2 * dpr, Math.sin(f * 0.45) * (1 + f / alto * 7) + entre(-1.5, 1.5), piso + f, W, 2.4); }
      x.globalAlpha = 1;
      var s = x.createLinearGradient(0, piso, 0, H); s.addColorStop(0, 'rgba(4,3,10,0.1)'); s.addColorStop(1, 'rgba(4,3,10,0.86)'); x.fillStyle = s; x.fillRect(0, piso, W, alto);
      x.fillStyle = 'rgba(251,248,255,0.35)'; x.fillRect(0, piso, W, 1);
    }
    // Lluvia y líneas de pantalla
    x.lineWidth = 1; x.strokeStyle = 'rgba(200,225,255,0.16)'; x.beginPath();
    for (i = 0; i < W * H / 5200; i++) { var rx = R() * W, ry = R() * H, l = entre(9, 26) * u; x.moveTo(rx, ry); x.lineTo(rx - l * 0.16, ry + l); }
    x.stroke();
    x.fillStyle = 'rgba(4,3,10,0.20)'; for (i = 0; i < H; i += 3) x.fillRect(0, i, W, 1);
    // Franjas corridas: la señal falla
    for (i = 0; i < 6; i++) {
      var fy = entre(0.12, 0.8) * H, fh = entre(3, 15) * u, fd = (R() < 0.5 ? -1 : 1) * entre(8, 30) * u;
      x.drawImage(lienzo, 0, fy * dpr, W * dpr, fh * dpr, fd, fy, W, fh);
      x.globalCompositeOperation = 'lighter'; x.fillStyle = R() < 0.5 ? 'rgba(0,229,255,0.13)' : 'rgba(255,31,168,0.15)'; x.fillRect(entre(-0.1, 0.5) * W, fy, entre(0.2, 0.7) * W, fh); x.globalCompositeOperation = 'source-over';
    }
  }
  var espera;
  function todas() { [].forEach.call(document.querySelectorAll('canvas[data-ciudad]'), function (l) { if (l.getClientRects().length) try { dibujar(l); } catch (_) {} }); }
  window.grindlabCiudad = todas; // dibuja las que se ven ahora
  addEventListener('resize', function () { clearTimeout(espera); espera = setTimeout(todas, 120); });
})();
