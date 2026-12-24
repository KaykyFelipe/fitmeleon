import type { Muscle } from '../../src/workouts/muscles.ts';

/**
 * Boneco que faz o movimento. Cada exercício tem duas poses e o corpo é calculado entre elas: ombro, quadril, mão e pé
 * andam em linha reta, e cotovelo e joelho saem da conta de dois ossos de tamanho fixo. Desenho próprio, sem imagens.
 */

type P = readonly [number, number];
type Pose = {
  sh: P;
  hip: P;
  ft: P;
  ha: P;
  /** Outra perna, quando as duas fazem coisas diferentes. */
  ft2?: P;
  /** Direção da ponta do pé, a partir do calcanhar. */
  toe?: P;
  /** Cotovelo e joelho fixos, quando a conta não serve (movimento visto de frente e sentado). */
  el?: P;
  kn?: P;
};

export type MoveShape = {
  a: Pose;
  b: Partial<Pose>;
  /** De frente, o lado esquerdo é o espelho do direito. */
  front?: boolean;
  /** A mão gira em volta do ombro, em vez de andar em linha reta. */
  arc?: boolean;
  /** Ponto por onde a mão passa na metade do movimento. */
  via?: P;
  /** Para que lado o cotovelo e o joelho dobram. */
  bend?: { el?: 1 | -1; kn?: 1 | -1; kn2?: 1 | -1 };
  /** Banco, barra fixa, caixa. */
  prop?: string;
  /** De onde sai o cabo. */
  cable?: P;
  /** Onde a carga fica, se não for na mão. */
  loadAt?: 'sh' | 'hip' | 'ft';
};

export const FIGURE_BOX = { x: 20, y: -26, width: 160, height: 184 };
export const BONES = { upper: 27, fore: 27, thigh: 34, shin: 33.5 };

const STAND = { sh: [98, 40], hip: [98, 84], ft: [98, 150] } as const;
const BENCH = 'M46 110H128M58 110V148M118 110V148';
const SEAT = 'M66 110H110M70 110L64 58M88 110V148';
const HANG = 'M66 -16H134';

export const MOVES = {
  bench: { a: { sh: [64, 96], hip: [110, 98], ft: [146, 148], ha: [68, 86] }, b: { ha: [66, 46] }, prop: BENCH },
  incline: { a: { sh: [74, 76], hip: [106, 107], ft: [144, 148], ha: [88, 70] }, b: { ha: [88, 26] }, prop: 'M58 76L98 120H126M76 100V148M118 120V148' },
  pushup: { a: { sh: [56, 98], hip: [96, 118], ft: [160, 143], ha: [58, 148] }, b: { sh: [51, 131], hip: [94, 137] }, bend: { el: -1 } },
  press: { a: { ...STAND, ha: [110, 42] }, b: { ha: [101, -12] } },
  front: { a: { ...STAND, ha: [104, 92] }, b: { ha: [150, 42] }, arc: true },
  facepull: { a: { ...STAND, ha: [148, 36] }, b: { ha: [116, 28] }, bend: { el: -1 }, cable: [180, 30] },
  pulldown: { a: { sh: [90, 52], hip: [88, 96], ft: [120, 148], ha: [102, 0] }, b: { ha: [108, 48] }, prop: 'M70 108H108M88 108V148', cable: [102, -26] },
  pullup: { a: { sh: [98, 38], hip: [96, 82], ft: [86, 148], ha: [102, -16] }, b: { sh: [96, 4], hip: [94, 48], ft: [84, 114] }, prop: HANG },
  row: { a: { sh: [122, 66], hip: [84, 88], ft: [96, 150], ha: [124, 117] }, b: { ha: [106, 88] } },
  seatedRow: { a: { sh: [96, 72], hip: [84, 116], ft: [150, 126], ha: [144, 92], toe: [2, -10] }, b: { sh: [86, 72], ha: [104, 96] }, prop: 'M64 128H102M164 104V142', cable: [180, 96] },
  curl: { a: { ...STAND, ha: [104, 92] }, b: { ha: [118, 50] } },
  preacher: { a: { sh: [84, 50], hip: [80, 94], ft: [114, 148], ha: [122, 86] }, b: { ha: [110, 40] }, prop: 'M62 106H98M80 106V148M96 76L122 96M112 90V148' },
  pushdown: { a: { sh: [92, 42], hip: [88, 85], ft: [92, 150], ha: [118, 60] }, b: { ha: [104, 92] }, cable: [122, -26] },
  skull: { a: { sh: [72, 96], hip: [116, 98], ft: [152, 148], ha: [68, 44] }, b: { ha: [46, 72] }, bend: { el: 1 }, prop: 'M50 110H132M62 110V148M122 110V148' },
  overhead: { a: { ...STAND, ha: [96, -12] }, b: { ha: [80, 24] }, bend: { el: 1 } },
  dip: { a: { sh: [102, 36], hip: [94, 80], ft: [78, 142], ha: [106, 88] }, b: { sh: [110, 62], hip: [98, 105], ft: [72, 142] }, prop: 'M88 90H128M118 90V150' },
  squat: { a: { sh: [102, 40], hip: [98, 84], ft: [100, 150], ha: [112, 48] }, b: { sh: [106, 74], hip: [74, 109], ha: [116, 82] }, loadAt: 'sh' },
  airSquat: { a: { ...STAND, ha: [108, 90] }, b: { sh: [104, 74], hip: [72, 109], ha: [152, 72] } },
  lunge: { a: { sh: [96, 40], hip: [96, 84], ft: [118, 150], ft2: [68, 150], ha: [98, 92] }, b: { sh: [96, 64], hip: [94, 108], ha: [98, 116] } },
  bulgarian: { a: { sh: [100, 40], hip: [100, 84], ft: [116, 150], ft2: [60, 118], ha: [102, 92] }, b: { sh: [102, 66], hip: [94, 109], ha: [104, 118] }, prop: 'M36 124H72M54 124V150' },
  legPress: { a: { sh: [50, 104], hip: [84, 132], ft: [132, 84], ha: [78, 118], toe: [-7, -7] }, b: { ft: [110, 106] }, prop: 'M36 96L76 142H102', loadAt: 'ft' },
  extension: { a: { sh: [80, 54], hip: [84, 98], ft: [116, 133], ha: [92, 102] }, b: { ft: [153, 94], toe: [2, -9] }, prop: SEAT },
  seatedCurl: { a: { sh: [80, 54], hip: [84, 98], ft: [153, 96], ha: [92, 102], toe: [2, -9] }, b: { ft: [110, 131], toe: [9, 0] }, prop: SEAT },
  lyingCurl: { a: { sh: [54, 98], hip: [98, 102], ft: [166, 106], ha: [58, 124], toe: [2, 8] }, b: { ft: [138, 68], toe: [-8, -3] }, bend: { kn: 1 }, prop: 'M44 116H132M56 116V148M120 116V148' },
  deadlift: { a: { sh: [114, 72], hip: [78, 98], ft: [98, 150], ha: [112, 124] }, b: { sh: [98, 40], hip: [98, 84], ha: [106, 92] } },
  hinge: { a: { ...STAND, ha: [106, 92] }, b: { sh: [126, 72], hip: [84, 84], ha: [122, 124] } },
  hipThrust: { a: { sh: [60, 100], hip: [96, 128], ft: [136, 148], ha: [86, 114] }, b: { hip: [104, 100], ha: [90, 92] }, prop: 'M34 108H62M48 108V148', loadAt: 'hip' },
  calfRaise: { a: { ...STAND, ha: [106, 90] }, b: { sh: [100, 29], hip: [100, 73], ft: [97, 140], ha: [108, 79], toe: [8, 9] } },
  seatedCalf: { a: { sh: [80, 56], hip: [84, 100], ft: [116, 148], ha: [108, 90] }, b: { ft: [116, 138], ha: [108, 82], toe: [8, 9] }, prop: 'M66 112H104M86 112V148' },
  crunch: { a: { sh: [58, 138], hip: [102, 140], ft: [146, 148], ha: [42, 124] }, b: { sh: [74, 106], ha: [68, 78] }, bend: { el: 1 } },
  plank: { a: { sh: [56, 114], hip: [97, 122], ft: [162, 145], ha: [82, 146], el: [58, 140] }, b: { sh: [56, 112], hip: [97, 119] } },
  thruster: { a: { sh: [106, 74], hip: [74, 109], ft: [100, 150], ha: [117, 78] }, b: { sh: [101, 40], hip: [98, 84], ha: [102, -12] } },
  swing: { a: { sh: [122, 70], hip: [80, 88], ft: [98, 150], ha: [92, 110] }, b: { sh: [98, 40], hip: [100, 84], ha: [150, 44] }, arc: true },
  burpee: { a: { sh: [56, 98], hip: [96, 118], ft: [160, 143], ha: [58, 148] }, b: { sh: [100, 30], hip: [100, 74], ft: [100, 140], ha: [106, -22], toe: [8, 7] }, bend: { el: -1 }, arc: true },
  jumpSquat: { a: { sh: [106, 74], hip: [74, 109], ft: [98, 150], ha: [78, 98] }, b: { sh: [100, 26], hip: [100, 70], ft: [98, 137], ha: [120, 74], toe: [7, 9] } },
  boxJump: { a: { sh: [80, 74], hip: [48, 106], ft: [70, 150], ha: [54, 104] }, b: { sh: [132, 6], hip: [132, 50], ft: [130, 117], ha: [142, 56] }, prop: 'M108 122H172V150H108Z' },
  hop: { a: { ...STAND, ha: [116, 82] }, b: { sh: [99, 26], hip: [99, 70], ft: [97, 137], ha: [118, 70], toe: [7, 9] } },
  jack: { front: true, a: { sh: [115, 42], hip: [108, 86], ft: [110, 150], kn: [109, 118], ha: [126, 94] }, b: { ha: [122, -10], ft: [134, 146], kn: [121, 116] }, bend: { el: -1 }, arc: true },
  toesToBar: { a: { sh: [98, 38], hip: [96, 82], ft: [92, 150], ha: [102, -16] }, b: { sh: [92, 36], hip: [84, 79], ft: [118, 19], toe: [3, -9] }, prop: HANG },
  handstand: { a: { sh: [98, 102], hip: [98, 58], ft: [98, -10], ha: [106, 150], toe: [6, -8] }, b: { sh: [98, 122], hip: [98, 78], ft: [98, 10] }, bend: { el: -1, kn: 1 } },
  climber: { a: { sh: [56, 98], hip: [96, 112], ft: [160, 143], ft2: [114, 142], ha: [58, 148] }, b: { ft: [114, 142], ft2: [160, 143] } },
  clean: { a: { sh: [114, 72], hip: [78, 98], ft: [98, 150], ha: [112, 124] }, b: { sh: [100, 40], hip: [98, 84], ha: [112, 44] } },
  snatch: { a: { sh: [114, 72], hip: [78, 98], ft: [98, 150], ha: [112, 124] }, b: { sh: [100, 40], hip: [98, 84], ha: [102, -12] }, via: [126, 66] },
  run: { a: { sh: [104, 40], hip: [98, 83], ft: [128, 138], ft2: [58, 124], ha: [124, 62] }, b: { ft: [58, 124], ft2: [128, 138], ha: [92, 84] } },
  rower: { a: { sh: [118, 76], hip: [104, 118], ft: [148, 128], ha: [162, 96], toe: [2, -10] }, b: { sh: [72, 74], hip: [82, 116], ha: [94, 98] }, prop: 'M44 130H140M164 108V142', cable: [180, 98] },
  lateral: { front: true, a: { sh: [115, 42], hip: [108, 86], ft: [110, 150], kn: [109, 118], ha: [126, 94] }, b: { ha: [167, 44] }, bend: { el: -1 }, arc: true },
  fly: { front: true, a: { sh: [115, 46], hip: [108, 90], ft: [114, 150], kn: [111, 120], ha: [167, 52] }, b: { ha: [106, 66] }, bend: { el: -1 } },
  crossover: { front: true, a: { sh: [115, 46], hip: [108, 90], ft: [114, 152], kn: [111, 121], ha: [162, 26] }, b: { ha: [106, 84] }, bend: { el: -1 }, cable: [178, -20] },
  shrug: { front: true, a: { sh: [115, 47], hip: [108, 88], ft: [110, 152], kn: [109, 120], ha: [126, 99] }, b: { sh: [115, 37], ha: [126, 89] }, bend: { el: -1 } },
  abduct: { front: true, a: { sh: [115, 50], hip: [108, 96], ft: [110, 146], kn: [109, 108], ha: [124, 98] }, b: { ft: [138, 146], kn: [138, 106] }, bend: { el: -1 }, prop: 'M76 116H124M100 116V148' },
  adduct: { front: true, a: { sh: [115, 50], hip: [108, 96], ft: [138, 146], kn: [138, 106], ha: [124, 98] }, b: { ft: [110, 146], kn: [109, 108] }, bend: { el: -1 }, prop: 'M76 116H124M100 116V148' },
  /** O mesmo movimento com outro equipamento. */
  chestPress: { a: { sh: [82, 54], hip: [84, 98], ft: [116, 148], ha: [100, 70] }, b: { ha: [134, 60] }, prop: SEAT },
  seatedPress: { a: { sh: [82, 54], hip: [84, 98], ft: [116, 148], ha: [96, 54] }, b: { ha: [88, 1] }, prop: SEAT },
  machineRow: { a: { sh: [88, 54], hip: [84, 98], ft: [116, 148], ha: [138, 68] }, b: { sh: [84, 54], ha: [100, 76] }, prop: 'M66 110H110M88 110V148M112 74V104M112 104H136V148' },
  cableCurl: { a: { ...STAND, ha: [108, 91] }, b: { ha: [120, 50] }, cable: [172, 148] },
  cableFront: { a: { ...STAND, ha: [104, 92] }, b: { ha: [150, 42] }, arc: true, cable: [50, 148] },
  cableLateral: { front: true, a: { sh: [115, 42], hip: [108, 86], ft: [110, 150], kn: [109, 118], ha: [126, 94] }, b: { ha: [167, 44] }, bend: { el: -1 }, arc: true, cable: [100, 148] },
  cableSkull: { a: { sh: [72, 96], hip: [116, 98], ft: [152, 148], ha: [68, 44] }, b: { ha: [46, 72] }, bend: { el: 1 }, prop: 'M50 110H132M62 110V148M122 110V148', cable: [28, 146] },
  cableOverhead: { a: { ...STAND, ha: [96, -12] }, b: { ha: [80, 24] }, bend: { el: 1 }, cable: [50, 148] },
  cableCrunch: { a: { sh: [94, 70], hip: [84, 112], ft: [56, 148], ha: [112, 48] }, b: { sh: [120, 96], ha: [134, 74] }, bend: { el: 1 }, cable: [150, -26] },
  kickback: { a: { sh: [122, 66], hip: [84, 88], ft: [96, 150], ha: [104, 104] }, b: { ha: [70, 80] }, bend: { el: 1 }, arc: false },
} as const satisfies Record<string, MoveShape>;

export type MoveId = keyof typeof MOVES;

/** Parte do boneco que acende para o músculo principal. */
export type Segment = 'chest' | 'waist' | 'hip' | 'shoulder' | 'upper' | 'fore' | 'thigh' | 'shin';
export const SEGMENT: Record<Muscle, Segment> = {
  chest: 'chest', back: 'chest', traps: 'chest', shoulders: 'shoulder', triceps: 'upper', biceps: 'upper', forearms: 'fore',
  abs: 'waist', lowerBack: 'waist', glutes: 'hip', quads: 'thigh', hamstrings: 'thigh', adductors: 'thigh', calves: 'shin',
};

export type Frame = {
  leg: string;
  leg2: string;
  torso: string;
  upper: string;
  fore: string;
  lit: string;
  cable: string;
  head: P;
  load: P;
  /** De frente, a segunda carga fica do outro lado. */
  load2: P;
};

function mix(p: P, q: P | undefined, t: number): P {
  'worklet';
  return q ? [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] : p;
}

/** Junta entre dois ossos de tamanho fixo. */
export function joint(a: P, b: P, l1: number, l2: number, side: number): P {
  'worklet';
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const real = Math.max(Math.sqrt(dx * dx + dy * dy), 0.01);
  const d = Math.min(real, l1 + l2 - 0.01);
  const u = (d * d + l1 * l1 - l2 * l2) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * side;
  return [a[0] + (dx / real) * u - (dy / real) * h, a[1] + (dy / real) * u + (dx / real) * h];
}

/** Pontos de um desenho feito só com M, L, H e V. */
function points(path: string): P[] {
  const list: P[] = [];
  let [x, y] = [0, 0];
  for (const [, command, rest] of path.matchAll(/([MLHV])([^MLHVZ]*)/g)) {
    const n = rest.trim().split(/[ ,]+/).map(Number);
    if (command === 'H') x = n[0];
    else if (command === 'V') y = n[0];
    else [x, y] = n;
    list.push([x, y]);
  }
  return list;
}

const boxes = new Map<MoveId, typeof FIGURE_BOX>();

/** Menor quadro onde o movimento inteiro cabe, para o boneco deitado aparecer tão grande quanto o de pé. */
export function moveBox(id: MoveId): typeof FIGURE_BOX {
  const known = boxes.get(id);
  if (known) return known;
  const shape: MoveShape = MOVES[id];
  const all = points(shape.prop ?? '');
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const f = figureFrame(shape, t, 'chest');
    all.push(...[f.leg, f.leg2, f.torso, f.upper, f.fore].flatMap(points), f.head, f.load);
    if (shape.front) all.push(f.load2);
  }
  // Folga para a grossura dos traços, a cabeça e a anilha.
  const PAD = 17;
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const x = Math.min(...xs) - PAD;
  const y = Math.min(...ys) - PAD;
  const box = { x, y, width: Math.max(...xs) + PAD - x, height: Math.max(...ys) + PAD - y };
  boxes.set(id, box);
  return box;
}

/** O corpo inteiro num instante do movimento (`t` de 0 a 1). */
export function figureFrame(m: MoveShape, t: number, segment: Segment): Frame {
  'worklet';
  const sh = mix(m.a.sh, m.b.sh, t);
  const hip = mix(m.a.hip, m.b.hip, t);
  const ft = mix(m.a.ft, m.b.ft, t);
  let ha = mix(m.a.ha, m.b.ha, t);
  if (m.via && m.b.ha) {
    // Curva que passa por `via` em t = 0,5.
    const k = 4 * t * (1 - t);
    ha = [ha[0] + (m.via[0] - (m.a.ha[0] + m.b.ha[0]) / 2) * k, ha[1] + (m.via[1] - (m.a.ha[1] + m.b.ha[1]) / 2) * k];
  } else if (m.arc && m.b.ha) {
    const end = m.b.sh ?? m.a.sh;
    const from: P = [m.a.ha[0] - m.a.sh[0], m.a.ha[1] - m.a.sh[1]];
    const to: P = [m.b.ha[0] - end[0], m.b.ha[1] - end[1]];
    const angle = mix([Math.atan2(from[1], from[0]), 0], [Math.atan2(to[1], to[0]), 0], t)[0];
    const reach = mix([Math.hypot(from[0], from[1]), 0], [Math.hypot(to[0], to[1]), 0], t)[0];
    ha = [sh[0] + Math.cos(angle) * reach, sh[1] + Math.sin(angle) * reach];
  }
  const toe = mix(m.a.toe ?? [9, 0], m.b.toe, t);
  const el = m.a.el ? mix(m.a.el, m.b.el, t) : joint(sh, ha, BONES.upper, BONES.fore, m.bend?.el ?? 1);
  const kn = m.a.kn ? mix(m.a.kn, m.b.kn, t) : joint(hip, ft, BONES.thigh, BONES.shin, m.bend?.kn ?? -1);

  // De frente, o traço do outro lado é o espelho.
  const line = (...points: P[]) => {
    'worklet';
    const one = (mirror: boolean) => {
      'worklet';
      return points.map((p, i) => `${i ? 'L' : 'M'}${(mirror ? 200 - p[0] : p[0]).toFixed(1)} ${p[1].toFixed(1)}`).join('');
    };
    return m.front ? one(false) + one(true) : one(false);
  };

  const neck: P = m.front ? [100, sh[1]] : sh;
  const base: P = m.front ? [100, hip[1]] : hip;
  const vx = neck[0] - base[0];
  const vy = neck[1] - base[1];
  const length = Math.max(Math.sqrt(vx * vx + vy * vy), 0.01);
  const along = (k: number): P => {
    'worklet';
    return [neck[0] - vx * k, neck[1] - vy * k];
  };

  let leg2 = '';
  if (m.a.ft2) {
    const other = mix(m.a.ft2, m.b.ft2, t);
    const knee = joint(hip, other, BONES.thigh, BONES.shin, m.bend?.kn2 ?? -1);
    leg2 = line(hip, knee, other, [other[0] + 8, other[1] + 2]);
  }

  const parts: Record<Segment, string> = {
    chest: m.front ? line([107, along(0.12)[1]], [104, along(0.48)[1]]) : line(along(0.06), along(0.48)),
    waist: line(along(0.5), along(0.86)),
    hip: line(along(0.94), along(1)),
    shoulder: line(sh, mix(sh, el, 0.42)),
    upper: line(sh, el),
    fore: line(el, ha),
    thigh: line(hip, kn),
    shin: line(kn, ft),
  };

  const load = m.loadAt === 'sh' ? ([sh[0] - 4, sh[1] - 4] as const) : m.loadAt === 'hip' ? ([hip[0], hip[1] - 14] as const) : m.loadAt === 'ft' ? ft : ha;
  return {
    leg: line(hip, kn, ft, m.front ? ft : [ft[0] + toe[0], ft[1] + toe[1]]),
    leg2,
    torso: m.front ? line([107, along(0.12)[1]], [104, along(0.5)[1]], base) : line(neck, base),
    upper: line(sh, el),
    fore: line(el, ha),
    lit: parts[segment],
    cable: m.cable ? line(m.cable, ha) : '',
    head: [neck[0] + (vx / length) * 20, neck[1] + (vy / length) * 20],
    load,
    load2: [200 - load[0], load[1]],
  };
}
