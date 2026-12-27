// Cajón y baranda con quiebre
import * as THREE from 'three';
import {
  DECK_H, getKinkGroundY, KINK_MID_H, KINK_SEGMENTS, KINK_Z0, KINK_Z1, KINK_Z2, KINK_Z3, KINK_Z4,
  LEDGE_TOP_Y, LEDGE_WIDTH, OBSTACLE_META
} from './medidas.js';
import { scene } from './escena.js';
import { tagFloorGraf } from './suelo.js';
import { CON_GRAFITIS, pedazoDeCajon } from './grafitis.js';
import { darkSteelMat } from './entorno.js';
import { angleTrimMat, copingMat, ledgeBodyMat, ledgeGrafMat } from './cajon-y-baranda.js';

// 4.5C ZONA KINK: CAJÓN KINK (x = +19.4) Y BARANDA KINK (x = +26.2)
// Perfil: plano arriba -> diagonal -> descanso corto plano -> diagonal
function addKinkCopingAndTrim(parent, copingXOffset) {
  const jointPts = [
    [KINK_Z0, DECK_H + LEDGE_TOP_Y - 0.008],
    [KINK_Z1, DECK_H + LEDGE_TOP_Y - 0.008],
    [KINK_Z2, KINK_MID_H + LEDGE_TOP_Y - 0.008],
    [KINK_Z3, KINK_MID_H + LEDGE_TOP_Y - 0.008],
    [KINK_Z4, LEDGE_TOP_Y - 0.008]
  ];
  const trimInward = copingXOffset < 0 ? 0.015 : -0.015;
  const ledColor = copingXOffset < 0 ? 0x00e5ff : 0xe838ff;
  const ledOutward = copingXOffset < 0 ? -0.014 : 0.014;
  const ledMat = new THREE.MeshBasicMaterial({ color: ledColor });

  KINK_SEGMENTS.forEach(seg => {
    const dz = seg.z1 - seg.z0;
    const dy = seg.y1 - seg.y0;
    const segLen = Math.hypot(dz, dy);
    const tilt = Math.atan2(-dy, dz);
    const midZ = (seg.z0 + seg.z1) * 0.5;
    const midY = (seg.y0 + seg.y1) * 0.5 + LEDGE_TOP_Y - 0.008;

    const segGroup = new THREE.Group();
    segGroup.position.set(copingXOffset, midY, midZ);
    segGroup.rotation.x = tilt;
    parent.add(segGroup);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, segLen + 0.01, 20), copingMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.castShadow = true;
    segGroup.add(pipe);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.038, segLen + 0.01), angleTrimMat);
    trim.position.set(trimInward, -0.018, 0);
    segGroup.add(trim);

    const sideLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, segLen - 0.06), ledMat);
    sideLed.position.set(ledOutward, -LEDGE_TOP_Y + 0.07, 0);
    segGroup.add(sideLed);
  });

  // Uniones esféricas en cada kink y extremos para continuidad metálica limpia
  const capGeo = new THREE.SphereGeometry(0.0285, 14, 10);
  jointPts.forEach(([jz, jy]) => {
    const joint = new THREE.Mesh(capGeo, copingMat);
    joint.position.set(copingXOffset, jy, jz);
    parent.add(joint);
  });
}

const kinkLedgeGroup = new THREE.Group();
kinkLedgeGroup.position.set(OBSTACLE_META.kink_ledge.centerX, 0, 0);
scene.add(kinkLedgeGroup);

(function buildKinkLedge() {
  const bv = 0.018;
  const kShape = new THREE.Shape();
  // Contorno CCW completo hasta y = 0 para evitar artefactos en esquinas cóncavas
  kShape.moveTo(KINK_Z0 + bv, 0);
  kShape.lineTo(KINK_Z4 - bv, 0);
  kShape.lineTo(KINK_Z4 - bv, LEDGE_TOP_Y - bv);
  kShape.lineTo(KINK_Z3,      KINK_MID_H + LEDGE_TOP_Y - bv);
  kShape.lineTo(KINK_Z2,      KINK_MID_H + LEDGE_TOP_Y - bv);
  kShape.lineTo(KINK_Z1,      DECK_H + LEDGE_TOP_Y - bv);
  kShape.lineTo(KINK_Z0 + bv, DECK_H + LEDGE_TOP_Y - bv);
  kShape.closePath();

  const kGeo = new THREE.ExtrudeGeometry(kShape, {
    depth: LEDGE_WIDTH - bv * 2,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 2
  });
  kGeo.translate(0, 0, -(LEDGE_WIDTH - bv * 2) * 0.5);
  kGeo.rotateY(-Math.PI / 2);

  const kMesh = new THREE.Mesh(kGeo, ledgeBodyMat);
  kMesh.castShadow = true;
  kMesh.receiveShadow = true;
  kinkLedgeGroup.add(kMesh);

  // Doble coping, cantonera metálica y tiras LED en ambos bordes del cajón con kink
  addKinkCopingAndTrim(kinkLedgeGroup, -LEDGE_WIDTH / 2);
  addKinkCopingAndTrim(kinkLedgeGroup,  LEDGE_WIDTH / 2);

  // Grafitis laterales y stencils superiores en cada tramo (plano arriba, bajada 1, descanso, bajada 2)
  const kTopTagMat = new THREE.MeshStandardMaterial({
    map: tagFloorGraf, transparent: true, opacity: 0.52, roughness: 0.6,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  });
  KINK_SEGMENTS.forEach((seg, sIdx) => {
    const dz = seg.z1 - seg.z0;
    const dy = seg.y1 - seg.y0;
    const segLen = Math.hypot(dz, dy);
    const tilt = Math.atan2(-dy, dz);
    const segGroup = new THREE.Group();
    segGroup.position.set(0, (seg.y0 + seg.y1) * 0.5 + LEDGE_TOP_Y - 0.008, (seg.z0 + seg.z1) * 0.5);
    segGroup.rotation.x = tilt;
    kinkLedgeGroup.add(segGroup);

    if (segLen >= 1.55) {
      const grafGeo = new THREE.PlaneGeometry(Math.max(1.1, segLen - 0.24), LEDGE_TOP_Y - 0.12);
      if (CON_GRAFITIS) pedazoDeCajon(grafGeo, sIdx);
      const gL = new THREE.Mesh(grafGeo, ledgeGrafMat);
      gL.rotation.y = -Math.PI / 2;
      gL.position.set(-LEDGE_WIDTH / 2 - 0.004, -LEDGE_TOP_Y * 0.50, 0);
      segGroup.add(gL);

      const gR = new THREE.Mesh(grafGeo, ledgeGrafMat);
      gR.rotation.y = Math.PI / 2;
      gR.position.set(LEDGE_WIDTH / 2 + 0.004, -LEDGE_TOP_Y * 0.50, 0);
      segGroup.add(gR);
    }

    if (sIdx === 0 || sIdx === 2) {
      const tTag = new THREE.Mesh(new THREE.PlaneGeometry(0.56, segLen - 0.30), kTopTagMat);
      tTag.rotation.x = -Math.PI / 2;
      tTag.rotation.z = Math.PI / 2;
      tTag.position.set(0, 0.012, 0);
      segGroup.add(tTag);
    }
  });
})();

const kinkRailGroup = new THREE.Group();
kinkRailGroup.position.set(OBSTACLE_META.kink_rail.centerX, 0, 0);
scene.add(kinkRailGroup);

(function buildKinkStreetRail() {
  const barRadius = 0.030;
  const topOff = LEDGE_TOP_Y - barRadius + 0.008;

  // 4 tramos tubulares continuos (plano -> bajada 1 -> descanso plano -> bajada 2)
  KINK_SEGMENTS.forEach(seg => {
    const dz = seg.z1 - seg.z0;
    const dy = seg.y1 - seg.y0;
    const segLen = Math.hypot(dz, dy);
    const tilt = Math.atan2(-dy, dz);
    const segGroup = new THREE.Group();
    segGroup.position.set(0, (seg.y0 + seg.y1) * 0.5 + topOff, (seg.z0 + seg.z1) * 0.5);
    segGroup.rotation.x = tilt;
    kinkRailGroup.add(segGroup);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(barRadius, barRadius, segLen + 0.01, 24), copingMat);
    bar.rotation.x = Math.PI / 2;
    bar.castShadow = true;
    bar.receiveShadow = true;
    segGroup.add(bar);
  });

  // Codos esféricos en los 3 kinks y tapas en ambos extremos
  const jointGeo = new THREE.SphereGeometry(barRadius + 0.001, 14, 10);
  [
    [KINK_Z0, DECK_H,     darkSteelMat],
    [KINK_Z1, DECK_H,     copingMat],
    [KINK_Z2, KINK_MID_H, copingMat],
    [KINK_Z3, KINK_MID_H, copingMat],
    [KINK_Z4, 0,          darkSteelMat]
  ].forEach(([jz, jy, mat]) => {
    const sp = new THREE.Mesh(jointGeo, mat);
    sp.position.set(0, jy + topOff, jz);
    sp.castShadow = true;
    kinkRailGroup.add(sp);
  });

  // 7 soportes verticales asentados al ras sobre superficies planas (plataforma, huellas, descanso y piso)
  const postSpecs = [
    { z: KINK_Z0 + 0.25, baseY: DECK_H     }, // plano superior
    { z: KINK_Z1 - 0.15, baseY: DECK_H     }, // justo antes del kink 1
    { z: -1.8875,        baseY: 0.925      }, // centro huella 3 bajada 1
    { z: KINK_Z2 + 0.15, baseY: KINK_MID_H }, // descanso intermedio (entrada)
    { z: KINK_Z3 - 0.15, baseY: KINK_MID_H }, // descanso intermedio (salida)
    { z: 2.6125,         baseY: 0.185      }, // centro huella 3 bajada 2
    { z: KINK_Z4 - 0.18, baseY: 0          }  // piso inferior
  ];
  postSpecs.forEach(({ z: lz, baseY }, idx) => {
    const topY = getKinkGroundY(lz) + LEDGE_TOP_Y - barRadius;
    const legH = Math.max(0.20, topY - baseY + 0.04);

    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.052, legH, 0.052), darkSteelMat);
    leg.position.set(0, baseY + legH * 0.5, lz);
    leg.castShadow = true;
    kinkRailGroup.add(leg);

    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.085, 0.11), angleTrimMat);
    gusset.position.set(0, topY - 0.055, lz);
    kinkRailGroup.add(gusset);

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.024, 0.16), darkSteelMat);
    basePlate.position.set(0, baseY + 0.012, lz);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    kinkRailGroup.add(basePlate);

    const ledCol = idx % 2 === 0 ? 0x00e5ff : 0xe838ff;
    const ledTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.012, 0.016),
      new THREE.MeshBasicMaterial({ color: ledCol })
    );
    ledTrim.position.set(0, baseY + 0.018, lz + 0.082);
    kinkRailGroup.add(ledTrim);
  });
})();
