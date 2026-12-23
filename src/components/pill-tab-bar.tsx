import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resetScroll, useHiddenByScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { modalityLabel } from '@/components/profile/modality-picker';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { SportMenu } from '@/components/workouts/sport-menu';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useCollapse } from '@/lib/use-collapse';
import { useDayColor } from '@/profile/day-color';
import { colors, fonts, MIN_TOUCH, MODALITIES, SPRING, TIME, type WorkoutModality } from '@/theme';
import { chooseSport, useSport } from '@/workouts/sport';
import { optionAt } from '@/workouts/sports';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Ícone e nome de cada aba. A ordem vem das telas em `(tabs)/_layout.tsx`. Treinos assume o nome e o ícone do tipo aberto. */
const TABS: Record<string, { icon: IconName; label: string }> = {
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
const FAB_GAP = 14;
/** Quanto o botão desce para ficar na linha do Início, centro com centro. */
const FAB_DROP = FAB_GAP + (TAB_BAR_HEIGHT + FAB_SIZE) / 2;

/** Quanto tempo segurar a aba para começar a arrastar. */
const HOLD_MS = 240;

const useBarMargin = () => Math.max(useSafeAreaInsets().bottom, 12);

/** Espaço que o conteúdo das telas deve deixar livre embaixo para a barra e o botão não cobrirem nada. Treinos não tem o botão. */
export const useTabBarSpace = (withPost = true): number => useBarMargin() + TAB_BAR_HEIGHT + FAB_GAP + (withPost ? FAB_SIZE + 6 : 0);

/** Fora do Liquid Glass, um fio de luz em volta faz a cápsula parecer vidro. */
const RIM = 'inset 0 1px 1px rgba(255, 255, 255, 0.18), inset 0 -10px 22px rgba(255, 255, 255, 0.05)';

/** Vidro da barra: Liquid Glass no iPhone com iOS 26 ou superior; desfoque com tinta escura nos outros. */
function Glass({ target }: { target?: RefObject<ComponentRef<typeof View> | null> }) {
  if (Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable()) {
    return <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" colorScheme="dark" />;
  }
  return (
    <>
      {/* No Android 11 ou anterior o desfoque pesa: fica só o fundo translúcido. */}
      <BlurView style={StyleSheet.absoluteFill} intensity={45} tint="dark" blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" />
      <View style={[StyleSheet.absoluteFill, styles.tint]} />
    </>
  );
}

function Face({ icon, label, color, opens }: { icon: IconName; label: string; color: string; opens?: boolean }) {
  return (
    <>
      {opens && (
        <View style={styles.opens}>
          <MaterialCommunityIcons name="chevron-up" size={14} color={color} />
        </View>
      )}
      <MaterialCommunityIcons name={icon} size={25} color={color} />
      <Text style={[styles.label, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
        {label}
      </Text>
    </>
  );
}

type ItemProps = {
  name: string;
  icon: IconName;
  label: string;
  /** A aba abre opções acima dela: `true` com elas na tela. */
  expanded?: boolean;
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
function TabItem({ name, icon, label, expanded, index, slot, focused, color, collapse, hidden, onPress }: ItemProps) {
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

  const face = { icon: expanded ? ('close' as const) : icon, label, opens: expanded === false };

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
        aria-expanded={expanded}
        accessibilityLabel={label}
        accessibilityHint={expanded === undefined ? undefined : 'Toque com a aba aberta para trocar o tipo de treino'}>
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

type HoldProps = {
  enabled: boolean;
  onHold: () => void;
  onMove: (under: WorkoutModality | null) => void;
  onDrop: (under: WorkoutModality | null) => void;
  children: ReactNode;
};

/** Segurar a aba abre as opções; arrastar, sem soltar, escolhe a que está embaixo do dedo. */
function HoldAndDrag({ enabled, onHold, onMove, onDrop, children }: HoldProps) {
  const last = useSharedValue<WorkoutModality | null>(null);
  const pan = Gesture.Pan()
    .enabled(enabled)
    .activateAfterLongPress(HOLD_MS)
    .runOnJS(true)
    .onStart(() => {
      last.set(null);
      onHold();
    })
    .onUpdate((e) => {
      const under = optionAt(-e.y);
      if (under === last.get()) return;
      last.set(under);
      onMove(under);
    })
    .onEnd((_, done) => onDrop(done ? last.get() : null));
  return (
    <GestureDetector gesture={pan}>
      <View>{children}</View>
    </GestureDetector>
  );
}

/** Escrever um post. No Início recolhido, desce para a linha da barra; nas outras abas, some enquanto a página desce. */
function NewPostButton({ color, bottom, collapse, away }: { color: string; bottom: number; collapse: SharedValue<number>; away: boolean }) {
  const reduce = useReduceMotion();
  const gone = useSharedValue(0);
  useEffect(() => {
    if (reduce) gone.set(away ? 1 : 0);
    else gone.set(away ? withTiming(1, { duration: TIME.fade }) : withSpring(0, SPRING));
  }, [away, gone, reduce]);
  const place = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, Math.max(0, gone.get())),
    transform: [{ translateY: collapse.get() * FAB_DROP + gone.get() * 90 }, { scale: 1 - gone.get() * 0.4 }],
  }));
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
 * Navegação de baixo: a cápsula com as cinco abas e o botão de Novo post flutuando à direita, menos em Treinos.
 * No Início, rolar para baixo recolhe a cápsula em volta do Início e põe o botão na mesma linha; rolar para cima desfaz.
 * A aba ativa acende na cor do dia. Treinos tem o nome, o ícone e a cor do tipo aberto, e abre as opções acima dela.
 */
export function PillTabBar({ state, emitter, navigateToTab, blurTargets }: Props) {
  const margin = useBarMargin();
  const dayColor = useDayColor();
  const sport = useSport();
  const compact = useHomeCompact();
  const away = useHiddenByScroll();
  const [width, setWidth] = useState(0);
  /** Opções de tipo de treino na tela, e a que está embaixo do dedo. */
  const [menu, setMenu] = useState<{ under: WorkoutModality | null } | null>(null);
  /** O dedo que segurou a aba, ao soltar, não conta também como um toque nela. */
  const held = useRef(false);

  const current = state.routes[state.index].name;
  const collapse = useCollapse(compact);

  useEffect(resetScroll, [state.index]);

  const inner = width - BORDER * 2;
  const slot = (inner - BAR_PADDING * 2) / state.routes.length;
  const workouts = state.routes.findIndex((r) => r.name === 'treinos');
  const face = (name: string) => (name === 'treinos' && sport ? { icon: MODALITY_ICON[sport], label: modalityLabel(sport) } : TABS[name]);

  const close = () => setMenu(null);
  const pick = (next: WorkoutModality) => {
    haptic.select();
    chooseSport(next);
    setMenu(null);
    if (current !== 'treinos') navigateToTab(state.routes[workouts].key);
  };
  const capsule = useAnimatedStyle(() => ({ width: width - collapse.get() * (width - TAB_BAR_HEIGHT) }), [width]);

  return (
    <View style={styles.layer}>
      {menu && (
        <SportMenu
          x={SIDE_MARGIN + BORDER + BAR_PADDING + slot * (workouts + 0.5)}
          bottom={margin + TAB_BAR_HEIGHT}
          current={sport}
          under={menu.under}
          onPick={pick}
          onClose={close}>
          <BlurView style={StyleSheet.absoluteFill} intensity={28} tint="dark" blurTarget={blurTargets?.[current]} blurMethod="dimezisBlurViewSdk31Plus" />
        </SportMenu>
      )}
      <View style={[styles.rail, { bottom: margin }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <Animated.View style={[styles.capsule, capsule]} accessibilityRole="tablist">
            <Glass target={blurTargets?.[current]} />
            <View style={[styles.row, { width: inner }]}>
              {state.routes.map((route, index) => {
                const focused = state.index === index;
                const isWorkouts = index === workouts;
                const onPress = () => {
                  if (held.current) {
                    held.current = false;
                    return;
                  }
                  setMenu(null);
                  // Em Treinos, o primeiro toque da vida e o toque com a aba já aberta mostram as opções.
                  if (isWorkouts && (menu || focused || !sport)) {
                    haptic.tap();
                    if (!menu) setMenu({ under: null });
                    return;
                  }
                  // Tocar na aba já aberta também avisa a tela, que volta ao topo.
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (event.defaultPrevented) return;
                  haptic.select();
                  if (!focused) navigateToTab(route.key);
                };
                const item = (
                  <TabItem
                    key={route.key}
                    name={route.name}
                    {...face(route.name)}
                    expanded={isWorkouts ? menu !== null : undefined}
                    index={index}
                    slot={slot}
                    focused={focused}
                    color={isWorkouts && sport ? MODALITIES[sport].color : dayColor}
                    collapse={collapse}
                    hidden={compact && route.name !== 'index'}
                    onPress={onPress}
                  />
                );
                if (!isWorkouts) return item;
                return (
                  <HoldAndDrag
                    key={route.key}
                    enabled={!compact}
                    onHold={() => {
                      haptic.tap();
                      held.current = Platform.OS === 'web';
                      setMenu({ under: null });
                    }}
                    onMove={(under) => {
                      haptic.select();
                      setMenu({ under });
                    }}
                    onDrop={(under) => {
                      // No navegador, o clique que vem depois de soltar chega logo; passado ele, a aba volta a valer.
                      setTimeout(() => (held.current = false), 60);
                      if (under) pick(under);
                    }}>
                    {item}
                  </HoldAndDrag>
                );
              })}
            </View>
          </Animated.View>
        )}
      </View>
      <NewPostButton color={colors.action} bottom={margin + TAB_BAR_HEIGHT + FAB_GAP} collapse={collapse} away={away || current === 'treinos' || menu !== null} />
    </View>
  );
}

const styles = StyleSheet.create({
  /** A tela inteira, para as opções de treino cobrirem tudo. Sem elas, o toque passa direto. */
  layer: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
  rail: { position: 'absolute', left: SIDE_MARGIN, right: SIDE_MARGIN, height: TAB_BAR_HEIGHT, pointerEvents: 'box-none' },
  capsule: { height: TAB_BAR_HEIGHT, borderRadius: TAB_BAR_HEIGHT / 2, overflow: 'hidden', borderWidth: BORDER, borderColor: 'rgba(255, 255, 255, 0.22)' },
  tint: { backgroundColor: 'rgba(15, 17, 22, 0.72)', borderRadius: TAB_BAR_HEIGHT / 2, boxShadow: RIM },
  /** Largura fixa: ao recolher, a cápsula corta a fileira em vez de espremer os ícones. */
  row: { position: 'absolute', top: 0, bottom: 0, left: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: BAR_PADDING },
  item: { height: TAB_BAR_HEIGHT, minWidth: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  /** Mais larga que a aba: "Musculação" cabe inteira em telas estreitas. */
  face: { alignItems: 'center', gap: 2, marginHorizontal: -10 },
  faceLit: { position: 'absolute' },
  opens: { position: 'absolute', top: -13 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 14 },
  /** O centro do botão fica à mesma distância da borda que o centro do Início recolhido. */
  fabPlace: { position: 'absolute', right: SIDE_MARGIN + (TAB_BAR_HEIGHT - FAB_SIZE) / 2 },
  fab: { width: FAB_SIZE, height: FAB_SIZE, borderRadius: FAB_SIZE / 2, alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 14px rgba(0, 0, 0, 0.45)' },
});
