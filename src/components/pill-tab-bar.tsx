import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState, type ComponentProps, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass, LIQUID } from '@/components/glass';
import { resetScroll, useHiddenByScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { Pressable } from '@/components/pressable';
import { LIVE_BAR, LiveBar } from '@/components/workouts/live/live-bar';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useCollapse } from '@/lib/use-collapse';
import { useDayColor } from '@/profile/day-color';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { useMinimized } from '@/workouts/live-store';
import { leaveSport, useOpenSport } from '@/workouts/sport';
import { SPORT } from '@/workouts/sports';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Ícone e nome de cada aba, na ordem da barra. */
export const TABS: Record<'index' | 'treinos' | 'dieta' | 'evolucao' | 'perfil', { icon: IconName; label: string }> = {
  index: { icon: 'home-variant-outline', label: 'Início' },
  treinos: { icon: 'dumbbell', label: 'Treinos' },
  dieta: { icon: 'food-apple-outline', label: 'Dieta' },
  evolucao: { icon: 'chart-bar', label: 'Evolução' },
  perfil: { icon: 'account-outline', label: 'Perfil' },
};

const TAB_BAR_HEIGHT = 64;
const SIDE_MARGIN = 16;
const BAR_PADDING = 8;
const BORDER = StyleSheet.hairlineWidth;
const FAB_SIZE = 56;
/** Folga entre a barra e o botão de Novo post. */
export const FAB_GAP = 14;
/** O alto da barra da Apple no iOS 26, contado do pé da tela. */
const LIQUID_TOP = 83;
/** O centro do círculo em que ela se recolhe, contado do pé e do lado da tela. */
const LIQUID_DOT = 52;
/** Quanto o botão desce para ficar na linha do Início, centro com centro. */
const FAB_DROP = LIQUID ? LIQUID_TOP + FAB_GAP + FAB_SIZE / 2 - LIQUID_DOT : FAB_GAP + (TAB_BAR_HEIGHT + FAB_SIZE) / 2;
/** Folga entre a barra e o treino minimizado. */
export const LIVE_GAP = 10;

const useBarMargin = () => Math.max(useSafeAreaInsets().bottom, 12);

/** Do pé da tela até o alto da barra. */
export function useBarTop(): number {
  const { bottom } = useSafeAreaInsets();
  const margin = useBarMargin();
  return LIQUID ? Math.max(bottom, LIQUID_TOP) : margin + TAB_BAR_HEIGHT;
}

/** Sem o botão de Novo post: em Treinos ele disputaria com começar o treino; na Evolução, cobriria os números. */
export const NO_POST = ['treinos', 'evolucao'];

/** Espaço que o conteúdo das telas deve deixar livre embaixo para a barra, o treino minimizado e o botão não cobrirem nada. */
export function useTabBarSpace(withPost = true): number {
  const live = useMinimized();
  return useBarTop() + FAB_GAP + (live ? LIVE_BAR : 0) + (withPost ? FAB_SIZE + 6 : 0);
}

function Face({ icon, label, color }: { icon: IconName; label: string; color: string }) {
  const styles = useStyles();
  return (
    <>
      <MaterialCommunityIcons name={icon} size={25} color={color} />
      <Text style={[styles.label, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
        {label}
      </Text>
    </>
  );
}

type ItemProps = {
  name: string;
  index: number;
  slot: number;
  focused: boolean;
  color: string;
  /** 0 com a barra inteira, 1 com a barra recolhida. */
  collapse: SharedValue<number>;
  hidden: boolean;
  onPress: () => void;
};

/** Uma aba da barra. Ao recolher, o Início vai para o centro do círculo, e as outras deslizam na direção dele e somem. */
function TabItem({ name, index, slot, focused, color, collapse, hidden, onPress }: ItemProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const stays = name === 'index';
  const lit = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    lit.set(reduce ? (focused ? 1 : 0) : withDelay(focused ? TIME.swap / 4 : 0, withTiming(focused ? 1 : 0, { duration: TIME.fade })));
  }, [focused, lit, reduce]);
  const on = useAnimatedStyle(() => ({ opacity: lit.get() }));
  const off = useAnimatedStyle(() => ({ opacity: 1 - lit.get() }));

  const move = useAnimatedStyle(() => {
    const p = collapse.get();
    if (stays) return { transform: [{ translateX: p * (TAB_BAR_HEIGHT / 2 - BORDER - BAR_PADDING - slot / 2) }] };
    return { opacity: Math.max(0, 1 - p * 1.25), transform: [{ translateX: -p * index * Math.min(slot, 90) * 0.55 }] };
  });

  const face = TABS[name as keyof typeof TABS];

  return (
    <Animated.View style={[{ width: slot }, move]}>
      <Pressable
        style={styles.item}
        onPress={onPress}
        disabled={hidden}
        tabIndex={hidden ? -1 : 0}
        aria-hidden={hidden}
        accessibilityRole="tab"
        aria-selected={focused}
        accessibilityLabel={face.label}>
        <Animated.View style={[styles.face, off]}>
          <Face {...face} color={colors.text} />
        </Animated.View>
        <Animated.View style={[styles.face, styles.faceLit, on]} aria-hidden>
          <Face {...face} color={color} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

type NewPostProps = {
  color: string;
  bottom: number;
  /** Quanto ele sobe para dar lugar ao treino minimizado. */
  lift: number;
  /** 1 com a barra recolhida: ele desce para a linha dela. */
  collapse?: SharedValue<number>;
  away: boolean;
};

/** Escrever um post. No Início recolhido, desce para a linha da barra; nas outras abas, some no lugar enquanto a página desce. */
export function NewPostButton({ color, bottom, lift, collapse, away }: NewPostProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const gone = useSharedValue(Number(away));
  useEffect(() => {
    gone.set(reduce ? Number(away) : withTiming(Number(away), { duration: TIME.fade }));
  }, [away, gone, reduce]);
  const raised = useSharedValue(lift);
  useEffect(() => {
    raised.set(reduce ? lift : withTiming(lift, { duration: TIME.swap }));
  }, [lift, raised, reduce]);
  const place = useAnimatedStyle(() => {
    const low = collapse ? collapse.get() : 0;
    return { opacity: 1 - gone.get(), transform: [{ translateY: low * FAB_DROP - (1 - low) * raised.get() }] };
  });
  return (
    <Animated.View style={[styles.fabPlace, { bottom, pointerEvents: away ? 'none' : 'auto' }, place]}>
      <Pressable
        onPress={() => {
          haptic.tap();
          router.push('/novo-post');
        }}
        disabled={away}
        tabIndex={away ? -1 : 0}
        aria-hidden={away}
        accessibilityRole="button"
        accessibilityLabel="Novo post">
        {({ pressed }) => (
          <Animated.View
            style={[
              styles.fab,
              { backgroundColor: color, transform: [{ scale: pressed ? 0.94 : 1 }], transitionProperty: ['backgroundColor', 'transform'], transitionDuration: 220 },
            ]}>
            <MaterialCommunityIcons name="square-edit-outline" size={27} color={colors.onColor} />
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
}

type Props = BottomTabBarProps & {
  /** Conteúdo de cada tela, para o Android saber o que desfocar atrás da barra. */
  blurTargets?: Record<string, RefObject<ComponentRef<typeof View> | null>>;
};

/**
 * Navegação de baixo, menos no iPhone com iOS 26, que usa a da Apple (`liquid-tabs.tsx`): a cápsula com as cinco abas e o botão de Novo post flutuando à direita, menos em Treinos e na Evolução.
 * No Início, rolar para baixo recolhe a cápsula em volta do Início e põe o botão na mesma linha; rolar para cima desfaz.
 * A aba ativa acende na cor do dia, e Treinos, na cor do tipo aberto. Tocar em Treinos abre sempre a página com todos os tipos.
 */
export function PillTabBar({ state, emitter, navigateToTab, blurTargets }: Props) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const margin = useBarMargin();
  const dayColor = useDayColor();
  const sport = useOpenSport();
  const compact = useHomeCompact();
  const away = useHiddenByScroll();
  const live = useMinimized();
  const [width, setWidth] = useState(0);

  const current = state.routes[state.index].name;
  const collapse = useCollapse(compact);

  useEffect(resetScroll, [state.index]);

  const inner = width - BORDER * 2;
  const slot = (inner - BAR_PADDING * 2) / state.routes.length;
  const capsule = useAnimatedStyle(() => ({ width: width - collapse.get() * (width - TAB_BAR_HEIGHT) }), [width]);

  return (
    <View style={styles.layer}>
      <LiveBar bottom={margin + TAB_BAR_HEIGHT + LIVE_GAP} target={blurTargets?.[current]} />
      <View style={[styles.rail, { bottom: margin }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <Animated.View style={[styles.capsule, capsule]} accessibilityRole="tablist">
            <Glass radius={TAB_BAR_HEIGHT / 2} target={blurTargets?.[current]} />
            <View style={[styles.row, { width: inner }]}>
              {state.routes.map((route, index) => {
                const focused = state.index === index;
                const isWorkouts = route.name === 'treinos';
                const onPress = () => {
                  // Tocar na aba já aberta também avisa a tela, que volta ao topo.
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (event.defaultPrevented) return;
                  haptic.select();
                  if (isWorkouts) leaveSport();
                  if (!focused) navigateToTab(route.key);
                };
                return (
                  <TabItem
                    key={route.key}
                    name={route.name}
                    index={index}
                    slot={slot}
                    focused={focused}
                    color={isWorkouts && sport ? modalities[SPORT[sport].type].color : dayColor}
                    collapse={collapse}
                    hidden={compact && route.name !== 'index'}
                    onPress={onPress}
                  />
                );
              })}
            </View>
          </Animated.View>
        )}
      </View>
      <NewPostButton color={colors.action} bottom={margin + TAB_BAR_HEIGHT + FAB_GAP} lift={live ? LIVE_BAR : 0} collapse={collapse} away={away || NO_POST.includes(current)} />
    </View>
  );
}

const useStyles = themed(({ colors, shadow }) => ({
  /** A tela inteira; fora da barra e do botão, o toque passa direto. */
  layer: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
  rail: { position: 'absolute', left: SIDE_MARGIN, right: SIDE_MARGIN, height: TAB_BAR_HEIGHT, pointerEvents: 'box-none' },
  capsule: { height: TAB_BAR_HEIGHT, borderRadius: TAB_BAR_HEIGHT / 2, overflow: 'hidden', borderWidth: BORDER, borderColor: colors.hairline },
  /** Largura fixa: ao recolher, a cápsula corta a fileira em vez de espremer os ícones. */
  row: { position: 'absolute', top: 0, bottom: 0, left: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: BAR_PADDING },
  item: { height: TAB_BAR_HEIGHT, minWidth: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  /** Mais larga que a aba: "Evolução" cabe inteira em telas estreitas. */
  face: { alignItems: 'center', gap: 2, marginHorizontal: -10 },
  faceLit: { position: 'absolute' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 14 },
  /** O centro do botão fica à mesma distância da borda que o centro do Início recolhido. */
  fabPlace: { position: 'absolute', right: LIQUID ? LIQUID_DOT - FAB_SIZE / 2 : SIDE_MARGIN + (TAB_BAR_HEIGHT - FAB_SIZE) / 2 },
  fab: { width: FAB_SIZE, height: FAB_SIZE, borderRadius: FAB_SIZE / 2, alignItems: 'center', justifyContent: 'center', boxShadow: `0 6px 14px ${shadow(0.45)}` },
}));
