// Obstáculos planos
import * as THREE from 'three';
import { LEDGE_LEN, LEDGE_TOP_Y, LEDGE_WIDTH, OBSTACLE_META } from './medidas.js';
import { scene } from './escena.js';
import { createGraffitiTexture, createLedgePBRTextures } from './texturas.js';
import { tagFloorGraf } from './suelo.js';
import { CON_GRAFITIS, matGrafiti } from './grafitis.js';
import { darkSteelMat, parkSteelMat } from './entorno.js';

// Materiales compartidos para obstáculos (concreto PBR, grafitis, acero, trim)
const ledgePBR = createLedgePBRTextures();
export const ledgeBodyMat = new THREE.MeshStandardMaterial({
  map: ledgePBR.map,
  bumpMap: ledgePBR.bumpMap,
  bumpScale: 0.015,
  roughnessMap: ledgePBR.roughnessMap,
  roughness: 0.78,
  metalness: 0.14,
  envMapIntensity: 1.05
});
const ledgeGrafTex = CON_GRAFITIS ? null : createGraffitiTexture(1024, 256, 'ledge-side');
export const ledgeGrafMat = CON_GRAFITIS ? matGrafiti('cajon') : new THREE.MeshStandardMaterial({
  map: ledgeGrafTex,
  transparent: true,
  opacity: 0.92,
  roughness: 0.65,
  metalness: 0.08,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2
});
export const angleTrimMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.80, roughness: 0.34 });
export const copingMat = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  metalness: 0.95,
  roughness: 0.15,
  envMapIntensity: 1.65
});

// 4.5A ZONA PLANA: CAJÓN PLANO (x = -10.0) Y BARANDA PLANA (x = -3.2)
const ledgeGroup = new THREE.Group();
ledgeGroup.position.set(OBSTACLE_META.ledge.centerX, 0, 0);
scene.add(ledgeGroup);

(function buildFlatLedge() {
  const ledgeShape = new THREE.Shape();
  const lw = LEDGE_WIDTH - 0.036;
  const lh = LEDGE_TOP_Y - 0.018;
  ledgeShape.moveTo(-lw / 2, 0);
  ledgeShape.lineTo(lw / 2, 0);
  ledgeShape.lineTo(lw / 2, lh);
  ledgeShape.lineTo(-lw / 2, lh);
  ledgeShape.closePath();

  const ledgeGeo = new THREE.ExtrudeGeometry(ledgeShape, {
    depth: LEDGE_LEN - 0.036,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2
  });
  ledgeGeo.translate(0, 0, -(LEDGE_LEN - 0.036) / 2);
  const ledgeMesh = new THREE.Mesh(ledgeGeo, ledgeBodyMat);
  ledgeMesh.castShadow = true;
  ledgeMesh.receiveShadow = true;
  ledgeGroup.add(ledgeMesh);

  const sideGrafGeo = new THREE.PlaneGeometry(LEDGE_LEN - 0.35, LEDGE_TOP_Y - 0.08);
  const grafLeftFace = new THREE.Mesh(sideGrafGeo, ledgeGrafMat);
  grafLeftFace.rotation.y = -Math.PI / 2;
  grafLeftFace.position.set(-LEDGE_WIDTH / 2 - 0.003, LEDGE_TOP_Y * 0.48, 0);
  ledgeGroup.add(grafLeftFace);

  const grafRightFace = new THREE.Mesh(sideGrafGeo, ledgeGrafMat);
  grafRightFace.rotation.y = Math.PI / 2;
  grafRightFace.position.set(LEDGE_WIDTH / 2 + 0.003, LEDGE_TOP_Y * 0.48, 0);
  ledgeGroup.add(grafRightFace);

  const topTagDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 1.85),
    new THREE.MeshStandardMaterial({
      map: tagFloorGraf,
      transparent: true, opacity: 0.55, roughness: 0.6, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2
    })
  );
  topTagDecal.rotation.x = -Math.PI / 2;
  topTagDecal.rotation.z = Math.PI / 2;
  topTagDecal.position.set(0, LEDGE_TOP_Y + 0.003, -0.4);
  ledgeGroup.add(topTagDecal);

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(LEDGE_WIDTH + 0.03, 0.045, LEDGE_LEN + 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0a0d14, roughness: 0.92, metalness: 0.1 })
  );
  plinth.position.y = 0.022;
  plinth.receiveShadow = true;
  ledgeGroup.add(plinth);

  const underLedL = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.016, LEDGE_LEN - 0.12),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff })
  );
  underLedL.position.set(-LEDGE_WIDTH / 2 - 0.014, 0.024, 0);
  ledgeGroup.add(underLedL);

  const underLedR = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.016, LEDGE_LEN - 0.12),
    new THREE.MeshBasicMaterial({ color: 0xe838ff })
  );
  underLedR.position.set(LEDGE_WIDTH / 2 + 0.014, 0.024, 0);
  ledgeGroup.add(underLedR);

  const underGlowFloorGeo = new THREE.PlaneGeometry(0.45, LEDGE_LEN);
  const underGlowL = new THREE.Mesh(underGlowFloorGeo, new THREE.MeshBasicMaterial({
    color: 0x00e5ff, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  underGlowL.rotation.x = -Math.PI / 2;
  underGlowL.position.set(-LEDGE_WIDTH / 2 - 0.22, 0.006, 0);
  ledgeGroup.add(underGlowL);

  const underGlowR = new THREE.Mesh(underGlowFloorGeo, new THREE.MeshBasicMaterial({
    color: 0xe838ff, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  underGlowR.rotation.x = -Math.PI / 2;
  underGlowR.position.set(LEDGE_WIDTH / 2 + 0.22, 0.006, 0);
  ledgeGroup.add(underGlowR);

  [-LEDGE_WIDTH / 2, LEDGE_WIDTH / 2].forEach(cx => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.038, LEDGE_LEN + 0.01), angleTrimMat);
    trim.position.set(cx + (cx < 0 ? 0.015 : -0.015), LEDGE_TOP_Y - 0.026, 0);
    ledgeGroup.add(trim);
  });

  const copingGeo = new THREE.CylinderGeometry(0.028, 0.028, LEDGE_LEN + 0.02, 20);
  copingGeo.rotateX(Math.PI / 2);
  [-LEDGE_WIDTH / 2, LEDGE_WIDTH / 2].forEach(cx => {
    const coping = new THREE.Mesh(copingGeo, copingMat);
    coping.position.set(cx, LEDGE_TOP_Y - 0.008, 0);
    coping.castShadow = true;
    ledgeGroup.add(coping);
  });
})();

const railGroup = new THREE.Group();
railGroup.position.set(OBSTACLE_META.rail.centerX, 0, 0);
scene.add(railGroup);

(function buildMainStreetRail() {
  const barRadius = 0.030;
  const barY = LEDGE_TOP_Y - barRadius + 0.008;
  const barMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(barRadius, barRadius, LEDGE_LEN + 0.06, 24),
    copingMat
  );
  barMesh.rotation.x = Math.PI / 2;
  barMesh.position.set(0, barY, 0);
  barMesh.castShadow = true;
  barMesh.receiveShadow = true;
  railGroup.add(barMesh);

  [-1, 1].forEach(s => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(barRadius, 14, 10), darkSteelMat);
    cap.position.set(0, barY, s * (LEDGE_LEN / 2 + 0.03));
    railGroup.add(cap);
  });

  const legPositions = [-LEDGE_LEN * 0.42, -LEDGE_LEN * 0.14, LEDGE_LEN * 0.14, LEDGE_LEN * 0.42];
  legPositions.forEach((lz, idx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.052, barY - 0.02, 0.052), darkSteelMat);
    leg.position.set(0, (barY - 0.02) / 2, lz);
    leg.castShadow = true;
    railGroup.add(leg);

    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.085, 0.11), angleTrimMat);
    gusset.position.set(0, barY - 0.062, lz);
    railGroup.add(gusset);

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 0.18), darkSteelMat);
    basePlate.position.set(0, 0.012, lz);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    railGroup.add(basePlate);

    [-0.13, 0.13].forEach(bx => {
      [-0.055, 0.055].forEach(bz => {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 8), parkSteelMat);
        bolt.position.set(bx, 0.027, lz + bz);
        railGroup.add(bolt);
      });
    });

    const ledCol = idx % 2 === 0 ? 0x00e5ff : 0xe838ff;
    const ledTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.012, 0.016),
      new THREE.MeshBasicMaterial({ color: ledCol })
    );
    ledTrim.position.set(0, 0.018, lz + 0.092);
    railGroup.add(ledTrim);
  });

  const railGlowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, LEDGE_LEN),
    new THREE.MeshBasicMaterial({
      color: 0x00e5ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  railGlowFloor.rotation.x = -Math.PI / 2;
  railGlowFloor.position.set(0, 0.006, 0);
  railGroup.add(railGlowFloor);
})();
