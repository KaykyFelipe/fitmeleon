import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LIQUID } from '@/components/glass';
import { resetScroll, useHiddenByScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { Pressable } from '@/components/pressable';
import { TabCapsule, type TabName } from '@/components/tab-capsule';
import { LIVE_BAR, LiveBar } from '@/components/workouts/live/live-bar';
import { haptic } from '@/lib/haptics';
import { useNewPost } from '@/feed/new-post';
import { useReduceMotion } from '@/lib/motion';
import { useCollapse } from '@/lib/use-collapse';
import { useDayColor } from '@/profile/day-color';
import { themed, TIME, useTheme } from '@/theme';
import { useMinimized } from '@/workouts/live-store';
import { leaveSport, useOpenSport } from '@/workouts/sport';

const TAB_BAR_HEIGHT = 64;
const SIDE_MARGIN = 16;
const BAR_PADDING = 8;
/** A barra do app: altura e distância dos lados. */
export const TAB_BAR = { height: TAB_BAR_HEIGHT, side: SIDE_MARGIN, padding: BAR_PADDING } as const;
/** No iPhone com iOS 26, a barra da Apple: altura e distância dos lados. */
export const LIQUID_BAR = { height: 62, side: 21, padding: 4 } as const;
const FAB_SIZE = 56;
/** Folga entre a barra e o botão de Novo post. */
export const FAB_GAP = 14;
/** O alto da barra da Apple no iOS 26, contado do pé da tela. */
const LIQUID_TOP = 83;
/** Com ela encolhida, o centro da casa fica a esta distância do pé e do lado esquerdo, e o centro do Novo post fica igual, do lado direito. */
const LIQUID_DOT = 52;
/** Quanto o botão desce: para a linha do Início recolhido. */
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

/** Sem o botão de Novo post: em Treinos ele disputaria com começar o treino; na Dieta e na Evolução, cobriria os números. */
export const NO_POST = ['treinos', 'dieta', 'evolucao'];

/** Espaço que o conteúdo das telas deve deixar livre embaixo para a barra, o treino minimizado e o botão não cobrirem nada. */
export function useTabBarSpace(withPost = true): number {
  const live = useMinimized();
  return useBarTop() + FAB_GAP + (live ? LIVE_BAR : 0) + (withPost ? FAB_SIZE + 6 : 0);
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
  const { start, question } = useNewPost();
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
          start();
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
      {question}
    </Animated.View>
  );
}

type Props = BottomTabBarProps & {
  /** Conteúdo de cada tela, para o Android saber o que desfocar atrás da barra. */
  blurTargets?: Record<string, RefObject<ComponentRef<typeof View> | null>>;
};

/**
 * Navegação de baixo, menos no iPhone com iOS 26, que usa a da Apple (`liquid-tabs.tsx`): a cápsula com as cinco abas e o botão de Novo post flutuando à direita, menos em Treinos e na Evolução.
 * No Início, rolar para baixo encolhe a cápsula até sobrar só a casa e põe o botão na mesma linha; rolar para cima desfaz.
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

  const press = (name: TabName) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    // Tocar na aba já aberta também avisa a tela, que volta ao topo.
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (event.defaultPrevented) return;
    haptic.select();
    if (name === 'treinos') leaveSport();
    if (name !== current) navigateToTab(route.key);
  };

  return (
    <View style={styles.layer}>
      <LiveBar bottom={margin + TAB_BAR_HEIGHT + LIVE_GAP} target={blurTargets?.[current]} />
      <View style={[styles.rail, { bottom: margin }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <TabCapsule
            width={width}
            height={TAB_BAR_HEIGHT}
            padding={BAR_PADDING}
            current={current}
            colorOf={(name) => (name === 'treinos' && sport ? modalities[sport].color : dayColor)}
            collapse={collapse}
            compact={compact}
            target={blurTargets?.[current]}
            onPress={press}
          />
        )}
      </View>
      <NewPostButton color={colors.action} bottom={margin + TAB_BAR_HEIGHT + FAB_GAP} lift={live ? LIVE_BAR : 0} collapse={collapse} away={away || NO_POST.includes(current)} />
    </View>
  );
}

const useStyles = themed(({ shadow }) => ({
  /** A tela inteira; fora da barra e do botão, o toque passa direto. */
  layer: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
  rail: { position: 'absolute', left: SIDE_MARGIN, right: SIDE_MARGIN, height: TAB_BAR_HEIGHT, pointerEvents: 'box-none' },
  /** O centro do botão fica à mesma distância da borda que o centro do Início recolhido. */
  fabPlace: { position: 'absolute', right: LIQUID ? LIQUID_DOT - FAB_SIZE / 2 : SIDE_MARGIN + (TAB_BAR_HEIGHT - FAB_SIZE) / 2 },
  fab: { width: FAB_SIZE, height: FAB_SIZE, borderRadius: FAB_SIZE / 2, alignItems: 'center', justifyContent: 'center', boxShadow: `0 6px 14px ${shadow(0.45)}` },
}));
