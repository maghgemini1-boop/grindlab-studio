// Los mismos cuatro ambientes del menú, pero vistos desde arriba: aire limpio, cielo grande y luz cálida en la azotea
const foco = (x, y, r, rgb, a, b) => [x, y, r, `rgba(${rgb},${a})`, `rgba(${rgb},${b})`];
export const LUCES_AZOTEA = {
  neon: { // noche clara: el neón queda abajo y tiñe la bruma
    exposicion: 1.2, bruma: [0x1f1d40, 0.00235], hemi: [0xaebfe6, 0x3a2f45, 1.75], principal: [0xeaf0ff, 3.9], contraluz: [0x9ccfff, 2.9],
    lateral: [0xffc890, 17], relleno: [0xffdcb4, 9],
    ciudad: { tinte: 0xffffff, fachada: 1.55, vidrio: 1.7, brillo: 1, bruma: 0x8a4fb0, espesor: 1, horizonte: [0x9a5c92, 0.40], estrellas: 0.8, astro: [330, 300, -800, 26, 0xe8efff, 0.20] },
    cielo: { cielo: [[0, '#03050f'], [0.30, '#070c20'], [0.44, '#101838'], [0.492, '#1f2048'], [0.51, '#1f1d40'], [1, '#1f1d40']] },
    reflejos: { cielo: [[0, '#060a1a'], [0.34, '#121a38'], [0.48, '#3a3160'], [0.52, '#241c34'], [0.6, '#14141f'], [1, '#0a0a12']],
      focos: [foco(250, 96, 120, '255,226,186', 1, 0.42), foco(770, 110, 120, '236,243,255', 0.95, 0.36), foco(130, 236, 130, '150,110,255', 0.7, 0.22), foco(500, 236, 150, '255,190,130', 0.75, 0.24), foco(880, 236, 130, '90,190,255', 0.7, 0.22)] }
  },
  noir: { // sin color: luz de luna, bruma gris y las líneas de luz del parque
    exposicion: 1.12, bruma: [0x1c1e23, 0.0028], hemi: [0xb4bbc6, 0x1c1c20, 1.15], principal: [0xfff8ea, 5.4], contraluz: [0xdfe8f5, 3.4],
    lateral: [0xffe3c2, 12], relleno: [0xc9d3e0, 9],
    ciudad: { tinte: 0xb9bdc6, fachada: 1.3, vidrio: 1.5, brillo: 0.62, calles: 0xc9c4bd, bruma: 0x6d7078, espesor: 1.1, horizonte: [0x8d9096, 0.42], estrellas: 0.45, astro: [360, 250, -800, 30, 0xf6f3ea, 0.26] },
    cielo: { cielo: [[0, '#050506'], [0.32, '#0e0f12'], [0.45, '#191b1f'], [0.492, '#23252a'], [0.51, '#1c1e23'], [1, '#1c1e23']] },
    reflejos: { cielo: [[0, '#08080a'], [0.34, '#17181c'], [0.48, '#303238'], [0.52, '#1c1c20'], [1, '#08080a']],
      focos: [foco(250, 96, 120, '255,248,236', 1, 0.42), foco(770, 110, 120, '236,240,246', 0.95, 0.36), foco(500, 236, 150, '220,224,232', 0.6, 0.2)] }
  },
  ocaso: { // el sol se pone sobre un mar de bruma
    exposicion: 1.14, bruma: [0xb8616a, 0.00215], hemi: [0xffcdb0, 0x5d3a5c, 2.7], principal: [0xffc890, 5.6], contraluz: [0xff8f86, 3.6],
    lateral: [0xff9a6a, 16], relleno: [0xffb37a, 12],
    ciudad: { tinte: 0xffa38e, fachada: 3.4, vidrio: 3.0, brillo: 0.85, calles: 0xffb79a, bruma: 0xff9c84, espesor: 1.35, horizonte: [0xff8a52, 0.55], estrellas: 0, astro: [330, 52, -880, 46, 0xffe3ae, 0.75] },
    cielo: { cielo: [[0, '#1d1a4a'], [0.22, '#45306f'], [0.36, '#93467c'], [0.45, '#e0706a'], [0.488, '#ffac6c'], [0.505, '#d97a68'], [0.53, '#b8616a'], [1, '#b8616a']] },
    reflejos: { cielo: [[0, '#2a2358'], [0.30, '#74407c'], [0.46, '#f08a68'], [0.51, '#ffc27c'], [0.57, '#6d3a50'], [1, '#2a1a2a']],
      focos: [foco(300, 232, 190, '255,205,130', 1, 0.5), foco(250, 96, 120, '255,224,190', 0.7, 0.3), foco(740, 230, 130, '255,120,130', 0.8, 0.3)] }
  },
  luna: { // luna llena: la más clara, ideal para estudiar los pies
    exposicion: 1.18, bruma: [0x3c5180, 0.0020], hemi: [0xc6d8fa, 0x46506c, 2.7], principal: [0xf4f8ff, 5.0], contraluz: [0xb4d2ff, 2.8],
    lateral: [0xffdcb4, 10], relleno: [0xcfe2ff, 13],
    ciudad: { tinte: 0xb9ceff, fachada: 3.2, vidrio: 3.0, brillo: 0.9, bruma: 0x9db6e6, espesor: 1.2, horizonte: [0x9fbcf0, 0.40], estrellas: 0.9, astro: [360, 235, -800, 46, 0xf7faff, 0.36] },
    cielo: { cielo: [[0, '#081230'], [0.28, '#10244c'], [0.42, '#223c6e'], [0.488, '#48659a'], [0.51, '#3c5180'], [1, '#3c5180']] },
    reflejos: { cielo: [[0, '#14264c'], [0.34, '#2c4a80'], [0.48, '#6684b8'], [0.52, '#3c4d70'], [1, '#121b30']],
      focos: [foco(240, 96, 130, '248,251,255', 1, 0.5), foco(770, 120, 110, '255,232,204', 0.8, 0.3), foco(500, 236, 150, '190,210,255', 0.7, 0.26)] }
  }
};
