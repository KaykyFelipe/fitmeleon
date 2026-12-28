import { Canvas, Group, Image, Path, Picture, rect, type SkImage } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { themed } from '@/theme';
import type { Ink } from '@/share/brush';
import { FRAME, type Drawn } from '@/share/draw';
import { fitIn, inside, zoomed } from '@/share/place';
import type { Spot } from '@/share/render';

const SQUARE = 14;
/** Quadriculado que diz "aqui é transparente". Contrasta com a cor da letra, e não com o modo do app. */
const CHECKER: Record<Ink, [string, string]> = { white: ['#2b3036', '#363c43'], black: ['#e3e7eb', '#f6f8f9'] };
const SWIPE = 40;

type AloneProps = { drawn: Drawn; ink: Ink; width: number; height: number; label: string; onStep: (by: 1 | -1) => void };

/** Só o treino, em cima do quadriculado. Deslizar para os lados troca de modelo. */
export function Alone({ drawn, ink, width, height, label, onStep }: AloneProps) {
  const styles = useStyles();
  const [back, front] = CHECKER[ink];
  const squares = useMemo(() => {
    let d = '';
    for (let y = 0; y * SQUARE < height; y++) for (let x = y % 2; x * SQUARE < width; x += 2) d += `M${x * SQUARE} ${y * SQUARE}h${SQUARE}v${SQUARE}h-${SQUARE}z`;
    return d;
  }, [height, width]);
  const pad = 26;
  const fit = fitIn(drawn.width, drawn.height, width - pad * 2, height - pad * 2);
  const swipe = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .failOffsetY([-20, 20])
    .onEnd((e) => {
      if (Math.abs(e.translationX) > SWIPE) scheduleOnRN(onStep, e.translationX < 0 ? 1 : -1);
    });
  return (
    <GestureDetector gesture={swipe}>
      <View style={[styles.stage, { width, height, backgroundColor: back }]} accessible accessibilityRole="image" accessibilityLabel={label}>
        <Canvas style={styles.canvas}>
          <Path path={squares} color={front} />
          <Group transform={[{ translateX: pad + fit.x }, { translateY: pad + fit.y }, { scale: fit.scale }]}>
            <Picture picture={drawn.picture} />
          </Group>
        </Canvas>
      </View>
    </GestureDetector>
  );
}

type PhotoProps = { drawn: Drawn; photo: SkImage; spot: SharedValue<Spot>; width: number; label: string };

/** O treino em cima da foto. Um dedo arrasta e dois mudam o tamanho. */
export function OnPhoto({ drawn, photo, spot, width, label }: PhotoProps) {
  const styles = useStyles();
  const unit = width / FRAME.width;
  const height = FRAME.height * unit;
  const middle = { x: drawn.x + drawn.width / 2, y: drawn.y + drawn.height / 2 };

  // Conta de mudança em mudança: arrastar e abrir os dedos acontecem juntos, e um não apaga o outro.
  const drag = Gesture.Pan().onChange((e) => {
    const now = spot.get();
    spot.set({ ...now, x: inside(now.x + e.changeX / unit, middle.x, FRAME.width), y: inside(now.y + e.changeY / unit, middle.y, FRAME.height) });
  });
  const pinch = Gesture.Pinch().onChange((e) => {
    const now = spot.get();
    spot.set({ ...now, scale: zoomed(now.scale, e.scaleChange) });
  });
  const place = useDerivedValue(() => {
    const { x, y, scale } = spot.get();
    return [{ scale: unit }, { translateX: middle.x + x }, { translateY: middle.y + y }, { scale }, { translateX: -drawn.width / 2 }, { translateY: -drawn.height / 2 }];
  });

  return (
    <GestureDetector gesture={Gesture.Simultaneous(drag, pinch)}>
      <View style={[styles.stage, { width, height }]} accessible accessibilityRole="image" accessibilityLabel={label}>
        <Canvas style={styles.canvas}>
          <Image image={photo} rect={rect(0, 0, width, height)} fit="cover" />
          <Group transform={place}>
            <Picture picture={drawn.picture} />
          </Group>
        </Canvas>
      </View>
    </GestureDetector>
  );
}

const useStyles = themed(({ colors }) => ({
  stage: { borderRadius: 22, overflow: 'hidden', backgroundColor: colors.card },
  canvas: { flex: 1, pointerEvents: 'none' },
}));
