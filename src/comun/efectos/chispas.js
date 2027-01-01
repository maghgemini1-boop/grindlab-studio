// Chispas del grind
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { getActiveGroundY, getObstacleCopingY } from '../parque/medidas.js';
import { scene } from '../parque/escena.js';
import { createGlowTexture } from '../parque/texturas.js';

const SPARK_COUNT = 72;
const sparkPositions = new Float32Array(SPARK_COUNT * 3);
const sparkColors = new Float32Array(SPARK_COUNT * 3);
const sparkVel = [];
const sparkLife = [];
for (let i = 0; i < SPARK_COUNT; i++) {
  sparkVel.push(new THREE.Vector3());
  sparkLife.push(0);
}
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
const sparkTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(255,220,140,0.45)');
const sparkMat = new THREE.PointsMaterial({
  map: sparkTex,
  size: 0.085,
  vertexColors: true,
  transparent: true,
  opacity: 0.95,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
sparkPoints.frustumCulled = false;
scene.add(sparkPoints);

const _sparkColA = new THREE.Color(0xffffff);
const _sparkColB = new THREE.Color(0xf59e0b);
const _sparkColSurf = new THREE.Color(0xff2e4c);
export const chispas = {
  color: 0xff2e4c
};

export function updateSparks(dt, active, originPos, surfaceHex, rumbo = 0) { // rumbo: hacia dónde va, si el borde dobla
  const S = Math.sin(rumbo), C = Math.cos(rumbo);
  sparkPoints.visible = active;
  if (!active) return;
  _sparkColSurf.setHex(surfaceHex || 0xf59e0b);

  for (let i = 0; i < SPARK_COUNT; i++) {
    sparkLife[i] -= dt * 2.1;
    if (sparkLife[i] <= 0) {
      sparkLife[i] = 0.22 + Math.random() * 0.58;
      const largo = (Math.random() - 0.5) * 0.42, ancho = (Math.random() - 0.5) * 0.07, spZ = originPos.z + largo * C - ancho * S;
      sparkPositions[i * 3]     = originPos.x + largo * S + ancho * C;
      sparkPositions[i * 3 + 1] = getObstacleCopingY(state.obstacle, spZ) + 0.015;
      sparkPositions[i * 3 + 2] = spZ;
      sparkVel[i].set(
        (Math.random() - 0.5) * 1.35,
        0.45 + Math.random() * 1.15,
        -1.6 - Math.random() * 1.8
      );
      if (rumbo) { const { x, z } = sparkVel[i]; sparkVel[i].x = x * C + z * S; sparkVel[i].z = z * C - x * S; }
      const r = Math.random();
      const col = r < 0.35 ? _sparkColA : (r < 0.72 ? _sparkColB : _sparkColSurf);
      sparkColors[i * 3] = col.r;
      sparkColors[i * 3 + 1] = col.g;
      sparkColors[i * 3 + 2] = col.b;
    } else {
      sparkVel[i].y -= 4.4 * dt;
      sparkPositions[i * 3] += sparkVel[i].x * dt;
      sparkPositions[i * 3 + 1] += sparkVel[i].y * dt;
      sparkPositions[i * 3 + 2] += sparkVel[i].z * dt;
      const bounceY = getActiveGroundY(sparkPositions[i * 3 + 2]) + 0.025;
      if (sparkPositions[i * 3 + 1] < bounceY) {
        sparkPositions[i * 3 + 1] = bounceY;
        sparkVel[i].y = Math.abs(sparkVel[i].y) * 0.38;
        sparkVel[i].x *= 0.78;
        sparkVel[i].z *= 0.78;
      }
    }
  }
  sparkGeo.attributes.position.needsUpdate = true;
  sparkGeo.attributes.color.needsUpdate = true;
}
