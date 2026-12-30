import { BlurMask, Canvas, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { useTheme } from '@/theme';
import type { Spot } from '@/lib/tail';

type Props = {
  path: string;
  width: number;
  height: number;
  /** As cores ao longo do desenho, de `from` a `to`. `stops` diz onde cada uma está, de 0 a 1. */
  colors: string[];
  stops?: number[];
  from: Spot;
  to: Spot;
  /** Quanto dela já apareceu, de 0 a 1. */
  drawn: SharedValue<number>;
  /** Uma cor só por cima de todas, e quanto dela se vê. */
  tint?: { color: string; shown: SharedValue<number> };
  /** Mais fina, para linhas pequenas. */
  slim?: boolean;
  style?: StyleProp<ViewStyle>;
};

const STROKE = 5.5;
/** Folga para o halo não ser cortado. */
const BLEED = 24;

/** A cauda do camaleão em neon: uma linha só, com as cores da logo. Só desenho: quem usa escreve o que ela liga. */
export function Tail({ path, width, height, colors, stops, from, to, drawn, tint, slim = false, style }: Props) {
  const { dark } = useTheme();
  const end = useDerivedValue(() => Math.min(1, Math.max(0, drawn.get())));
  // Com ponta redonda, um traço de tamanho zero ainda deixa uma bolinha.
  const opacity = useDerivedValue(() => (end.get() > 0.002 ? 1 : 0));
  const over = useDerivedValue(() => tint?.shown.get() ?? 0);
  const line = { path, style: 'stroke', strokeCap: 'round', strokeJoin: 'round', start: 0, end } as const;
  const paint = <LinearGradient start={vec(...from)} end={vec(...to)} colors={colors} positions={stops} />;
  const glow = dark ? 0.7 : 0.16;
  const [thick, halo, core] = slim ? [3, 6, 0.9] : [STROKE, 9, 1.6];
  return (
    <View style={[{ width, height, pointerEvents: 'none' }, style]} aria-hidden>
      <Canvas style={{ position: 'absolute', left: -BLEED, top: -BLEED, width: width + BLEED * 2, height: height + BLEED * 2 }}>
        <Group transform={[{ translateX: BLEED }, { translateY: BLEED }]} opacity={opacity}>
          <Path {...line} strokeWidth={halo} opacity={glow}>
            {paint}
            <BlurMask blur={halo} style="normal" />
          </Path>
          <Path {...line} strokeWidth={thick}>
            {paint}
          </Path>
          {tint && (
            <Group opacity={over}>
              <Path {...line} strokeWidth={halo} color={tint.color} opacity={glow}>
                <BlurMask blur={halo} style="normal" />
              </Path>
              <Path {...line} strokeWidth={thick} color={tint.color} />
            </Group>
          )}
          {dark && <Path {...line} strokeWidth={core} color="#ffffff" opacity={0.75} />}
        </Group>
      </Canvas>
    </View>
  );
}
