// Flechas, sombra y luces sobre el lugar donde se patina
import { fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { arrowGroup } from '../../../comun/parque/flechas.js';
import { getActiveGroundY, infoDe } from '../../../comun/parque/medidas.js';
import { avanceEn, carrilDe } from './fases.js';

const FLECHAS_Z = -7.8, FLECHAS_Z_KINK = -9.6;
export function alumbrarSpot({ p, spot, lado, piso }) {
  const info = infoDe(spot), z = avanceEn(p, spot), x = info.centerX, flechas = info.isKink ? FLECHAS_Z_KINK : FLECHAS_Z;
  arrowGroup.position.set(carrilDe(spot, lado) - (info.libre ? 0 : lado * 0.63), getActiveGroundY(flechas, spot), flechas);
  keyLight.position.set(x - 4.6, piso + 9, z + 4.4);
  keyLight.target.position.set(x, piso, z);
  keyLight.target.updateMatrixWorld();
  neonMagentaLight.position.set(x + 4.5, piso + 3.6, z + 2.6);
  fillLight.position.set(x - 4.5, piso + 2.8, z + 3.4);
}
