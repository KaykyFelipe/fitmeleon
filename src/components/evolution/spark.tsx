import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { smoothPath } from '@/lib/smooth-path';
import { useTheme } from '@/theme';

const EDGE = 5;

type Size = { width?: number; height?: number };
type SparkProps = Size & {
  values: number[];
  color: string;
  /** Lugar de cada valor, de 0 a 1. Sem isso, ficam à mesma distância. */
  at?: number[];
  /** Menor e maior número da altura. Sem isso, os dos próprios valores. */
  range?: [number, number];
  /** Preenche embaixo da linha. */
  area?: boolean;
};

/** Desenho do caminho, sem números: eles estão no texto ao lado. */
export function Spark({ values, color, width = 58, height = 34, at, range, area = false }: SparkProps) {
  const id = useSvgId('area');
  const [min, max] = range ?? [Math.min(...values), Math.max(...values)];
  const points = values.map((v, i) => ({
    x: EDGE + (at?.[i] ?? (values.length > 1 ? i / (values.length - 1) : 1)) * (width - EDGE * 2),
    y: max === min ? height / 2 : height - EDGE - ((v - min) / (max - min)) * (height - EDGE * 2),
  }));
  if (points.length === 0) return null;
  const last = points[points.length - 1];
  const line = points.length > 1 ? smoothPath(points) : '';
  return (
    <Svg width={width} height={height} aria-hidden>
      {area && line !== '' && (
        <>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.22} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`${line} L${last.x} ${height} L${points[0].x} ${height} Z`} fill={`url(#${id})`} />
        </>
      )}
      {line !== '' && <Path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      <Circle cx={last.x} cy={last.y} r={4} fill={color} />
    </Svg>
  );
}

/** Colunas pequenas, para o que não acontece toda semana. A vazia vira um risco. */
export function MiniBars({ values, color, width = 58, height = 24 }: Size & { values: number[]; color: string }) {
  const { colors } = useTheme();
  const slot = width / values.length;
  const top = Math.max(...values);
  return (
    <Svg width={width} height={height} aria-hidden>
      {values.map((v, i) => {
        const tall = v > 0 ? Math.max(3, (v / top) * height) : 1.5;
        return <Rect key={i} x={i * slot + 0.8} y={height - tall} width={slot - 1.6} height={tall} rx={1} fill={v > 0 ? color : colors.glassStrong} />;
      })}
    </Svg>
  );
}
