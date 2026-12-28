import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useIsFocused, useSegments } from 'expo-router';
import { NativeTabs, type NativeTabsProps } from 'expo-router/native-tabs';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

import { resetScroll, useHiddenByScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { FAB_GAP, LIVE_GAP, NewPostButton, NO_POST, TABS, useBarTop } from '@/components/pill-tab-bar';
import { LIVE_BAR, LiveBar } from '@/components/workouts/live/live-bar';
import { haptic } from '@/lib/haptics';
import { useCollapse } from '@/lib/use-collapse';
import { useDayColor } from '@/profile/day-color';
import { useTheme } from '@/theme';
import { useMinimized } from '@/workouts/live-store';
import { leaveSport, useOpenSport } from '@/workouts/sport';
import { SPORT } from '@/workouts/sports';

const NAMES = Object.keys(TABS) as (keyof typeof TABS)[];

/** Por quanto tempo o recolher fica desligado para a barra abrir. */
const OPEN_MS = 600;

/**
 * Ao rolar para cima, o iPhone só abre a barra depois de um bom pedaço, e o cabeçalho e o Novo post já voltaram.
 * Não há como mandar abrir, mas desligar o recolher abre na hora. Logo depois ele volta, para a próxima descida.
 */
function useOpening(compact: boolean): boolean {
  const [was, setWas] = useState(compact);
  const [opening, setOpening] = useState(false);
  if (was !== compact) {
    setWas(compact);
    setOpening(!compact);
  }
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => setOpening(false), OPEN_MS);
    return () => clearTimeout(timer);
  }, [opening]);
  return opening;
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
  const opening = useOpening(compact);
  const edges = useSafeAreaInsets();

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
          // Só no Início a barra encolhe ao rolar para baixo, como nos outros aparelhos.
          minimizeBehavior={current === 'index' && !opening ? 'onScrollDown' : 'never'}
          screenListeners={({ route }) => ({
            focus: () => setCurrent(route.name),
            // Vale para o toque e para soltar o dedo em cima da aba.
            tabPress: () => {
              haptic.select();
              if (route.name === 'treinos') leaveSport();
            },
          })}>
          {NAMES.map((name) => {
            const color = name === 'treinos' && sport ? modalities[SPORT[sport].type].color : dayColor;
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
        <LiveBar bottom={top + LIVE_GAP} />
        <NewPostButton color={colors.action} bottom={top + FAB_GAP} lift={live ? LIVE_BAR : 0} collapse={collapse} away={away || NO_POST.includes(current)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  /** Fora do botão e do treino minimizado, o toque passa direto. */
  above: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
});
