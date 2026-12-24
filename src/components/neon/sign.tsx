import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { BlurMask, Canvas, Group, Text as Glyphs, useFont } from '@shopify/react-native-skia';
import { useState } from 'react';
import { StyleSheet, Text, View, type AccessibilityRole } from 'react-native';

import { fonts, useTheme } from '@/theme';
import { useLight } from './light';

const BLEED = 28;

type Props = { text: string; color: string; size?: number; on?: boolean; delay?: number; role?: AccessibilityRole };

/** Palavra curta em contorno de tubo. Para título e conquista, nunca para texto de leitura. */
export function Sign({ text, color, size = 44, on = true, delay, role = 'header' }: Props) {
  const { colors, core } = useTheme();
  const light = useLight(on, delay);
  const font = useFont(SpaceGrotesk_700Bold, size);
  const [width, setWidth] = useState(0);
  const height = size * 1.24;
  const tube = size * 0.052;
  const line = { text, font, x: BLEED, y: BLEED + size * 0.96, style: 'stroke', strokeJoin: 'round', strokeCap: 'round' } as const;

  return (
    <View style={{ height, alignSelf: 'flex-start' }} accessible accessibilityRole={role} accessibilityLabel={text}>
      {/* Guarda o lugar da palavra até a fonte do desenho carregar. */}
      <Text aria-hidden numberOfLines={1} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.ghost, { fontSize: size, lineHeight: height }]}>
        {text}
      </Text>
      {font && width > 0 && (
        <Canvas style={{ position: 'absolute', left: -BLEED, top: -BLEED, width: width + BLEED * 2, height: height + BLEED * 2, pointerEvents: 'none' }}>
          <Glyphs {...line} strokeWidth={tube} color={colors.glass} />
          <Group opacity={light}>
            <Glyphs {...line} strokeWidth={tube * 2.4} color={color} opacity={0.5}>
              <BlurMask blur={tube * 3.6} style="normal" />
            </Glyphs>
            <Glyphs {...line} strokeWidth={tube * 1.5} color={color} opacity={0.75}>
              <BlurMask blur={tube * 1.2} style="normal" />
            </Glyphs>
            <Glyphs {...line} strokeWidth={tube} color={color} />
            <Glyphs {...line} strokeWidth={tube * 0.44} color={core(color)} opacity={0.9} />
          </Group>
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ ghost: { fontFamily: fonts.title, opacity: 0 } });
