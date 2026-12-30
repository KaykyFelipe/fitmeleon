/** A cauda do camaleão: uma linha só, que passa pelos itens do menu ou desenha o pódio e termina enrolada. Só contas, em texto SVG. */

export type Spot = readonly [x: number, y: number];

const n = (v: number) => Math.round(v * 10) / 10;

/** Voltas que vão fechando, a partir de um ponto do círculo. `turns` positivo gira no sentido do relógio. */
function curl([cx, cy]: Spot, radius: number, start: number, turns: number): string {
  const STEPS = 90;
  let d = '';
  for (let i = 1; i <= STEPS; i += 1) {
    const t = i / STEPS;
    const angle = start + turns * 2 * Math.PI * t;
    const r = radius * (1 - 0.86 * t ** 0.9);
    d += `L${n(cx + r * Math.cos(angle))} ${n(cy + r * Math.sin(angle))}`;
  }
  return d;
}

/** Desce balançando de item em item e se enrola embaixo. Sem `radius`, para no último item. `drop`: quanto desce antes de enrolar; `turns`: quantas voltas dá. */
export function menuTail(x: number, from: number, items: number[], radius: number, { sway = 17, drop = 60, turns = 2.35 } = {}): string {
  let d = `M${x} ${from}`;
  let y = from;
  items.forEach((to, i) => {
    const side = x + (i % 2 ? -sway : sway);
    const third = (to - y) / 3;
    d += `C${side} ${n(y + third)} ${side} ${n(to - third)} ${x} ${n(to)}`;
    y = to;
  });
  if (radius <= 0) return d;
  const center: Spot = [x + radius, y + drop + radius];
  return `${d}L${x} ${n(center[1])}${curl(center, radius, Math.PI, -turns)}`;
}

/** Linha com os cantos redondos. */
function rounded(points: Spot[], q: number): string {
  const near = ([ax, ay]: Spot, [bx, by]: Spot): Spot => {
    const far = Math.hypot(bx - ax, by - ay);
    const k = Math.min(0.5, q / far);
    return [n(ax + (bx - ax) * k), n(ay + (by - ay) * k)];
  };
  let d = `M${points[0].join(' ')}`;
  for (let i = 1; i < points.length - 1; i += 1) d += `L${near(points[i], points[i - 1]).join(' ')}Q${points[i].join(' ')} ${near(points[i], points[i + 1]).join(' ')}`;
  return d;
}

/**
 * O pódio: sobe para o segundo lugar, sobe para o primeiro, desce para o terceiro, volta pelo chão e se enrola embaixo do primeiro.
 * `tops` são as alturas dos degraus na ordem do lugar: primeiro, segundo e terceiro.
 */
export function podiumTail(width: number, floor: number, tops: readonly [number, number, number]): string {
  const step = width / 3;
  const radius = Math.min(50, step * 0.42);
  const middle = width / 2;
  const steps: Spot[] = [
    [0, floor], [0, tops[1]], [n(step), tops[1]], [n(step), tops[0]], [n(step * 2), tops[0]], [n(step * 2), tops[2]], [width, tops[2]], [width, floor], [n(middle + 1), floor],
  ];
  return `${rounded(steps, 18)}L${n(middle)} ${floor}${curl([middle, floor - radius], radius, Math.PI / 2, 2.1)}`;
}
