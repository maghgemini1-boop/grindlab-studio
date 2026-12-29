// Secuencia, cortes y mezcla de un Switch-Up
import * as THREE from 'three';
import { state } from '../../../comun/estado/estado.js';
import { getEntrySpinContext, wrapAngleRad } from '../estado/giros.js';
import { getActiveCopingX, getActiveGroundY } from '../../../comun/parque/medidas.js';
import { cushion, loma, smoothstep } from '../../../comun/util/matematica.js';
import { _upAxis } from '../equipo/patines.js';
import { acercarCadera, SUAVE } from './alcance.js';
import {
  _animSpinQuat, _grindTargets, _suBodyBlend, _suBodyNums, _suFromVec, _suKneeA, _suKneeB, _suKneeOff,
  _suLegKneeProps, _suLocalQA, _suLocalQB, _suQuatInvA, _suQuatInvB, _suResult, _suSidedProps, _suTargetsA,
  _suTargetsB, _suTargetsBlend, _suToVec, _suYawQuat, alturaSpot, pisoSuave, solveGrindFootInto
} from './comunes.js';
import {
  esGiroPropio, getSwitchUpTransHalfFrac, isPoseCrossed, makeCtxForFlip, normalizeTransitionSpin, ultimoGiroSU
} from './switchup-giros.js';

const TIEMPO_CRUCE_DOBLE = 1.5;
const CASI_MEDIA_VUELTA = 2.3, BASTANTE_MAS_DE_MEDIA = 4.5;

/* Entrar o salir de Frame es un giro de 90°, aunque la pose quede un poco antes o después. Para decidirlo el cuerpo mira
   a uno de cuatro lados, en cuartos de vuelta: 0 = de frente, 1 = a su izquierda, 2 = de espaldas (alley-oop), -1 = a su
   derecha. Con el cajón a la izquierda, Frontside es 1 y Backside es -1. */
const esFrame = item => item.trick.family === 'groove';
const cuartoDe = (item, flip, sideSign) => (esFrame(item) ? -sideSign * Math.sign(item.pose.body.torsoYaw || -1) : 0) + flip * 2;
const cuartosEntre = (a, b) => THREE.MathUtils.euclideanModulo(b - a + 1, 4) - 1; // de -1 a 2
const seSigue = grados => Math.round((grados - 90) / 180) % 2 === 0; // 90° y 450° llegan por un lado; 270° y 630°, por el otro
/* Al entrar a Frame, a cada truco se llega con 90° o 450° por un lado, y con 270° o 630° por el otro. Los cambios marcados
   con `ladoDelTruco` giran siempre hacia el que calza. Los guardados antes no tienen la marca y quedan como estaban. */
const ladoQueCalza = (grados, desde, hasta) => Math.sign(cuartosEntre(desde, hasta)) * (seSigue(grados) ? 1 : -1);
// En el de 90°, dirOut se guarda según el lado del cajón: al pasarlo al otro lado, el combo queda en espejo
const sentidoDelGiro = (grados, dirOut, sideSign) => (dirOut === -1 ? -1 : 1) * (grados === 90 ? sideSign : 1);

function computeSwitchUpSequencePlan(resolved, sideSign) {
  const N = resolved.length;
  const item0 = resolved[0];
  const baseCtx = getEntrySpinContext(item0.trick, item0.pose, {
    startMode: state.switchUpStartMode,
    entryMode: state.switchUpEntryMode,
    entrySpin: state.switchUpEntrySpin
  });
  const steps = new Array(N);
  const transitions = new Array(Math.max(0, N - 1));

  const flip0 = baseCtx.flipPose180 ? 1 : 0;
  const dir0 = baseCtx.aoDir !== 0 ? baseCtx.aoDir : 1;
  const ctx0 = makeCtxForFlip(item0.trick, sideSign, Boolean(flip0), dir0, baseCtx);
  const yaw0 = -ctx0.effSide * THREE.MathUtils.degToRad((item0.pose.body && item0.pose.body.torsoYaw) || 0) + ctx0.spinOffset;
  steps[0] = { flip: flip0, yaw: yaw0, ctx: ctx0 };

  for (let i = 0; i < N - 1; i++) {
    const prev = steps[i];
    const itemA = resolved[i];
    const itemB = resolved[i + 1];
    const transDeg = normalizeTransitionSpin(itemA.trick, itemB.trick, itemA.spinOut || 0);
    const aqui = cuartoDe(itemA, prev.flip, sideSign), entra = !esFrame(itemA) && esFrame(itemB);
    const calza = entra && transDeg > 0 && (transDeg === 90 || itemA.ladoDelTruco);
    const transDir = calza ? ladoQueCalza(transDeg, aqui, cuartoDe(itemB, 0, sideSign)) : sentidoDelGiro(transDeg, itemA.dirOut, sideSign);

    const ctxB0 = makeCtxForFlip(itemB.trick, sideSign, false, transDir, baseCtx);
    const ctxB1 = makeCtxForFlip(itemB.trick, sideSign, true, transDir, baseCtx);
    const yawB0 = -ctxB0.effSide * THREE.MathUtils.degToRad((itemB.pose.body && itemB.pose.body.torsoYaw) || 0);
    const yawB1 = -ctxB1.effSide * THREE.MathUtils.degToRad((itemB.pose.body && itemB.pose.body.torsoYaw) || 0) + ctxB1.spinOffset;

    let flipB;
    let targetYawB;
    if (transDeg === 0) {
      flipB = prev.flip;
      const baseYaw = flipB ? yawB1 : yawB0;
      targetYawB = prev.yaw + wrapAngleRad(baseYaw - prev.yaw);
    } else if (transDeg === 90) {
      // Al entrar a Frame el lado lo pone el truco: Frontside mira al cajón y Backside hacia afuera. Al salir se elige:
      // seguir de largo o devolverse. De eso depende que el truco que viene quede de frente o en alley-oop.
      flipB = entra || cuartosEntre(aqui, 0) === transDir ? 0 : 1;
      const baseYaw = flipB ? yawB1 : yawB0, meta = prev.yaw + cuartosEntre(aqui, cuartoDe(itemB, flipB, sideSign)) * Math.PI / 2;
      targetYawB = meta + wrapAngleRad(baseYaw - meta);
    } else if (calza || (itemA.ladoDelTruco && esFrame(itemA) && esFrame(itemB))) {
      flipB = calza ? 0 : prev.flip;
      const meta = prev.yaw + transDir * THREE.MathUtils.degToRad(transDeg);
      targetYawB = meta + wrapAngleRad((flipB ? yawB1 : yawB0) - meta);
    } else {
      const desiredYaw = prev.yaw + transDir * THREE.MathUtils.degToRad(transDeg);
      const d0 = Math.abs(wrapAngleRad(desiredYaw - yawB0));
      const d1 = Math.abs(wrapAngleRad(desiredYaw - yawB1));
      if (Math.abs(d0 - d1) < 0.08) {
        const oddHalf = Math.round(transDeg / 180) % 2 === 1;
        flipB = oddHalf ? (1 - prev.flip) : prev.flip;
      } else {
        flipB = d1 < d0 ? 1 : 0;
      }
      const baseYaw = flipB ? yawB1 : yawB0;
      const twoPi = Math.PI * 2;
      targetYawB = baseYaw + Math.round((desiredYaw - baseYaw) / twoPi) * twoPi;
    }

    // El giro propio de un cambio solo despega como uno grande si la pose lo deja dando bastante más de lo que le toca
    const propio = esGiroPropio(itemA, itemB, transDeg) && Math.abs(targetYawB - prev.yaw) < (transDeg === 90 ? CASI_MEDIA_VUELTA : BASTANTE_MAS_DE_MEDIA);
    const spinDeg = propio ? 0 : transDeg;
    steps[i + 1] = { flip: flipB, yaw: targetYawB, ctx: flipB ? ctxB1 : ctxB0 };
    transitions[i] = {
      spinDeg,
      dir: transDir,
      deltaYaw: targetYawB - prev.yaw,
      // Descruzar las piernas toma lo mismo en una secuencia larga que en una de dos trucos.
      halfFrac: getSwitchUpTransHalfFrac(spinDeg) * (N > 2 && (isPoseCrossed(itemA.pose) || isPoseCrossed(itemB.pose)) ? N / 2 : 1)
        // De cruzado a cruzado dando media vuelta (FS Unity <-> BS Unity) las piernas recorren más: necesitan más tiempo.
        * (spinDeg === 0 && transDeg !== 90 && isPoseCrossed(itemA.pose) && isPoseCrossed(itemB.pose) && Math.abs(targetYawB - prev.yaw) > 1.6 ? TIEMPO_CRUCE_DOBLE : 1)
    };
  }

  return { baseCtx, steps, transitions };
}

// Hacia dónde gira el cambio idx tal como está puesto. 1 = a la izquierda del patinador
export function sentidoDelCambio(resolved, idx, sideSign) {
  const { steps, transitions } = computeSwitchUpSequencePlan(resolved, sideSign);
  if (normalizeTransitionSpin(resolved[idx].trick, resolved[idx + 1].trick, resolved[idx].spinOut)) return transitions[idx].dir;
  const [a, b] = [idx, idx + 1].map(i => cuartoDe(resolved[i], steps[i].flip, sideSign));
  const cuartos = cuartosEntre(a, b);
  return Math.sign(cuartos === 2 ? transitions[idx].deltaYaw : cuartos) || 1; // media vuelta: para cualquiera de los dos lados
}

/* Al entrar a Frame: cuántos grados quedan al elegir el otro lado, para caer en el mismo truco. 90° pasa a 270° y 450° a
   630°, y al revés. Si lo guardado iba por el lado que no calza, los grados se mantienen. */
export function gradosPorElOtroLado(resolved, idx, sideSign, grados, sentido) {
  const { steps } = computeSwitchUpSequencePlan(resolved, sideSign), desde = cuartoDe(resolved[idx], steps[idx].flip, sideSign);
  if (ladoQueCalza(grados, desde, cuartoDe(resolved[idx + 1], 0, sideSign)) === sentido) return grados;
  return seSigue(grados) ? grados + 180 : grados - 180;
}

/* El dirOut con que parte un giro de 90°: sigue de largo hacia donde el cuerpo ya viene girando, en vez de devolverse
   (Makio > FS Backslide > Top Makio en alley-oop). Si todavía no ha girado, queda de frente. */
const YA_GIRO = 0.7;
export function dirOutDe90(resolved, idx, sideSign) {
  const { baseCtx, steps, transitions } = computeSwitchUpSequencePlan(resolved, sideSign);
  const entrada = baseCtx.aoDir * Math.PI || wrapAngleRad(steps[0].yaw - (baseCtx.startMode === 'fakie' ? Math.PI : 0));
  const antes = [entrada, ...transitions.slice(0, idx).map(t => t.deltaYaw)].reverse().find(g => Math.abs(g) > YA_GIRO);
  return (Math.sign(antes || cuartosEntre(cuartoDe(resolved[idx], steps[idx].flip, sideSign), 0)) || 1) * sideSign;
}

export function fillArmStyleOffsets(armStyle, armY, outHandL, outHandR, outPoleL, outPoleR) {
  if (armStyle === 'soul') {
    outHandL.set(0.24, -0.06 + armY, 0.34);
    outHandR.set(-0.22, -0.10 + armY, 0.38);
    outPoleL.set(0.35, -0.22, -0.15);
    outPoleR.set(-0.35, -0.22, -0.15);
  } else if (armStyle === 'mizou') {
    outHandL.set(0.46, 0.14 + armY, 0.08);
    outHandR.set(-0.46, 0.06 + armY, 0.14);
    outPoleL.set(0.28, -0.20, -0.22);
    outPoleR.set(-0.28, -0.20, -0.22);
  } else if (armStyle === 'compact') {
    outHandL.set(0.20, -0.16 + armY, 0.24);
    outHandR.set(-0.20, -0.16 + armY, 0.24);
    outPoleL.set(0.30, -0.26, -0.10);
    outPoleR.set(-0.30, -0.26, -0.10);
  } else {
    outHandL.set(0.42, -0.04 + armY, 0.14);
    outHandR.set(-0.42, -0.04 + armY, 0.14);
    outPoleL.set(0.30, -0.28, -0.16);
    outPoleR.set(-0.30, -0.28, -0.16);
  }
}

const VAIVEN_EN_POSE = Math.abs(Math.sin(0.60 * 4 * Math.PI * 2) * 0.014);
function buildGrindWorldTargetsInto(pose, travelZ, sideSign, microT, entryCtx, outTargets, yawOverride = null) {
  const body = pose.body;
  const copingX = getActiveCopingX(state.obstacle, sideSign);
  const legSpread = body.legSpread || 0;

  const spinOffset = entryCtx.spinOffset;
  const effSide = entryCtx.effSide;
  const zDir = entryCtx.zDir;
  const flipPose = entryCtx.flipPose180;
  if (flipPose) _animSpinQuat.setFromAxisAngle(_upAxis, spinOffset);

  const leftIsLedge = effSide === 1;
  solveGrindFootInto(leftIsLedge ? pose.ledgeFoot : pose.outerFoot, leftIsLedge, 1, travelZ, sideSign, copingX, legSpread, effSide, zDir, flipPose, outTargets.left);
  solveGrindFootInto(leftIsLedge ? pose.outerFoot : pose.ledgeFoot, !leftIsLedge, -1, travelZ, sideSign, copingX, legSpread, effSide, zDir, flipPose, outTargets.right);

  const pelvisZ = travelZ + zDir * (body.pelvisZ || 0);
  const basePelvisGroundY = pisoSuave(pelvisZ);
  const microSway = state.studyPose ? 0 : Math.sin(microT * Math.PI * 2) * 0.014;
  // Sube un poco al irse hacia un lado, sin quiebre al pasar por el centro (mismo valor de siempre en 0.60)
  const alza = microSway * microSway / VAIVEN_EN_POSE * 0.4;
  outTargets.pelvisPos.set(
    copingX + sideSign * (body.pelvisX || 0) + microSway,
    basePelvisGroundY + (body.pelvisY || 1.12) + alza,
    pelvisZ
  );
  outTargets.pelvisYaw = yawOverride !== null ? yawOverride : (-effSide * THREE.MathUtils.degToRad(body.torsoYaw || 0) + spinOffset);
  outTargets.pelvisPitch = THREE.MathUtils.degToRad(body.pelvisPitch ?? 7);
  outTargets.pelvisRoll = -effSide * THREE.MathUtils.degToRad(body.pelvisRoll || 0);
  outTargets.effSide = effSide;
  outTargets.spinOffset = spinOffset;
  outTargets.body = body;
  return outTargets;
}

// Deja la cadera del truco donde las piernas alcanzan. cuanto: 0 = tal como está en la pose
const _cadera = new THREE.Vector3();
export function caderaAlAlcance(t, cuanto = 1) {
  if (cuanto <= 0) return;
  acercarCadera(_cadera.copy(t.pelvisPos), t.pelvisPitch, t.pelvisYaw, t.pelvisRoll, t.left.anklePos, t.right.anklePos, SUAVE);
  t.pelvisPos.lerp(_cadera, cuanto);
}

// Lleva el truco dz metros más allá (o más acá) siguiendo derecho la pendiente que tiene en ese punto del spot
const pendienteEn = (altura, z, e) => (altura(z + e) - altura(z)) / e;
export function prolongarTruco(t, dz) {
  if (!dz) return;
  const e = dz > 0 ? -1e-3 : 1e-3;
  for (const pie of [t.left, t.right]) {
    const sube = pendienteEn(alturaSpot, pie.contactPos.z, e) * dz;
    pie.anklePos.y += sube; pie.anklePos.z += dz;
    pie.contactPos.y += sube; pie.contactPos.z += dz;
  }
  t.pelvisPos.y += pendienteEn(pisoSuave, t.pelvisPos.z, e) * dz;
  t.pelvisPos.z += dz;
}

export function buildGrindWorldTargets(travelZ, sideSign, microT) {
  return buildGrindWorldTargetsInto(state.activePose, travelZ, sideSign, microT, getEntrySpinContext(), _grindTargets);
}

function blendGrindTargetsForSwitch(tA, tB, su, st, out, explicitDeltaYaw = null, spinDeg = 0) {
  const isPop = state.switchUpStyle === 'pop';
  const hasSpin = spinDeg > 0;
  const spinFrac = hasSpin ? THREE.MathUtils.clamp(spinDeg / 540, 0, 1) : 0;
  const swAir = loma(su);
  // Cambio de cruce (p. ej. Savannah <-> Unity): el pie cruzado rodea al otro, que queda apoyado.
  const moverSide = tA.effSide === 1 ? 1 : -1; // 1 = pie L, -1 = pie R (el pie del lado del cajón)
  const relToPivot = t => {
    const mover = moverSide === 1 ? t.left : t.right;
    const pivot = moverSide === 1 ? t.right : t.left;
    return new THREE.Vector3().subVectors(mover.anklePos, pivot.anklePos).applyAxisAngle(_upAxis, -t.pelvisYaw);
  };
  const relA = relToPivot(tA), relB = relToPivot(tB);
  const isSwing = !hasSpin && tA.effSide === tB.effSide
    && moverSide * relA.x < 0 && moverSide * relB.x < 0 // piernas cruzadas en ambos trucos
    && relA.z * relB.z < 0;                             // cambia cuál pasa por delante
  const pelvisLift = swAir * (isSwing ? 0.09 : isPop ? (0.25 + spinFrac * 0.21) : (hasSpin ? (0.14 + spinFrac * 0.16) : 0.055));
  const footLift = isSwing ? 0 : swAir * (isPop ? (0.19 + spinFrac * 0.16) : (hasSpin ? (0.11 + spinFrac * 0.12) : 0.042));

  const deltaYaw = explicitDeltaYaw !== null ? explicitDeltaYaw : wrapAngleRad(tB.pelvisYaw - tA.pelvisYaw);
  const blendedYaw = tA.pelvisYaw + deltaYaw * st;
  out.pelvisYaw = blendedYaw;
  out.pelvisPitch = THREE.MathUtils.lerp(tA.pelvisPitch, tB.pelvisPitch, st);
  out.pelvisRoll = THREE.MathUtils.lerp(tA.pelvisRoll, tB.pelvisRoll, st);
  out.pelvisPos.lerpVectors(tA.pelvisPos, tB.pelvisPos, st);
  out.pelvisPos.y += pelvisLift;

  _suQuatInvA.setFromAxisAngle(_upAxis, -tA.pelvisYaw);
  _suQuatInvB.setFromAxisAngle(_upAxis, -tB.pelvisYaw);
  _suYawQuat.setFromAxisAngle(_upAxis, blendedYaw);

  const blendFoot = (footA, footB, outFoot) => {
    _suFromVec.subVectors(footA.anklePos, tA.pelvisPos).applyQuaternion(_suQuatInvA);
    _suToVec.subVectors(footB.anklePos, tB.pelvisPos).applyQuaternion(_suQuatInvB);
    outFoot.anklePos.lerpVectors(_suFromVec, _suToVec, st).applyQuaternion(_suYawQuat);
    outFoot.anklePos.x += out.pelvisPos.x;
    outFoot.anklePos.z += out.pelvisPos.z;
    outFoot.anklePos.y = Math.max(
      getActiveGroundY(outFoot.anklePos.z) + 0.22,
      THREE.MathUtils.lerp(footA.anklePos.y, footB.anklePos.y, st) + footLift
    );

    _suLocalQA.copy(_suQuatInvA).multiply(footA.quat);
    _suLocalQB.copy(_suQuatInvB).multiply(footB.quat);
    outFoot.quat.copy(_suLocalQA).slerp(_suLocalQB, st).premultiply(_suYawQuat);
    outFoot.unspunQuat.copy(outFoot.quat);
    outFoot.contactPos.lerpVectors(footA.contactPos, footB.contactPos, st);
    outFoot.contactPos.y += footLift;
    outFoot.surface = su < 0.5 ? footA.surface : footB.surface;
  };

  blendFoot(tA.left, tB.left, out.left);
  blendFoot(tA.right, tB.right, out.right);

  out.swingSide = 0;
  out.swingAmount = 0;
  if (!isSwing) {
    // Si alguno de los dos trucos cruza las piernas, un pie rodea al otro por el lado en que
    // se descruzan. En línea recta pasaría por el lado contrario y las piernas se atravesarían.
    const feetApart = t => new THREE.Vector3().subVectors(t.left.anklePos, t.right.anklePos).applyAxisAngle(_upAxis, -t.pelvisYaw);
    const fA = feetApart(tA), fB = feetApart(tB);
    if (fA.x < 0 || fB.x < 0) {
      const ang = THREE.MathUtils.lerp(Math.atan2(fA.z, fA.x), Math.atan2(fB.z, fB.x), st);
      const rad = THREE.MathUtils.lerp(Math.hypot(fA.x, fA.z), Math.hypot(fB.x, fB.z), st) + 0.04 * swAir;
      _suFromVec.set(rad * Math.cos(ang), 0, rad * Math.sin(ang)).applyQuaternion(_suYawQuat).multiplyScalar(0.5);
      const midX = (out.left.anklePos.x + out.right.anklePos.x) / 2, midZ = (out.left.anklePos.z + out.right.anklePos.z) / 2;
      out.left.anklePos.x = midX + _suFromVec.x; out.left.anklePos.z = midZ + _suFromVec.z;
      out.right.anklePos.x = midX - _suFromVec.x; out.right.anklePos.z = midZ - _suFromVec.z;
    }
  }
  if (isSwing) {
    const mover = moverSide === 1 ? out.left : out.right;
    const pivot = moverSide === 1 ? out.right : out.left;
    // Ángulo alrededor del pie de apoyo (0 = lado propio). Interpolar sin envolver obliga
    // a pasar por el lado propio: se descruza por detrás y vuelve a cruzar por delante.
    const angA = Math.atan2(relA.z, moverSide * relA.x);
    const angB = Math.atan2(relB.z, moverSide * relB.x);
    const ang = THREE.MathUtils.lerp(angA, angB, st);
    const rad = THREE.MathUtils.lerp(Math.hypot(relA.x, relA.z), Math.hypot(relB.x, relB.z), st) + 0.06 * swAir;
    _suFromVec.set(moverSide * rad * Math.cos(ang), 0, rad * Math.sin(ang)).applyQuaternion(_suYawQuat);
    mover.anklePos.x = pivot.anklePos.x + _suFromVec.x;
    mover.anklePos.z = pivot.anklePos.z + _suFromVec.z;
    mover.anklePos.y += 0.24 * Math.sin(Math.PI * st);
    if (su > 0.04 && su < 0.96) mover.surface = 'air';
    out.swingSide = moverSide;
    out.swingAmount = Math.sin(Math.PI * st);
  }

  const bA = tA.body || {};
  const bB = tB.body || {};
  for (let i = 0; i < _suBodyNums.length; i++) {
    const prop = _suBodyNums[i];
    const vA = bA[prop] !== undefined ? bA[prop] : 0;
    const vB = bB[prop] !== undefined ? bB[prop] : 0;
    _suBodyBlend[prop] = THREE.MathUtils.lerp(vA, vB, st);
  }
  // Estos valores se multiplican luego por el lado: se mezclan ya con signo para que no salten a mitad del cambio.
  const signSide = su < 0.5 ? tA.effSide : tB.effSide;
  for (const prop of _suSidedProps) {
    _suBodyBlend[prop] = signSide * THREE.MathUtils.lerp(tA.effSide * (bA[prop] || 0), tB.effSide * (bB[prop] || 0), st);
  }
  // Interpolar rodillas físicas L/R sin inversión aunque cambie effSide
  const aLeftPref = tA.effSide === 1 ? 'ledgeKnee' : 'outerKnee';
  const aRightPref = tA.effSide === 1 ? 'outerKnee' : 'ledgeKnee';
  const bLeftPref = tB.effSide === 1 ? 'ledgeKnee' : 'outerKnee';
  const bRightPref = tB.effSide === 1 ? 'outerKnee' : 'ledgeKnee';
  const outSide = su < 0.5 ? tA.effSide : tB.effSide;
  const outLeftPref = outSide === 1 ? 'ledgeKnee' : 'outerKnee';
  const outRightPref = outSide === 1 ? 'outerKnee' : 'ledgeKnee';
  for (let i = 0; i < _suLegKneeProps.length; i++) {
    const sfx = _suLegKneeProps[i];
    _suBodyBlend[outLeftPref + sfx] = THREE.MathUtils.lerp(bA[aLeftPref + sfx] || 0, bB[bLeftPref + sfx] || 0, st);
    _suBodyBlend[outRightPref + sfx] = THREE.MathUtils.lerp(bA[aRightPref + sfx] || 0, bB[bRightPref + sfx] || 0, st);
  }
  _suBodyBlend.armStyle = su < 0.5 ? (bA.armStyle || 'balance') : (bB.armStyle || 'balance');

  out.effSide = outSide;
  out.spinOffset = su < 0.5 ? tA.spinOffset : tB.spinOffset;
  out.body = _suBodyBlend;
  // Desvío de cada rodilla: se calcula para ambos trucos y se mezcla, sin salto a mitad del cambio.
  const kneeOffsetFor = (t, body, side, vec) => {
    const pref = t.effSide === side ? 'ledgeKnee' : 'outerKnee';
    return vec.set(t.effSide * (body[pref + 'X'] || 0) + side * 0.22 * (body.kneeSpread ?? 0.18), body[pref + 'Y'] || 0, body[pref + 'Z'] || 0)
      .applyAxisAngle(_upAxis, t.spinOffset + blendedYaw - t.pelvisYaw);
  };
  for (const side of [1, -1]) {
    _suKneeOff[side].lerpVectors(kneeOffsetFor(tA, bA, side, _suKneeA), kneeOffsetFor(tB, bB, side, _suKneeB), st);
  }
  out.kneeOff = _suKneeOff;
  return { swAir, vuela: !isSwing && (isPop || hasSpin), switchDetached: !isSwing && ((isPop && swAir > 0.07) || (hasSpin && swAir > 0.04)) };
}

export const SU_GRIND_START = 0.44;
export const SU_GRIND_END = 0.80;
const SU_GRIND_SPAN = SU_GRIND_END - SU_GRIND_START;
const SU_MIN_CUT_GAP = 0.032;

export function getDefaultSwitchUpCuts(N) {
  if (N < 2) return [];
  const cuts = new Array(N - 1);
  for (let k = 1; k < N; k++) {
    cuts[k - 1] = SU_GRIND_START + (k / N) * SU_GRIND_SPAN;
  }
  return cuts;
}
export function getSwitchUpCutBounds(N, cutIdx) {
  const minC = SU_GRIND_START + SU_MIN_CUT_GAP * (cutIdx + 1);
  const maxC = SU_GRIND_END - SU_MIN_CUT_GAP * (N - 1 - cutIdx);
  return [minC, Math.max(minC, maxC)];
}
export function normalizeSwitchUpCuts(N) {
  if (N < 2) {
    state.switchUpCuts = [];
    return [];
  }
  const defs = getDefaultSwitchUpCuts(N);
  const raw = Array.isArray(state.switchUpCuts) ? state.switchUpCuts : [];
  const out = new Array(N - 1);
  let prev = SU_GRIND_START;
  for (let k = 0; k < N - 1; k++) {
    const v = raw[k];
    let c = Number.isFinite(v) ? v : defs[k];
    const [minC, maxC] = getSwitchUpCutBounds(N, k);
    c = THREE.MathUtils.clamp(c, minC, maxC);
    if (c < prev + SU_MIN_CUT_GAP) c = Math.min(maxC, prev + SU_MIN_CUT_GAP);
    out[k] = c;
    prev = c;
  }
  state.switchUpCuts = out;
  return out;
}
export function getSwitchUpCutCenters(N) {
  const cuts = normalizeSwitchUpCuts(N);
  const centers = new Array(N + 1);
  centers[0] = SU_GRIND_START;
  for (let k = 0; k < N - 1; k++) centers[k + 1] = cuts[k];
  centers[N] = SU_GRIND_END;
  return centers;
}
export function isSwitchUpCutsCustom(N) {
  if (N < 2) return false;
  const cuts = normalizeSwitchUpCuts(N);
  const defs = getDefaultSwitchUpCuts(N);
  for (let k = 0; k < N - 1; k++) {
    if (Math.abs(cuts[k] - defs[k]) > 0.002) return true;
  }
  return false;
}
export function getSwitchUpTrickCenterProgress(N, idx) {
  if (N <= 1) return 0.60;
  const centers = getSwitchUpCutCenters(N);
  const a = centers[idx];
  const b = centers[idx + 1];
  return (a + b) * 0.5;
}

// Medio ancho de la ventana de cambio alrededor del corte k
function mitadDeCambio(centers, k, tr) {
  const N = centers.length - 1;
  const maxHalf = Math.min(centers[k] - centers[k - 1], centers[k + 1] - centers[k]) * 0.48;
  // En una secuencia larga cada cambio conserva un tiempo mínimo para cargar, volar y caer
  const minimo = tr.spinDeg >= 360 ? 0.036 : tr.spinDeg ? 0.032 : 0.028;
  return Math.min(maxHalf, Math.max(minimo, tr.halfFrac * (SU_GRIND_SPAN / N)));
}
// Desde y hasta cuándo dura cada cambio, y cuánto gira el cuerpo en él (0 si no es un giro grande). giros: la suma, en grados
export function ventanasDeCambio(resolved, sideSign) {
  const { transitions } = computeSwitchUpSequencePlan(resolved, sideSign), centers = getSwitchUpCutCenters(resolved.length);
  return {
    ventanas: transitions.map((tr, i) => { const half = mitadDeCambio(centers, i + 1, tr); return { desde: centers[i + 1] - half, hasta: centers[i + 1] + half, giro: tr.spinDeg > 0 ? Math.abs(tr.deltaYaw) : 0 }; }),
    giros: girosQueSuman(resolved)
  };
}
// Los grados que piden más tiempo: el giro propio de un cambio no cuenta
export const girosQueSuman = resolved => resolved.slice(0, -1).reduce((suma, a, i) => {
  const giro = normalizeTransitionSpin(a.trick, resolved[i + 1].trick, a.spinOut || 0);
  return esGiroPropio(a, resolved[i + 1], giro) ? suma : suma + giro;
}, 0);
/* Carga antes de cada cambio y amortiguación después. Se suman todas las de la secuencia: así, aunque dos
   cambios queden muy juntos, ninguna se corta a la mitad. */
function sumarCargasDeCambio(p, centers, plan) {
  for (let k = 1; k < centers.length - 1; k++) {
    const tr = plan.transitions[k - 1];
    if (state.switchUpStyle !== 'pop' && !tr.spinDeg) continue;
    const half = mitadDeCambio(centers, k, tr), inicio = centers[k] - half, fin = centers[k] + half;
    const antes = Math.min(inicio - centers[k - 1], Math.max(0.03, (centers[k] - centers[k - 1]) * 0.35));
    const fuerza = tr.spinDeg ? THREE.MathUtils.clamp(tr.spinDeg / 360, 0.55, 1) : 0.5;
    const carga = fuerza * smoothstep(inicio - antes, inicio, p) * (1 - smoothstep(inicio, inicio + half * 0.7, p));
    _suResult.swWindup += carga;
    if (tr.spinDeg && Math.abs(tr.deltaYaw) > 0.35) {
      _suResult.swCargaGiro += carga * Math.sign(tr.deltaYaw) * THREE.MathUtils.clamp(Math.abs(tr.deltaYaw) / (Math.PI * 3), 0, 1);
    }
    const toca = fin - half * 0.12, largo = Math.min(SU_GRIND_END - toca, Math.max(0.05, (centers[k + 1] - centers[k]) * 0.5));
    _suResult.swLockCushion += cushion(p, toca, largo);
  }
}

export function evaluateSwitchUpFrame(p, travelZ, sideSign, microT, resolved) {
  const N = resolved.length;
  const plan = computeSwitchUpSequencePlan(resolved, sideSign);
  const item0 = resolved[0];
  const step0 = plan.steps[0];
  ultimoGiroSU.transicion = 0;

  _suResult.entryCtx = plan.baseCtx;
  _suResult.swAir = 0;
  _suResult.swLockCushion = 0;
  _suResult.swWindup = 0;
  _suResult.swCargaGiro = 0;
  _suResult.swSpinDir = 0;
  _suResult.swSpinPower = 0;
  _suResult.swSpinDeg = 0;
  _suResult.swSpinAbs = 0;
  _suResult.switchDetached = false;
  _suResult.isTransitioning = false;
  _suResult.su = 0;
  _suResult.enPose = 0;
  _suResult.vuela = false;
  _suResult.armBlend = 0;
  _suResult.kneeTurnOffset = 0;
  _suResult.endFlip = plan.steps[N - 1].flip;

  if (N === 1 || p <= SU_GRIND_START) {
    _suResult.grind = buildGrindWorldTargetsInto(item0.pose, travelZ, sideSign, microT, step0.ctx, _suTargetsA, step0.yaw);
    _suResult.activeIdx = 0;
    _suResult.nextIdx = 0;
    _suResult.armStyleA = item0.pose.body.armStyle || 'balance';
    _suResult.armStyleB = _suResult.armStyleA;
    return _suResult;
  }
  if (p >= SU_GRIND_END) {
    const last = resolved[N - 1];
    const stepL = plan.steps[N - 1];
    _suResult.grind = buildGrindWorldTargetsInto(last.pose, travelZ, sideSign, microT, stepL.ctx, _suTargetsA, stepL.yaw);
    _suResult.activeIdx = N - 1;
    _suResult.nextIdx = N - 1;
    _suResult.armStyleA = last.pose.body.armStyle || 'balance';
    _suResult.armStyleB = _suResult.armStyleA;
    return _suResult;
  }

  const centers = getSwitchUpCutCenters(N);
  sumarCargasDeCambio(p, centers, plan);

  // Revisar si p está dentro de la ventana de transición centrada en algún corte k (1..N-1)
  for (let k = 1; k <= N - 1; k++) {
    const ck = centers[k];
    const tr = plan.transitions[k - 1];
    const halfP = mitadDeCambio(centers, k, tr);
    if (halfP > 1e-4 && Math.abs(p - ck) <= halfP) {
      const idxA = k - 1;
      const idxB = k;
      const itemA = resolved[idxA];
      const itemB = resolved[idxB];
      const stepA = plan.steps[idxA];
      const stepB = plan.steps[idxB];
      buildGrindWorldTargetsInto(itemA.pose, travelZ, sideSign, microT, stepA.ctx, _suTargetsA, stepA.yaw);
      buildGrindWorldTargetsInto(itemB.pose, travelZ, sideSign, microT, stepB.ctx, _suTargetsB, stepB.yaw);
      caderaAlAlcance(_suTargetsA);
      caderaAlAlcance(_suTargetsB);

      const su = THREE.MathUtils.clamp((p - (ck - halfP)) / (halfP * 2), 0, 1);
      const st = smoothstep(0, 1, su);
      const blendMeta = blendGrindTargetsForSwitch(_suTargetsA, _suTargetsB, su, st, _suTargetsBlend, tr.deltaYaw, tr.spinDeg);
      const absDelta = Math.abs(tr.deltaYaw);
      ultimoGiroSU.transicion = tr.spinDeg > 0 ? absDelta : 0;

      _suResult.grind = _suTargetsBlend;
      _suResult.activeIdx = su < 0.5 ? idxA : idxB;
      _suResult.nextIdx = idxB;
      _suResult.swAir = blendMeta.swAir;
      _suResult.switchDetached = blendMeta.switchDetached;
      _suResult.isTransitioning = true;
      _suResult.vuela = blendMeta.vuela;
      _suResult.pStart = ck - halfP;
      _suResult.pEnd = ck + halfP;
      _suResult.isSwing = _suTargetsBlend.swingSide !== 0;
      _suResult.su = su;
      _suResult.swSpinDeg = tr.spinDeg;
      _suResult.swSpinAbs = absDelta;
      _suResult.swSpinDir = absDelta > 0.35 ? Math.sign(tr.deltaYaw) : 0;
      _suResult.swSpinPower = tr.spinDeg > 0 ? THREE.MathUtils.clamp(absDelta / (Math.PI * 3), 0, 1) : 0;
      _suResult.armStyleA = itemA.pose.body.armStyle || 'balance';
      _suResult.armStyleB = itemB.pose.body.armStyle || 'balance';
      _suResult.armBlend = st;
      const baseYawOut = su < 0.5 ? _suTargetsA.pelvisYaw : _suTargetsB.pelvisYaw;
      _suResult.kneeTurnOffset = _suTargetsBlend.pelvisYaw - baseYawOut;
      return _suResult;
    }
  }

  // Tramo sostenido del truco idx
  let idx = N - 1;
  for (let i = 0; i < N; i++) {
    if (p < centers[i + 1]) { idx = i; break; }
  }
  const item = resolved[idx];
  const step = plan.steps[idx];
  _suResult.grind = buildGrindWorldTargetsInto(item.pose, travelZ, sideSign, microT, step.ctx, _suTargetsA, step.yaw);
  _suResult.activeIdx = idx;
  _suResult.nextIdx = idx;
  // Cuánto falta para la pose del truco: 1 en el centro del tramo, 0 al empezar y terminar los cambios
  const desde = idx > 0 ? centers[idx] + mitadDeCambio(centers, idx, plan.transitions[idx - 1]) : SU_GRIND_START;
  const hasta = idx < N - 1 ? centers[idx + 1] - mitadDeCambio(centers, idx + 1, plan.transitions[idx]) : SU_GRIND_END;
  const centro = (centers[idx] + centers[idx + 1]) / 2;
  _suResult.enPose = smoothstep(desde, centro, p) * (1 - smoothstep(centro, hasta, p)) * smoothstep(0.01, 0.045, hasta - desde);
  _suResult.armStyleA = item.pose.body.armStyle || 'balance';
  _suResult.armStyleB = _suResult.armStyleA;

  return _suResult;
}
