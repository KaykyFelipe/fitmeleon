import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Tap } from '@/components/tap';
import { coverOf, FEED_RATIO, MIDDLE, positionOf, spareSide } from '@/feed/photo-size';
import type { LocalMedia } from '@/feed/photos';
import { fit, type Size } from '@/media/crop';
import { GLIDE, TIME } from '@/theme';
import { DARK, SaveButton, TopBar } from './bar';
import { useBack } from './leave';

type Focus = number | undefined;
type Props = { media: LocalMedia[]; first: number; onDone: (focus: Focus[]) => void; onClose: () => void };

/** O quadro do feed, do tamanho da tela. A foto passa por baixo dele, e o que fica dentro é o que o post mostra. */
export function FramePicker({ media, first, onDone, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState<Size | null>(null);
  const [index, setIndex] = useState(first);
  const [seen, setSeen] = useState<number[]>([first]);
  const [focus, setFocus] = useState<Focus[]>(() => media.map((m) => m.focus));
  useBack(onClose);
  const show = (i: number) => {
    setIndex(i);
    setSeen((all) => (all.includes(i) ? all : [...all, i]));
  };
  // Com duas fotos novas, uma de cada vez: a segunda não passa sem a pessoa ver.
  const next = media.findIndex((m, i) => i > first && !seen.includes(i) && spareSide(m) !== null);
  return (
    <View style={styles.screen}>
      <TopBar title="Ajustar" onClose={onClose} right={<SaveButton label={next < 0 ? 'Pronto' : 'Avançar'} onPress={() => (next < 0 ? onDone(focus) : show(next))} />} />
      <View style={styles.stage} onLayout={(e) => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        {stage && <Stage key={`${index} ${stage.width}x${stage.height}`} photo={media[index]} focus={focus[index]} stage={stage} onChange={(at) => setFocus((all) => all.map((f, i) => (i === index ? at : f)))} />}
      </View>
      {media.length > 1 && (
        <View style={styles.strip}>
          {media.map((m, i) => (
            <Tap key={m.uri} style={[styles.thumb, i === index && styles.on]} onPress={() => show(i)} accessibilityLabel={`Ajustar ${m.video ? 'o vídeo' : 'a foto'} ${i + 1}`} accessibilityState={{ selected: i === index }}>
              <Image source={m.uri} style={styles.image} contentFit="cover" contentPosition={positionOf({ ...m, focus: focus[i] })} />
            </Tap>
          ))}
        </View>
      )}
      <View style={{ height: Math.max(insets.bottom, 12) }} />
    </View>
  );
}

type StageProps = { photo: LocalMedia; focus: Focus; stage: Size; onChange: (focus: number) => void };

function Stage({ photo, focus = MIDDLE, stage, onChange }: StageProps) {
  const box = fit(FEED_RATIO, stage);
  const size = coverOf(photo, box);
  const side = spareSide(photo);
  const spare = side === 'x' ? size.width - box.width : size.height - box.height;
  const at = useSharedValue(focus);
  const start = useSharedValue(focus);
  const holding = useSharedValue(0);
  const hint = useSharedValue(1);

  const drag = Gesture.Pan()
    .enabled(side !== null)
    .minDistance(1)
    .onStart(() => {
      start.set(at.get());
      holding.set(withTiming(1, { duration: TIME.fade }));
      hint.set(withTiming(0, { duration: TIME.fade }));
    })
    .onUpdate((e) => {
      const to = start.get() - (side === 'x' ? e.translationX : e.translationY) / spare;
      const inside = Math.max(0, Math.min(1, to));
      // No fim da foto, ela resiste.
      at.set(inside + (to - inside) * 0.25);
    })
    .onFinalize(() => {
      const inside = Math.max(0, Math.min(1, at.get()));
      if (inside !== at.get()) at.set(withSpring(inside, GLIDE));
      holding.set(withTiming(0, { duration: TIME.fade }));
      scheduleOnRN(onChange, inside);
    });
  /** Para quem usa leitor de tela: um décimo de cada vez. */
  const nudge = (by: number) => {
    const to = Math.max(0, Math.min(1, focus + by));
    at.set(to);
    onChange(to);
  };

  const left = box.x + (box.width - size.width) / 2;
  const top = box.y + (box.height - size.height) / 2;
  const moved = useAnimatedStyle(() => {
    const by = (MIDDLE - at.get()) * spare;
    return { transform: [{ translateX: side === 'x' ? by : 0 }, { translateY: side === 'y' ? by : 0 }] };
  });
  const lines = useAnimatedStyle(() => ({ opacity: holding.get() }));
  const arrows = useAnimatedStyle(() => ({ opacity: hint.get() }));
  return (
    <GestureDetector gesture={drag}>
      <View
        style={StyleSheet.absoluteFill} collapsable={false} accessible accessibilityRole="adjustable" accessibilityLabel="Pedaço da foto que aparece no feed"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(focus * 100) }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1)}>
        <Animated.View style={[styles.photo, { left, top, width: size.width, height: size.height }, moved]}>
          <Image source={photo.uri} style={styles.image} contentFit="cover" />
        </Animated.View>
        {/* O que fica fora do feed continua à vista, apagado. */}
        <View style={[styles.shade, { left: 0, right: 0, top: 0, height: box.y }]} />
        <View style={[styles.shade, { left: 0, right: 0, top: box.y + box.height, bottom: 0 }]} />
        <View style={[styles.shade, { left: 0, width: box.x, top: box.y, height: box.height }]} />
        <View style={[styles.shade, { left: box.x + box.width, right: 0, top: box.y, height: box.height }]} />
        <View style={[styles.box, { left: box.x, top: box.y, width: box.width, height: box.height }]}>
          <Animated.View style={[StyleSheet.absoluteFill, lines]}>
            {(['33.33%', '66.66%'] as const).map((place) => (
              <View key={place} style={StyleSheet.absoluteFill}>
                <View style={[styles.line, { left: place, top: 0, bottom: 0, width: StyleSheet.hairlineWidth }]} />
                <View style={[styles.line, { top: place, left: 0, right: 0, height: StyleSheet.hairlineWidth }]} />
              </View>
            ))}
          </Animated.View>
          {side && (
            <Animated.View style={[styles.hint, arrows]}>
              <MaterialCommunityIcons name={side === 'y' ? 'arrow-up-down' : 'arrow-left-right'} size={22} color="#ffffff" />
            </Animated.View>
          )}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: DARK.background },
  stage: { flex: 1, marginTop: 6, overflow: 'hidden' },
  photo: { position: 'absolute' },
  image: { flex: 1, pointerEvents: 'none' },
  shade: { position: 'absolute', backgroundColor: 'rgba(11, 12, 13, 0.74)', pointerEvents: 'none' },
  box: { position: 'absolute', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  line: { position: 'absolute', backgroundColor: 'rgba(255, 255, 255, 0.7)' },
  hint: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11, 12, 13, 0.62)' },
  strip: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingTop: 12 },
  thumb: { width: 52, height: 65, borderRadius: 9, overflow: 'hidden', opacity: 0.5 },
  on: { opacity: 1, boxShadow: `0 0 0 2px ${DARK.background}, 0 0 0 3.5px ${DARK.text}` },
});
