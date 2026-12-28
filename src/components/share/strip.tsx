import { Canvas, Group, Picture, RoundedRect } from '@shopify/react-native-skia';
import { useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { Tap } from '@/components/tap';
import { SHARE_MODELS, type ShareModel } from '@/share/content';
import type { Drawn } from '@/share/draw';
import { fitIn } from '@/share/place';
import { fonts, themed, useTheme } from '@/theme';

const WIDTH = 72;
const HEIGHT = 88;
const GAP = 10;
const SIDE = 16;
const PAD = 7;
const RADIUS = 14;

type Props = { drawn: Record<ShareModel, Drawn>; value: ShareModel; color: string; onChange: (model: ShareModel) => void };

/** Os oito modelos em miniatura. Uma tela de desenho só para todos: oito pesariam no Android. */
export function Strip({ drawn, value, color, onChange }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { width: screen } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const at = SHARE_MODELS.findIndex((m) => m.id === value);
  useEffect(() => {
    scroll.current?.scrollTo({ x: Math.max(0, SIDE + at * (WIDTH + GAP) + WIDTH / 2 - screen / 2), animated: true });
  }, [at, screen]);
  const total = SHARE_MODELS.length * (WIDTH + GAP) - GAP;

  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.content} accessibilityRole="radiogroup">
      <Canvas style={{ position: 'absolute', left: SIDE, top: 0, width: total, height: HEIGHT, pointerEvents: 'none' }}>
        {SHARE_MODELS.map(({ id }, i) => {
          const { picture, width, height } = drawn[id];
          const fit = fitIn(width, height, WIDTH - PAD * 2, HEIGHT - PAD * 2);
          return (
            <Group key={id} transform={[{ translateX: i * (WIDTH + GAP) }]}>
              <RoundedRect x={0} y={0} width={WIDTH} height={HEIGHT} r={RADIUS} color={BACK} />
              <Group transform={[{ translateX: PAD + fit.x }, { translateY: PAD + fit.y }, { scale: fit.scale }]}>
                <Picture picture={picture} />
              </Group>
            </Group>
          );
        })}
      </Canvas>
      {SHARE_MODELS.map(({ id, label }) => {
        const on = id === value;
        return (
          <Tap key={id} style={styles.cell} onPress={() => onChange(id)} accessibilityRole="radio" aria-checked={on} accessibilityLabel={`Modelo ${label}`}>
            <View style={[styles.frame, { borderColor: on ? color : colors.cardBorder, borderWidth: on ? 2.5 : 1 }]} />
            <Text style={[styles.label, on && styles.on]} maxFontSizeMultiplier={1.1} numberOfLines={1}>
              {label}
            </Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

/** Fundo escuro nos dois modos: as letras dos modelos são claras. */
const BACK = '#24282d';

const useStyles = themed(({ colors }) => ({
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: SIDE, gap: GAP },
  cell: { width: WIDTH, alignItems: 'center', gap: 4 },
  frame: { width: WIDTH, height: HEIGHT, borderRadius: RADIUS },
  label: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 18, color: colors.textSecondary },
  on: { fontFamily: fonts.bodySemiBold, color: colors.text },
}));
