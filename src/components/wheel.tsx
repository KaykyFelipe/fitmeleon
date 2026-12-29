import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, mix, themed, TIME, useTheme } from '@/theme';

/** Altura de uma linha. */
const ITEM = 48;
const HEIGHT = 236;
/** O raio da roda: as linhas de longe achatam, como em um cilindro. */
const RADIUS = 128;
/** Quantas linhas ainda se veem de cada lado. */
const SEEN = 3.6;
/** Soltando com velocidade, por quantos segundos a roda ainda anda. */
const GLIDE_S = 0.28;
/** Só as linhas de perto existem na tela, de bloco em bloco: a roda do placar do basquete vai a 200. */
const BLOCK = 24;

function near(position: number, last: number) {
  'worklet';
  return Math.min(last, Math.max(0, Math.round(position)));
}

type Props = {
  labels: string[];
  /** Onde a roda abre. */
  start: number;
  /** Cada linha que passa pelo meio. */
  onChange: (index: number) => void;
  color: string;
  accessibilityLabel: string;
};

/** Roda que gira com o dedo e para em uma linha, como a do relógio do iPhone. A mesma nos dois celulares. */
export function Wheel({ labels, start, onChange, color, accessibilityLabel }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const last = labels.length - 1;
  /** Qual linha está no meio, com a fração do caminho até a próxima. */
  const position = useSharedValue(start);
  const from = useSharedValue(start);
  const [now, setNow] = useState(start);

  const block = Math.floor(now / BLOCK);
  const [low, high] = [Math.max(0, (block - 1) * BLOCK), (block + 2) * BLOCK];

  const pass = (index: number) => {
    haptic.select();
    setNow(index);
    onChange(index);
  };
  useAnimatedReaction(
    () => near(position.get(), last),
    (index, before) => {
      if (before !== null && index !== before) scheduleOnRN(pass, index);
    },
  );
  const turnTo = (index: number) => {
    'worklet';
    const far = Math.abs(index - position.get());
    position.set(withTiming(index, { duration: reduce ? 0 : Math.min(1100, TIME.fade + far * 95), easing: Easing.out(Easing.cubic) }));
  };

  const spin = Gesture.Pan()
    .activeOffsetY([-3, 3])
    // Encostar o dedo segura a roda que ainda gira.
    .onBegin(() => cancelAnimation(position))
    .onStart(() => from.set(position.get()))
    .onUpdate((e) => {
      const to = from.get() - e.translationY / ITEM;
      // Passando da ponta, ela cede só um pouco.
      position.set(to < 0 ? to * 0.3 : to > last ? last + (to - last) * 0.3 : to);
    })
    .onEnd((e) => turnTo(near(position.get() - (e.velocityY * GLIDE_S) / ITEM, last)))
    .onFinalize((_, done) => {
      if (!done) turnTo(near(position.get(), last));
    });
  // Tocar em uma linha de cima ou de baixo a traz para o meio.
  const tap = Gesture.Tap().onEnd((e) => turnTo(near(position.get() + (e.y - HEIGHT / 2) / ITEM, last)));

  return (
    <GestureDetector gesture={Gesture.Exclusive(spin, tap)} touchAction="none">
      <View
        style={styles.wheel}
        collapsable={false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: labels[now] }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => turnTo(near(now + (e.nativeEvent.actionName === 'increment' ? 1 : -1), last))}>
        <View style={[styles.band, { backgroundColor: mix(color, colors.background, 0.84), borderColor: `${color}55` }]} />
        {labels.slice(low, high).map((label, i) => (
          <Item key={low + i} label={label} index={low + i} position={position} />
        ))}
      </View>
    </GestureDetector>
  );
}

function Item({ label, index, position }: { label: string; index: number; position: SharedValue<number> }) {
  const styles = useStyles();
  const place = useAnimatedStyle(() => {
    const away = index - position.get();
    const far = Math.abs(away);
    if (far > SEEN) return { opacity: 0, transform: [{ translateY: away > 0 ? HEIGHT : -HEIGHT }] };
    // Achatar dá o mesmo desenho que girar em 3D, sem profundidade: girando, o iPhone passava metade do número por trás da faixa.
    const angle = (away * ITEM) / RADIUS;
    const size = 1.12 - Math.min(1, far) * 0.22;
    return {
      opacity: far < 0.5 ? 1 : Math.max(0, 1 - (far - 0.5) * 0.36) * 0.62,
      transform: [{ translateY: Math.sin(angle) * RADIUS }, { scaleX: size }, { scaleY: size * Math.max(0, Math.cos(angle)) }],
    };
  });
  return (
    <Animated.View style={[styles.item, place]} aria-hidden>
      <Animated.Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.1}>
        {label}
      </Animated.Text>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  wheel: { height: HEIGHT, overflow: 'hidden', justifyContent: 'center' },
  band: { height: ITEM + 6, borderRadius: 20, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth },
  item: { position: 'absolute', left: 0, right: 0, top: (HEIGHT - ITEM) / 2, height: ITEM, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.titleMedium, fontSize: 23, letterSpacing: -0.3, color: colors.text, fontVariant: ['tabular-nums'] },
}));
