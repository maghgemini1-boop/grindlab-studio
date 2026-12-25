// Los 16 trucos base: poses, nombres y textos
export const DIFFICULTY_META = {
  basico:     { label: 'Básico',     short: 'BÁS', badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', pillCls: 'bg-emerald-500 text-slate-950 font-bold' },
  intermedio: { label: 'Intermedio', short: 'INT', badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',       pillCls: 'bg-amber-500 text-slate-950 font-bold' },
  avanzado:   { label: 'Avanzado',   short: 'AVA', badgeCls: 'bg-rose-500/15 text-rose-300 border-rose-500/30',          pillCls: 'bg-rose-500 text-white font-bold' },
  pro:        { label: 'Pro',        short: 'PRO', badgeCls: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30', pillCls: 'bg-fuchsia-500 text-white font-bold' }
};

export const TRICKS = {
  soul: {
    id: 'soul', name: 'Soul', family: 'soul', difficulty: 'basico', facing: 'forward', calibrated: true,
    note: 'Pie trasero plano en Soul cargando peso bajo la cadera; pierna delantera en H-Block con puntera elevada (Toe-Up).',
    ledgeFoot: { pos: 'back', surface: 'soul', angle: 'plano' },
    outerFoot: { pos: 'front', surface: 'hblock', angle: 'toeup' },
    pose: {
      ledgeFoot: { surface: 'soul', z: -0.07, x: 0.01, y: 0, yaw: 1, pitch: 0, roll: 0 },
      outerFoot: { surface: 'hblock', z: 0.71, x: 0, y: 0, yaw: -73, pitch: -24, roll: 21 },
      body: { pelvisY: 1.21, pelvisX: -0.08, torsoYaw: 0, torsoLean: 24, torsoOffsetY: 0.01, kneeSpread: 0.16, armStyle: 'soul' }
    }
  },
  mizou: {
    id: 'mizou', name: 'Mizou', family: 'soul', difficulty: 'basico', facing: 'open', calibrated: true,
    note: 'Pie delantero plano en Soul con rodilla flectada ~90°; pie trasero atrás en H-Block abierto hacia afuera, pecho abierto y brazos en equilibrio.',
    ledgeFoot: { pos: 'front', surface: 'soul', angle: 'backlean' },
    outerFoot: { pos: 'back', surface: 'hblock', angle: 'toedown' },
    pose: {
      ledgeFoot: { surface: 'soul', z: 0.34, x: 0.01, y: 0, yaw: 0, pitch: 0, roll: 27 },
      outerFoot: { surface: 'hblock', z: -0.58, x: 0, y: 0, yaw: 76, pitch: 16, roll: 38 },
      body: { pelvisY: 1.17, pelvisX: -0.01, torsoYaw: 7, torsoLean: 12, kneeSpread: 0.50, armStyle: 'balance' }
    }
  },
  acid: {
    id: 'acid', name: 'Acid', family: 'soul', difficulty: 'intermedio', facing: 'forward', calibrated: true,
    note: 'Piernas en "A": pie trasero plano en Soul; pie delantero en H-Block con puntera hacia abajo (Toe-Down) colgando fuera del borde.',
    ledgeFoot: { pos: 'back', surface: 'soul', angle: 'plano' },
    outerFoot: { pos: 'front', surface: 'hblock', angle: 'toedown' },
    pose: {
      ledgeFoot: { surface: 'soul', z: -0.26, x: 0.01, y: 0, yaw: 0, pitch: 0, roll: 4 },
      outerFoot: { surface: 'hblock', z: 0.43, x: 0, y: 0, yaw: 62, pitch: 28, roll: -42 },
      body: { pelvisY: 1.52, pelvisX: -0.10, pelvisZ: -0.27, torsoYaw: 1, torsoLean: 20, kneeSpread: 0.24, armStyle: 'soul' }
    }
  },
  pornstar: {
    id: 'pornstar', name: 'Pornstar', family: 'soul', difficulty: 'intermedio', facing: 'open', calibrated: true,
    note: 'Pie delantero en Soul; pie trasero estirado atrás bloqueando en Grove Interno / H-Block con inclinación interna.',
    ledgeFoot: { pos: 'front', surface: 'soul', angle: 'plano' },
    outerFoot: { pos: 'back', surface: 'grove_int', angle: 'fwdlean' },
    pose: {
      ledgeFoot: { surface: 'soul', z: 0.24, x: 0.01, y: 0, yaw: 2, pitch: 0, roll: 0 },
      outerFoot: { surface: 'grove_int', z: -0.42, x: -0.01, y: 0.03, yaw: -71, pitch: 10, roll: -42 },
      body: { pelvisY: 1.17, pelvisX: -0.02, torsoYaw: -10, torsoLean: 18, kneeSpread: 0.38, armStyle: 'mizou' }
    }
  },
  makio: {
    id: 'makio', name: 'Makio', family: 'soul', difficulty: 'basico', facing: 'forward', calibrated: true,
    note: 'Un solo pie apoyado en Soul sobre el borde absorbiendo el peso; el otro pie elevado limpiamente en el aire.',
    ledgeFoot: { pos: 'back', surface: 'soul', angle: 'plano' },
    outerFoot: { pos: 'air', surface: 'air', angle: 'plano' },
    pose: {
      ledgeFoot: { surface: 'soul', z: 0.02, x: 0.01, y: 0, yaw: 0, pitch: 0, roll: 0 },
      outerFoot: { surface: 'air', z: 0.14, x: -0.34, y: -0.01, yaw: 16, pitch: 15, roll: -12 },
      body: { pelvisY: 1.18, pelvisX: -0.06, torsoYaw: 18, torsoLean: 18, kneeSpread: 0.22, armStyle: 'mizou' }
    }
  },
  mistrial: {
    id: 'mistrial', name: 'Mistrial', family: 'soul', difficulty: 'avanzado', facing: 'open', calibrated: true,
    note: 'Pie delantero en Soul; pie trasero detrás bloqueando en Grove Externo / H-Block con boot-down hacia atrás tipo Royale.',
    ledgeFoot: { pos: 'front', surface: 'soul', angle: 'plano' },
    outerFoot: { pos: 'back', surface: 'grove_ext', angle: 'toedown' },
    pose: {
      ledgeFoot: { surface: 'soul', z: 0.34, x: 0.01, y: 0, yaw: 0, pitch: 1, roll: 0 },
      outerFoot: { surface: 'grove_ext', z: -0.17, x: 0, y: 0.02, yaw: 81, pitch: 24, roll: -29 },
      body: { pelvisY: 1.20, pelvisX: 0.01, torsoYaw: 56, torsoLean: 8, chestTwist: -45, outerKneeX: -0.20, outerKneeZ: -0.66, kneeSpread: 0.32, armStyle: 'mizou' }
    }
  },
  frontside: {
    id: 'frontside', name: 'Frontside', family: 'groove', difficulty: 'basico', facing: 'ledge', calibrated: true,
    note: 'Ambos pies en H-Block perpendiculares al cajón, pecho mirando hacia el cajón y rodillas flectadas.',
    ledgeFoot: { pos: 'back', surface: 'hblock', angle: 'fwdlean' },
    outerFoot: { pos: 'front', surface: 'hblock', angle: 'backlean' },
    pose: {
      ledgeFoot: { surface: 'hblock', z: -0.42, x: 0, y: 0, yaw: -90, pitch: 0, roll: -34 },
      outerFoot: { surface: 'hblock', z: 0.43, x: 0, y: 0, yaw: -90, pitch: 0, roll: 35 },
      body: { pelvisY: 1.14, pelvisX: -0.10, torsoYaw: -90, torsoLean: 18, kneeSpread: 0.24, armStyle: 'balance' }
    }
  },
  backside: {
    id: 'backside', name: 'Backside', family: 'groove', difficulty: 'basico', facing: 'open', calibrated: true,
    note: 'Ambos pies en H-Block perpendiculares, espalda hacia el cajón y pecho abierto hacia afuera.',
    ledgeFoot: { pos: 'front', surface: 'hblock', angle: 'toedown' },
    outerFoot: { pos: 'back', surface: 'hblock', angle: 'toedown' },
    pose: {
      ledgeFoot: { surface: 'hblock', z: 0.42, x: 0, y: 0, yaw: 90, pitch: 26, roll: -30 },
      outerFoot: { surface: 'hblock', z: -0.42, x: 0, y: 0, yaw: 90, pitch: 15, roll: 22 },
      body: { pelvisY: 1.14, pelvisX: 0.06, torsoYaw: 90, torsoLean: 16, ledgeKneeX: -0.54, outerKneeZ: -0.04, kneeSpread: 0.24, armStyle: 'balance' }
    }
  },
  royale: {
    id: 'royale', name: 'FS Royale', family: 'groove', difficulty: 'intermedio', facing: 'ledge', calibrated: true,
    note: 'Ambos pies en H-Block / Groves con fuerte inclinación boot-down hacia atrás del avance (Grove Ext. atrás, Grove Int. adelante).',
    ledgeFoot: { pos: 'back', surface: 'grove_ext', angle: 'backlean' },
    outerFoot: { pos: 'front', surface: 'grove_int', angle: 'backlean' },
    pose: {
      ledgeFoot: { surface: 'grove_ext', z: -0.17, x: 0, y: 0, yaw: -90, pitch: -6, roll: 36 },
      outerFoot: { surface: 'grove_int', z: 0.40, x: 0, y: 0, yaw: -90, pitch: 0, roll: 46 },
      body: { pelvisY: 1.19, pelvisX: -0.28, torsoYaw: -78, torsoLean: 24, kneeSpread: 0.28, armStyle: 'balance' }
    }
  },
  farv: {
    id: 'farv', name: 'FS Farv', family: 'groove', difficulty: 'intermedio', facing: 'ledge', calibrated: true,
    note: 'Fahrvergnügen: ambos pies en H-Block / Groves inclinados hacia adelante del avance (tucked) y postura compacta.',
    ledgeFoot: { pos: 'back', surface: 'grove_int', angle: 'fwdlean' },
    outerFoot: { pos: 'front', surface: 'grove_ext', angle: 'fwdlean' },
    pose: {
      ledgeFoot: { surface: 'grove_int', z: -0.28, x: 0, y: 0, yaw: -90, pitch: 0, roll: -46 },
      outerFoot: { surface: 'grove_ext', z: 0.28, x: 0, y: 0, yaw: -90, pitch: 0, roll: -46 },
      body: { pelvisY: 1.14, pelvisX: -0.12, torsoYaw: -59, torsoLean: 24, outerKneeZ: 0.26, kneeSpread: 0.20, armStyle: 'balance' }
    }
  },
  unity: {
    id: 'unity', name: 'FS Unity', family: 'groove', difficulty: 'avanzado', facing: 'ledge', calibrated: true,
    note: 'Piernas cruzadas sobre el coping con inclinación Boot Atrás tipo Royale y cadera baja.',
    ledgeFoot: { pos: 'crossed', surface: 'grove_ext', angle: 'backlean' },
    outerFoot: { pos: 'back', surface: 'grove_int', angle: 'fwdlean' },
    pose: {
      ledgeFoot: { surface: 'grove_ext', z: 0.14, x: 0, y: 0, yaw: -90, pitch: 0, roll: 42 },
      outerFoot: { surface: 'grove_int', z: -0.37, x: 0, y: 0, yaw: -90, pitch: 0, roll: -24 },
      body: { pelvisY: 1.21, pelvisX: -0.14, pelvisZ: -0.07, torsoYaw: -51, torsoLean: 22, kneeSpread: -0.10, armStyle: 'compact' }
    }
  },
  savannah: {
    id: 'savannah', name: 'FS Savannah', family: 'groove', difficulty: 'pro', facing: 'ledge', calibrated: true,
    note: 'Piernas cruzadas (Back Unity) con inclinación Boot Adel., deslizando compacto sobre el coping.',
    ledgeFoot: { pos: 'crossed', surface: 'grove_int', angle: 'backlean' },
    outerFoot: { pos: 'back', surface: 'grove_ext', angle: 'fwdlean' },
    pose: {
      ledgeFoot: { surface: 'grove_int', z: 0.31, x: 0, y: 0, yaw: -90, pitch: 0, roll: 57 },
      outerFoot: { surface: 'grove_ext', z: -0.34, x: 0, y: 0, yaw: -90, pitch: 0, roll: -42 },
      body: { pelvisY: 1.19, pelvisX: -0.12, torsoYaw: -115, torsoLean: 22, chestTwist: 13, kneeSpread: -0.10, armStyle: 'compact' }
    }
  },
  backslide: {
    id: 'backslide', name: 'FS Backslide', family: 'groove', difficulty: 'avanzado', facing: 'ledge', calibrated: true,
    note: 'Un pie atrás trabado en Grove Externo con boot-down hacia atrás; el otro pie elevado en el aire.',
    ledgeFoot: { pos: 'back', surface: 'grove_ext', angle: 'backlean' },
    outerFoot: { pos: 'air', surface: 'air', angle: 'plano' },
    pose: {
      ledgeFoot: { surface: 'grove_ext', z: -0.12, x: 0, y: -0.01, yaw: -90, pitch: 0, roll: 46 },
      outerFoot: { surface: 'air', z: 0.22, x: -0.34, y: 0.07, yaw: -37, pitch: 46, roll: 20 },
      body: { pelvisY: 1.32, pelvisX: -0.10, torsoYaw: -75, torsoLean: 22, kneeSpread: 0.20, armStyle: 'balance' }
    }
  },
  torque: {
    id: 'torque', name: 'FS Torque', family: 'groove', difficulty: 'avanzado', facing: 'ledge', calibrated: true,
    note: 'Un pie adelante trabado en Grove Externo con boot-down hacia adelante; pie trasero libre en el aire.',
    ledgeFoot: { pos: 'air', surface: 'air', angle: 'plano' },
    outerFoot: { pos: 'front', surface: 'grove_ext', angle: 'fwdlean' },
    pose: {
      ledgeFoot: { surface: 'air', z: -0.12, x: -0.04, y: 0.17, yaw: -94, pitch: 32, roll: -22 },
      outerFoot: { surface: 'grove_ext', z: 0.39, x: 0, y: 0, yaw: -90, pitch: 6, roll: -33 },
      body: { pelvisY: 1.26, pelvisX: -0.25, pelvisZ: 0.29, torsoYaw: -72, torsoLean: 22, kneeSpread: 0.20, armStyle: 'balance' }
    }
  },
  fastslide: {
    id: 'fastslide', name: 'FS Fastslide', family: 'groove', difficulty: 'intermedio', facing: 'ledge', calibrated: true,
    note: 'Un pie adelante trabado recto en H-Block sobre el coping; pie trasero elevado en el aire.',
    ledgeFoot: { pos: 'air', surface: 'air', angle: 'plano' },
    outerFoot: { pos: 'front', surface: 'hblock', angle: 'backlean' },
    pose: {
      ledgeFoot: { surface: 'air', z: -0.63, x: -0.07, y: 0.13, yaw: -83, pitch: 3, roll: -19 },
      outerFoot: { surface: 'hblock', z: 0.14, x: 0, y: 0.01, yaw: -90, pitch: 0, roll: 30 },
      body: { pelvisY: 1.37, pelvisX: -0.10, pelvisZ: -0.23, torsoYaw: -80, torsoLean: 18, kneeSpread: 0.18, armStyle: 'balance' }
    }
  },
  ufo: {
    id: 'ufo', name: 'FS UFO', family: 'groove', difficulty: 'intermedio', facing: 'ledge', calibrated: true,
    note: 'Ambos pies en H-Block con botas inclinadas hacia afuera y rodillas juntas en forma de "A".',
    ledgeFoot: { pos: 'back', surface: 'hblock', angle: 'fwdlean' },
    outerFoot: { pos: 'front', surface: 'hblock', angle: 'backlean' },
    pose: {
      ledgeFoot: { surface: 'hblock', z: -0.67, x: 0, y: -0.02, yaw: -72, pitch: 3, roll: -31 },
      outerFoot: { surface: 'hblock', z: 0.60, x: 0, y: -0.02, yaw: -107, pitch: 0, roll: 39 },
      body: { pelvisY: 1.08, pelvisX: -0.10, torsoYaw: -90, torsoLean: 20, legSpread: -0.16, kneeSpread: -0.31, armStyle: 'balance' }
    }
  }
};
