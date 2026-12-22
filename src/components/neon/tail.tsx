import { Path } from '@shopify/react-native-skia';

import { colors } from '@/theme';
import { Gas, NeonCanvas, type Box } from './canvas';
import { useFlow, useLight } from './light';

const TURNS = 2.6;
const [INNER, OUTER] = [20, 104];
/** Grossura do tubo e vão entre dois pedaços, contando as pontas redondas. */
const STROKE = 8;
const GAP = STROKE + 5;

/** Espiral que nasce no centro, abre em sentido horário e termina embaixo, à direita, como o rabo do camaleão. */
const POINTS = (() => {
  const count = 600;
  const end = Math.PI * 0.22;
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const angle = end - (1 - t) * TURNS * Math.PI * 2;
    // Abre um pouco mais no fim: a volta de fora fica solta.
    const radius = INNER + (OUTER - INNER) * t ** 1.08;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
})();
const REACH = POINTS.reduce<number[]>((sum, p, i) => [...sum, i ? sum[i - 1] + Math.hypot(p.x - POINTS[i - 1].x, p.y - POINTS[i - 1].y) : 0], []);
const LENGTH = REACH[REACH.length - 1];

const BOX: Box = (() => {
  const [xs, ys] = [POINTS.map((p) => p.x), POINTS.map((p) => p.y)];
  const edge = STROKE / 2;
  const [x, y] = [Math.min(...xs) - edge, Math.min(...ys) - edge];
  return [x, y, Math.max(...xs) + edge - x, Math.max(...ys) + edge - y];
})();
export const tailHeight = (width: number) => (width * BOX[3]) / BOX[2];

/** Ponto a uma distância do começo. */
function pointAt(distance: number) {
  const i = Math.max(1, REACH.findIndex((r) => r >= distance - 1e-6));
  const [a, b] = [POINTS[i - 1], POINTS[i]];
  const t = (distance - REACH[i - 1]) / (REACH[i] - REACH[i - 1]);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Um pedaço da cauda, em texto SVG. */
function pieceShape(index: number, count: number): string {
  const size = (LENGTH + GAP) / count;
  const [from, to] = [index * size, (index + 1) * size - GAP];
  const inside = POINTS.filter((_, i) => i % 4 === 0 && REACH[i] > from && REACH[i] < to);
  return [pointAt(from), ...inside, pointAt(Math.min(to, LENGTH))].map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('');
}

function Lit({ path, color, on, delay }: { path: string; color: string; on: boolean; delay: number }) {
  const light = useLight(on, delay);
  const filled = useFlow(1, delay, 1400);
  return <Gas path={path} color={color} stroke={STROKE} light={light} filled={filled} halo={0.65} />;
}

type Props = {
  /** Cor de cada pedaço, do mais antigo (no centro) ao mais novo (na ponta de fora). `null` fica em vidro. */
  pieces: (string | null)[];
  width: number;
  on?: boolean;
  delay?: number;
};

/** A cauda do camaleão: um pedaço por dia ou semana, aceso na cor do treino. É só imagem: quem usa escreve o que ela quer dizer. */
export function Tail({ pieces, width, on = true, delay = 0 }: Props) {
  const shape = (color: string | null) => pieces.map((c, i) => (c === color ? pieceShape(i, pieces.length) : '')).join('');
  // Um traço por cor, e não por pedaço: o brilho é caro de desenhar.
  const lit = [...new Set(pieces)].filter((c) => c !== null);
  return (
    <NeonCanvas box={BOX} width={width} bleed={72}>
      {() => (
        <>
          <Path path={shape(null)} style="stroke" strokeCap="round" strokeJoin="round" strokeWidth={STROKE} color={colors.glass} />
          {lit.map((color) => (
            <Lit key={color} path={shape(color)} color={color} on={on} delay={delay} />
          ))}
        </>
      )}
    </NeonCanvas>
  );
}
