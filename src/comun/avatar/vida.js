/* Vida: lo que el cuerpo agrega por su cuenta mientras la animación se reproduce. La cabeza, el torso y los
   brazos siguen a la pose con resortes (llegan un poco tarde y rebotan apenas), el cuerpo respira y corrige
   el equilibrio. Se suma sobre la pose del cuadro y nunca toca cadera, piernas ni patines.
   Uso: empezarVida() en cada cuadro que se reproduce y terminarVida() al final. Entra y sale de a poco: parte
   y termina en 0 en cada vuelta, y al pausar se desvanece con calmarVida(). */
import * as THREE from 'three';
import { smoothstep, topeSuave } from '../util/matematica.js';
import { chestPivot, headPivot, pelvisGroup, waistPivot } from './esqueleto.js';

/* Resorte amortiguado, resuelto en forma exacta para una meta que se mueve parejo durante el cuadro:
   da lo mismo a 30, 60 o 120 cuadros por segundo. */
function crearResorte(frecuencia, amortiguacion) {
  const w = frecuencia * Math.PI * 2, z = amortiguacion, wd = w * Math.sqrt(1 - z * z);
  let valor = 0, vel = 0, metaPrevia = 0, separacion = 0;
  return {
    reiniciar(meta) { valor = metaPrevia = meta; vel = separacion = 0; },
    // Avanza dt segundos hacia la meta y devuelve cuánto se separa de ella (con dt = 0, lo mismo que la última vez)
    seguir(meta, dt) {
      if (!dt) return separacion;
      const velMeta = (meta - metaPrevia) / dt, atraso = 2 * z * velMeta / w; // lo que se queda atrás siguiéndola
      const x = valor - metaPrevia + atraso, v = vel - velMeta;
      const e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt), k = (v + z * w * x) / wd;
      const separa = e * (x * c + k * s) - atraso;
      vel = e * (v * c - (z * w * k + wd * x) * s) + velMeta;
      metaPrevia = meta;
      valor = meta + separa;
      return (separacion = separa);
    }
  };
}

const torso = { inclina: crearResorte(3.4, 0.5), gira: crearResorte(3.0, 0.5), ladea: crearResorte(2.6, 0.45) };
const cabeza = { inclina: crearResorte(3.8, 0.5), gira: crearResorte(3.2, 0.55), ladea: crearResorte(3.0, 0.5) };
const altura = crearResorte(3.2, 0.42); // peso colgando de la cadera: se atrasa al caer y al subir
const crearMano = f => ['x', 'y', 'z'].map(() => crearResorte(f, 0.45));
const manos = [crearMano(3.6), crearMano(3.3)]; // no van calcadas una de la otra

const ENTRA = 0.28, SALE = 0.3, ORILLA = 0.045; // segundos en aparecer y en irse; parte de la vuelta en que se guarda
let activa = false, nueva = true, paso = 0, clave = '', ultimoP = 0, tiempo = 0, equilibrio = 0, peso = 0;
let despierta = 0, fuerza = 0; // cuánto lleva encendida (0 a 1) y cuánto se nota en este cuadro

/* dt: segundos desde el cuadro anterior. momento: posición en la vuelta (0 a 1), siempre avanza; si salta o
   retrocede, o cambia queSeVe, los resortes parten de cero desde la pose nueva.
   Con dt = 0 se está redibujando: si es el mismo momento conserva el último desfase; si no, queda apagada. */
export function empezarVida(dt, momento, queSeVe) {
  const sigue = activa && queSeVe === clave;
  if (dt > 0) {
    nueva = !sigue || momento < ultimoP || momento - ultimoP > 0.06;
    despierta = Math.min(1, (nueva ? 0 : despierta) + dt / ENTRA);
    activa = true;
  } else if (!sigue || momento !== ultimoP) { apagarVida(); return; }
  paso = Math.min(dt, 0.1);
  clave = queSeVe;
  ultimoP = momento;
  tiempo = (tiempo + paso) % 3600;
  fuerza = smoothstep(0, 1, despierta) * smoothstep(0, ORILLA, momento) * (1 - smoothstep(1 - ORILLA, 1, momento));
}
export function apagarVida() { activa = false; despierta = 0; }
// En pausa, una vez por cuadro: la va apagando. Devuelve true mientras haya que redibujar.
export function calmarVida(dt) {
  if (!activa) return false;
  despierta -= dt / SALE;
  if (despierta <= 0) apagarVida();
  return true;
}

const seguir = (r, meta, tope) => {
  if (nueva) r.reiniciar(meta);
  return topeSuave(r.seguir(meta, paso), tope) * fuerza;
};

// Después de poner cadera, torso y cabeza. apoyo: 0 = rodando, 1 = sobre el spot (ahí corrige más el equilibrio)
export function vidaTorso(apoyo) {
  if (!activa) return;
  const w = waistPivot.rotation, c = chestPivot.rotation, h = headPivot.rotation;
  peso = seguir(altura, pelvisGroup.position.y, 0.09);
  equilibrio = (Math.sin(tiempo * 2.3) + 0.6 * Math.sin(tiempo * 3.9 + 1.1)) * (0.35 + 0.65 * apoyo) * fuerza;
  const aire = Math.sin(tiempo * 2.2) * fuerza; // respiración, unas 21 por minuto
  const inclina = seguir(torso.inclina, w.x + c.x, 0.12) * 0.55 - peso * 0.95 + aire * 0.010;
  const gira = seguir(torso.gira, w.y + c.y, 0.16) * 0.5;
  const ladea = seguir(torso.ladea, w.z + c.z, 0.10) * 0.6 + equilibrio * 0.012;
  const cabX = seguir(cabeza.inclina, h.x, 0.14) * 0.5 - peso * 1.1 - inclina * 0.55 - aire * 0.004;
  const cabY = seguir(cabeza.gira, h.y, 0.20) * 0.5 - gira * 0.4 + Math.sin(tiempo * 0.9 + 0.7) * 0.018 * fuerza;
  const cabZ = seguir(cabeza.ladea, h.z, 0.10) * 0.5 - ladea * 0.8;
  w.x += inclina * 0.4; c.x += inclina * 0.6;
  w.y += gira * 0.35; c.y += gira * 0.65;
  w.z += ladea * 0.45; c.z += ladea * 0.55;
  h.x += cabX; h.y += cabY; h.z += cabZ;
}

// mano: posición respecto del hombro. lado: 1 izquierda, -1 derecha
export function vidaMano(lado, mano) {
  if (!activa) return;
  const [rx, ry, rz] = manos[lado === 1 ? 0 : 1];
  const { x, y, z } = mano;
  mano.x += seguir(rx, x, 0.075) * 0.7;
  mano.y += seguir(ry, y, 0.075) * 0.7 + peso * 0.55 + equilibrio * lado * 0.011 + Math.sin(tiempo * 2.2 - 0.4) * 0.003 * fuerza;
  mano.z += seguir(rz, z, 0.075) * 0.7 + Math.sin(tiempo * 1.7 + lado) * 0.004 * fuerza;
}

// Al terminar el cuadro
export function terminarVida() { nueva = false; }
