// Cálculo de rodillas y codos; separación entre piernas
import * as THREE from 'three';
import { SHIN_LEN, THIGH_LEN } from '../../../comun/avatar/esqueleto.js';

const _ikDir = new THREE.Vector3(), _ikPoleDir = new THREE.Vector3();
export function solveTwoBoneIK(rootPos, targetPos, poleTarget, len1, len2, out = new THREE.Vector3()) {
  _ikDir.subVectors(targetPos, rootPos);
  const rawLen = _ikDir.length();
  const dist = THREE.MathUtils.clamp(rawLen, Math.abs(len1 - len2) + 0.05, (len1 + len2) * 0.996);
  if (rawLen > 1e-6) _ikDir.divideScalar(rawLen);
  else _ikDir.set(0, -1, 0);
  const cosA = THREE.MathUtils.clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _ikPoleDir.subVectors(poleTarget, rootPos);
  _ikPoleDir.addScaledVector(_ikDir, -_ikPoleDir.dot(_ikDir));
  if (_ikPoleDir.lengthSq() < 1e-6) { _ikPoleDir.set(0, 0, 1); _ikPoleDir.addScaledVector(_ikDir, -_ikPoleDir.dot(_ikDir)); }
  _ikPoleDir.normalize();
  return out.copy(rootPos).addScaledVector(_ikDir, len1 * cosA).addScaledVector(_ikPoleDir, len1 * sinA);
}

const _segD1 = new THREE.Vector3(), _segD2 = new THREE.Vector3(), _segR = new THREE.Vector3();
export const _segC1 = new THREE.Vector3(), _segC2 = new THREE.Vector3();
export function closestPointsBetweenSegments(p1, q1, p2, q2, out1, out2) {
  _segD1.subVectors(q1, p1);
  _segD2.subVectors(q2, p2);
  _segR.subVectors(p1, p2);
  const a = _segD1.dot(_segD1), e = _segD2.dot(_segD2), f = _segD2.dot(_segR);
  let s, t;
  if (a <= 1e-6 && e <= 1e-6) { out1.copy(p1); out2.copy(p2); return; }
  if (a <= 1e-6) { s = 0; t = THREE.MathUtils.clamp(f / e, 0, 1); }
  else {
    const c = _segD1.dot(_segR);
    if (e <= 1e-6) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1); }
    else {
      const b = _segD1.dot(_segD2), denom = a * e - b * b;
      s = denom !== 0 ? THREE.MathUtils.clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1); }
      else if (t > 1) { t = 1; s = THREE.MathUtils.clamp((b - c) / a, 0, 1); }
    }
  }
  out1.copy(p1).addScaledVector(_segD1, s);
  out2.copy(p2).addScaledVector(_segD2, t);
}

const _projAxis = new THREE.Vector3(), _projCenter = new THREE.Vector3(), _projRadial = new THREE.Vector3();
function projectKneeToCircleInPlace(hip, ankle, knee, len1, len2) {
  _projAxis.subVectors(ankle, hip);
  const rawLen = _projAxis.length();
  const dist = THREE.MathUtils.clamp(rawLen, 0.08, (len1 + len2) * 0.996);
  if (rawLen > 1e-6) _projAxis.divideScalar(rawLen);
  else _projAxis.set(0, -1, 0);
  const projDist = (len1 * len1 + dist * dist - len2 * len2) / (2 * dist);
  const rad = Math.sqrt(Math.max(0.0001, len1 * len1 - projDist * projDist));
  _projCenter.copy(hip).addScaledVector(_projAxis, projDist);
  _projRadial.subVectors(knee, _projCenter);
  _projRadial.addScaledVector(_projAxis, -_projRadial.dot(_projAxis));
  if (_projRadial.lengthSq() < 1e-6) _projRadial.set(0, 0, 1);
  _projRadial.normalize();
  knee.copy(_projCenter).addScaledVector(_projRadial, rad);
}

const _colDelta = new THREE.Vector3();
let largo = 1; // talla de las piernas que se están separando
function pushLegPair(a1, b1, a2, b2, minDist, hipL, kL, ankleL, hipR, kR, ankleR) {
  closestPointsBetweenSegments(a1, b1, a2, b2, _segC1, _segC2);
  _colDelta.subVectors(_segC1, _segC2);
  const d = _colDelta.length();
  if (d < minDist) {
    if (d > 1e-5) _colDelta.divideScalar(d);
    else _colDelta.set(1, 0, 0);
    const push = (minDist - d) * 0.55;
    kL.addScaledVector(_colDelta, push);
    kR.addScaledVector(_colDelta, -push);
    projectKneeToCircleInPlace(hipL, ankleL, kL, THIGH_LEN * largo, SHIN_LEN * largo);
    projectKneeToCircleInPlace(hipR, ankleR, kR, THIGH_LEN * largo, SHIN_LEN * largo);
  }
}

export function resolveLegCollisionsInPlace(hipL, kL, ankleL, hipR, kR, ankleR, pierna = 1) {
  largo = pierna;
  for (let iter = 0; iter < 4; iter++) {
    pushLegPair(hipL, kL, hipR, kR, 0.142, hipL, kL, ankleL, hipR, kR, ankleR);
    pushLegPair(kL, ankleL, kR, ankleR, 0.120, hipL, kL, ankleL, hipR, kR, ankleR);
    pushLegPair(hipL, kL, kR, ankleR, 0.132, hipL, kL, ankleL, hipR, kR, ankleR);
    pushLegPair(kL, ankleL, hipR, kR, 0.132, hipL, kL, ankleL, hipR, kR, ankleR);
  }
}
