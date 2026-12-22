import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, MIN_TOUCH } from '@/theme';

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

/**
 * Barra inferior em pílula: cinco ícones, 64 de altura e 16 de margem lateral.
 * Liquid Glass no iPhone com iOS 26 ou superior; fundo translúcido com desfoque nos outros.
 */
export function PillTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.pill}>
        <Background />
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const focused = state.index === index;

          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label}
              style={styles.item}>
              <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
                <MaterialCommunityIcons
                  name={tab.icon}
                  size={24}
                  color={focused ? colors.action : colors.textSecondary}
                />
              </View>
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
    paddingHorizontal: 8,
    borderWidth: StyleSheet.hairlineWidth,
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
  iconBoxActive: { backgroundColor: 'rgba(62, 203, 116, 0.16)' },
});
