// Arma el avatar completo con las opciones elegidas
import * as THREE from 'three';
import { DEFAULT_SKATE_COLORS, normalizeHexColor } from './opciones.js';
import { state } from '../estado/estado.js';
import { mergeDirectMeshes } from '../util/mallas.js';
import { contornear, contornearGrupo } from './cel.js';
import { torsoParts } from './torso.js';
import {
  darkAccentMat, fingerMat, hatMat, helmetMat, innerAccentMat, neonAccentMat, OUTFIT_THEMES,
  legible, paleSkinMat, palmMat, pantsMat, parkaCuffMat, parkaMat, parkaPlainMat, parkaSleeveMat, parkaTrimMat,
  seatMat, skateBootMat, skateBuckleMat, skateCuffMat, skateFrameMat, skateLacesMat, skateWheelMat, sockMat,
  teeMat, teeStrapMat, visorGlassMat
} from './materiales.js';
import { dress, paintInnerPrint, paintPlaid } from './telas.js';
import {
  eyesGroup, hairGroup, headBaseGroup, hipAnchorL, hipAnchorR, hoodGroup, maskGroup, seatGroup, shAnchorL,
  shAnchorR
} from './esqueleto.js';
import { cuerpoActivo, getActiveSleeveConfig, getAvatarBodySpec } from './cuerpos.js';
import { DENIM_PANTS, rebuildTorsoAndSeat } from './ropa.js';
import { optionColor, paintSkin } from './rostro-pintura.js';
import { implantNeonMat } from './implantes.js';
import { rebuildHeadBase } from './cabeza.js';
import { rebuildEyes } from './lentes.js';
import { rebuildMask } from './cubrebocas.js';
import { vestirPelo } from './pelo-tela.js';
import { rebuildHairAndHood } from './gorros.js';
import { armL, armR, calzarManga, LEG_CUFFS, LEG_REACH, legL, legR, PANTS_FABRIC } from './extremidades.js';

const OUTER_FABRIC = { parka: 'nylon', hoodie: 'fleece', bomber: 'nylon', vest: 'wind', trench: 'cotton', denim: 'denimTop', windbreaker: 'wind' };
const DENIM_BLUE = 0x2d4263;
export function applyAvatarThemeMaterials() {
  const av = state.avatar;
  const th = OUTFIT_THEMES[av.outfitTheme] || OUTFIT_THEMES.noir;
  const denim = new THREE.Color(DENIM_BLUE).lerp(new THREE.Color(th.pants), 0.28);
  const outer = av.outerTop === 'denim' ? denim : new THREE.Color(th.outer);
  dress(parkaMat, OUTER_FABRIC[av.outerTop] || 'cotton', outer);
  dress(parkaSleeveMat, cuerpoActivo.mangas.fabric || 'sleeve', outer);
  parkaPlainMat.color.copy(outer);
  parkaTrimMat.color.setHex(th.trim);
  dress(parkaCuffMat, 'rib', th.trim);
  dress(teeMat, av.innerTop === 'turtleneck' ? 'ribWide' : 'cotton', th.inner);
  dress(teeStrapMat, 'cotton', th.inner);
  dress(innerAccentMat, 'cotton', th.trim);
  const pants = DENIM_PANTS.includes(av.pants) ? denim : new THREE.Color(th.pants);
  dress(pantsMat, PANTS_FABRIC[av.pants], pants);
  dress(seatMat, DENIM_PANTS.includes(av.pants) ? 'seatDenim' : 'seat', pants);
  dress(hatMat, av.headwear === 'beanie' ? 'ribWide' : 'cotton', th.trim);
  helmetMat.color.setHex(th.outer);
  if (['graphic', 'stripes', 'jersey'].includes(av.innerTop)) paintInnerPrint(av.innerTop, th);
  if (av.outerTop === 'flannel') paintPlaid(th);
  neonAccentMat.color.setHex(th.accent);
  neonAccentMat.emissive.setHex(th.accent);
  visorGlassMat.emissive.setHex(th.accent);
  vestirPelo();
  const skin = optionColor('skin', av.skin);
  const neon = optionColor('implantColor', av.implantColor);
  implantNeonMat.color.set(neon).multiplyScalar(0.25); implantNeonMat.emissive.set(neon);
  paintSkin(paleSkinMat, skin);
  paintSkin(palmMat, av.gloves === 'none' ? skin : '#1b1e28', av.gloves === 'none');
  paintSkin(fingerMat, av.gloves === 'full' ? '#1b1e28' : skin, av.gloves !== 'full');
  skateBootMat.color.set(normalizeHexColor(state.avatar.skateBoot, DEFAULT_SKATE_COLORS.skateBoot)); legible(skateBootMat.color, 0.14);
  skateCuffMat.color.set(normalizeHexColor(state.avatar.skateCuff, DEFAULT_SKATE_COLORS.skateCuff)); legible(skateCuffMat.color, 0.28);
  skateBuckleMat.color.set(normalizeHexColor(state.avatar.skateBuckle, DEFAULT_SKATE_COLORS.skateBuckle));
  skateLacesMat.color.set(normalizeHexColor(state.avatar.skateLaces, DEFAULT_SKATE_COLORS.skateLaces));
  skateFrameMat.color.set(normalizeHexColor(state.avatar.skateFrame, DEFAULT_SKATE_COLORS.skateFrame));
  skateWheelMat.color.set(normalizeHexColor(state.avatar.skateWheels, DEFAULT_SKATE_COLORS.skateWheels));
}

export function rebuildAvatar() {
  const spec = getAvatarBodySpec();
  cuerpoActivo.spec = spec;
  cuerpoActivo.mangas = getActiveSleeveConfig();

  applyAvatarThemeMaterials();

  // Actualizar anclajes de hombros y caderas según género (sin alterar longitudes IK)
  shAnchorL.position.x = spec.shX;
  shAnchorR.position.x = -spec.shX;
  hipAnchorL.position.x = spec.hipX;
  hipAnchorR.position.x = -spec.hipX;

  // Configurar visibilidad y materiales de mangas y manos
  [armL, armR].forEach(arm => {
    arm.mesh.visible = cuerpoActivo.mangas.mode !== 'bare';
    arm.mesh.material = cuerpoActivo.mangas.mat;
    arm.cuff.visible = cuerpoActivo.mangas.mode !== 'bare';
    arm.cuff.material = cuerpoActivo.mangas.cuffMat;
    arm.skinMesh.visible = cuerpoActivo.mangas.mode !== 'long';
    arm.hand.scale.setScalar(spec.hand);
    arm.hand.userData.guante.visible = state.avatar.gloves !== 'none';
  });

  // Configurar visibilidad de sub-mallas de piernas según pantalón activo
  const pStyle = state.avatar.pants;
  [legL, legR].forEach(leg => {
    const short = Boolean(LEG_REACH[pStyle]);
    leg.cuff.visible = short || Boolean(LEG_CUFFS[pStyle]);
    leg.cuff.material = pStyle === 'jorts' ? seatMat : parkaCuffMat;
    leg.skinMesh.visible = short;
    leg.sockMesh.visible = short;
    leg.accentMesh.visible = ['straps', 'jogger', 'track'].includes(pStyle);
    leg.accentMesh.material = { jogger: neonAccentMat, track: sockMat }[pStyle] || darkAccentMat;
  });

  rebuildTorsoAndSeat(spec);
  [armL, armR].forEach(calzarManga);
  rebuildHeadBase(spec);
  rebuildEyes(spec);
  rebuildMask(spec);
  rebuildHairAndHood(spec);
  [seatGroup, headBaseGroup, eyesGroup, maskGroup, hairGroup, hoodGroup].forEach(group => mergeDirectMeshes(group));

  // Contorno de tinta: solo las piezas grandes, para no ensuciar los detalles
  [seatGroup, headBaseGroup, hairGroup, hoodGroup].forEach(g => contornearGrupo(g));
  torsoParts.forEach(({ m }) => { if (m.geometry.attributes.position.count > 700) contornear(m); });
  [armL, armR].forEach(a => { contornear(a.mesh); contornear(a.skinMesh); });
  [legL, legR].forEach(l => { contornear(l.mesh); contornear(l.skinMesh); });
}
