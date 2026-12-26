// Los cuatro ambientes del menú, en versión subterránea: cambian la niebla, el agua y el tono de los faroles
const foco = (x, y, r, rgb, a, b) => [x, y, r, `rgba(${rgb},${a})`, `rgba(${rgb},${b})`];
const tibio = [foco(240, 120, 120, '255,190,110', 1, 0.45), foco(760, 130, 120, '255,170,80', 1, 0.42)], toxico = [foco(120, 235, 140, '110,255,90', 0.9, 0.3), foco(520, 232, 150, '120,255,100', 0.9, 0.3), foco(900, 236, 130, '255,150,60', 0.8, 0.28)];
export const LUCES_SUBTERRANEO = {
  neon: { // la propia: niebla verde tóxica contra el ámbar de las tiendas
    exposicion: 1.22, bruma: [0x236b30, 0.0158], hemi: [0xbfa28c, 0x2a2420, 1.0], principal: [0xffc890, 4.0], contraluz: [0xb8e07a, 0.55], lateral: [0xff9238, 40], relleno: [0xffa850, 26],
    ciudad: { tinte: 0xffffff, fuerza: 1.15, luz: 1.2, agua: 0xc8ffb4, fondo: 0x4cbd44, alto: 0x0a2414, haz: 1 },
    reflejos: { cielo: [[0, '#0a0d0a'], [0.34, '#1a2218'], [0.48, '#4a4a26'], [0.53, '#5a3716'], [0.62, '#17110c'], [1, '#080706']], focos: [...tibio, ...toxico] }
  },
  noir: { // casi sin color: niebla gris y solo el ámbar encendido
    exposicion: 1.14, bruma: [0x4e554f, 0.0185], hemi: [0xb0b2aa, 0x26281f, 1.0], principal: [0xfff0dc, 4.6], contraluz: [0xd5e2d6, 1.6], lateral: [0xffa04a, 24], relleno: [0xd9d4c8, 9],
    ciudad: { tinte: 0xd9d2c6, fuerza: 0.85, luz: 1.15, agua: 0xa9b8a4, fondo: 0x7c857c, alto: 0x121412, haz: 0.6 },
    reflejos: { cielo: [[0, '#080908'], [0.34, '#1d201d'], [0.48, '#5a605a'], [0.53, '#3a2e20'], [1, '#070706']], focos: tibio }
  },
  ocaso: { // hora de cierre: todo dorado, y el verde queda solo en el agua
    exposicion: 1.18, bruma: [0x9a5a22, 0.0150], hemi: [0xffd2a0, 0x4a3018, 1.9], principal: [0xffc98a, 4.6], contraluz: [0xffa050, 1.6], lateral: [0xff8a34, 28], relleno: [0xffb060, 18],
    ciudad: { tinte: 0xffe2bc, fuerza: 1.2, luz: 1.4, agua: 0xd8ff9c, fondo: 0xe08c38, alto: 0x2c1608, haz: 0.9 },
    reflejos: { cielo: [[0, '#1a0d05'], [0.34, '#4a2810'], [0.48, '#d08038'], [0.53, '#7a4418'], [1, '#120a05']], focos: tibio }
  },
  luna: { // la más clara, con menos niebla: ideal para estudiar los pies
    exposicion: 1.34, bruma: [0x4f8f6a, 0.0095], hemi: [0xe6e8d2, 0x4a604c, 2.5], principal: [0xfff4e2, 5.0], contraluz: [0xa8ffc0, 1.4], lateral: [0xffc07a, 16], relleno: [0xffe0b8, 16],
    ciudad: { tinte: 0xf4fff0, fuerza: 1.75, luz: 1.3, agua: 0xc8ffc0, fondo: 0x86cf9c, alto: 0x1e4632, haz: 0.7 },
    reflejos: { cielo: [[0, '#12241a'], [0.34, '#2f5a40'], [0.48, '#8fc49a'], [0.53, '#6a5a38'], [1, '#10160f']], focos: [...tibio, ...toxico] }
  }
};
