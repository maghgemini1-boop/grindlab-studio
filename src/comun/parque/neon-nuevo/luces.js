/* Los cuatro ambientes de Localhost Skatepub. El cielo casi no se ve: lo que cambia es la luz que se cuela entre las pasarelas.
   local: lo propio de este lugar (ver pintarMateriales) */
const foco = (x, y, r, rgb, a, b) => [x, y, r, `rgba(${rgb},${a})`, `rgba(${rgb},${b})`];
const nubes = (a, b, c) => [a, b, c].map(rgb => `rgba(${rgb},0.03)`);
export const LUCES_LOCALHOST = {
  neon: { // casi negro: alumbran los neones, el bar y las ventanas
    exposicion: 1.24, bruma: [0x080a14, 0.0125], hemi: [0x8aa0e8, 0x1a1030, 1.25], principal: [0xe4ecff, 2.9], contraluz: [0x19e3ff, 1.1], lateral: [0xff2fa8, 22], relleno: [0x19e3ff, 16],
    local: { techo: 0x080a14 },
    cielo: { cielo: [[0, '#070812'], [0.5, '#0c0d1c'], [1, '#05060c']], colorNubes: nubes('255,47,168', '255,179,71', '148,120,184') },
    reflejos: { cielo: [[0, '#04060e'], [0.34, '#0c1224'], [0.47, '#1a1634'], [0.52, '#1c1128'], [0.58, '#080a14'], [1, '#030409']],
      focos: [foco(240, 130, 95, '224,236,254', 0.7, 0.26), foco(140, 235, 100, '255,179,71', 0.75, 0.26), foco(460, 225, 110, '255,47,168', 0.8, 0.28), foco(680, 230, 100, '138,77,255', 0.75, 0.24), foco(900, 235, 100, '0,229,255', 0.75, 0.24)] }
  },
  noir: { // sin color: foco blanco, sombras duras y el neón apenas teñido
    exposicion: 1.1, bruma: [0x0a0b0e, 0.0135], hemi: [0xa9b2c0, 0x0c0c10, 0.95], principal: [0xfff6e6, 5.2], contraluz: [0xdfe8f5, 2.8], lateral: [0xff2438, 14], relleno: [0xc3cedb, 7],
    local: { techo: 0x0a0b0e, gris: 0.82, neon: 0.8, ventanas: 0.3 },
    cielo: { cielo: [[0, '#040405'], [0.5, '#101114'], [1, '#050506']], colorNubes: nubes('200,205,215', '255,60,70', '160,165,175') },
    reflejos: { cielo: [[0, '#050506'], [0.34, '#121317'], [0.47, '#24262b'], [0.58, '#0d0d10'], [1, '#050506']], focos: [foco(240, 130, 105, '255,250,240', 0.9, 0.36), foco(760, 140, 100, '235,240,248', 0.75, 0.3), foco(460, 228, 110, '255,36,56', 0.7, 0.2)] }
  },
  ocaso: { // el último sol entra de lado, entre los edificios
    exposicion: 1.16, bruma: [0x3a1c30, 0.0105], hemi: [0xffbfa2, 0x3a2148, 2.3], principal: [0xffb87c, 5.6], contraluz: [0xff7f86, 3.4], lateral: [0xff4d9a, 18], relleno: [0xff9a4a, 14],
    local: { techo: 0x5a2a42, neon: 0.9, ventanas: 0.5 },
    cielo: { cielo: [[0, '#3b1f52'], [0.4, '#8f3560'], [0.485, '#f0744f'], [0.52, '#ffb060'], [0.56, '#5b2a40'], [1, '#1a0f1c']], colorNubes: nubes('255,140,90', '120,50,110', '255,190,130') },
    reflejos: { cielo: [[0, '#22163f'], [0.3, '#5a2a5e'], [0.46, '#c05a4a'], [0.52, '#e8985a'], [0.58, '#3f2036'], [1, '#160d18']], focos: [foco(300, 232, 170, '255,180,90', 0.9, 0.42), foco(240, 130, 105, '255,210,170', 0.6, 0.26), foco(700, 230, 120, '255,80,140', 0.7, 0.26)] }
  },
  luna: { // la más clara: ideal para estudiar los pies
    exposicion: 1.3, bruma: [0x16213a, 0.0095], hemi: [0xb6cef5, 0x28314a, 2.6], principal: [0xf1f6ff, 5.4], contraluz: [0xa8ccff, 2.6], lateral: [0xa99bff, 12], relleno: [0xa5d3ff, 14],
    local: { techo: 0x1c2a48, neon: 0.95, ventanas: 0.55 },
    cielo: { cielo: [[0, '#16294f'], [0.5, '#2f4a78'], [1, '#0a0f1b']], colorNubes: nubes('170,200,255', '140,150,220', '210,225,255') },
    reflejos: { cielo: [[0, '#101d3d'], [0.34, '#22386a'], [0.47, '#3c5a8c'], [0.58, '#141d30'], [1, '#0a101d']], focos: [foco(240, 110, 120, '245,250,255', 0.95, 0.44), foco(760, 140, 105, '200,220,255', 0.75, 0.32), foco(460, 228, 110, '170,150,255', 0.65, 0.24)] }
  }
};
