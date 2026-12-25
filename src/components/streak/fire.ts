import { FLAME, HEART } from './place';

/** Quantos pontos cada curva do contorno rende. As pontas da chama caem sempre em um ponto. */
const STEPS = [13, 11, 11, 10, 6, 11];

/** O contorno da chama visto do bojo para fora: direção e distância de cada ponto. Com ele dá para fundir a chama com uma bola. */
function rim(): [number, number, number][] {
  const n = (FLAME.outer.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const points: [number, number, number][] = [];
  let [x, y] = n;
  STEPS.forEach((steps, s) => {
    const [ax, ay, bx, by, cx, cy] = n.slice(2 + s * 6, 8 + s * 6);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const px = u ** 3 * x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * cx - HEART.x;
      const py = u ** 3 * y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * cy - HEART.y;
      const far = Math.hypot(px, py);
      points.push([px / far, py / far, far]);
    }
    x = cx;
    y = cy;
  });
  return points;
}
const RIM = rim();

/**
 * Os gestos do fogo até virar chama, de 0 a 1: respinga, sobe torto numa língua, cai espalhado, dispara para cima e assenta.
 * `shape` é quanto já é chama (0 é uma bola); `lobes`, os respingos; `lean`, para que lado tomba.
 */
const GESTURES = [
  { at: 0, shape: 0, lobes: 0.1, wide: 0.7, tall: 0.7, lean: 0 },
  { at: 0.1, shape: 0.05, lobes: 0.34, wide: 1.12, tall: 1.15, lean: 0.06 },
  { at: 0.34, shape: 0.62, lobes: 0.12, wide: 0.72, tall: 1.42, lean: 0.52 },
  { at: 0.56, shape: 0.42, lobes: 0.1, wide: 1.22, tall: 0.64, lean: -0.6 },
  { at: 0.8, shape: 1.16, lobes: 0, wide: 0.8, tall: 1.34, lean: -0.22 },
  { at: 0.93, shape: 0.96, lobes: 0, wide: 1.1, tall: 0.9, lean: 0.1 },
  { at: 1, shape: 1, lobes: 0, wide: 1, tall: 1, lean: 0 },
];

/** O contorno do fogo em texto SVG, nas medidas da chama. `k` é a formação; `time`, em milissegundos, faz as pontas lamberem o ar. */
export function fireShape(k: number, time: number): string {
  'worklet';
  let i = 0;
  while (i < GESTURES.length - 2 && k > GESTURES[i + 1].at) i++;
  const a = GESTURES[i];
  const b = GESTURES[i + 1];
  const raw = Math.min(1, Math.max(0, (k - a.at) / (b.at - a.at)));
  const f = raw * raw * (3 - 2 * raw);
  const shape = a.shape + (b.shape - a.shape) * f;
  const lobes = a.lobes + (b.lobes - a.lobes) * f;
  const wide = a.wide + (b.wide - a.wide) * f;
  const tall = a.tall + (b.tall - a.tall) * f;
  const lean = a.lean + (b.lean - a.lean) * f;
  // Formado, o fogo só respira; se formando, ele se debate.
  const stir = 1.1 + 5 * (1 - k);
  const count = RIM.length;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let p = 0; p < count; p++) {
    const [dx, dy, far] = RIM[p];
    const turn = (p / count) * Math.PI * 2;
    const r = (31 + (far - 31) * shape) * (1 + lobes * Math.sin(turn * 5 + time / 90) + lobes * 0.5 * Math.sin(turn * 3 - time / 130));
    // De 0 embaixo a 1 na ponta: é em cima que o fogo tomba e lambe.
    const y = 116 + (HEART.y + dy * r - 116) * tall;
    const up = Math.max(0, (116 - y) / 112);
    xs.push(HEART.x + dx * r * wide + lean * 46 * up * up + stir * up * Math.sin(y / 13 + time / 120));
    ys.push(y);
  }
  let out = '';
  for (let p = 0; p < count; p++) {
    const q = (p + 1) % count;
    const mx = ((xs[p] + xs[q]) / 2).toFixed(1);
    const my = ((ys[p] + ys[q]) / 2).toFixed(1);
    out += p === 0 ? `M${mx} ${my}` : `Q${xs[p].toFixed(1)} ${ys[p].toFixed(1)} ${mx} ${my}`;
  }
  return `${out}Q${xs[0].toFixed(1)} ${ys[0].toFixed(1)} ${((xs[0] + xs[1]) / 2).toFixed(1)} ${((ys[0] + ys[1]) / 2).toFixed(1)}Z`;
}
