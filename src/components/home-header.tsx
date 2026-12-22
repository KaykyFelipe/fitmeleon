import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, MIN_TOUCH } from '@/theme';

export const HOME_TABS = ['Para você', 'Seguindo', 'Explorar'] as const;
export type HomeTab = (typeof HOME_TABS)[number];

type Props = { active: HomeTab; onChange: (tab: HomeTab) => void; hasNotifications?: boolean };

/**
 * Topo fixo do Início: logo, notificações com ponto verde e as abas Para você, Seguindo e Explorar.
 * A barrinha verde desliza até a aba ativa em 350 ms. O ícone de mensagens fica oculto até existir
 * mensagem direta (Proposta da especificação).
 */
export function HomeHeader({ active, onChange, hasNotifications = false }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [layouts, setLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const x = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    const target = layouts[active];
    if (!target) return;
    const duration = reduceMotion ? 0 : 350;
    x.value = withTiming(target.x, { duration });
    width.value = withTiming(target.width, { duration });
  }, [active, layouts, reduceMotion, x, width]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], width: width.value }));

  const onTabLayout = (tab: HomeTab) => (e: LayoutChangeEvent) => {
    const { x: tabX, width: tabWidth } = e.nativeEvent.layout;
    setLayouts((prev) => ({ ...prev, [tab]: { x: tabX, width: tabWidth } }));
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topRow}>
        <Image
          source={require('@/assets/brand/fitmeleon-logotipo-branco.png')}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Fitmeleon"
        />
        <Pressable style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Notificações">
          <MaterialCommunityIcons name="bell-outline" size={24} color={colors.text} />
          {hasNotifications && <View style={styles.dot} />}
        </Pressable>
      </View>

      <View style={styles.tabs}>
        {HOME_TABS.map((tab) => {
          const selected = tab === active;
          return (
            <Pressable
              key={tab}
              onLayout={onTabLayout(tab)}
              onPress={() => onChange(tab)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={styles.tab}>
              <Text style={[styles.tabText, selected && styles.tabTextActive]}>{tab}</Text>
            </Pressable>
          );
        })}
        <Animated.View style={[styles.indicator, indicator]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 132, height: 18 },
  iconButton: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.action,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  tabs: { flexDirection: 'row', gap: 24, marginTop: 4 },
  tab: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  tabText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSecondary },
  tabTextActive: { fontFamily: fonts.bodySemiBold, color: colors.text },
  indicator: { position: 'absolute', left: 0, bottom: 0, height: 3, borderRadius: 2, backgroundColor: colors.action },
});
