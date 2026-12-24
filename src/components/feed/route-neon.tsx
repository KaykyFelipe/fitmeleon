import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Gas, NeonCanvas, useFlow, useLight, type Box } from '@/components/neon';
import { SHAPE } from '@/feed/post';
import { mix, useTheme } from '@/theme';

const PAD = 90;
const BOX: Box = [-PAD, -PAD, SHAPE.width + PAD * 2, SHAPE.height + PAD * 2];
export const ROUTE_RATIO = BOX[2] / BOX[3];

/** Último ponto do desenho: onde a corrida terminou de ser mostrada. */
const lastOf = (path: string) => path.slice(path.lastIndexOf('L') + 1).split(' ').map(Number);

/** O percurso em neon, que se desenha. É só a forma: não há rua nem lugar por trás. */
export function RouteNeon({ shape, color, width, stroke = 5 }: { shape: string[]; color: string; width: number; stroke?: number }) {
  const light = useLight(true, 150);
  const filled = useFlow(1, 150, 1400);
  const scale = width / BOX[2];
  const [x, y] = lastOf(shape[shape.length - 1]);
  const dot = stroke * 2.6;
  return (
    <View>
      <NeonCanvas box={BOX} width={width} bleed={18}>
        {(unit) => shape.map((path, i) => <Gas key={i} path={path} color={color} stroke={stroke * unit} light={light} filled={filled} />)}
      </NeonCanvas>
      <View style={[styles.dot, { left: (x + PAD) * scale - dot / 2, top: (y + PAD) * scale - dot / 2, width: dot, height: dot, borderRadius: dot / 2, borderColor: color, borderWidth: stroke * 0.5 }]} />
    </View>
  );
}

/** Quadriculado de caderno atrás do percurso. */
export function Grid({ color, width, height }: { color: string; width: number; height: number }) {
  const { colors } = useTheme();
  const step = 34;
  const across = Array.from({ length: Math.ceil(width / step) }, (_, i) => `M${i * step + 17} 0V${height}`);
  const down = Array.from({ length: Math.ceil(height / step) }, (_, i) => `M0 ${i * step + 17}H${width}`);
  return (
    <Svg width={width} height={height} style={styles.grid} aria-hidden>
      <Path d={[...across, ...down].join('')} stroke={mix(color, colors.background, 0.74)} strokeWidth={1} fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  dot: { position: 'absolute', backgroundColor: '#ffffff' },
  grid: { position: 'absolute', top: 0, left: 0 },
});
