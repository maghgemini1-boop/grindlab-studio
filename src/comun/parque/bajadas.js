// Escalera, cajón y baranda en bajada
import * as THREE from 'three';
import {
  DECK_EDGE_X, DECK_H, getDownGroundY, KINK_MID_H, KINK_Z1, KINK_Z2, KINK_Z3, KINK_Z4, KINK_ZONE_MIN_X,
  LEDGE_TOP_Y, LEDGE_WIDTH, OBSTACLE_META, PARK_MAX_X, SLOPE_ANGLE, SLOPE_HYPOT, SLOPE_LEN, SLOPE_Z_END,
  SLOPE_Z_START
} from './medidas.js';
import { scene } from './escena.js';
import { floorMat, tagFloorGraf } from './suelo.js';
import { darkSteelMat, parkConcreteMat, parkSteelMat } from './entorno.js';
import { angleTrimMat, copingMat, ledgeBodyMat, ledgeGrafMat } from './cajon-y-baranda.js';

// 4.5B ZONA BAJADA: PLATAFORMA ELEVADA + 8 ESCALONES + CAJÓN BAJADA + BARANDA BAJADA
const stairPlazaGroup = new THREE.Group();
scene.add(stairPlazaGroup);

(function buildStairPlaza() {
  const plazaW = PARK_MAX_X - DECK_EDGE_X; // 30.6m (x = 1.4 .. 32.0)
  const plazaCenterX = (DECK_EDGE_X + PARK_MAX_X) * 0.5;
  const deckStartZ = -22.5;
  const deckLen = SLOPE_Z_START - deckStartZ; // 18.8m (-22.5 .. -3.7)
  const deckCenterZ = (deckStartZ + SLOPE_Z_START) * 0.5;

  // Bloque principal de la plataforma superior (y = 0 .. DECK_H)
  const deckBase = new THREE.Mesh(
    new THREE.BoxGeometry(plazaW, DECK_H - 0.01, deckLen),
    parkConcreteMat
  );
  deckBase.position.set(plazaCenterX, (DECK_H - 0.01) * 0.5, deckCenterZ);
  deckBase.castShadow = true;
  deckBase.receiveShadow = true;
  stairPlazaGroup.add(deckBase);

  // Superficie húmeda reflectante superior de la plataforma (misma estética PBR del suelo)
  const deckTop = new THREE.Mesh(
    new THREE.PlaneGeometry(plazaW, deckLen),
    floorMat
  );
  deckTop.rotation.x = -Math.PI / 2;
  deckTop.position.set(plazaCenterX, DECK_H + 0.002, deckCenterZ);
  deckTop.receiveShadow = true;
  stairPlazaGroup.add(deckTop);

  // Borde metálico protector y tira neón cian a lo largo del muro lateral (x = DECK_EDGE_X)
  const deckSideTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.05, deckLen),
    parkSteelMat
  );
  deckSideTrim.position.set(DECK_EDGE_X + 0.02, DECK_H - 0.015, deckCenterZ);
  stairPlazaGroup.add(deckSideTrim);

  const deckSideLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.022, deckLen + SLOPE_LEN - 0.2),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff })
  );
  deckSideLed.position.set(DECK_EDGE_X - 0.012, 0.03, (deckStartZ + SLOPE_Z_END) * 0.5);
  stairPlazaGroup.add(deckSideLed);

  // Mural de graffiti en la pared vertical de la plataforma mirando hacia la zona plana
  const deckWallGraf = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, DECK_H - 0.26),
    ledgeGrafMat
  );
  deckWallGraf.rotation.y = -Math.PI / 2;
  deckWallGraf.position.set(DECK_EDGE_X - 0.008, DECK_H * 0.52, -10.5);
  stairPlazaGroup.add(deckWallGraf);

  // Sección 1: Escalera recta de 8 escalones (x = DECK_EDGE_X .. KINK_ZONE_MIN_X)
  const straightW = KINK_ZONE_MIN_X - DECK_EDGE_X;
  const straightCenterX = (DECK_EDGE_X + KINK_ZONE_MIN_X) * 0.5;

  // Muro lateral inclinado (stringer) cerrando el costado izquierdo de las escaleras rectas
  const strShape = new THREE.Shape();
  strShape.moveTo(SLOPE_Z_START, 0);
  strShape.lineTo(SLOPE_Z_END, 0);
  strShape.lineTo(SLOPE_Z_START, DECK_H);
  strShape.closePath();
  const strGeo = new THREE.ExtrudeGeometry(strShape, { depth: 0.22, bevelEnabled: false });
  strGeo.rotateY(-Math.PI / 2);
  const sideStringer = new THREE.Mesh(strGeo, parkConcreteMat);
  sideStringer.position.set(DECK_EDGE_X + 0.22, 0, 0);
  sideStringer.castShadow = true;
  sideStringer.receiveShadow = true;
  stairPlazaGroup.add(sideStringer);

  const NUM_STEPS = 8;
  const stepDepth = SLOPE_LEN / NUM_STEPS;
  const stepRise = DECK_H / NUM_STEPS;
  for (let i = 0; i < NUM_STEPS; i++) {
    const zFront = SLOPE_Z_START + (i + 1) * stepDepth;
    const zBack = SLOPE_Z_START + i * stepDepth;
    const topY = DECK_H - i * stepRise;
    const slabH = Math.max(0.05, topY);
    const stepMesh = new THREE.Mesh(
      new THREE.BoxGeometry(straightW, slabH, stepDepth + 0.02),
      ledgeBodyMat
    );
    stepMesh.position.set(straightCenterX, slabH * 0.5, (zBack + zFront) * 0.5);
    stepMesh.castShadow = true;
    stepMesh.receiveShadow = true;
    stairPlazaGroup.add(stepMesh);

    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(straightW - 0.04, 0.022, 0.032),
      parkSteelMat
    );
    nosing.position.set(straightCenterX, topY - 0.008, zFront - 0.01);
    stairPlazaGroup.add(nosing);

    if (i === 0 || i === NUM_STEPS - 1) {
      const stepLed = new THREE.Mesh(
        new THREE.BoxGeometry(straightW - 0.4, 0.014, 0.014),
        new THREE.MeshBasicMaterial({ color: i === 0 ? 0x00e5ff : 0xe838ff })
      );
      stepLed.position.set(straightCenterX, topY - 0.032, zFront + 0.004);
      stairPlazaGroup.add(stepLed);
    }
  }

  // Divisor arquitectónico entre la escalera recta y la escalera doble con descanso (x = KINK_ZONE_MIN_X)
  const divShape = new THREE.Shape();
  divShape.moveTo(KINK_Z1, 0);
  divShape.lineTo(KINK_Z4, 0);
  divShape.lineTo(KINK_Z4, 0.14);
  divShape.lineTo(KINK_Z3, KINK_MID_H + 0.14);
  divShape.lineTo(KINK_Z2, KINK_MID_H + 0.14);
  divShape.lineTo(KINK_Z1, DECK_H + 0.14);
  divShape.closePath();
  const divGeo = new THREE.ExtrudeGeometry(divShape, { depth: 0.24, bevelEnabled: false });
  divGeo.rotateY(-Math.PI / 2);
  const divWall = new THREE.Mesh(divGeo, parkConcreteMat);
  divWall.position.set(KINK_ZONE_MIN_X + 0.12, 0, 0);
  divWall.castShadow = true;
  divWall.receiveShadow = true;
  stairPlazaGroup.add(divWall);

  // Sección 2: Escalera doble (4 escalones -> descanso plano -> 4 escalones) en x = KINK_ZONE_MIN_X .. PARK_MAX_X
  const kinkW = PARK_MAX_X - KINK_ZONE_MIN_X;
  const kinkCenterX = (KINK_ZONE_MIN_X + PARK_MAX_X) * 0.5;
  const addKinkStepSet = (zStart, zEnd, yStart, yEnd, numSteps, includeLastStep) => {
    const d = (zEnd - zStart) / numSteps;
    const r = (yStart - yEnd) / numSteps;
    for (let i = 0; i < numSteps; i++) {
      const topY = yStart - (i + 1) * r;
      if (topY <= 0.01 && !includeLastStep) continue;
      const zBack = zStart + i * d;
      const zFront = zStart + (i + 1) * d;
      const slabH = Math.max(0.05, topY);
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(kinkW, slabH, d + 0.02),
        ledgeBodyMat
      );
      stepMesh.position.set(kinkCenterX, slabH * 0.5, (zBack + zFront) * 0.5);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      stairPlazaGroup.add(stepMesh);

      const nosing = new THREE.Mesh(
        new THREE.BoxGeometry(kinkW - 0.04, 0.022, 0.032),
        parkSteelMat
      );
      nosing.position.set(kinkCenterX, topY - 0.008, zFront - 0.01);
      stairPlazaGroup.add(nosing);
    }
  };

  // Primer set de bajada: 4 escalones (-3.7 .. -0.8, 1.48 -> 0.74)
  addKinkStepSet(KINK_Z1, KINK_Z2, DECK_H, KINK_MID_H, 4, true);

  // Descanso plano intermedio (-0.8 .. +0.8, y = 0.74)
  const midLen = KINK_Z3 - KINK_Z2;
  const midLanding = new THREE.Mesh(
    new THREE.BoxGeometry(kinkW, KINK_MID_H - 0.01, midLen + 0.04),
    parkConcreteMat
  );
  midLanding.position.set(kinkCenterX, (KINK_MID_H - 0.01) * 0.5, (KINK_Z2 + KINK_Z3) * 0.5);
  midLanding.castShadow = true;
  midLanding.receiveShadow = true;
  stairPlazaGroup.add(midLanding);

  const midTop = new THREE.Mesh(new THREE.PlaneGeometry(kinkW, midLen), floorMat);
  midTop.rotation.x = -Math.PI / 2;
  midTop.position.set(kinkCenterX, KINK_MID_H + 0.002, (KINK_Z2 + KINK_Z3) * 0.5);
  midTop.receiveShadow = true;
  stairPlazaGroup.add(midTop);

  const midFrontNose = new THREE.Mesh(new THREE.BoxGeometry(kinkW - 0.04, 0.024, 0.034), parkSteelMat);
  midFrontNose.position.set(kinkCenterX, KINK_MID_H - 0.008, KINK_Z3 - 0.01);
  stairPlazaGroup.add(midFrontNose);

  // Tiras neón sutiles marcando la entrada y salida del descanso intermedio
  [
    [KINK_Z1, DECK_H,     0x00e5ff],
    [KINK_Z2, KINK_MID_H, 0xffe600],
    [KINK_Z3, KINK_MID_H, 0x00e5ff],
    [KINK_Z4 - 0.725, 0.185, 0xe838ff]
  ].forEach(([lz, ly, col]) => {
    const sLed = new THREE.Mesh(
      new THREE.BoxGeometry(kinkW - 0.4, 0.014, 0.014),
      new THREE.MeshBasicMaterial({ color: col })
    );
    sLed.position.set(kinkCenterX, Math.max(0.03, ly - 0.032), lz + 0.004);
    stairPlazaGroup.add(sLed);
  });

  // Segundo set de bajada: 3 bloques escalón (4 contrahuellas desde 0.74 hasta 0.00)
  addKinkStepSet(KINK_Z3, KINK_Z4, KINK_MID_H, 0, 4, false);

  // Rampa trasera suave en el extremo superior de la plataforma (-Z = -21.2)
  const rearDeckShape = new THREE.Shape();
  rearDeckShape.moveTo(0, 0);
  rearDeckShape.lineTo(1.8, 0);
  rearDeckShape.lineTo(0.5, 0.72);
  rearDeckShape.lineTo(0, 0.72);
  rearDeckShape.closePath();
  const rearDeckGeo = new THREE.ExtrudeGeometry(rearDeckShape, { depth: plazaW - 0.6, bevelEnabled: false });
  rearDeckGeo.center();
  const rearDeckMesh = new THREE.Mesh(rearDeckGeo, parkConcreteMat);
  rearDeckMesh.rotation.y = -Math.PI / 2;
  rearDeckMesh.position.set(plazaCenterX, DECK_H + 0.36, -21.4);
  rearDeckMesh.receiveShadow = true;
  stairPlazaGroup.add(rearDeckMesh);
})();

// CAJÓN EN BAJADA / HUBBA (x = +5.8, paralelo a los 8 escalones)
const downLedgeGroup = new THREE.Group();
downLedgeGroup.position.set(OBSTACLE_META.down_ledge.centerX, 0, 0);
scene.add(downLedgeGroup);

(function buildDownLedgeHubba() {
  const bv = 0.018;
  const hubbaShape = new THREE.Shape();
  hubbaShape.moveTo(SLOPE_Z_START + bv, 0);
  hubbaShape.lineTo(SLOPE_Z_END - bv, 0);
  hubbaShape.lineTo(SLOPE_Z_END - bv, LEDGE_TOP_Y - bv);
  hubbaShape.lineTo(SLOPE_Z_START + bv, DECK_H + LEDGE_TOP_Y - bv);
  hubbaShape.closePath();

  const hubbaGeo = new THREE.ExtrudeGeometry(hubbaShape, {
    depth: LEDGE_WIDTH - bv * 2,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 2
  });
  hubbaGeo.translate(0, 0, -(LEDGE_WIDTH - bv * 2) * 0.5);
  hubbaGeo.rotateY(-Math.PI / 2);

  const hubbaMesh = new THREE.Mesh(hubbaGeo, ledgeBodyMat);
  hubbaMesh.castShadow = true;
  hubbaMesh.receiveShadow = true;
  downLedgeGroup.add(hubbaMesh);

  // Sub-grupo alineado exactamente con la pendiente superior del Hubba
  const slopeTopGroup = new THREE.Group();
  slopeTopGroup.position.set(0, DECK_H * 0.5 + LEDGE_TOP_Y - 0.008, 0);
  slopeTopGroup.rotation.x = SLOPE_ANGLE;
  downLedgeGroup.add(slopeTopGroup);

  // Doble coping de acero cepillado sobre ambos bordes inclinados
  const downCopingGeo = new THREE.CylinderGeometry(0.028, 0.028, SLOPE_HYPOT + 0.02, 20);
  downCopingGeo.rotateX(Math.PI / 2);
  [-LEDGE_WIDTH / 2, LEDGE_WIDTH / 2].forEach(cx => {
    const coping = new THREE.Mesh(downCopingGeo, copingMat);
    coping.position.set(cx, 0, 0);
    coping.castShadow = true;
    slopeTopGroup.add(coping);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.038, SLOPE_HYPOT + 0.01), angleTrimMat);
    trim.position.set(cx + (cx < 0 ? 0.015 : -0.015), -0.018, 0);
    slopeTopGroup.add(trim);
  });

  // Grafitis inclinados en ambas caras laterales del Hubba + tira LED en la línea de escalones
  const hubbaGrafGeo = new THREE.PlaneGeometry(SLOPE_HYPOT - 0.35, LEDGE_TOP_Y - 0.10);
  const hGrafL = new THREE.Mesh(hubbaGrafGeo, ledgeGrafMat);
  hGrafL.rotation.y = -Math.PI / 2;
  hGrafL.position.set(-LEDGE_WIDTH / 2 - 0.004, -LEDGE_TOP_Y * 0.50, 0);
  slopeTopGroup.add(hGrafL);

  const hGrafR = new THREE.Mesh(hubbaGrafGeo, ledgeGrafMat);
  hGrafR.rotation.y = Math.PI / 2;
  hGrafR.position.set(LEDGE_WIDTH / 2 + 0.004, -LEDGE_TOP_Y * 0.50, 0);
  slopeTopGroup.add(hGrafR);

  const hLedL = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.016, SLOPE_HYPOT - 0.12),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff })
  );
  hLedL.position.set(-LEDGE_WIDTH / 2 - 0.014, -LEDGE_TOP_Y + 0.06, 0);
  slopeTopGroup.add(hLedL);

  const hLedR = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.016, SLOPE_HYPOT - 0.12),
    new THREE.MeshBasicMaterial({ color: 0xe838ff })
  );
  hLedR.position.set(LEDGE_WIDTH / 2 + 0.014, -LEDGE_TOP_Y + 0.06, 0);
  slopeTopGroup.add(hLedR);

  // Stencil en la cara superior inclinada del Hubba
  const hTopTag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.60, 1.95),
    new THREE.MeshStandardMaterial({
      map: tagFloorGraf,
      transparent: true, opacity: 0.52, roughness: 0.6, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2
    })
  );
  hTopTag.rotation.x = -Math.PI / 2;
  hTopTag.rotation.z = Math.PI / 2;
  hTopTag.position.set(0, 0.012, -0.35);
  slopeTopGroup.add(hTopTag);
})();

// BARANDA EN BAJADA / DOWN-RAIL (x = +12.4, paralela a los 8 escalones)
const downRailGroup = new THREE.Group();
downRailGroup.position.set(OBSTACLE_META.down_rail.centerX, 0, 0);
scene.add(downRailGroup);

(function buildDownStreetRail() {
  const barRadius = 0.030;
  const barCenterY = DECK_H * 0.5 + LEDGE_TOP_Y - barRadius + 0.008;

  const railTiltGroup = new THREE.Group();
  railTiltGroup.position.set(0, barCenterY, 0);
  railTiltGroup.rotation.x = SLOPE_ANGLE;
  downRailGroup.add(railTiltGroup);

  const barMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(barRadius, barRadius, SLOPE_HYPOT + 0.12, 24),
    copingMat
  );
  barMesh.rotation.x = Math.PI / 2;
  barMesh.castShadow = true;
  barMesh.receiveShadow = true;
  railTiltGroup.add(barMesh);

  [-1, 1].forEach(s => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(barRadius, 14, 10), darkSteelMat);
    cap.position.set(0, 0, s * (SLOPE_HYPOT * 0.5 + 0.06));
    railTiltGroup.add(cap);
  });

  // 4 Soportes verticales anclados sobre los escalones con placas, pernos y LEDs
  const legZPositions = [-SLOPE_LEN * 0.42, -SLOPE_LEN * 0.14, SLOPE_LEN * 0.14, SLOPE_LEN * 0.42];
  legZPositions.forEach((lz, idx) => {
    const baseY = getDownGroundY(lz);
    const topY = baseY + LEDGE_TOP_Y - barRadius;
    const legH = Math.max(0.20, topY - baseY + 0.12);

    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.052, legH, 0.052), darkSteelMat);
    leg.position.set(0, topY - legH * 0.5, lz);
    leg.castShadow = true;
    downRailGroup.add(leg);

    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.085, 0.11), angleTrimMat);
    gusset.position.set(0, topY - 0.055, lz);
    downRailGroup.add(gusset);

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.024, 0.16), darkSteelMat);
    basePlate.position.set(0, baseY + 0.012, lz);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    downRailGroup.add(basePlate);

    const ledCol = idx % 2 === 0 ? 0x00e5ff : 0xe838ff;
    const ledTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.012, 0.016),
      new THREE.MeshBasicMaterial({ color: ledCol })
    );
    ledTrim.position.set(0, baseY + 0.018, lz + 0.082);
    downRailGroup.add(ledTrim);
  });
})();
