import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState, type ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useDayColor } from '@/profile/day-color';
import { colors, core, MIN_TOUCH, TIME } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Ícone e nome de cada aba, na ordem da barra. */
export const TABS: Record<string, { icon: IconName; label: string }> = {
  index: { icon: 'home-variant', label: 'Início' },
  treinos: { icon: 'dumbbell', label: 'Treinos' },
  dieta: { icon: 'food-apple-outline', label: 'Dieta' },
  evolucao: { icon: 'chart-bar', label: 'Evolução' },
  perfil: { icon: 'account-outline', label: 'Perfil' },
};

export const TAB_BAR_HEIGHT = 64;
const SIDE_MARGIN = 16;
const BAR_PADDING = 8;
const BORDER = StyleSheet.hairlineWidth;

/** Espaço que o conteúdo das telas deve deixar livre embaixo para a barra não cobrir nada. */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + Math.max(insets.bottom, 12) + 12;
}

function Background() {
  if (Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" colorScheme="dark" />;
  }
  return (
    <>
      <BlurView style={StyleSheet.absoluteFill} intensity={40} tint="dark" />
      <View style={[StyleSheet.absoluteFill, styles.fallbackTint]} />
    </>
  );
}

/** Ícone de uma aba. Acende quando o tubo chega embaixo dele. */
function TabIcon({ icon, focused, color }: { icon: IconName; focused: boolean; color: string }) {
  const reduce = useReduceMotion();
  const lit = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    lit.set(reduce ? (focused ? 1 : 0) : withDelay(focused ? TIME.swap / 2 : 0, withTiming(focused ? 1 : 0, { duration: TIME.fade })));
  }, [focused, lit, reduce]);
  const on = useAnimatedStyle(() => ({ opacity: lit.get() }));
  const off = useAnimatedStyle(() => ({ opacity: 1 - lit.get() }));
  return (
    <View style={styles.iconBox}>
      <Animated.View style={off}>
        <MaterialCommunityIcons name={icon} size={24} color={colors.textSecondary} />
      </Animated.View>
      <Animated.View style={[styles.iconLit, { backgroundColor: `${color}1f`, boxShadow: `0 0 16px 6px ${color}1f` }, on]}>
        <MaterialCommunityIcons name={icon} size={24} color={color} />
      </Animated.View>
    </View>
  );
}

const TUBE = 22;

/** Tubo embaixo da aba ativa. A ponta da frente sai antes da de trás, e ele estica no caminho. */
function ActiveTube({ index, slot, color }: { index: number; slot: number; color: string }) {
  const reduce = useReduceMotion();
  const head = useSharedValue(index);
  const tail = useSharedValue(index);
  useEffect(() => {
    const move = (duration: number) => withTiming(index, { duration: reduce ? 0 : duration, easing: Easing.out(Easing.cubic) });
    head.set(move(TIME.swap * 0.7));
    tail.set(move(TIME.swap));
  }, [head, index, reduce, tail]);
  const place = useAnimatedStyle(() => {
    const middle = (head.get() + tail.get()) / 2;
    const stretch = (Math.abs(head.get() - tail.get()) * slot) / TUBE;
    return { transform: [{ translateX: BAR_PADDING + (middle + 0.5) * slot - TUBE / 2 }, { scaleX: 1 + stretch }] };
  });
  return <Animated.View style={[styles.tube, { backgroundColor: core(color), borderColor: color, boxShadow: `0 0 4px ${color}, 0 0 14px 1px ${color}` }, place]} />;
}

/**
 * Barra inferior em pílula: cinco ícones, 64 de altura e 16 de margem lateral.
 * Liquid Glass no iPhone com iOS 26 ou superior; fundo translúcido com desfoque nos outros.
 * A aba ativa acende na cor do dia.
 */
export function PillTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const color = useDayColor();
  const [width, setWidth] = useState(0);
  const shown = state.routes.filter((route) => TABS[route.name]);
  const active = shown.findIndex((route) => route.key === state.routes[state.index].key);

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.pill} onLayout={(e) => setWidth(e.nativeEvent.layout.width - BORDER * 2)}>
        <Background />
        {width > 0 && active >= 0 && <ActiveTube index={active} slot={(width - BAR_PADDING * 2) / shown.length} color={color} />}
        {shown.map((route, index) => {
          const tab = TABS[route.name];
          const focused = active === index;

          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (focused || event.defaultPrevented) return;
            haptic.select();
            navigateToTab(route.key);
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label}
              style={styles.item}>
              <TabIcon icon={tab.icon} focused={focused} color={color} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: SIDE_MARGIN },
  pill: {
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: BAR_PADDING,
    borderWidth: BORDER,
    borderColor: colors.cardBorder,
  },
  fallbackTint: { backgroundColor: 'rgba(22, 24, 26, 0.72)' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: MIN_TOUCH },
  iconBox: {
    width: 52,
    height: MIN_TOUCH,
    borderRadius: MIN_TOUCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLit: { position: 'absolute', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tube: { position: 'absolute', left: 0, bottom: 7, width: TUBE, height: 4, borderRadius: 2, borderWidth: 1 },
});
