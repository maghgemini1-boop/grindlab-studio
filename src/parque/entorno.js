// Rampas, letreros, postes y cables
import * as THREE from 'three';
import { DECK_EDGE_X, DECK_H, PARK_CENTER_X, PARK_MAX_X, PARK_MIN_X, SLOPE_Z_START } from './medidas.js';
import { scene } from './escena.js';
import { createGlowTexture, createGraffitiTexture, registerFontTextureRedraw } from './texturas.js';

// 4.4 SKATEPARK CYBER-NOIR AMPLIADO: MUROS, NEONES, QUARTER PIPE Y PLAZA DE ESCALERAS
export const parkConcreteMat = new THREE.MeshStandardMaterial({
  color: 0x131722, roughness: 0.78, metalness: 0.10, envMapIntensity: 0.9
});
export const parkSteelMat = new THREE.MeshStandardMaterial({
  color: 0x94a3b8, metalness: 0.92, roughness: 0.22, envMapIntensity: 1.45
});
export const darkSteelMat = new THREE.MeshStandardMaterial({
  color: 0x151a24, metalness: 0.70, roughness: 0.38
});

// Generador de carteles luminosos de neón cyberpunk (verticales u horizontales)
export const flickerNeonMats = [];
function createNeonSign(text, hexColor, w, h, vertical = false) {
  const c = document.createElement('canvas');
  c.width = vertical ? 192 : 512;
  c.height = vertical ? 512 : 160;
  const ctx = c.getContext('2d');
  const cssCol = '#' + hexColor.toString(16).padStart(6, '0');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = () => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.fillStyle = 'rgba(6, 9, 18, 0.92)';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = cssCol;
    ctx.lineWidth = 10;
    ctx.shadowColor = cssCol;
    ctx.shadowBlur = 22;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = cssCol;
    ctx.shadowBlur = 28;

    if (vertical) {
      const chars = text.split('');
      const step = (c.height - 76) / Math.max(1, chars.length);
      ctx.font = `900 ${Math.min(68, Math.floor(step * 0.85))}px "Barlow Condensed", sans-serif`;
      chars.forEach((ch, idx) => {
        ctx.fillText(ch, c.width / 2, 42 + step * (idx + 0.5));
      });
    } else {
      ctx.font = '900 84px "Barlow Condensed", sans-serif';
      ctx.fillText(text, c.width / 2, c.height / 2 + 4);
    }
    ctx.restore();
    tex.needsUpdate = true;
  };

  draw();
  registerFontTextureRedraw(draw);

  const g = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.14), darkSteelMat);
  g.add(housing);

  const faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1 });
  const faceF = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  faceF.position.z = 0.075;
  g.add(faceF);

  const faceB = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  faceB.rotation.y = Math.PI;
  faceB.position.z = -0.075;
  g.add(faceB);

  const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255,255,255,0.75)', 'rgba(255,255,255,0.22)'),
    color: hexColor,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  glowSprite.scale.set(w * 2.5, h * 1.9, 1);
  g.add(glowSprite);

  return { group: g, faceMat, glowSprite };
}

// 1) Quarter Pipe curvo panorámico al extremo delantero (+Z = 18.0) + Murales + Letrero Neón
(function buildQuarterPipe() {
  const qpGroup = new THREE.Group();
  const qpW = 44.5;
  const qpShape = new THREE.Shape();
  qpShape.moveTo(0, 0);
  qpShape.lineTo(2.4, 0);
  qpShape.lineTo(2.4, 1.75);
  qpShape.lineTo(1.55, 1.75);
  qpShape.quadraticCurveTo(1.35, 0.25, 0, 0);

  const qpGeo = new THREE.ExtrudeGeometry(qpShape, { depth: qpW, bevelEnabled: false, curveSegments: 20 });
  qpGeo.center();
  const qpMesh = new THREE.Mesh(qpGeo, parkConcreteMat);
  qpMesh.rotation.y = Math.PI / 2;
  qpMesh.position.set(PARK_CENTER_X, 0.875, 18.0);
  qpMesh.receiveShadow = true;
  qpGroup.add(qpMesh);

  const qpCoping = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, qpW + 0.04, 14), parkSteelMat);
  qpCoping.rotation.z = Math.PI / 2;
  qpCoping.position.set(PARK_CENTER_X, 1.75, 17.2);
  qpGroup.add(qpCoping);

  const railTop = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, qpW - 0.2, 10), darkSteelMat);
  railTop.rotation.z = Math.PI / 2;
  railTop.position.set(PARK_CENTER_X, 2.55, 19.05);
  qpGroup.add(railTop);

  const qpNeonBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, qpW - 0.4, 10),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff })
  );
  qpNeonBar.rotation.z = Math.PI / 2;
  qpNeonBar.position.set(PARK_CENTER_X, 2.38, 19.02);
  qpGroup.add(qpNeonBar);

  for (let px = PARK_CENTER_X - 21.5; px <= PARK_CENTER_X + 21.5; px += 5.375) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.85, 8), darkSteelMat);
    post.position.set(px, 2.15, 19.05);
    qpGroup.add(post);
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(50.5, 5.2, 0.45), parkConcreteMat);
  backWall.position.set(PARK_CENTER_X, 2.6, 20.2);
  qpGroup.add(backWall);

  const qpMuralTex = createGraffitiTexture(1024, 256, 'quarter-mural');
  const qpMuralMat = new THREE.MeshStandardMaterial({
    map: qpMuralTex, transparent: true, roughness: 0.7, depthWrite: false
  });
  [-7.0, 8.0, 23.0].forEach(mx => {
    const qpMural = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 2.4), qpMuralMat);
    qpMural.rotation.y = Math.PI;
    qpMural.position.set(mx, 3.55, 19.95);
    qpGroup.add(qpMural);
  });

  const overheadSign = createNeonSign('GRIND-LAB', 0xa855f7, 4.6, 1.12, false);
  overheadSign.group.position.set(PARK_CENTER_X, 5.8, 19.9);
  qpGroup.add(overheadSign.group);

  scene.add(qpGroup);
})();

// 1B) Rampa de impulso (Roll-In Bank) en el extremo trasero de la zona plana (-Z = -20.5)
(function buildStartRollIn() {
  const bankGroup = new THREE.Group();
  const bankW = 16.4;
  const bShape = new THREE.Shape();
  bShape.moveTo(0, 0);
  bShape.lineTo(2.6, 0);
  bShape.lineTo(0.8, 1.15);
  bShape.lineTo(0, 1.15);
  bShape.closePath();

  const bGeo = new THREE.ExtrudeGeometry(bShape, { depth: bankW, bevelEnabled: false });
  bGeo.center();
  const bMesh = new THREE.Mesh(bGeo, parkConcreteMat);
  bMesh.rotation.y = -Math.PI / 2;
  bMesh.position.set(-7.6, 0.575, -20.6);
  bMesh.receiveShadow = true;
  bankGroup.add(bMesh);

  const neonEdge = new THREE.Mesh(
    new THREE.BoxGeometry(bankW - 0.3, 0.022, 0.022),
    new THREE.MeshBasicMaterial({ color: 0xe838ff })
  );
  neonEdge.position.set(-7.6, 1.16, -21.1);
  bankGroup.add(neonEdge);

  scene.add(bankGroup);
})();

// 2) Manual Pad decorativo en el margen izquierdo lejano (fuera de las pistas activas)
(function buildSideManualPad() {
  const mp = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 5.4), parkConcreteMat);
  pad.position.y = 0.17;
  pad.receiveShadow = true;
  mp.add(pad);
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 5.42, 12), parkSteelMat);
  c1.rotation.x = Math.PI / 2;
  c1.position.set(0.95, 0.335, 0);
  mp.add(c1);
  const neonStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.025, 5.25),
    new THREE.MeshBasicMaterial({ color: 0xff2e93 })
  );
  neonStrip.position.set(0.96, 0.05, 0);
  mp.add(neonStrip);
  mp.position.set(-14.8, 0, -2.5);
  scene.add(mp);
})();

// 3) Perímetro rectangular urbano ampliado (x = -16.5..+32.0, z = -22.5..+20.2)
(function buildCyberUrbanStructures() {
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0e121c, roughness: 0.82, metalness: 0.14 });
  const addPillar = (x, z, w, h, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pillarMat);
    m.position.set(x, h / 2, z);
    scene.add(m);
  };

  [-19.5, -9.5, 0.5, 10.5, 18.2].forEach((pz, idx) => {
    addPillar(PARK_MIN_X - 0.9, pz, 1.6, 10.8 + (idx % 2) * 1.6, 2.1);
    addPillar(PARK_MAX_X + 0.9, pz, 1.6, 11.2 + ((idx + 1) % 2) * 1.6, 2.1);
  });

  [PARK_MIN_X, PARK_MAX_X].forEach(sideX => {
    const sideLen = 42.8;
    const sideCurb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, sideLen), parkConcreteMat);
    sideCurb.position.set(sideX, 0.23, -1.2);
    scene.add(sideCurb);

    const isRight = sideX > 0;
    const sideRail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, sideLen - 0.2, 8), darkSteelMat);
    sideRail.rotation.x = Math.PI / 2;
    sideRail.position.set(sideX, 2.55, -1.2);
    scene.add(sideRail);

    for (let fz = -22.0; fz <= 19.5; fz += 3.8) {
      const postH = (isRight && fz < SLOPE_Z_START) ? 1.15 : 2.25;
      const postBase = (isRight && fz < SLOPE_Z_START) ? DECK_H : 0.35;
      const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, postH, 8), darkSteelMat);
      fp.position.set(sideX, postBase + postH * 0.5, fz);
      scene.add(fp);
    }

    const ledCol = sideX < 0 ? 0x00e5ff : 0xe838ff;
    const wallLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.02, 40.0),
      new THREE.MeshBasicMaterial({ color: ledCol })
    );
    wallLed.position.set(sideX + (sideX < 0 ? 0.17 : -0.17), 0.38, -1.2);
    scene.add(wallLed);
  });

  // Muro trasero perimetral al fondo de la pista (-Z = -22.6)
  const rearW = PARK_MAX_X - PARK_MIN_X + 0.4;
  const rearCurb = new THREE.Mesh(new THREE.BoxGeometry(rearW, 0.72, 0.36), parkConcreteMat);
  rearCurb.position.set(PARK_CENTER_X, 0.36, -22.6);
  scene.add(rearCurb);
  for (let x = PARK_MIN_X + 0.5; x <= PARK_MAX_X - 0.5; x += 3.4) {
    const baseH = x >= DECK_EDGE_X ? DECK_H : 0;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.2, 8), darkSteelMat);
    p.position.set(x, baseH + 1.1, -22.6);
    scene.add(p);
  }
  const topRearBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, rearW - 0.8, 8), darkSteelMat);
  topRearBar.rotation.z = Math.PI / 2;
  topRearBar.position.set(PARK_CENTER_X, 3.25, -22.6);
  scene.add(topRearBar);

  // Carteles verticales de neón distribuidos a lo largo de todo el skatepark ampliado
  const s1 = createNeonSign('NEXUS', 0x00e5ff, 0.85, 2.85, true);
  s1.group.position.set(PARK_MIN_X + 0.4, 4.9, 10.2);
  s1.group.rotation.y = 0.55;
  scene.add(s1.group);

  const s2 = createNeonSign('グライドア', 0xe838ff, 0.88, 3.05, true);
  s2.group.position.set(PARK_MAX_X - 0.4, 5.4, 9.4);
  s2.group.rotation.y = -0.55;
  scene.add(s2.group);
  flickerNeonMats.push(s2);

  const s3 = createNeonSign('SOUL', 0xff2e4c, 0.74, 2.4, true);
  s3.group.position.set(PARK_MIN_X + 0.4, 4.4, -5.8);
  s3.group.rotation.y = 0.65;
  scene.add(s3.group);

  const s4 = createNeonSign('HUBBA', 0x00e5ff, 0.76, 2.5, true);
  s4.group.position.set(PARK_MAX_X - 0.4, 5.2, -7.2);
  s4.group.rotation.y = -0.65;
  scene.add(s4.group);

  const s5 = createNeonSign('SPEED', 0xffe600, 0.72, 2.3, true);
  s5.group.position.set(PARK_MIN_X + 0.4, 4.2, -16.2);
  s5.group.rotation.y = 0.50;
  scene.add(s5.group);

  const s6 = createNeonSign('DROP', 0xff2e93, 0.74, 2.4, true);
  s6.group.position.set(PARK_MAX_X - 0.4, 5.4, -16.8);
  s6.group.rotation.y = -0.50;
  scene.add(s6.group);

  const s7 = createNeonSign('KINK', 0xffe600, 0.78, 2.5, true);
  s7.group.position.set(PARK_MAX_X - 0.4, 5.2, -1.6);
  s7.group.rotation.y = -0.62;
  scene.add(s7.group);
  flickerNeonMats.push(s7);
})();

// 4) Farolas nocturnas distribuidas en ambos costados del parque ampliado + cables colgantes
const lampHaloTex = createGlowTexture('rgba(224,242,254,0.95)', 'rgba(56,189,248,0.28)');
const groundPoolCyan = createGlowTexture('rgba(0,229,255,0.16)', 'rgba(0,229,255,0.04)');
const groundPoolPink = createGlowTexture('rgba(232,56,255,0.15)', 'rgba(232,56,255,0.04)');

function addFloodlightPole(x, yBase, z, rotY, poolTex) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.10, 6.8, 10), darkSteelMat);
  pole.position.y = 3.4;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.95), darkSteelMat);
  arm.position.set(0, 6.72, 0.42);
  g.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.30), darkSteelMat);
  head.position.set(0, 6.66, 0.85);
  head.rotation.x = 0.28;
  g.add(head);

  const lens = new THREE.Mesh(
    new THREE.PlaneGeometry(0.50, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  );
  lens.position.set(0, 6.58, 0.87);
  lens.rotation.x = Math.PI / 2 + 0.28;
  g.add(lens);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: lampHaloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  halo.position.set(0, 6.45, 0.88);
  halo.scale.set(3.4, 3.4, 1);
  g.add(halo);

  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({
      map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.012, 1.4);
  g.add(pool);

  g.position.set(x, yBase, z);
  g.rotation.y = rotY;
  scene.add(g);
}
addFloodlightPole(PARK_MIN_X + 0.8, 0, -15.5, 1.25, groundPoolCyan);
addFloodlightPole(PARK_MIN_X + 0.8, 0,  -1.0, 1.35, groundPoolCyan);
addFloodlightPole(PARK_MIN_X + 0.8, 0,  11.5, 1.45, groundPoolPink);
addFloodlightPole(PARK_MAX_X - 0.8, DECK_H, -15.0, -1.25, groundPoolPink);
addFloodlightPole(PARK_MAX_X - 0.8, 0,       3.0, -1.40, groundPoolCyan);
addFloodlightPole(PARK_MAX_X - 0.8, DECK_H, -6.5, -1.35, groundPoolCyan);
addFloodlightPole(PARK_MAX_X - 0.8, 0,      12.5, -1.55, groundPoolPink);

// Cables eléctricos colgantes cruzando el skatepark en altura
(function addOverheadCables() {
  const cableMat = new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.70 });
  const addCable = (pA, pB, sag) => {
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(26));
    scene.add(new THREE.Line(geo, cableMat));
  };
  addCable(new THREE.Vector3(PARK_MIN_X, 7.2, 10.2), new THREE.Vector3(PARK_MAX_X, 7.4, 9.2), 1.25);
  addCable(new THREE.Vector3(PARK_MIN_X, 6.7, 10.4), new THREE.Vector3(PARK_MAX_X, 6.9, 9.0), 1.65);
  addCable(new THREE.Vector3(PARK_MIN_X, 7.1, -4.5), new THREE.Vector3(PARK_MAX_X, 7.6, -5.2), 1.15);
  addCable(new THREE.Vector3(PARK_MIN_X, 7.0, -15.5), new THREE.Vector3(PARK_MAX_X, 7.8, -14.5), 1.30);
})();
