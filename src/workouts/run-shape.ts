// Caminho com extensão: os testes rodam no Node.
import { distanceM, downsample, type Point } from '../lib/geo.ts';

/** O percurso virando desenho: a cauda do camaleão, enrolada na largada. Lógica pura. */

export type XY = { x: number; y: number };
export type Mark = XY & { km: number };
export type RouteShape = { curl: XY[]; lines: XY[][]; end: XY; marks: Mark[] };

type Size = { width: number; height: number; pad: number };

/** Uma volta no quarteirão não deve parecer uma maratona: o desenho mostra pelo menos este trecho. */
const MIN_SPAN_M = 160;
const METERS_PER_DEGREE = 111_195;
export const CURL = 17;
const CURL_TURNS = 1.6;
const MAX_POINTS = 320;

/** Caracol que termina na largada, virado para o lado em que a corrida saiu. */
function curl(start: XY, toward: XY): XY[] {
  const direction = Math.atan2(toward.y - start.y, toward.x - start.x);
  const center = { x: start.x + Math.cos(direction - Math.PI / 2) * CURL, y: start.y + Math.sin(direction - Math.PI / 2) * CURL };
  const last = direction + Math.PI / 2;
  return Array.from({ length: 41 }, (_, i) => {
    const u = i / 40;
    const angle = last + (1 - u) * CURL_TURNS * 2 * Math.PI;
    const radius = CURL * (0.16 + 0.84 * u);
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });
}

/** De quantos em quantos quilômetros marcar, para os números não se amontoarem. */
const markEvery = (km: number) => (km <= 10 ? 1 : km <= 25 ? 5 : 10);

/** Encaixa o percurso no quadro, com o norte para cima. `null` sem nenhum ponto. */
export function routeShape(segments: Point[][], { width, height, pad }: Size): RouteShape | null {
  const all = segments.flat();
  if (all.length === 0) return null;
  const [lats, lngs] = [all.map((p) => p.lat), all.map((p) => p.lng)];
  const low = { lat: lats.reduce((a, b) => Math.min(a, b)), lng: lngs.reduce((a, b) => Math.min(a, b)) };
  const high = { lat: lats.reduce((a, b) => Math.max(a, b)), lng: lngs.reduce((a, b) => Math.max(a, b)) };
  // Um grau de longitude encolhe longe do equador: sem isso o desenho sairia esticado.
  const lngMeters = METERS_PER_DEGREE * Math.cos((((low.lat + high.lat) / 2) * Math.PI) / 180);
  const [spanX, spanY] = [(high.lng - low.lng) * lngMeters, (high.lat - low.lat) * METERS_PER_DEGREE];
  const scale = Math.min((width - pad * 2) / Math.max(spanX, MIN_SPAN_M), (height - pad * 2) / Math.max(spanY, MIN_SPAN_M));
  const [left, top] = [(width - spanX * scale) / 2, (height - spanY * scale) / 2];
  const place = (p: Point): XY => ({ x: left + (p.lng - low.lng) * lngMeters * scale, y: top + (high.lat - p.lat) * METERS_PER_DEGREE * scale });

  const share = MAX_POINTS / all.length;
  const lines = segments.map((s) => downsample(s, Math.max(2, Math.round(s.length * share))).map(place));
  const start = lines[0][0];
  const toward = lines.flat().find((p) => Math.hypot(p.x - start.x, p.y - start.y) >= CURL) ?? lines[0][lines[0].length - 1];
  const lastLine = lines[lines.length - 1];

  const marks: Mark[] = [];
  let walked = 0;
  for (const s of segments) {
    for (let i = 1; i < s.length; i++) {
      const step = distanceM(s[i - 1], s[i]);
      const km = Math.floor(walked / 1000) + 1;
      if (walked + step >= km * 1000) {
        const part = (km * 1000 - walked) / step;
        const [a, b] = [place(s[i - 1]), place(s[i])];
        marks.push({ km, x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part });
      }
      walked += step;
    }
  }
  const every = markEvery(walked / 1000);
  return { curl: curl(start, toward), lines, end: lastLine[lastLine.length - 1], marks: marks.filter((m) => m.km % every === 0) };
}

/** Texto SVG de uma linha. */
export const pathOf = (points: XY[]) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

/** A cauda engrossa do caracol até quem corre: pedaços do caminho, do mais fino ao mais grosso. */
export function taper(shape: RouteShape, thin: number, thick: number, steps = 10): { d: string; width: number }[] {
  const lines = [[...shape.curl, ...shape.lines[0]], ...shape.lines.slice(1)];
  const total = lines.reduce((n, l) => n + l.length, 0);
  const pieces: { d: string; width: number }[] = [];
  let index = 0;
  for (const line of lines) {
    const size = Math.max(2, Math.ceil(total / steps));
    for (let i = 0; i < line.length - 1; i += size) {
      const middle = (index + i + size / 2) / total;
      pieces.push({ d: pathOf(line.slice(i, i + size + 1)), width: thin + (thick - thin) * Math.min(1, middle) });
    }
    index += line.length;
  }
  return pieces;
}
