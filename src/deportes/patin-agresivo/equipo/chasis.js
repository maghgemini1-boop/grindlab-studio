// Chasis del patín: frame, ruedas y las cinco superficies de contacto
import * as THREE from 'three';
import { charMat, hardwareMetalMat, skateFrameMat, skateWheelMat } from '../../../comun/avatar/materiales.js';
import { SURF_HEX } from '../../../comun/parque/medidas.js';

const nucleoMat = charMat(0x0c0f17, 0.45, 0.45);
const antirockerMat = charMat(0x39445a, 0.42, 0.1);
const extruir = (forma, depth, bisel, segmentos = 1) => new THREE.ExtrudeGeometry(forma, { depth, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: segmentos, curveSegments: 8 });

// Dos paredes con ventanas y un arco despejado al centro, donde calza la baranda
export function armarFrame(root) {
  const pared = new THREE.Shape();
  pared.moveTo(-0.108, -0.114); pared.lineTo(0.158, -0.114);
  pared.quadraticCurveTo(0.166, -0.150, 0.158, -0.176); pared.quadraticCurveTo(0.150, -0.196, 0.132, -0.196); pared.lineTo(0.094, -0.196);
  pared.quadraticCurveTo(0.070, -0.194, 0.060, -0.176); pared.quadraticCurveTo(0.050, -0.160, 0.025, -0.160);
  pared.quadraticCurveTo(0.000, -0.160, -0.010, -0.176); pared.quadraticCurveTo(-0.020, -0.194, -0.044, -0.196); pared.lineTo(-0.082, -0.196);
  pared.quadraticCurveTo(-0.100, -0.196, -0.108, -0.176); pared.quadraticCurveTo(-0.116, -0.150, -0.108, -0.114);
  [[-0.092, -0.046], [0.096, 0.142]].forEach(([a, b]) => {
    const v = new THREE.Path();
    v.moveTo(a, -0.128); v.lineTo(b, -0.128); v.lineTo(b - 0.006, -0.146); v.lineTo(a + 0.006, -0.146); v.closePath();
    pared.holes.push(v);
  });
  const geo = extruir(pared, 0.008, 0.0015);
  geo.translate(0, 0, -0.004);
  geo.rotateY(-Math.PI / 2);
  [-0.0195, 0.0195].forEach(x => {
    const m = new THREE.Mesh(geo, skateFrameMat);
    m.position.x = x;
    m.castShadow = true;
    root.add(m);
  });
  const puente = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.016, 0.258), skateFrameMat);
  puente.position.set(0, -0.120, 0.025);
  root.add(puente);
}

// Dos ruedas que giran y dos antirockers fijas, con sus ejes
export function armarRuedas(root) {
  const torno = (pts, n) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n); g.rotateZ(Math.PI / 2); return g; };
  const cilindro = (r, h, n) => { const g = new THREE.CylinderGeometry(r, r, h, n); g.rotateZ(Math.PI / 2); return g; };
  const goma = torno([[0.019, -0.0125], [0.029, -0.0125], [0.0345, -0.008], [0.036, 0], [0.0345, 0.008], [0.029, 0.0125], [0.019, 0.0125]], 24);
  const nucleo = cilindro(0.0200, 0.0225, 14), eje = cilindro(0.0062, 0.052, 8), rayo = new THREE.BoxGeometry(0.0245, 0.032, 0.0065);
  const wheels = [];
  [-0.088, 0.138].forEach(z => {
    const wg = new THREE.Group();
    wg.position.set(0, -0.184, z);
    const llanta = new THREE.Mesh(goma, skateWheelMat);
    llanta.castShadow = true;
    wg.add(llanta, new THREE.Mesh(nucleo, nucleoMat));
    [0, 1, 2].forEach(i => { const r = new THREE.Mesh(rayo, hardwareMetalMat); r.rotation.x = i * Math.PI / 3; wg.add(r); });
    root.add(wg);
    wheels.push(wg);
    const e = new THREE.Mesh(eje, hardwareMetalMat);
    e.position.set(0, -0.184, z);
    root.add(e);
  });
  const chica = torno([[0.008, -0.010], [0.019, -0.010], [0.022, -0.005], [0.022, 0.005], [0.019, 0.010], [0.008, 0.010]], 14);
  [-0.028, 0.078].forEach(z => {
    const a = new THREE.Mesh(chica, antirockerMat), e = new THREE.Mesh(eje, hardwareMetalMat);
    a.position.set(0, -0.172, z); e.position.set(0, -0.172, z);
    root.add(a, e);
  });
  return wheels;
}

/* Las 5 superficies de contacto. El punto donde apoya cada una es el de getLocalContactOffset (patines.js):
   si cambia una forma, su cara de abajo tiene que seguir pasando por ahí. */
export function armarPlacas(root, lado) {
  const mat = hex => charMat(hex, 0.45, 0, { emissive: hex, emissiveIntensity: 0.22, tinte: 0.2 });
  const plates = {};
  // Soul (afuera, más ancha) y negativa (adentro): media suela cada una, espejadas en 2D para no invertir las caras
  const media = (dir, a, ini, fin) => {
    const s = new THREE.Shape();
    s.moveTo(0, ini); s.quadraticCurveTo(dir * a * 0.80, ini, dir * a * 0.94, ini + 0.030);
    s.quadraticCurveTo(dir * a * 1.10, 0.030, dir * a * 0.86, fin - 0.040); s.quadraticCurveTo(dir * a * 0.62, fin, 0, fin); s.closePath();
    const g = extruir(s, 0.018, 0.003, 2);
    g.rotateX(Math.PI / 2);
    return g;
  };
  const placa = (nombre, geo, x) => {
    const m = plates[nombre] = new THREE.Mesh(geo, mat(SURF_HEX[nombre]));
    m.position.set(x, -0.103, 0.004);
    m.castShadow = true;
    root.add(m);
  };
  placa('soul', media(lado, 0.045, -0.112, 0.170), lado * 0.044);
  placa('negative', media(-lado, 0.032, -0.104, 0.158), -lado * 0.044);

  // H-block: la silla del centro, con su arco tocando justo la baranda
  const silla = new THREE.Shape();
  silla.moveTo(-0.034, -0.150); silla.lineTo(0.034, -0.150); silla.lineTo(0.032, -0.182);
  silla.quadraticCurveTo(0, -0.170, -0.032, -0.182); silla.closePath();
  const sillaGeo = extruir(silla, 0.044, 0.002);
  sillaGeo.translate(0, 0, -0.022);
  sillaGeo.rotateY(-Math.PI / 2);
  plates.hblock = new THREE.Mesh(sillaGeo, mat(SURF_HEX.hblock));
  plates.hblock.position.set(0, 0, 0.025);
  root.add(plates.hblock);

  const canal = new THREE.Shape();
  canal.moveTo(-0.054, -0.123); canal.lineTo(0.054, -0.123); canal.lineTo(0.046, -0.157);
  canal.quadraticCurveTo(0, -0.147, -0.046, -0.157); canal.closePath();
  const canalGeo = extruir(canal, 0.018, 0.002);
  canalGeo.translate(0, 0, -0.009);
  canalGeo.rotateY(-Math.PI / 2);
  ['grove_ext', 'grove_int'].forEach((nombre, i) => {
    plates[nombre] = new THREE.Mesh(i ? canalGeo.clone() : canalGeo, mat(SURF_HEX[nombre]));
    plates[nombre].position.set((i ? -1 : 1) * lado * 0.035, 0, 0.025);
    root.add(plates[nombre]);
  });
  return plates;
}
