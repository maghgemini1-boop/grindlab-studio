// Texturas dibujadas: piso, hormigón, grafiti y brillos
import * as THREE from 'three';

// 4.3 TEXTURAS PBR HÚMEDAS + GENERADOR PROCEDURAL DE GRAFITIS URBANOS
export function createFloorPBRTextures() {
  const size = 512;
  const cCol = document.createElement('canvas'); cCol.width = size; cCol.height = size;
  const cBmp = document.createElement('canvas'); cBmp.width = size; cBmp.height = size;
  const cRgh = document.createElement('canvas'); cRgh.width = size; cRgh.height = size;
  const ctxC = cCol.getContext('2d'), ctxB = cBmp.getContext('2d'), ctxR = cRgh.getContext('2d');

  // Asfalto / concreto oscuro mojado por la lluvia
  ctxC.fillStyle = '#10141e'; ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080'; ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#b4b4b4'; ctxR.fillRect(0, 0, size, size);

  // Charcos de lluvia (muy lisos en roughnessMap para reflejar neones cian/magenta)
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = 38 + Math.random() * 96;
    const gC = ctxC.createRadialGradient(x, y, 4, x, y, r);
    gC.addColorStop(0, 'rgba(4,6,12,0.45)'); gC.addColorStop(1, 'rgba(4,6,12,0)');
    ctxC.fillStyle = gC; ctxC.fillRect(x - r, y - r, r * 2, r * 2);

    const gR = ctxR.createRadialGradient(x, y, 6, x, y, r);
    gR.addColorStop(0, 'rgba(24,24,24,0.88)'); gR.addColorStop(0.65, 'rgba(65,65,65,0.45)'); gR.addColorStop(1, 'rgba(180,180,180,0)');
    ctxR.fillStyle = gR; ctxR.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Grano mineral del concreto
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const bright = Math.random() > 0.5;
    const v = bright ? 255 : 0;
    ctxC.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.042})`;
    ctxC.fillRect(x, y, 2, 2);
    ctxB.fillStyle = bright ? 'rgba(205,205,205,0.20)' : 'rgba(55,55,55,0.20)';
    ctxB.fillRect(x, y, 2, 2);
  }

  // Juntas de dilatación de losas
  const drawJoints = (ctx, col, w) => {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2);
    ctx.stroke();
  };
  drawJoints(ctxC, 'rgba(2,4,8,0.82)', 3);
  drawJoints(ctxB, '#181818', 4);
  drawJoints(ctxR, '#ffffff', 4);

  const wrap = (canvasEl, isColor) => {
    const t = new THREE.CanvasTexture(canvasEl);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(13, 14);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: wrap(cCol, true), bumpMap: wrap(cBmp, false), roughnessMap: wrap(cRgh, false) };
}

// Texturas PBR procedurales para el cajón (concreto arquitectónico + cera en bordes)
export function createLedgePBRTextures() {
  const size = 512;
  const cCol = document.createElement('canvas'); cCol.width = size; cCol.height = size;
  const cBmp = document.createElement('canvas'); cBmp.width = size; cBmp.height = size;
  const cRgh = document.createElement('canvas'); cRgh.width = size; cRgh.height = size;
  const ctxC = cCol.getContext('2d'), ctxB = cBmp.getContext('2d'), ctxR = cRgh.getContext('2d');

  ctxC.fillStyle = '#1f2533'; ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080'; ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#c8c8c8'; ctxR.fillRect(0, 0, size, size);

  // Variación tonal de concreto vaciado
  for (let i = 0; i < 16; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = 40 + Math.random() * 90;
    const g = ctxC.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctxC.fillStyle = g;
    ctxC.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Grano mineral
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctxC.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.048})`;
    ctxC.fillRect(x, y, 2, 2);
    ctxB.fillStyle = v ? 'rgba(170,170,170,0.32)' : 'rgba(90,90,90,0.32)';
    ctxB.fillRect(x, y, 2, 2);
  }

  // Banda de cera y desgaste por grinds cerca de las aristas
  const waxC = ctxC.createLinearGradient(0, 0, 0, 120);
  waxC.addColorStop(0, 'rgba(14,18,26,0.52)');
  waxC.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  waxC.addColorStop(1, 'rgba(0,0,0,0)');
  ctxC.fillStyle = waxC;
  ctxC.fillRect(0, 0, size, 120);

  const waxR = ctxR.createLinearGradient(0, 0, 0, 125);
  waxR.addColorStop(0, '#2c2c2c');
  waxR.addColorStop(0.55, '#787878');
  waxR.addColorStop(1, '#c8c8c8');
  ctxR.fillStyle = waxR;
  ctxR.fillRect(0, 0, size, 125);

  // Rayones horizontales de grind + juntas de encofrado
  for (let i = 0; i < 42; i++) {
    const y = 8 + Math.random() * 96, x = Math.random() * size, w = 24 + Math.random() * 88;
    ctxC.fillStyle = Math.random() > 0.4 ? 'rgba(220,230,245,0.08)' : 'rgba(0,0,0,0.22)';
    ctxC.fillRect(x, y, w, 1.5);
    ctxB.fillStyle = '#404040';
    ctxB.fillRect(x, y, w, 1.5);
  }
  ctxC.strokeStyle = 'rgba(6,8,14,0.55)'; ctxC.lineWidth = 3;
  ctxB.strokeStyle = '#242424'; ctxB.lineWidth = 3;
  [0, 256].forEach(lx => {
    ctxC.beginPath(); ctxC.moveTo(lx + 1, 0); ctxC.lineTo(lx + 1, size); ctxC.stroke();
    ctxB.beginPath(); ctxB.moveTo(lx + 1, 0); ctxB.lineTo(lx + 1, size); ctxB.stroke();
  });

  const wrap = (canvasEl, isColor) => {
    const t = new THREE.CanvasTexture(canvasEl);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.8, 0.8);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: wrap(cCol, true), bumpMap: wrap(cBmp, false), roughnessMap: wrap(cRgh, false) };
}

// Registro de texturas <canvas> que usan tipografías web para redibujarlas al cargar Barlow Condensed
const fontDependentRedraws = [];
let fontsRedrawScheduled = false;
export function registerFontTextureRedraw(redrawFn) {
  fontDependentRedraws.push(redrawFn);
  if (!fontsRedrawScheduled && document.fonts && document.fonts.ready) {
    fontsRedrawScheduled = true;
    document.fonts.ready.then(() => {
      fontDependentRedraws.forEach(fn => { try { fn(); } catch (_) {} });
    }).catch(() => {});
  }
}

// Generador procedural de grafitis urbanos con drips, neón y desgaste stencil
export function createGraffitiTexture(w, h, style) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = () => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.clearRect(0, 0, w, h);

  const drawSprayBlob = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const drawDrips = (count, xMin, xMax, yStart, color) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const dx = xMin + Math.random() * (xMax - xMin);
      const len = 10 + Math.random() * (h * 0.24);
      const dw = 2 + Math.random() * 3.5;
      ctx.fillRect(dx, yStart, dw, len);
      ctx.beginPath(); ctx.arc(dx + dw / 2, yStart + len, dw * 0.7, 0, Math.PI * 2); ctx.fill();
    }
  };

  if (style === 'ledge-side') {
    drawSprayBlob(w * 0.22, h * 0.52, 145, 'rgba(0,229,255,0.22)');
    drawSprayBlob(w * 0.55, h * 0.48, 155, 'rgba(232,56,255,0.22)');
    drawSprayBlob(w * 0.84, h * 0.54, 130, 'rgba(255,46,76,0.20)');

    ctx.save();
    ctx.translate(w * 0.24, h * 0.56);
    ctx.rotate(-0.04);
    ctx.font = 'italic 900 104px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 14; ctx.strokeStyle = '#05070d';
    ctx.strokeText('GRINDLAB', 0, 0);
    ctx.lineWidth = 6; ctx.strokeStyle = '#00e5ff';
    ctx.strokeText('GRINDLAB', 0, 0);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('GRINDLAB', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(w * 0.60, h * 0.52);
    ctx.rotate(0.03);
    ctx.font = 'italic 900 92px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 12; ctx.strokeStyle = '#05070d';
    ctx.strokeText('SOUL // ROYALE', 0, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = '#e838ff';
    ctx.strokeText('SOUL // ROYALE', 0, 0);
    ctx.fillStyle = '#fae8ff';
    ctx.fillText('SOUL // ROYALE', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(w * 0.88, h * 0.55);
    ctx.rotate(-0.06);
    ctx.font = '900 72px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#ff2e4c'; ctx.lineWidth = 5;
    ctx.strokeText('UFS-09', 0, 0);
    ctx.fillStyle = '#ffe600';
    ctx.fillText('UFS-09', 0, 0);
    ctx.restore();

    drawDrips(18, w * 0.08, w * 0.38, h * 0.66, 'rgba(0,229,255,0.72)');
    drawDrips(16, w * 0.44, w * 0.76, h * 0.64, 'rgba(232,56,255,0.72)');
  } else if (style === 'quarter-mural') {
    drawSprayBlob(w * 0.30, h * 0.5, 165, 'rgba(232,56,255,0.24)');
    drawSprayBlob(w * 0.70, h * 0.5, 165, 'rgba(0,229,255,0.24)');
    ctx.font = 'italic 900 128px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 16; ctx.strokeStyle = '#05070d';
    ctx.strokeText('CYBER PARK // NO FEAR', w * 0.5, h * 0.52);
    ctx.lineWidth = 6; ctx.strokeStyle = '#00e5ff';
    ctx.strokeText('CYBER PARK // NO FEAR', w * 0.5, h * 0.52);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('CYBER PARK // NO FEAR', w * 0.5, h * 0.52);
    drawDrips(24, w * 0.12, w * 0.88, h * 0.72, 'rgba(232,56,255,0.65)');
  } else if (style === 'floor-main') {
    drawSprayBlob(w * 0.5, h * 0.5, 210, 'rgba(0,229,255,0.22)');
    drawSprayBlob(w * 0.42, h * 0.58, 175, 'rgba(232,56,255,0.20)');
    ctx.strokeStyle = 'rgba(0,229,255,0.65)';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 165, 0.2, Math.PI * 1.85); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,46,76,0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(90, 390); ctx.lineTo(420, 120); ctx.stroke();

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.18);
    ctx.font = 'italic 900 108px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 14; ctx.strokeStyle = '#05070d';
    ctx.strokeText('GRIND', 0, -34);
    ctx.strokeText('LAB', 0, 56);
    ctx.lineWidth = 5; ctx.strokeStyle = '#e838ff';
    ctx.strokeText('GRIND', 0, -34);
    ctx.strokeStyle = '#00e5ff';
    ctx.strokeText('LAB', 0, 56);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('GRIND', 0, -34);
    ctx.fillText('LAB', 0, 56);
    ctx.restore();
  } else {
    drawSprayBlob(w * 0.5, h * 0.5, 125, 'rgba(255,230,0,0.18)');
    ctx.save();
    ctx.translate(w * 0.5, h * 0.52);
    ctx.rotate(-0.08);
    ctx.font = 'italic 900 84px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 10; ctx.strokeStyle = '#05070d';
    ctx.strokeText('SOUL//X', 0, 0);
    ctx.lineWidth = 4; ctx.strokeStyle = '#ff2e4c';
    ctx.strokeText('SOUL//X', 0, 0);
    ctx.fillStyle = '#ffe600';
    ctx.fillText('SOUL//X', 0, 0);
    ctx.restore();
  }

  // Desgaste de aerosol sobre concreto
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < Math.floor((w * h) / 260); i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.36})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }

    ctx.restore();
    tex.needsUpdate = true;
  };

  draw();
  registerFontTextureRedraw(draw);
  return tex;
}

export function createGlowTexture(innerRgba, midRgba) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0.0, innerRgba);
  g.addColorStop(0.32, midRgba);
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
