/* La única puerta a los signos. CONGELADO. Nadie más escribe un `-pie *` a mano.
   Avance +z, izquierda del que avanza +x, arriba +y.
   pie: 1 regular, -1 goofy. Las puntas de los pies van hacia -pie en x, y los talones hacia +pie.
   lado: getSideSign(). 1 = el obstáculo está hacia +x.
   Los giros se dan en grados y con nombre de skate (+ frontside, + kickflip, + nariz hacia el obstáculo); salen en grados del mundo.
   Se interpolan los ÁNGULOS y se arma el cuaternión en cada cuadro. Nunca slerp para la tabla: borra las vueltas enteras. */
export const RAD = Math.PI / 180;

export const giroPiso = (cuerpo, shove, pie) => pie * (cuerpo + shove);
export const flipDe = (vueltas, pie) => -pie * vueltas * 360;
export const giroApoyo = (giro, lado) => lado * giro;
export const ladeoApoyo = (ladea, lado) => lado * ladea;          // + = baja el canto por donde se llega, y sube el otro
export const giroCadera = (giroCuerpo, pie) => -pie * 90 + giroCuerpo;
export const giroDelPie = (gira, pie) => pie * (gira - 90);      // gira: + abre la punta del pie hacia la nariz
export const haciaPuntas = (metros, pie) => -pie * metros;       // en la x de la tabla. Negativo = hacia los talones
export const ladeoANariz = (grados, pie) => -pie * grados;       // ladear el cuerpo (z de cadera o torso) hacia la nariz
export const abreAlAvance = (grados, pie) => pie * grados;       // girar cadera, pecho o cabeza hacia la nariz
export const esFrontside = (pie, lado) => lado === -pie;
export const ledgeSideDe = (cara, pie) => (((cara === 'bs') === (pie === 1)) ? 'left' : 'right');

// Orientación de la tabla. En radianes del mundo; cabeceo + = nariz arriba. euler y quat los pone quien llama, para no crear nada
export const orientar = (quat, euler, giro, cabeceo, flip = 0) => quat.setFromEuler(euler.set(-cabeceo, giro, flip, 'YXZ'));
