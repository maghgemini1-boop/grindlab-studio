// Wireless Skyhood: arma la azotea completa la primera vez que se visita
import * as THREE from 'three';
import { hayNovedad } from '../../base/novedades.js';
import { scene } from '../escena.js';
import { armarEstructura, aros, LUGARES, piso } from './estructura.js';
import { LUCES_AZOTEA } from './luces.js';
import { M, prepararMateriales } from './materiales.js';
import { sembrar, unir } from '../piezas/taller.js';
import { armarShow } from './show.js';
import { armarVista } from './vista.js';

export function armarAzotea() {
  sembrar(90417);
  prepararMateriales();
  const grupo = new THREE.Group(), estructura = new THREE.Group(), lejos = new THREE.Group();
  armarEstructura(estructura);
  unir(estructura);
  const vista = armarVista(lejos), { g: luz, chico, senal } = aros();
  grupo.add(estructura, lejos, luz);

  // Dron de vigilancia: da la vuelta por fuera del vidrio, sin apuro
  const dron = new THREE.Group();
  dron.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), M.piedra), new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.014, 8, 40), M.champana), new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), M.fria));
  dron.children[1].rotation.x = Math.PI / 2;
  dron.children[2].position.set(0, -0.02, 0.145);
  grupo.add(dron);
  scene.add(grupo);
  const show = hayNovedad('showDrones') ? armarShow(grupo) : null;

  return {
    id: 'azotea', grupo, lugares: LUGARES, piso, ambientes: LUCES_AZOTEA, lejos: 1700, flechas: [0xe9dcc4, 0.55],
    pintar(a) { vista.pintar(a); },
    mojar(cuanto) { M.piso.roughness = 1.12 - 0.62 * cuanto; M.piso.envMapIntensity = 1 + 0.5 * cuanto; },
    animar(t) {
      vista.animar(t);
      if (show) show(t);
      luz.position.y = 8.4 + Math.sin(t * 0.5) * 0.12;
      chico.rotation.set(Math.PI / 2 + Math.sin(t * 0.31) * 0.10, Math.cos(t * 0.27) * 0.10, 0);
      const u = (t % 7) / 3.4; // cada tanto, una señal
      senal.visible = u < 1;
      senal.scale.setScalar(5.6 + u * 26);
      senal.material.opacity = 0.34 * (1 - u) ** 2;
      const a = t * 0.045, x = 34 * Math.cos(a), z = 26 * Math.sin(a);
      dron.position.set(x, 2.5 + Math.sin(t * 0.8) * 0.18, z);
      dron.rotation.y = Math.atan2(-x, -z) + Math.sin(t * 0.4) * 0.5;
      M.agua.userData.ondas.offset.set(t * 0.010, t * 0.006);
    }
  };
}
