import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { mix, useTheme } from '@/theme';
import type { SportId } from '@/workouts/more-sports';

/** O chão de cada esporte, visto de cima, em um quadro de 390 × 330: linhas da quadra, cordas do ringue, tatame ou água. Só enfeite. */
type Floor = { lines?: string; bold?: string; dash?: string; dots?: [x: number, y: number, r: number][]; waves?: number[] };
const RING: Floor = { lines: 'M0 130H390M0 180H390M0 230H390', bold: 'M34 90V330M356 90V330' };
const MAT: Floor = { lines: 'M92 92H298V330H92z', bold: 'M40 340V40H350V340' };
const SUN: Floor = { dots: [[195, 215, 62], [195, 215, 104], [195, 215, 146]] };
const FLOORS: Record<SportId, Floor> = {
  futebol: { lines: 'M0 190H390M95 -10V62H295V-10', dots: [[195, 190, 78]] },
  volei: { lines: 'M20 84H370V272H20zM137 84V272M253 84V272', bold: 'M195 70V286' },
  basquete: { lines: 'M20 60V310M20 138H150V230H20M20 76H70A108 108 0 0 1 70 292H20', dots: [[150, 184, 46], [48, 184, 9]] },
  handebol: { lines: 'M20 60V310M20 98A86 86 0 0 1 106 162V206A86 86 0 0 1 20 270', bold: 'M20 156V212', dash: 'M20 62A122 122 0 0 1 150 160V208A122 122 0 0 1 20 306' },
  tenis: { lines: 'M20 84H370V272H20zM20 108H370M20 248H370M101 108V248M289 108V248M101 178H289', bold: 'M195 70V286' },
  'tenis-de-mesa': { lines: 'M30 100H360V256H30zM30 178H360', bold: 'M195 86V270' },
  badminton: { lines: 'M20 84H370V272H20zM20 100H370M20 256H370M40 84V272M350 84V272M143 84V272M247 84V272M20 178H143M247 178H370', bold: 'M195 70V286' },
  'muay-thai': RING,
  boxe: RING,
  judo: MAT,
  carate: MAT,
  natacao: { waves: [0, 34] },
  surfe: { waves: [262, 290] },
  remo: { waves: [262, 290] },
  ioga: SUN,
  skate: { lines: 'M0 292H390M0 292C70 292 96 250 104 130M390 292C320 292 294 250 286 130' },
  danca: SUN,
};
const wave = (y: number) => `M0 ${y}q48 -26 97 0t98 0t98 0t97 0V330H0z`;

type Props = {
  id: SportId;
  color: string;
  width: number;
  height: number;
  /** O alto da tela, onde fica o nome: ali o chão não aparece. */
  clear: number;
};

/** A luz na cor do esporte e o chão dele, atrás do boneco. Tudo se apaga antes da borda, para não haver corte com o resto da tela. */
export function Scene({ id, color, width, height, clear }: Props) {
  const { colors, dark } = useTheme();
  const glow = useSvgId('brilho');
  const fade = useSvgId('chao');
  const { lines, bold, dash, dots = [], waves = [] } = FLOORS[id];
  const near = mix(color, colors.background, dark ? 0.4 : 0.62);
  const far = mix(color, colors.background, dark ? 0.76 : 0.86);
  // O quadro do chão enche o espaço, encostado embaixo, e o que sobra em cima ou dos lados é cortado.
  const scale = Math.max(width / 390, height / 330);
  const top = 330 - (height - clear) / scale;
  // Quem nada fica no meio da altura livre: a água encosta no corpo.
  const level = id === 'natacao' ? (330 + top) / 2 : 0;
  return (
    <View style={styles.fill}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={glow} cx="50%" cy="52%" rx="75%" ry="60%">
            <Stop offset="0" stopColor={near} />
            <Stop offset="0.58" stopColor={far} />
            <Stop offset="1" stopColor={colors.background} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${glow})`} />
      </Svg>
      <Svg width="100%" height="100%" viewBox="0 0 390 330" preserveAspectRatio="xMidYMax slice" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={fade} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2="330">
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="0.3" stopColor={color} stopOpacity={0.42} />
            <Stop offset="0.76" stopColor={color} stopOpacity={0.42} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <G stroke={`url(#${fade})`} fill="none" strokeWidth={6} strokeLinejoin="round">
          {lines && <Path d={lines} />}
          {bold && <Path d={bold} strokeWidth={13} />}
          {dash && <Path d={dash} strokeDasharray="15 12" />}
          {dots.map(([x, y, r]) => (
            <Circle key={r} cx={x} cy={y} r={r} />
          ))}
        </G>
        {waves.map((y) => (
          <Path key={y} d={wave(y + level)} fill={`url(#${fade})`} fillOpacity={0.6} />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { ...StyleSheet.absoluteFill, pointerEvents: 'none', overflow: 'hidden' } });
