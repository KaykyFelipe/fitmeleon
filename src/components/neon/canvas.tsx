import { BlurMask, Canvas, Group, Path, type PathDef } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { useTheme } from '@/theme';

/** Área do desenho: x, y, largura e altura. */
export type Box = readonly [number, number, number, number];

type CanvasProps = {
  box: Box;
  width: number;
  /** Folga em volta, para o halo não ser cortado. */
  bleed?: number;
  style?: StyleProp<ViewStyle>;
  /** Recebe quantas unidades do desenho cabem em um ponto da tela, para o traço ter sempre a mesma grossura. */
  children: (unit: number) => ReactNode;
};

/** Tela de desenho do neon. O halo passa da borda, mas não ocupa espaço nem recebe toque. */
export function NeonCanvas({ box: [x, y, w, h], width, bleed = 28, style, children }: CanvasProps) {
  const scale = width / w;
  return (
    <View style={[{ width, height: h * scale }, style]} pointerEvents="none" aria-hidden>
      <Canvas style={{ position: 'absolute', left: -bleed, top: -bleed, width: width + bleed * 2, height: h * scale + bleed * 2 }}>
        <Group transform={[{ translateX: bleed }, { translateY: bleed }, { scale }, { translateX: -x }, { translateY: -y }]}>{children(1 / scale)}</Group>
      </Canvas>
    </View>
  );
}

type GasProps = {
  path: PathDef;
  color: string;
  /** Grossura do tubo, nas unidades do desenho. */
  stroke: number;
  light: SharedValue<number>;
  /** Quanto do traço tem gás, de 0 a 1. Sem isso, o traço inteiro. */
  filled?: SharedValue<number>;
  /** Força do halo. */
  halo?: number;
};

/** Um traço em neon: vidro por baixo; por cima, halo largo, halo curto, tubo na cor e miolo claro. Vai dentro de `NeonCanvas`. */
export function Gas({ path, color, stroke, light, filled, halo = 1 }: GasProps) {
  const { colors, core } = useTheme();
  const end = useDerivedValue(() => filled?.get() ?? 1);
  // Com ponta redonda, um traço de tamanho zero ainda deixa uma bolinha.
  const opacity = useDerivedValue(() => (end.get() > 0.002 ? light.get() : 0));
  const line = { path, style: 'stroke', strokeCap: 'round', strokeJoin: 'round', start: 0, end } as const;
  return (
    <>
      <Path path={path} style="stroke" strokeCap="round" strokeJoin="round" strokeWidth={stroke} color={colors.glass} />
      <Group opacity={opacity}>
        <Path {...line} strokeWidth={stroke * 2.4} color={color} opacity={0.5 * halo}>
          <BlurMask blur={stroke * 3.4} style="normal" />
        </Path>
        <Path {...line} strokeWidth={stroke * 1.5} color={color} opacity={0.75 * halo}>
          <BlurMask blur={stroke * 1.1} style="normal" />
        </Path>
        <Path {...line} strokeWidth={stroke} color={color} />
        <Path {...line} strokeWidth={stroke * 0.44} color={core(color)} opacity={0.9} />
      </Group>
    </>
  );
}
