// Lluvia y vapor
import * as THREE from 'three';
import {
  DECK_EDGE_X, getDownGroundY, getKinkGroundY, KINK_ZONE_MIN_X, PARK_MAX_X, PARK_MIN_X
} from '../parque/medidas.js';
import { scene } from '../parque/escena.js';
import { createGlowTexture } from '../parque/texturas.js';
import { flickerNeonMats } from '../parque/entorno.js';
import { animarCiudad, ciudad } from '../parque/ciudad.js';
import { floorMat } from '../parque/suelo.js';

// Lluvia nocturna ligera distribuida por todo el skatepark ampliado
const RAIN_COUNT = 380;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
const rainSpeeds = new Float32Array(RAIN_COUNT);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = PARK_MIN_X + Math.random() * (PARK_MAX_X - PARK_MIN_X);
  const ry = Math.random() * 10.5;
  const rz = -22 + Math.random() * 42;
  const len = 0.22 + Math.random() * 0.26;
  rainPositions[i * 6]     = rx;
  rainPositions[i * 6 + 1] = ry;
  rainPositions[i * 6 + 2] = rz;
  rainPositions[i * 6 + 3] = rx - 0.03;
  rainPositions[i * 6 + 4] = ry - len;
  rainPositions[i * 6 + 5] = rz;
  rainSpeeds[i] = 7.5 + Math.random() * 4.5;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
export const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({
  color: 0x93c5fd, transparent: true, opacity: 0.19, depthWrite: false
}));
scene.add(rainLines);

// Con lluvia el piso refleja; sin lluvia queda seco y opaco
const PISO_MOJADO = { roughness: 0.72, envMapIntensity: 1.35 }, PISO_SECO = { roughness: 1.15, envMapIntensity: 0.45 };
export function ponerLluvia(llueve) {
  rainLines.visible = llueve;
  Object.assign(floorMat, llueve ? PISO_MOJADO : PISO_SECO);
  ciudad.mojar(llueve ? 1 : 0);
}

// Vapor urbano / neblina baja a lo largo de ambos costados del skatepark
const steamTex = createGlowTexture('rgba(190,210,245,0.22)', 'rgba(120,160,220,0.06)');
const steamPuffs = [];
export const vapor = new THREE.Group(); // es de la calle: en la azotea no se ve
scene.add(vapor);
for (let i = 0; i < 18; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: steamTex,
    color: i % 2 === 0 ? 0xbae6fd : 0xf0abfc,
    transparent: true,
    opacity: 0.20,
    depthWrite: false
  }));
  const baseX = i % 2 === 0 ? (PARK_MIN_X + 1.8 + Math.random() * 2.5) : (PARK_MAX_X - 1.8 - Math.random() * 2.5);
  const baseZ = -19.5 + Math.random() * 36.0;
  const baseGround = baseX >= KINK_ZONE_MIN_X ? getKinkGroundY(baseZ) : (baseX >= DECK_EDGE_X ? getDownGroundY(baseZ) : 0);
  sp.position.set(baseX, baseGround + 0.65 + Math.random() * 1.4, baseZ);
  const sc = 2.6 + Math.random() * 2.2;
  sp.scale.set(sc, sc * 0.72, 1);
  sp.userData = { baseX, baseY: sp.position.y, phase: Math.random() * Math.PI * 2 };
  vapor.add(sp);
  steamPuffs.push(sp);
}

// Actualiza lluvia, vapor y parpadeo realista de neón (llamado desde animate())
export function updateDust(dt, nowSec) {
  if (vapor.visible) animarCiudad(nowSec);
  for (let i = 0; rainLines.visible && i < RAIN_COUNT; i++) {
    const dy = rainSpeeds[i] * dt;
    rainPositions[i * 6 + 1] -= dy;
    rainPositions[i * 6 + 4] -= dy;
    if (rainPositions[i * 6 + 1] < 0) {
      const len = rainPositions[i * 6 + 1] - rainPositions[i * 6 + 4];
      const topY = 8.5 + Math.random() * 2.0;
      rainPositions[i * 6 + 1] = topY;
      rainPositions[i * 6 + 4] = topY - len;
    }
  }
  rainGeo.attributes.position.needsUpdate = rainLines.visible;

  // Flotación suave del vapor
  steamPuffs.forEach(sp => {
    const ph = sp.userData.phase;
    sp.position.y = sp.userData.baseY + Math.sin(nowSec * 0.55 + ph) * 0.28;
    sp.position.x = sp.userData.baseX + Math.cos(nowSec * 0.35 + ph) * 0.22;
  });

  // Parpadeo sutil cyberpunk en uno de los carteles de neón de fondo
  const flick = (Math.sin(nowSec * 19.0) * Math.sin(nowSec * 4.3) > 0.88) ? 0.42 : 1.0;
  flickerNeonMats.forEach(s => {
    s.glowSprite.material.opacity = 0.45 * flick;
    s.faceMat.opacity = 0.85 + 0.15 * flick;
  });
}
