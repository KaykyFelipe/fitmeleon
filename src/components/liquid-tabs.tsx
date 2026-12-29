import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useIsFocused, useSegments } from 'expo-router';
import { NativeTabs, type NativeTabsProps } from 'expo-router/native-tabs';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

import { goHomeTop, resetScroll, useHiddenByScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { FAB_GAP, LIQUID_BAR, LIVE_GAP, NewPostButton, NO_POST, useBarTop } from '@/components/pill-tab-bar';
import { TAB_NAMES, TabCapsule, TABS, type TabName } from '@/components/tab-capsule';
import { LIVE_BAR, LiveBar } from '@/components/workouts/live/live-bar';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useCollapse } from '@/lib/use-collapse';
import { useDayColor } from '@/profile/day-color';
import { FOLD_MS, useTheme } from '@/theme';
import { useMinimized } from '@/workouts/live-store';
import { leaveSport, useOpenSport } from '@/workouts/sport';

/** Tempo de o vidro que chega se desenhar antes de o outro sair: uns três quadros. */
const SWAP_MS = 50;

/**
 * Quem está na tela: a barra da Apple não encolhe quando o app manda. Então a do app nasce por cima dela, no mesmo lugar, a da Apple sai
 * sem animação, e a do app encolhe até a casa. Na volta, ela se abre inteira e devolve o lugar.
 */
function useStandIn(compact: boolean) {
  const reduce = useReduceMotion();
  const [turn, setTurn] = useState<'apple' | 'ours' | 'both'>('apple');
  const [was, setWas] = useState(compact);
  if (was !== compact) {
    setWas(compact);
    if (compact && turn === 'apple') setTurn('both');
  }
  useEffect(() => {
    // Com as duas na tela, sai a que não é mais a vez. Aberta de novo, a do app espera a mola parar.
    if (turn === 'both') {
      const timer = setTimeout(() => setTurn(compact ? 'ours' : 'apple'), SWAP_MS);
      return () => clearTimeout(timer);
    }
    if (turn === 'ours' && !compact) {
      const timer = setTimeout(() => setTurn('both'), reduce ? 0 : FOLD_MS);
      return () => clearTimeout(timer);
    }
  }, [compact, reduce, turn]);
  return { apple: turn !== 'ours', ours: turn !== 'apple' };
}

/** A barra da Apple monta as cinco telas ao abrir o app. Assim, cada uma espera a primeira visita, como nos outros aparelhos. */
function OnFirstVisit({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  const [visited, setVisited] = useState(focused);
  if (focused && !visited) setVisited(true);
  return visited ? children : null;
}

/** As bordas da tela, sem a barra. */
const Edges = createContext<EdgeInsets | null>(null);

/**
 * Dentro de uma aba, o iPhone conta a barra como borda de baixo. As telas já deixam o espaço dela com `useBarTop`, e folha, pergunta,
 * menu e foto abrem por cima dela: sem isto, parariam no alto da barra.
 */
function RealEdges({ children }: { children: ReactNode }) {
  return <SafeAreaInsetsContext value={useContext(Edges)}>{children}</SafeAreaInsetsContext>;
}

/** O navegador aceita `screenLayout`, como todos os outros, mas o tipo dele ainda não diz. */
const LAYOUT = {
  screenLayout: ({ children }: { children: ReactNode }) => (
    <OnFirstVisit>
      <RealEdges>{children}</RealEdges>
    </OnFirstVisit>
  ),
} as Partial<NativeTabsProps>;

/**
 * A barra de abas do próprio iPhone, no iOS 26 ou superior. O vidro, a bolha que segue o dedo de uma aba para outra e a lente que
 * entorta os ícones são desenhados pelo sistema: aqui vão só os ícones, as cores e o que cada aba faz.
 * O Novo post e o treino minimizado ficam por cima, como na barra do app.
 */
export function LiquidTabs() {
  const { colors, modalities } = useTheme();
  const dayColor = useDayColor();
  const sport = useOpenSport();
  const segments: string[] = useSegments();
  const [current, setCurrent] = useState(segments[1] ?? 'index');
  const away = useHiddenByScroll();
  const live = useMinimized();
  const top = useBarTop();
  const compact = useHomeCompact();
  const collapse = useCollapse(compact);
  const edges = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { apple, ours } = useStandIn(compact);
  const colorOf = (name: TabName) => (name === 'treinos' && sport ? modalities[sport].color : dayColor);
  const press = (name: TabName) => {
    haptic.select();
    if (name === current) return goHomeTop();
    if (name === 'treinos') leaveSport();
    router.navigate(name === 'index' ? '/' : `/${name}`);
  };

  useEffect(resetScroll, [current]);

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <Edges value={edges}>
        <NativeTabs
          {...LAYOUT}
          tintColor={dayColor}
          // Sem fundo nem fio: atrás do vidro só passa a página.
          backgroundColor="transparent"
          shadowColor="transparent"
          blurEffect="none"
          // Encolher por conta própria, o iPhone faz na hora dele, e às vezes não faz: o Novo post descia em cima da aba Perfil.
          // Quem encolhe é a do app, quando ele manda, junto com o topo e o Novo post.
          minimizeBehavior="never"
          hidden={!apple}
          disableHiddenAnimation
          screenListeners={({ route }) => ({
            focus: () => setCurrent(route.name),
            // Vale para o toque e para soltar o dedo em cima da aba.
            tabPress: () => {
              haptic.select();
              if (route.name === 'treinos') leaveSport();
            },
          })}>
          {TAB_NAMES.map((name) => {
            const color = colorOf(name);
            return (
              // As telas já deixam o espaço da barra, e o Início volta ao topo por conta própria.
              <NativeTabs.Trigger
                key={name}
                name={name}
                disableAutomaticContentInsets
                disableScrollToTop={name === 'index'}
                contentStyle={{ backgroundColor: colors.background }}>
                <NativeTabs.Trigger.Icon
                  src={<NativeTabs.Trigger.VectorIcon family={MaterialCommunityIcons} name={TABS[name].icon} />}
                  renderingMode="template"
                  selectedColor={color}
                />
                <NativeTabs.Trigger.Label selectedStyle={{ color }}>{TABS[name].label}</NativeTabs.Trigger.Label>
              </NativeTabs.Trigger>
            );
          })}
        </NativeTabs>
      </Edges>
      <View style={styles.above}>
        {ours && (
          <View style={[styles.bar, { bottom: top - LIQUID_BAR.height }]}>
            <TabCapsule
              width={width - LIQUID_BAR.side * 2}
              height={LIQUID_BAR.height}
              padding={LIQUID_BAR.padding}
              current={current}
              colorOf={colorOf}
              collapse={collapse}
              compact={compact}
              bubble
              onPress={press}
            />
          </View>
        )}
        <LiveBar bottom={top + LIVE_GAP} />
        <NewPostButton color={colors.action} bottom={top + FAB_GAP} lift={live ? LIVE_BAR : 0} collapse={collapse} away={away || NO_POST.includes(current)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { position: 'absolute', left: LIQUID_BAR.side, pointerEvents: 'box-none' },
  /** Fora do botão e do treino minimizado, o toque passa direto. */
  above: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
});
