import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeInDown, FadeOut, measure, useAnimatedStyle, useSharedValue, withSpring, withTiming, type AnimatedRef, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Tap } from '@/components/tap';
import type { MoveClock } from '@/components/workouts/move-figure';
import { useReduceMotion } from '@/lib/motion';
import { GLIDE, STAGGER, themed, TIME, useTheme } from '@/theme';
import { SPORT, type Sport } from '@/workouts/sports';
import { slotAt, type Slot } from '@/workouts/sports-grid';
import type { Rect } from './sport-bloom';
import { SportFace } from './sport-face';

/** Quanto segurar para começar a arrumar e, já arrumando, para pegar outro cartão sem atrapalhar quem só quer rolar. */
const HOLD_MS = 380;
const GRAB_MS = 90;

type Props = {
  sport: Sport;
  /** O lugar dele na página, de 0 em diante. O 0 é o cartão grande. */
  index: number;
  slots: Slot[];
  line: string;
  clock: MoveClock;
  /** A área dos cartões, para saber onde o dedo está dentro dela. */
  grid: AnimatedRef<Animated.View>;
  arranging: boolean;
  /** Está na mão. */
  held: boolean;
  canRemove: boolean;
  /** O balanço de quem está sendo arrumado, de -1 a 1. Um só para todos. */
  wave: SharedValue<number>;
  /** A página já estava pronta por baixo: nada entra de novo. */
  still: boolean;
  onPick: (from: Rect) => void;
  onGrab: () => void;
  onMove: (to: number) => void;
  onRelease: (done: boolean) => void;
  onRemove: () => void;
  onArrange: () => void;
};

/** Quanto o cartão na mão pode passar dos lados: o grande, do tamanho da página, fugiria da tela. */
const OUT = 18;

/** O cartão de um esporte. O toque abre; segurar começa a arrumar a página, já com ele na mão. */
export function SportTile({ sport, index, slots, line, clock, grid, arranging, held, canRemove, wave, still, onPick, onGrab, onMove, onRelease, onRemove, onArrange }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const box = useRef<ComponentRef<typeof View>>(null);
  const [first] = useState(index);
  const slot = slots[index];
  const x = useSharedValue(slot.x);
  const y = useSharedValue(slot.y);
  const up = useSharedValue(0);
  /** Em que parte do cartão o dedo pegou, de 0 a 1: ele muda de tamanho na mão, e o dedo continua no mesmo ponto. */
  const at = useSharedValue({ x: 0.5, y: 0.5 });
  const over = useSharedValue(index);
  const dragged = useSharedValue(false);

  // Quem não está na mão corre para o lugar dele; quem foi solto, também.
  useEffect(() => {
    if (held) return;
    x.set(reduce ? slot.x : withSpring(slot.x, GLIDE));
    y.set(reduce ? slot.y : withSpring(slot.y, GLIDE));
  }, [held, reduce, slot.x, slot.y, x, y]);
  useEffect(() => {
    up.set(withTiming(held ? 1 : 0, { duration: TIME.fade }));
  }, [held, up]);

  const settle = () => setTimeout(() => dragged.set(false), 60);
  const pan = Gesture.Pan()
    .activateAfterLongPress(arranging ? GRAB_MS : HOLD_MS)
    .onStart((e) => {
      at.set({ x: e.x / slot.width, y: e.y / slot.height });
      over.set(index);
      dragged.set(true);
      scheduleOnRN(onGrab);
    })
    .onUpdate((e) => {
      const area = measure(grid);
      if (!area) return;
      const finger = { x: e.absoluteX - area.pageX, y: e.absoluteY - area.pageY };
      x.set(Math.max(-OUT, Math.min(area.width - slot.width + OUT, finger.x - at.get().x * slot.width)));
      y.set(finger.y - at.get().y * slot.height);
      const to = slotAt(slots, finger.x, finger.y);
      if (to === over.get()) return;
      over.set(to);
      scheduleOnRN(onMove, to);
    })
    .onFinalize((_, done) => {
      if (!dragged.get()) return;
      scheduleOnRN(onRelease, done);
      scheduleOnRN(settle);
    });

  const swing = first % 2 ? 1 : -1;
  const place = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { rotate: `${arranging ? wave.get() * swing * (index === 0 ? 0.5 : 1.1) * (1 - up.get()) : 0}deg` }, { scale: 1 + up.get() * 0.04 }],
  }));
  const open = () => {
    if (arranging || dragged.get()) return;
    box.current?.measureInWindow((left, top, width, height) => onPick({ x: left, y: top, width, height }));
  };
  const { label } = SPORT[sport];
  const actions = arranging
    ? [{ name: 'antes', label: 'Mover para antes' }, { name: 'depois', label: 'Mover para depois' }, ...(canRemove ? [{ name: 'tirar', label: 'Tirar da página' }] : [])]
    : [{ name: 'arrumar', label: 'Arrumar a página' }];
  const act = (name: string) => {
    if (name === 'arrumar') return onArrange();
    if (name === 'tirar') return onRemove();
    onGrab();
    onMove(Math.max(0, Math.min(slots.length - 1, index + (name === 'antes' ? -1 : 1))));
    onRelease(true);
  };
  return (
    <Animated.View style={[styles.tile, { width: slot.width, height: slot.height, zIndex: held ? 2 : 1 }, place]} exiting={reduce ? undefined : FadeOut.duration(TIME.fade)}>
      <Animated.View entering={reduce || still ? undefined : FadeInDown.duration(260).delay(first * STAGGER)}>
        <GestureDetector gesture={pan} touchAction={arranging ? 'none' : 'pan-y'}>
          <View ref={box} collapsable={false}>
            <Tap
              onPress={open} accessibilityLabel={`${label}. ${line}`} accessibilityHint={arranging ? undefined : 'Segure para arrumar a página'}
              accessibilityActions={actions} onAccessibilityAction={(e) => act(e.nativeEvent.actionName)}>
              <SportFace sport={sport} wide={index === 0} height={slot.height} line={line} clock={clock} arranging={arranging} />
            </Tap>
          </View>
        </GestureDetector>
      </Animated.View>
      {arranging && canRemove && !held && (
        // A posição fica por fora: dentro do Tap, a área de toque teria altura zero.
        <View style={styles.corner}>
          <Tap style={styles.remove} hitSlop={8} onPress={onRemove} accessibilityLabel={`Tirar ${label} da página`}>
            <MaterialCommunityIcons name="close" size={16} color={colors.background} />
          </Tap>
        </View>
      )}
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  tile: { position: 'absolute', left: 0, top: 0 },
  corner: { position: 'absolute', left: -8, top: -8 },
  remove: {
    width: 30, height: 30, borderRadius: 15, borderWidth: 2.5, borderColor: colors.background,
    backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center',
  },
}));
