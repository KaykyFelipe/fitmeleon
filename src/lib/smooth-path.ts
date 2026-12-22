export type Point = { x: number; y: number };

/** Curva suave que nunca passa dos pontos: um zero não vira número negativo. */
export function smoothPath(p: Point[]): string {
  const slope = p.slice(1).map((b, i) => (b.y - p[i].y) / (b.x - p[i].x));
  const tangent = p.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === p.length - 1) return slope[i - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return p.reduce((d, b, i) => {
    if (i === 0) return `M${b.x} ${b.y}`;
    const a = p[i - 1];
    const third = (b.x - a.x) / 3;
    return `${d} C${a.x + third} ${a.y + tangent[i - 1] * third} ${b.x - third} ${b.y - tangent[i] * third} ${b.x} ${b.y}`;
  }, '');
}
