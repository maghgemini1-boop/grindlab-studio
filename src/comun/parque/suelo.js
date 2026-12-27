// Piso y pinturas del suelo
import * as THREE from 'three';
import { DECK_H, KINK_MID_H, PARK_CENTER_X } from './medidas.js';
import { scene } from './escena.js';
import { CON_GRAFITIS, matGrafiti, texturaGrafiti } from './grafitis.js';
import { createFloorPBRTextures, createGraffitiTexture } from './texturas.js';

// Suelo PBR húmedo del skatepark ampliado (54m ancho x 60m largo)
const floorPBR = createFloorPBRTextures();
export const floorMat = new THREE.MeshStandardMaterial({
  map: floorPBR.map,
  bumpMap: floorPBR.bumpMap,
  bumpScale: 0.012,
  roughnessMap: floorPBR.roughnessMap,
  roughness: 0.72,
  metalness: 0.16,
  envMapIntensity: 1.35
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(54, 60), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.set(PARK_CENTER_X, 0, -1.5);
floor.receiveShadow = true;
scene.add(floor);

// Base exterior oscura alrededor del recinto rectangular ampliado
const outerGround = new THREE.Mesh(
  new THREE.PlaneGeometry(190, 180),
  new THREE.MeshBasicMaterial({ color: 0x05070d })
);
outerGround.rotation.x = -Math.PI / 2;
outerGround.position.set(PARK_CENTER_X, -0.02, 0);
scene.add(outerGround);

// Grafitis pintados sobre el suelo húmedo (zona plana + aterrizaje de escaleras)
const mainFloorGraf = CON_GRAFITIS ? 'pisoGrande' : createGraffitiTexture(512, 512, 'floor-main');
export const tagFloorGraf = CON_GRAFITIS ? texturaGrafiti('pisoFirma') : createGraffitiTexture(512, 256, 'floor-tag');
const firmaPiso = CON_GRAFITIS ? 'pisoFirma' : tagFloorGraf, flechaPiso = CON_GRAFITIS ? 'pisoFlecha' : tagFloorGraf;
function addFloorDecal(tex, w, h, x, y, z, rotZ, opacity = 0.84) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    typeof tex === 'string' ? matGrafiti(tex, { opacity: Math.min(1, opacity + 0.1), brillo: 0.62 }) : new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      opacity,
      roughness: 0.58,
      metalness: 0.10,
      envMapIntensity: 1.1,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = rotZ;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  scene.add(mesh);
}
addFloorDecal(mainFloorGraf, 3.2, 3.2, -12.6, 0.008, -9.8, 0.18, 0.80);
addFloorDecal(mainFloorGraf, 3.0, 3.0, -6.4, 0.008, -2.0, -0.22, 0.82);
addFloorDecal(firmaPiso, 2.6, 1.30, -6.2, 0.008, 6.2, -0.15, 0.78);
addFloorDecal(mainFloorGraf, 3.2, 3.2, 9.0, 0.008, 8.6, 0.12, 0.78);
addFloorDecal(flechaPiso, 2.8, 1.40, 8.8, DECK_H + 0.009, -10.5, -0.10, 0.78);
addFloorDecal(firmaPiso, 2.4, 1.20, 15.2, 0.008, 5.4, -1.42, 0.72);
addFloorDecal(mainFloorGraf, 3.0, 3.0, 22.8, DECK_H + 0.009, -10.5, 0.14, 0.76);
addFloorDecal(flechaPiso, 2.6, 1.20, 22.8, KINK_MID_H + 0.009, 0.0, 0.0, 0.74);
addFloorDecal(mainFloorGraf, 3.2, 3.2, 22.8, 0.008, 8.2, -0.18, 0.78);
