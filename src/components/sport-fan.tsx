import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { useTabBarBottom } from '@/components/pill-tab-bar';
import { modalityLabel } from '@/components/profile/modality-picker';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts, MODALITIES, SPRING, TIME, type WorkoutModality } from '@/theme';
import { chooseSport, SPORTS, useAccent, useSport } from '@/workouts/sport';
import { resetScroll, useHiddenByScroll } from './hide-on-scroll';

export const FAB_SIZE = 56;
const ITEM = 50;
const STEP = 45;

/** Uma opção do leque: sobe do halter até o lugar dela, com mola. */
function Option({ sport, order, current, onPress }: { sport: WorkoutModality; order: number; current: boolean; onPress: () => void }) {
  const reduce = useReduceMotion();
  const out = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) out.set(withDelay(order * STEP, withSpring(1, SPRING)));
  }, [order, out, reduce]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, out.get() * 1.6),
    transform: [{ translateY: (1 - out.get()) * (order + 1) * 40 }, { scale: 0.6 + out.get() * 0.4 }],
  }));
  const { color } = MODALITIES[sport];
  return (
    <Animated.View style={style}>
      <Pressable
        style={({ pressed }) => [styles.option, pressed && styles.pressed]}
        onPress={onPress}
        accessibilityRole="menuitem"
        accessibilityLabel={current ? `${modalityLabel(sport)}, aberto agora` : modalityLabel(sport)}>
        <Text style={styles.label}>{modalityLabel(sport)}</Text>
        <View style={[styles.ring, { borderColor: current ? colors.text : 'transparent' }]}>
          <View style={[styles.circle, { backgroundColor: color, boxShadow: `0 0 16px 1px ${color}66` }]}>
            <MaterialCommunityIcons name={MODALITY_ICON[sport]} size={25} color={colors.onColor} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Halter flutuante das cinco abas: abre o leque de esportes, e cada um leva à sua área, na sua cor. */
export function SportFan() {
  const reduce = useReduceMotion();
  const bottom = useTabBarBottom() + 14;
  const path = usePathname();
  const sport = useSport();
  const { inSport, accent } = useAccent();
  const scrolled = useHiddenByScroll();
  const [open, setOpen] = useState(false);
  const away = scrolled && !open;

  useEffect(resetScroll, [path]);

  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    if (Platform.OS === 'web') window.addEventListener('keydown', escape);
    return () => {
      back.remove();
      if (Platform.OS === 'web') window.removeEventListener('keydown', escape);
    };
  }, [open]);

  const turn = useSharedValue(0);
  const gone = useSharedValue(0);
  useEffect(() => {
    turn.set(reduce ? (open ? 1 : 0) : withTiming(open ? 1 : 0, { duration: TIME.swap, easing: Easing.out(Easing.cubic) }));
  }, [open, reduce, turn]);
  useEffect(() => {
    if (reduce) gone.set(away ? 1 : 0);
    else gone.set(away ? withTiming(1, { duration: TIME.fade }) : withSpring(0, SPRING));
  }, [away, gone, reduce]);

  const place = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, gone.get()), transform: [{ translateY: gone.get() * 90 }, { scale: 1 - gone.get() * 0.4 }] }));
  const dumbbell = useAnimatedStyle(() => ({ opacity: 1 - turn.get(), transform: [{ rotate: `${turn.get() * 90}deg` }] }));
  const cross = useAnimatedStyle(() => ({ opacity: turn.get(), transform: [{ rotate: `${(turn.get() - 1) * 90}deg` }] }));

  const pick = (next: WorkoutModality) => {
    haptic.select();
    setOpen(false);
    chooseSport(next);
    resetScroll();
    router.navigate('/treinos');
  };

  return (
    <View style={styles.layer} accessibilityViewIsModal={open} onAccessibilityEscape={() => setOpen(false)}>
      {open && (
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} exiting={reduce ? undefined : FadeOut.duration(TIME.fade)} style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Fechar os esportes" />
          <View style={[styles.options, { bottom: bottom + FAB_SIZE + 14 }]} accessibilityRole="menu">
            {SPORTS.map((s, i) => (
              <Option key={s} sport={s} order={SPORTS.length - 1 - i} current={inSport && s === sport} onPress={() => pick(s)} />
            ))}
          </View>
        </Animated.View>
      )}
      <Animated.View style={[styles.place, { bottom, pointerEvents: away ? 'none' : 'auto' }, place]}>
        <Pressable
          onPress={() => {
            haptic.tap();
            setOpen(!open);
          }}
          disabled={away}
          aria-hidden={away}
          aria-expanded={open}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Fechar' : 'Treinar: escolher o esporte'}>
          {({ pressed }) => (
            <Animated.View
              style={[
                styles.fab,
                { backgroundColor: accent, transform: [{ scale: pressed ? 0.94 : 1 }], transitionProperty: ['backgroundColor', 'transform'], transitionDuration: 220 },
              ]}>
              <Animated.View style={[styles.icon, dumbbell]}>
                <MaterialCommunityIcons name="dumbbell" size={27} color={colors.onColor} />
              </Animated.View>
              <Animated.View style={[styles.icon, cross]}>
                <MaterialCommunityIcons name="close" size={28} color={colors.onColor} />
              </Animated.View>
            </Animated.View>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11, 12, 13, 0.86)' },
  options: { position: 'absolute', right: 17, gap: 8, alignItems: 'flex-end' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.7 },
  label: { fontFamily: fonts.titleMedium, fontSize: 19, color: colors.text },
  /** Sobra 3 de cada lado para o anel do esporte aberto; centralizado com o halter. */
  ring: { width: ITEM + 12, height: ITEM + 12, borderRadius: (ITEM + 12) / 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  circle: { width: ITEM, height: ITEM, borderRadius: ITEM / 2, alignItems: 'center', justifyContent: 'center' },
  place: { position: 'absolute', right: 20 },
  fab: { width: FAB_SIZE, height: FAB_SIZE, borderRadius: FAB_SIZE / 2, alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 14px rgba(0, 0, 0, 0.45)' },
  icon: { position: 'absolute' },
});
