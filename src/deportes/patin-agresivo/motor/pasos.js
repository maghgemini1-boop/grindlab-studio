// Pasos de cada cuadro: acercamiento, salto, grind, salida, brazos y piernas
import * as THREE from 'three';
import { state } from '../../../comun/estado/estado.js';
import { computeEntryTargetYaw } from '../estado/giros.js';
import { getActiveGroundY, getObstacleCopingY, getObstacleSlopeAngle, SURF_HEX } from '../../../comun/parque/medidas.js';
import { contactLight, fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { arrowGroup } from '../../../comun/parque/flechas.js';
import { grindTrailMesh, haloLeft, haloRight, updateGrindTrailRibbon } from '../../../comun/efectos/contacto.js';
import { chispas } from '../../../comun/efectos/chispas.js';
import { loma, smoothstep, sobrante } from '../../../comun/util/matematica.js';
import {
  alturaCadera, chestPivot, FARM_LEN, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, SHIN_LEN,
  talla, THIGH_LEN, UARM_LEN, waistPivot
} from '../../../comun/avatar/esqueleto.js';
import { cuerpoActivo } from '../../../comun/avatar/cuerpos.js';
import { apartarDelTorso, updateOutfit } from '../../../comun/avatar/torso.js';
import { vidaMano, vidaTorso } from '../../../comun/avatar/vida.js';
import { armL, armR, legL, legR, updateArm, updateLeg } from '../../../comun/avatar/extremidades.js';
import { _upAxis, highlightSkateSurface, skateL, skateR, updateSkateCuff } from '../equipo/patines.js';
import { resolveLegCollisionsInPlace, solveTwoBoneIK } from './rodillas.js';
import {
  _animAnkleL, _animAnkleR, _animBodyRight, _animChestQuat, _animChestRight, _animElbowL, _animElbowR,
  _animEPolePosL, _animEPolePosR, _animExitFrom, _animExitTo, _animFwdL, _animFwdR, _animGrindHandL,
  _animGrindHandR, _animGrindPoleL, _animGrindPoleR, _animHandPosL, _animHandPosR, _animHipL, _animHipR,
  _animKneeL, _animKneeOff, _animKneeR, _animPelvisPos, _animPoleL, _animPoleR, _animQuatInvGrind,
  _animQuatInvRoll, _animQuatL, _animQuatLocalFrom, _animQuatLocalTo, _animQuatR, _animShL,
  _animShR, _animSkHandL, _animSkHandR, _animSkPoleL, _animSkPoleR, _animSpinQuat, _animYawQuat, _rollPose,
  _suHandLA, _suHandLB, _suHandRA, _suHandRB, _suPoleLA, _suPoleLB, _suPoleRA, _suPoleRB, elHudTimePct,
  ultimaFicha
} from './comunes.js';
import { fillArmStyleOffsets } from './switchup.js';
import {
  CARRIL_INICIO, computeRollPoseInto, ENTRY_DEPTH_END, ENTRY_DEPTH_GAP, ENTRY_HEIGHT_GAP, ENTRY_SIDE_START, EXIT_DEPTH_GAP,
  EXIT_DEPTH_START, EXIT_HEIGHT_GAP, EXIT_SIDE_END, girarRodada, zancadaEntrada, zancadaSalida, zancadaTrasVuelta
} from './rodar.js';
import { _dodgeVec, _rawKneeL, _rawKneeR, dodgeTrial, kneeTrackAt, NO_DODGE, swivelKnee } from './esquive.js';
import { acercarCadera, SUAVE } from './alcance.js';
import { fr } from './cuadro.js';
import { mirada, mirar } from './mirada.js';
import { estelaEnRampa, zancadaEnRampa } from './por-rampa.js';
import {
  agachada, bajadaPieSalida, brazosAlTruco, brazosArriba, brazosAtras, cargaEntrada, encogeEntrada, encogeSalida,
  subidaPieEntrada, viajePieEntrada
} from './peso.js';

// Flechas, sombra y luces sobre el spot activo
export function placeSpotGuides() {
  // Todos los obstáculos permanecen visibles en el mismo skatepark; las flechas guían el spot activo
  arrowGroup.visible = !fr.obsInfo.rampa; // las flechas van pintadas en el piso, y en una rampa no hay
  arrowGroup.position.set(fr.copingX - fr.sideSign * 1.35, fr.approachGroundY, fr.obsInfo.isKink ? -9.6 : -7.8);
  // Seguimiento dinámico de sombras y baños neón sobre el spot activo del skatepark
  keyLight.position.set(fr.obsInfo.centerX - 4.6, fr.activeGroundY + 9.0, fr.travelZ + 4.4);
  keyLight.target.position.set(fr.obsInfo.centerX, fr.activeGroundY, fr.travelZ);
  keyLight.target.updateMatrixWorld();
  neonMagentaLight.position.set(fr.obsInfo.centerX + 4.5, fr.activeGroundY + 3.6, fr.travelZ + 2.6);
  fillLight.position.set(fr.obsInfo.centerX - 4.5, fr.activeGroundY + 2.8, fr.travelZ + 3.4);
}

export function syncTimePercent() {
  const pctInt = Math.round(fr.p * 100);
  if (elHudTimePct && pctInt !== ultimaFicha.porcentaje) {
    ultimaFicha.porcentaje = pctInt;
    elHudTimePct.textContent = `${pctInt}%`;
  }
}

// Fase 1 y 2: carrera hasta el obstáculo
export function rollBeforeTrick() {
  // Aproximación pausada (1.35 ciclos de empuje) -> planeo, agachada y estirón de piernas para saltar
  const approachU = fr.p / 0.32;
  const approachLane = THREE.MathUtils.lerp(CARRIL_INICIO, 0.72, smoothstep(0.08, 0.96, approachU));
  fr.roll = computeRollPoseInto(
    fr.travelZ, fr.sideSign, fr.copingX, fr.approachGroundY, zancadaEntrada(fr.p), fr.startFacing,
    (1.0 - cargaEntrada(fr.p)) * (fr.dirVuelta ? zancadaTrasVuelta(fr.p) : 1) * (fr.obsInfo.rampa ? zancadaEnRampa(fr.p) : 1), agachada(fr.p), approachLane, _rollPose
  );
  if (fr.vuelta && fr.vuelta < 1) girarRodada(fr.roll, fr.vuelta, -fr.dirVuelta * Math.PI * (1 - smoothstep(0, 1, fr.vuelta)));
}

// Altura de la cadera entre la de rodar y la del truco, con la carga, el salto y la caída
const cargaCadera = () => THREE.MathUtils.lerp(fr.roll.pelvisPos.y, fr.grind.pelvisPos.y, fr.peso.mezcla) + fr.peso.extra;

// Fase 1: impulso y rodada
export function poseApproach() {
  const roll = fr.roll;
  fr.grindBlend = 0;
  fr.jumpAirFactor = 0;
  fr.air = 0;
  _animAnkleL.copy(roll.ankleL);
  _animAnkleR.copy(roll.ankleR);
  _animQuatL.copy(roll.quatL);
  _animQuatR.copy(roll.quatR);
  _animPelvisPos.copy(roll.pelvisPos);
  _animPelvisPos.y = cargaCadera(); // empieza a estirarse antes de despegar
  fr.pelvisYaw = roll.pelvisYaw;
  fr.pelvisPitch = roll.pelvisPitch;
  fr.pelvisRoll = roll.pelvisRoll;
}

// Con la pierna ya estirada, la cadera se lleva el pie: así despega, sin tirón en la rodilla
const LARGO_COMODO = 0.79, HOLGURA_TIRON = 0.10;
function tirarDelPie(pie, cuanto) {
  pie.y += cuanto * sobrante(pie.distanceTo(_animPelvisPos) - LARGO_COMODO, HOLGURA_TIRON);
}

// Fase 2: salto desde la rodada hasta la pose del truco
export function poseEntryJump() {
  const roll = fr.roll;
  const u = THREE.MathUtils.clamp((fr.p - 0.32) / 0.12, 0, 1);
  const t = smoothstep(0, 1, u);
  fr.air = loma(u);
  fr.jumpAirFactor = fr.air;
  fr.grindBlend = t;

  const targetYaw = computeEntryTargetYaw(roll.pelvisYaw, fr.grind.pelvisYaw, fr.entryCtx);
  fr.pelvisYaw = THREE.MathUtils.lerp(roll.pelvisYaw, targetYaw, t);
  fr.pelvisPitch = THREE.MathUtils.lerp(roll.pelvisPitch, fr.grind.pelvisPitch, t);
  fr.pelvisRoll = THREE.MathUtils.lerp(roll.pelvisRoll, fr.grind.pelvisRoll, t);
  // Alinea progresivamente el polo de rodillas durante el giro de entrada (0 exacto al enganchar en t=1)
  fr.turnedYaw = fr.pelvisYaw - targetYaw;

  _animPelvisPos.lerpVectors(roll.pelvisPos, fr.grind.pelvisPos, t);
  _animPelvisPos.y = cargaCadera();

  // Los pies viajan en el marco rotatorio del cuerpo (evita cruces de piernas en giros 180°-720°),
  // pero parten después que la cadera: hasta despegar siguen en el piso.
  const viaje = viajePieEntrada(u), sube = subidaPieEntrada(u);
  const encoge = encogeEntrada(u) * (0.27 + fr.entrySpinPower * 0.16);
  // ¿El truco aterriza con las piernas cruzadas? (pie L a la derecha del R, visto desde el cuerpo)
  _animExitFrom.subVectors(fr.grind.left.anklePos, fr.grind.right.anklePos).applyAxisAngle(_upAxis, -fr.grindYaw);
  const landsCrossed = _animExitFrom.x < 0;
  const frontSign = _animExitFrom.z >= 0 ? 1 : -1; // 1 = el pie L termina por delante
  // Primero un pie se adelanta y recién después se cruzan, para que los patines no se atraviesen.
  const depthT = landsCrossed ? smoothstep(0, ENTRY_DEPTH_END, u) : viaje;
  const sideT = landsCrossed ? smoothstep(ENTRY_SIDE_START, 1, u) : viaje;
  const apart = landsCrossed ? loma(u) : 0;
  const solveEntryFootInto = (rollAnkle, grindAnkle, out, footDir) => {
    _animExitFrom.subVectors(rollAnkle, roll.pelvisPos).applyAxisAngle(_upAxis, -roll.pelvisYaw);
    _animExitTo.subVectors(grindAnkle, fr.grind.pelvisPos).applyAxisAngle(_upAxis, -fr.grindYaw);
    out.set(
      THREE.MathUtils.lerp(_animExitFrom.x, _animExitTo.x, sideT), 0,
      THREE.MathUtils.lerp(_animExitFrom.z, _animExitTo.z, depthT) + footDir * frontSign * ENTRY_DEPTH_GAP * apart
    ).applyAxisAngle(_upAxis, fr.pelvisYaw);
    out.x += THREE.MathUtils.lerp(roll.pelvisPos.x, fr.grind.pelvisPos.x, viaje);
    out.z += THREE.MathUtils.lerp(roll.pelvisPos.z, fr.grind.pelvisPos.z, viaje);
    const alto = THREE.MathUtils.lerp(rollAnkle.y, grindAnkle.y, sube) + encoge + footDir * ENTRY_HEIGHT_GAP * apart;
    out.y = Math.max(getActiveGroundY(out.z) + 0.22, alto);
  };
  solveEntryFootInto(roll.ankleL, fr.grind.left.anklePos, _animAnkleL, 1);
  solveEntryFootInto(roll.ankleR, fr.grind.right.anklePos, _animAnkleR, -1);
  const tiron = smoothstep(0, 0.12, u) * (1 - smoothstep(0.45, 0.85, u));
  tirarDelPie(_animAnkleL, tiron);
  tirarDelPie(_animAnkleR, tiron);

  // Orientación de patines en el marco rotatorio de la pelvis (sincronizada con pelvisYaw en cualquier giro)
  _animQuatInvRoll.setFromAxisAngle(_upAxis, -roll.pelvisYaw);
  _animQuatInvGrind.setFromAxisAngle(_upAxis, -fr.grindYaw);
  _animSpinQuat.setFromAxisAngle(_upAxis, fr.pelvisYaw);

  _animQuatLocalFrom.copy(_animQuatInvRoll).multiply(roll.quatL);
  _animQuatLocalTo.copy(_animQuatInvGrind).multiply(fr.grind.left.quat);
  _animQuatL.copy(_animQuatLocalFrom).slerp(_animQuatLocalTo, viaje).premultiply(_animSpinQuat);

  _animQuatLocalFrom.copy(_animQuatInvRoll).multiply(roll.quatR);
  _animQuatLocalTo.copy(_animQuatInvGrind).multiply(fr.grind.right.quat);
  _animQuatR.copy(_animQuatLocalFrom).slerp(_animQuatLocalTo, viaje).premultiply(_animSpinQuat);
}

// Fase 3: deslizando
export function poseGrind() {
  fr.roll = null;
  fr.jumpAirFactor = 0;
  fr.air = 0;
  fr.grindBlend = 1;
  _animAnkleL.copy(fr.grind.left.anklePos);
  _animAnkleR.copy(fr.grind.right.anklePos);
  _animQuatL.copy(fr.grind.left.quat);
  _animQuatR.copy(fr.grind.right.quat);
  _animPelvisPos.copy(fr.grind.pelvisPos);
  _animPelvisPos.y += fr.peso.extra - fr.eq.hunde;
  _animPelvisPos.x += fr.eq.corre;
  if (fr.switchVuela) {
    // En el salto entre trucos el cuerpo se lleva los pies, igual que al despegar del piso
    tirarDelPie(_animAnkleL, fr.swAirNow);
    tirarDelPie(_animAnkleR, fr.swAirNow);
  }
  fr.pelvisYaw = fr.grind.pelvisYaw;
  fr.pelvisPitch = fr.grind.pelvisPitch;
  fr.pelvisRoll = fr.grind.pelvisRoll;
}

// Fase 4: salto de salida, giro y aterrizaje
export function poseExit() {
  // Absorción de aterrizaje y salida relajada con 1 zancada larga en Fase 4
  const exitU = THREE.MathUtils.clamp((fr.p - 0.80) / 0.20, 0, 1);
  const roll = fr.roll = computeRollPoseInto(
    fr.travelZ, fr.sideSign, fr.copingX, getActiveGroundY(fr.travelZ), zancadaSalida(fr.p), fr.landFacing,
    fr.dirVuelta ? 0 : smoothstep(fr.pLand + 0.025, 0.995, fr.p) * (fr.obsInfo.rampa ? zancadaEnRampa(fr.p) : 1),
    fr.landImpact * (0.28 + fr.spinPower * 0.12),
    THREE.MathUtils.lerp(0.72, CARRIL_INICIO, smoothstep(0, 1, exitU)),
    _rollPose
  );
  const caeYaw = roll.pelvisYaw; // hacia dónde cae, sin la media vuelta de empalme
  if (fr.vuelta) girarRodada(roll, fr.vuelta, fr.dirVuelta * Math.PI * smoothstep(0, 1, fr.vuelta));

  const spinAbs = fr.activeExitSpin;
  const u = THREE.MathUtils.clamp((fr.p - 0.80) / (fr.pLand - 0.80), 0, 1);  // tiempo de vuelo 0..1
  const t = smoothstep(0, 1, u);
  fr.air = loma(u);
  fr.jumpAirFactor = fr.air * 0.7;
  fr.grindBlend = 1 - smoothstep(0, 0.8, u);

  const turned = spinAbs ? (fr.endYaw - fr.grindYaw) * smoothstep(0.03, 0.97, u) : 0;
  fr.turnedYaw = turned;
  _animSpinQuat.setFromAxisAngle(_upAxis, turned);
  _animQuatL.copy(fr.grind.left.quat).premultiply(_animSpinQuat);
  _animQuatR.copy(fr.grind.right.quat).premultiply(_animSpinQuat);

  // Las vueltas enteras se descuentan según cómo cae: hacerlo con la media vuelta sumada volteaba la cabeza de golpe
  const refYaw = spinAbs ? fr.endYaw : fr.grindYaw;
  const rollYaw = roll.pelvisYaw + Math.PI * 2 * Math.round((refYaw - caeYaw) / (Math.PI * 2));
  fr.pelvisYaw = spinAbs
    ? THREE.MathUtils.lerp(fr.grindYaw + turned, rollYaw, smoothstep(0.75, 1, u))
    : THREE.MathUtils.lerp(fr.grindYaw, rollYaw, t);

  _animPelvisPos.lerpVectors(fr.grind.pelvisPos, roll.pelvisPos, t);
  _animPelvisPos.y = cargaCadera();

  // Posición de cada pie en el marco del cuerpo: de la pose de grind a la de rodaje
  const footWeight = smoothstep(0, 0.85, u);
  const baja = bajadaPieSalida(u), encoge = encogeSalida(u) * (0.20 + fr.spinPower * 0.18); // sube los pies y los estira para caer
  // Salida desde piernas cruzadas: primero se descruzan y recién después se juntan en profundidad.
  _animExitFrom.subVectors(fr.grind.left.anklePos, fr.grind.right.anklePos).applyAxisAngle(_upAxis, -fr.grindYaw);
  const leavesCrossed = _animExitFrom.x < 0;
  const exitFrontSign = _animExitFrom.z >= 0 ? 1 : -1;
  const exitSideW = leavesCrossed ? smoothstep(0, EXIT_SIDE_END, u) : footWeight;
  const exitDepthW = leavesCrossed ? smoothstep(EXIT_DEPTH_START, 0.95, u) : footWeight;
  const exitApart = leavesCrossed ? loma(u) : 0;
  const solveExitFootInto = (grindAnkle, rollAnkle, out, footDir) => {
    _animExitFrom.subVectors(grindAnkle, fr.grind.pelvisPos).applyAxisAngle(_upAxis, -fr.grindYaw);
    _animExitTo.subVectors(rollAnkle, roll.pelvisPos).applyAxisAngle(_upAxis, -roll.pelvisYaw);
    out.x = THREE.MathUtils.lerp(_animExitFrom.x, _animExitTo.x, exitSideW);
    out.z = THREE.MathUtils.lerp(_animExitFrom.z, _animExitTo.z, exitDepthW) + footDir * exitFrontSign * EXIT_DEPTH_GAP * exitApart;
    out.y = 0;
    out.applyAxisAngle(_upAxis, fr.pelvisYaw);
    out.x += _animPelvisPos.x;
    out.z += _animPelvisPos.z;
    const alto = THREE.MathUtils.lerp(grindAnkle.y, rollAnkle.y, baja) + encoge + footDir * EXIT_HEIGHT_GAP * exitApart;
    out.y = Math.max(getActiveGroundY(out.z) + 0.22, alto);
  };
  solveExitFootInto(fr.grind.left.anklePos, roll.ankleL, _animAnkleL, 1);
  solveExitFootInto(fr.grind.right.anklePos, roll.ankleR, _animAnkleR, -1);
  const quatW = smoothstep(spinAbs ? 0.55 : 0, 1, u);
  if (spinAbs) {
    // Con giro se mezcla en el marco del cuerpo: hacerlo en el mundo invertía el sentido al pasar de 180°.
    _animQuatInvGrind.setFromAxisAngle(_upAxis, -fr.grindYaw);
    _animQuatInvRoll.setFromAxisAngle(_upAxis, -roll.pelvisYaw);
    _animSpinQuat.setFromAxisAngle(_upAxis, fr.pelvisYaw);
    const blendExitQuat = (from, to, out) => {
      _animQuatLocalFrom.copy(_animQuatInvGrind).multiply(from);
      _animQuatLocalTo.copy(_animQuatInvRoll).multiply(to);
      out.copy(_animQuatLocalFrom).slerp(_animQuatLocalTo, quatW).premultiply(_animSpinQuat);
    };
    blendExitQuat(fr.grind.left.quat, roll.quatL, _animQuatL);
    blendExitQuat(fr.grind.right.quat, roll.quatR, _animQuatR);
  } else {
    _animQuatL.slerp(roll.quatL, quatW);
    _animQuatR.slerp(roll.quatR, quatW);
  }
  fr.pelvisPitch = THREE.MathUtils.lerp(fr.grind.pelvisPitch, roll.pelvisPitch, t);
  fr.pelvisRoll = THREE.MathUtils.lerp(fr.grind.pelvisRoll, roll.pelvisRoll, t);
}

// Separa los pies en el aire según el desvío planificado (ver findDodge)
export function applyDodge() {
  fr.dodgeU = 0;
  if (fr.dodge !== NO_DODGE) {
    const du = fr.dodgeU = fr.p < 0.44 ? (fr.p - 0.32) / 0.12 : fr.p > 0.80 ? (fr.p - 0.80) / (fr.pLand - 0.80) : (fr.suFrame ? fr.suFrame.su : 0);
    const w = smoothstep(0, 0.4, du) * (1 - smoothstep(0.6, 1, du));
    if (w > 0) {
      _dodgeVec.set(fr.dodge.move[0] * 0.5 * w, 0, fr.dodge.move[2] * 0.5 * w).applyAxisAngle(_upAxis, fr.pelvisYaw);
      const moving = fr.dodge.move[0] || fr.dodge.move[1] || fr.dodge.move[2];
      const baseLift = moving && fr.p > 0.44 && fr.p < 0.80 ? 0.06 * w : 0; // en el cajón, ambos patines libran el coping
      _animAnkleL.add(_dodgeVec); _animAnkleR.sub(_dodgeVec);
      _animAnkleL.y = Math.max(getActiveGroundY(_animAnkleL.z) + 0.22, _animAnkleL.y + baseLift + Math.max(0, fr.dodge.move[1]) * w);
      _animAnkleR.y = Math.max(getActiveGroundY(_animAnkleR.z) + 0.22, _animAnkleR.y + baseLift + Math.max(0, -fr.dodge.move[1]) * w);
    }
  }
}

/* Ubica la cadera y la acerca si alguna pierna no alcanza el patín. Hasta aquí todo va con los largos de siempre, y por
   eso los patines hacen lo mismo con cualquier cuerpo; recién ahora la cadera sube o baja según quién patina.
   El desvío (dodgeTrial) también se busca con el cuerpo de siempre: uno solo sirve para todos. */
const DE_SIEMPRE = { pierna: 1, tronco: 1, brazo: 1 };
const cuerpoDe = () => (dodgeTrial ? DE_SIEMPRE : talla);
export function placePelvis() {
  const de = cuerpoDe();
  _animPelvisPos.y -= fr.swLockCushion * 0.055 + fr.swWindup * 0.05;
  pelvisGroup.scale.setScalar(de.tronco);
  pelvisGroup.position.copy(_animPelvisPos);
  if (de === talla) pelvisGroup.position.y = alturaCadera(_animPelvisPos.y, (_animAnkleL.y + _animAnkleR.y) / 2);
  pelvisGroup.rotation.set(fr.pelvisPitch, fr.pelvisYaw + mirada.cadera, fr.pelvisRoll);

  const { x, y, z } = pelvisGroup.rotation;
  acercarCadera(pelvisGroup.position, x, y, z, _animAnkleL, _animAnkleR, SUAVE * (1 - fr.enPose), de);
  pelvisGroup.updateMatrixWorld(true);
}

// Inclinación, giro y cabeza
export function poseTorso() {
  fr.body = fr.grind.body;
  const rollLeanDeg = (fr.roll && fr.roll.torsoLeanDeg !== undefined) ? fr.roll.torsoLeanDeg : 26;
  const rollTwistDeg = (fr.roll && fr.roll.chestTwistDeg !== undefined) ? fr.roll.chestTwistDeg : 0;
  const leanRad = THREE.MathUtils.degToRad((fr.body.torsoLean ?? 18) * fr.grindBlend + rollLeanDeg * (1 - fr.grindBlend)
    + fr.lockAbsorb * 13 + fr.swLockCushion * 7 + fr.swWindup * 8 + fr.exitAbsorb * 13 + fr.windup * 11) + fr.eq.inclina;
  // Carga en contra antes de girar y luego los hombros se adelantan a la cadera (entrada y salida)
  const exitSpinLead = fr.spinDir * THREE.MathUtils.degToRad((fr.air * 30 * (fr.p > 0.80 ? 1 : 0) - fr.windup * 28) * (0.5 + fr.spinPower * 0.5));
  const entrySpinLead = fr.entrySpinDir * THREE.MathUtils.degToRad((fr.air * 26 * (fr.p >= 0.32 && fr.p < 0.44 ? 1 : 0) - fr.entryWindup * 24) * fr.entrySpinPower);
  const swSpinLead = THREE.MathUtils.degToRad(fr.swAirNow * 28 * fr.swSpinDir * fr.swSpinPower - fr.swCargaGiro * 22);
  const spinLead = exitSpinLead + entrySpinLead + swSpinLead;
  fr.effSide = fr.grind.effSide;
  const sideLeanRad = -fr.effSide * THREE.MathUtils.degToRad((fr.body.torsoSideLean || 0) * fr.grindBlend) + fr.eq.ladea;
  const curveRad = THREE.MathUtils.degToRad((fr.body.spineCurve || 0) * fr.grindBlend + (1 - fr.grindBlend) * 6);
  const chestTwistRad = -fr.effSide * THREE.MathUtils.degToRad((fr.body.chestTwist || 0) * fr.grindBlend) + THREE.MathUtils.degToRad(rollTwistDeg * (1 - fr.grindBlend));
  const chestTurn = chestTwistRad + spinLead + mirada.pecho + fr.eq.gira;
  const offY = (fr.body.torsoOffsetY || 0) * fr.grindBlend;
  const offX = fr.effSide * (fr.body.torsoOffsetX || 0) * fr.grindBlend;
  const offZ = (fr.body.torsoOffsetZ || 0) * fr.grindBlend;

  waistPivot.position.set(offX * 0.45, 0.09 + offY * 0.35, offZ * 0.45);
  waistPivot.rotation.set(leanRad * 0.45 + curveRad * 0.35, chestTurn * 0.3, sideLeanRad * 0.45);
  chestPivot.position.set(offX * 0.55, 0.22 + offY * 0.65, offZ * 0.55);
  chestPivot.rotation.set(leanRad * 0.55 + curveRad * 0.65, chestTurn * 0.7, sideLeanRad * 0.55);

  const cabezaX = THREE.MathUtils.degToRad((fr.body.headPitch || 0) * fr.grindBlend) - leanRad * 0.38;
  const cabezaY = -fr.effSide * THREE.MathUtils.degToRad((fr.body.headYaw || 0) * fr.grindBlend) + spinLead * 0.8 - fr.eq.gira * 0.7;
  headPivot.rotation.set(cabezaX, cabezaY, -sideLeanRad * 0.25 - fr.eq.ladea * 0.35);
  mirar(chestTurn, fr.pelvisPitch + leanRad + curveRad);
  if (!dodgeTrial) vidaTorso(fr.grindBlend);
  pelvisGroup.updateMatrixWorld(true);
}

// Patines y giro de ruedas
export function placeSkates() {
  skateL.root.position.copy(_animAnkleL); skateL.root.quaternion.copy(_animQuatL);
  skateR.root.position.copy(_animAnkleR); skateR.root.quaternion.copy(_animQuatR);

  if (fr.grindBlend < 0.5) {
    const wheelDir = fr.p < 0.5 ? fr.startFacing : fr.landFacing;
    const wRot = fr.travelZ * 10.5 * wheelDir;
    skateL.wheels.forEach(w => { w.rotation.x = wRot; });
    skateR.wheels.forEach(w => { w.rotation.x = wRot; });
  }
}

// Rodillas: hacia dónde apuntan, cinemática inversa y anticolisión
export function solveLegs() {
  hipAnchorL.getWorldPosition(_animHipL);
  hipAnchorR.getWorldPosition(_animHipR);
  _animFwdL.set(0, 0, 1).applyQuaternion(_animQuatL);
  _animFwdR.set(0, 0, 1).applyQuaternion(_animQuatR);
  if (fr.cierraRodillas) { // corriendo, el patín va atravesado y la rodilla apunta más al frente
    _animFwdL.setY(0).normalize().applyAxisAngle(_upAxis, -fr.cierraRodillas);
    _animFwdR.setY(0).normalize().applyAxisAngle(_upAxis, fr.cierraRodillas);
  }
  const lPref = fr.grind.effSide === 1 ? 'ledgeKnee' : 'outerKnee', rPref = fr.grind.effSide === 1 ? 'outerKnee' : 'ledgeKnee';
  const lExt = (fr.body[lPref + 'Ext'] || 0) * fr.grindBlend, rExt = (fr.body[rPref + 'Ext'] || 0) * fr.grindBlend;

  // Las rodillas apuntan según la orientación actual del cuerpo (también durante los giros)
  _animBodyRight.set(1, 0, 0).applyAxisAngle(_upAxis, fr.pelvisYaw);
  const addKneePole = (hipPos, anklePos, fwdVec, pref, side, outPole) => {
    _animKneeOff.set(fr.effSide * (fr.body[pref + 'X'] || 0), fr.body[pref + 'Y'] || 0, fr.body[pref + 'Z'] || 0);
    _animKneeOff.x += side * 0.22 * (fr.body.kneeSpread ?? 0.18);
    _animKneeOff.applyAxisAngle(_upAxis, fr.grind.spinOffset + fr.turnedYaw + fr.swKneeTurn);
    if (fr.grind.kneeOff) _animKneeOff.copy(fr.grind.kneeOff[side]);
    _animKneeOff.multiplyScalar(fr.grindBlend);
    _animKneeOff.addScaledVector(_animBodyRight, side * 0.22 * 0.16 * (1 - fr.grindBlend));
    outPole.lerpVectors(hipPos, anklePos, 0.5).addScaledVector(fwdVec, 0.45).add(_animKneeOff);
    if (fr.grind.swingSide === side) outPole.addScaledVector(_animBodyRight, side * 0.45 * fr.grind.swingAmount);
  };
  addKneePole(_animHipL, _animAnkleL, _animFwdL, lPref, 1, _animPoleL);
  addKneePole(_animHipR, _animAnkleR, _animFwdR, rPref, -1, _animPoleR);

  const { pierna } = cuerpoDe();
  const effLenL1 = THIGH_LEN * pierna * (1 - lExt * 0.14);
  const effLenL2 = SHIN_LEN * pierna * (1 - lExt * 0.14);
  const effLenR1 = THIGH_LEN * pierna * (1 - rExt * 0.14);
  const effLenR2 = SHIN_LEN * pierna * (1 - rExt * 0.14);

  solveTwoBoneIK(_animHipL, _animAnkleL, _animPoleL, effLenL1, effLenL2, _animKneeL);
  solveTwoBoneIK(_animHipR, _animAnkleR, _animPoleR, effLenR1, effLenR2, _animKneeR);

  if (dodgeTrial) { _rawKneeL.copy(_animKneeL); _rawKneeR.copy(_animKneeR); }
  if (state.legCollision) {
    if (fr.dodge.track) {
      // En el aire las rodillas siguen una curva planificada, continua de principio a fin.
      swivelKnee(_animHipL, _animAnkleL, _animKneeL, kneeTrackAt(fr.dodge.track.l, fr.dodgeU));
      swivelKnee(_animHipR, _animAnkleR, _animKneeR, kneeTrackAt(fr.dodge.track.r, fr.dodgeU));
    } else if (fr.rodillas) {
      swivelKnee(_animHipL, _animAnkleL, _animKneeL, fr.rodillas.l);
      swivelKnee(_animHipR, _animAnkleR, _animKneeR, fr.rodillas.r);
    } else {
      resolveLegCollisionsInPlace(_animHipL, _animKneeL, _animAnkleL, _animHipR, _animKneeR, _animAnkleR, pierna);
    }
  }
}

export function updateLowerBody() {
  updateOutfit();
  updateLeg(legL, _animHipL, _animKneeL, _animAnkleL, _animBodyRight);
  updateLeg(legR, _animHipR, _animKneeR, _animAnkleR, _animBodyRight);
  updateSkateCuff(skateL, _animAnkleL, _animKneeL);
  updateSkateCuff(skateR, _animAnkleR, _animKneeR);
}

// Brazos según el estilo del truco (mezcla ambos estilos durante un Switch-Up)
export function computeGrindArms() {
  // Posición base de hombros y objetivos de brazos en grind
  shAnchorL.getWorldPosition(_animShL);
  shAnchorR.getWorldPosition(_animShR);
  chestPivot.getWorldQuaternion(_animChestQuat);
  const armY = (fr.body.armHeight || 0) * fr.grindBlend;
  if (fr.suFrame && fr.suFrame.isTransitioning) {
    fillArmStyleOffsets(fr.suFrame.armStyleA, armY, _suHandLA, _suHandRA, _suPoleLA, _suPoleRA);
    fillArmStyleOffsets(fr.suFrame.armStyleB, armY, _suHandLB, _suHandRB, _suPoleLB, _suPoleRB);
    _animGrindHandL.lerpVectors(_suHandLA, _suHandLB, fr.suFrame.armBlend);
    _animGrindHandR.lerpVectors(_suHandRA, _suHandRB, fr.suFrame.armBlend);
    _animGrindPoleL.lerpVectors(_suPoleLA, _suPoleLB, fr.suFrame.armBlend);
    _animGrindPoleR.lerpVectors(_suPoleRA, _suPoleRB, fr.suFrame.armBlend);
    // Ligero levantamiento de brazos al dar el mini-salto de Switch-Up
    const swLift = fr.swAirNow * (state.switchUpStyle === 'pop' ? 0.11 : (fr.suFrame.swSpinDeg > 0 ? 0.08 : 0.02));
    _animGrindHandL.y += swLift;
    _animGrindHandR.y += swLift;
  } else {
    fillArmStyleOffsets(fr.body.armStyle || 'balance', armY, _animGrindHandL, _animGrindHandR, _animGrindPoleL, _animGrindPoleR);
  }

  // Posición y polo de codo objetivo para la pose de grind (en espacio del pecho)
  _animGrindHandL.add(fr.eq.izq).applyQuaternion(_animChestQuat);
  _animGrindHandR.add(fr.eq.der).applyQuaternion(_animChestQuat);
  _animGrindPoleL.applyQuaternion(_animChestQuat);
  _animGrindPoleR.applyQuaternion(_animChestQuat);
}

// Braceo de carrera, salto y aterrizaje, mezclado con los brazos del truco
export function blendSkatingArms() {
  fr.finalHandOffsetL = _animGrindHandL;
  fr.finalHandOffsetR = _animGrindHandR;
  fr.finalPoleOffsetL = _animGrindPoleL;
  fr.finalPoleOffsetR = _animGrindPoleR;

  // Braceo pendular anatómico en espacio vertical (pelvisYaw) durante carrera, salto y aterrizaje
  if (fr.roll) {
    _animYawQuat.setFromAxisAngle(_upAxis, fr.pelvisYaw + mirada.cadera + mirada.pecho * mirada.atras * 0.7);
    const sw = (fr.roll && fr.roll.armSwing) ? fr.roll.armSwing : 0;
    const lFwd = -sw; // Contralateral: pie izq adelante (sw > 0) => brazo izq atrás
    const rFwd = sw;

    // Los brazos se cargan atrás en la agachada y tiran del cuerpo hacia arriba al saltar
    const crouchLoad = brazosAtras(fr.p), lanza = brazosArriba(fr.p);
    const landSpread = (fr.p > 0.80 ? fr.landImpact : 0) * 0.20;
    const airSpread = fr.jumpAirFactor * 0.16;
    const airLift = fr.jumpAirFactor * 0.12;

    const fillSkateArm = (sideArm, fwd, outHand, outPole) => {
      const swingZ = fwd * 0.25 - crouchLoad * 0.34 + lanza * 0.34 + fr.jumpAirFactor * 0.08;
      const swingX = sideArm * (0.07 - fwd * 0.08 + crouchLoad * 0.08 + lanza * 0.20 + airSpread + landSpread);
      const pendLift = (fwd * fwd) * 0.09 + sobrante(fwd, 0.4) * 0.05;
      const swingY = -0.39 + pendLift + crouchLoad * 0.15 + lanza * 0.12 + airLift; // a la altura del pecho: no tapan la cara

      // Polo de codo siempre claramente atrás y afuera para evitar inversiones del codo
      const backFactor = sobrante(-fwd, 0.4);
      outHand.set(swingX, swingY, swingZ).applyQuaternion(_animYawQuat);
      outPole.set(
        sideArm * (0.24 + airSpread * 0.5 + lanza * 0.30),
        -0.18 + (backFactor + crouchLoad) * 0.20,
        -0.44
      ).applyQuaternion(_animYawQuat);
    };

    fillSkateArm(1, lFwd, _animSkHandL, _animSkPoleL);
    fillSkateArm(-1, rFwd, _animSkHandR, _animSkPoleR);

    const alTruco = fr.p < 0.5 ? brazosAlTruco(fr.p) : fr.grindBlend;
    fr.finalHandOffsetL = _animSkHandL.lerp(_animGrindHandL, alTruco);
    fr.finalHandOffsetR = _animSkHandR.lerp(_animGrindHandR, alTruco);
    fr.finalPoleOffsetL = _animSkPoleL.lerp(_animGrindPoleL, alTruco);
    fr.finalPoleOffsetR = _animSkPoleR.lerp(_animGrindPoleR, alTruco);
  }
}

// Recoge o abre los brazos según el giro y resuelve los codos
export function finishArms() {
  // Brazos: se recogen para girar (entrada o salida) y se abren para estabilizar al caer
  const armReach = 1
    - (fr.p > 0.80 ? fr.air : 0) * fr.spinPower * 0.5
    - (fr.p >= 0.32 && fr.p < 0.44 ? fr.air : 0) * fr.entrySpinPower * 0.46
    - fr.swAirNow * fr.swSpinPower * 0.44
    + fr.lockAbsorb * 0.16 + fr.swLockCushion * 0.14 + fr.exitAbsorb * 0.2;
  const armLiftAbsorb = (fr.lockAbsorb + fr.exitAbsorb) * 0.09;
  fr.finalHandOffsetL.x *= armReach; fr.finalHandOffsetL.z *= armReach; fr.finalHandOffsetL.y += armLiftAbsorb;
  fr.finalHandOffsetR.x *= armReach; fr.finalHandOffsetR.z *= armReach; fr.finalHandOffsetR.y += armLiftAbsorb;

  vidaMano(1, fr.finalHandOffsetL);
  vidaMano(-1, fr.finalHandOffsetR);
  // Los gestos crecen con el largo del brazo
  [fr.finalHandOffsetL, fr.finalHandOffsetR, fr.finalPoleOffsetL, fr.finalPoleOffsetR].forEach(v => v.multiplyScalar(talla.brazo));
  const brazo = UARM_LEN * talla.brazo, antebrazo = FARM_LEN * talla.brazo;
  // Que el antebrazo no se estire más allá de su largo
  for (const mano of [fr.finalHandOffsetL, fr.finalHandOffsetR]) {
    const largo = mano.length(), sobra = sobrante(largo - (brazo + antebrazo) * 0.985, 0.02);
    if (sobra > 0) mano.multiplyScalar((largo - sobra) / largo);
  }

  _animHandPosL.addVectors(_animShL, fr.finalHandOffsetL);
  _animHandPosR.addVectors(_animShR, fr.finalHandOffsetR);
  apartarDelTorso(_animHandPosL, cuerpoActivo.spec);
  apartarDelTorso(_animHandPosR, cuerpoActivo.spec);
  if (fr.manos) fr.manos(_animHandPosL, _animHandPosR, _animShL, _animShR); // solo en un aéreo (recorrido-aereo.js)
  _animEPolePosL.addVectors(_animShL, fr.finalPoleOffsetL);
  _animEPolePosR.addVectors(_animShR, fr.finalPoleOffsetR);

  solveTwoBoneIK(_animShL, _animHandPosL, _animEPolePosL, brazo, antebrazo, _animElbowL);
  solveTwoBoneIK(_animShR, _animHandPosR, _animEPolePosR, brazo, antebrazo, _animElbowR);

  _animChestRight.set(1, 0, 0).applyQuaternion(_animChestQuat);
  updateArm(armL, _animShL, _animElbowL, _animHandPosL, _animChestRight);
  updateArm(armR, _animShR, _animElbowR, _animHandPosR, _animChestRight);
}

// Halos, brillo de los patines, luz de contacto y estela
export function syncGrindEffects() {
  // Halos de contacto y brillo emisivo en patines durante el grind
  fr.isGrinding = fr.p >= 0.436 && fr.p <= 0.802 && !fr.switchDetached;
  highlightSkateSurface(skateL, fr.grind.left.surface, fr.isGrinding);
  highlightSkateSurface(skateR, fr.grind.right.surface, fr.isGrinding);

  const showHaloL = fr.isGrinding && fr.grind.left.surface !== 'air';
  haloLeft.visible = showHaloL;
  if (showHaloL) {
    haloLeft.position.set(fr.grind.left.contactPos.x, fr.grind.left.contactPos.y + 0.016, fr.grind.left.contactPos.z);
    haloLeft.rotation.x = -Math.PI / 2 + getObstacleSlopeAngle(state.obstacle, fr.grind.left.contactPos.z);
    haloLeft.material.color.setHex(SURF_HEX[fr.grind.left.surface] || 0xff2e4c);
  }

  const showHaloR = fr.isGrinding && fr.grind.right.surface !== 'air';
  haloRight.visible = showHaloR;
  if (showHaloR) {
    haloRight.position.set(fr.grind.right.contactPos.x, fr.grind.right.contactPos.y + 0.016, fr.grind.right.contactPos.z);
    haloRight.rotation.x = -Math.PI / 2 + getObstacleSlopeAngle(state.obstacle, fr.grind.right.contactPos.z);
    haloRight.material.color.setHex(SURF_HEX[fr.grind.right.surface] || 0xffe600);
  }

  // Color dominante de superficie activa para luz de contacto, chispas y estela
  const primarySurf = (showHaloL ? fr.grind.left.surface : (showHaloR ? fr.grind.right.surface : 'soul'));
  chispas.color = SURF_HEX[primarySurf] || 0xf59e0b;

  fr.copingYNow = getObstacleCopingY(state.obstacle, fr.travelZ);
  contactLight.color.setHex(chispas.color);
  contactLight.position.set(fr.copingX, fr.copingYNow + 0.14, fr.travelZ);
  contactLight.intensity = fr.isGrinding ? 1.80 : 0;

  // Estela luminosa sobre el coping detrás del patinador (cinta que copia cada pendiente y kink)
  grindTrailMesh.visible = fr.isGrinding;
  if (fr.isGrinding) {
    updateGrindTrailRibbon(fr.copingX, fr.travelZ + 0.06, fr.obsInfo.rampa ? estelaEnRampa : null);
    grindTrailMesh.material.color.setHex(chispas.color);
    grindTrailMesh.material.opacity = state.studyPose ? 0.35 : 0.65;
  }
}
