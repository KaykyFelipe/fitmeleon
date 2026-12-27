import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HiddenLogo } from '@/components/hidden-logo';
import type { IconName } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import type { Point } from '@/lib/geo';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { ExploreMap, HAS_MAP, RouteOverview } from './run-map';

type Info = {
  segments: Point[][];
  color: string;
  title: string;
  numbers: { label: string; value: string }[];
  /** O percurso veio de um post, sem as pontas. */
  trimmed?: boolean;
};

/** O percurso na tela inteira: arrastar, aproximar e ver o que há em volta. Para abrir dentro de uma janela; fora de uma, `RouteCard`. */
export function RouteExplorer({ segments, color, title, numbers, trimmed = false, onClose }: Info & { onClose: () => void }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [panel, setPanel] = useState(0);
  const [satellite, setSatellite] = useState(false);
  const [moved, setMoved] = useState(false);
  const [fit, setFit] = useState(0);
  const foot = panel + Math.max(insets.bottom, 12);
  const light = lift(color, 0.42);
  const button = (icon: IconName, label: string, onPress: () => void, selected?: boolean) => (
    <Tap style={[styles.round, selected && { borderColor: color }]} onPress={onPress} accessibilityLabel={label} accessibilityState={selected === undefined ? undefined : { selected }}>
      <MaterialCommunityIcons name={icon} size={24} color={selected ? light : colors.text} />
    </Tap>
  );
  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.swap)} exiting={reduce ? undefined : FadeOut.duration(TIME.touch)} style={[StyleSheet.absoluteFill, styles.screen]} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      {panel > 0 && (
        <ExploreMap segments={segments} color={color} top={insets.top + MIN_TOUCH} bottom={foot} satellite={satellite} trimmed={trimmed} fit={fit} onMove={() => setMoved(true)} label="Mapa do percurso" />
      )}
      <View style={[styles.close, { top: insets.top + 8 }]}>{button('close', 'Fechar o mapa', onClose)}</View>
      {HAS_MAP && (
        <View style={[styles.tools, { bottom: foot + 14 }]}>
          {moved &&
            button('crosshairs-gps', 'Enquadrar o percurso', () => {
              setMoved(false);
              setFit(fit + 1);
            })}
          {button('satellite-variant', 'Ver por satélite', () => setSatellite(!satellite), satellite)}
        </View>
      )}
      <View style={[styles.panel, { bottom: Math.max(insets.bottom, 12) }]} onLayout={(e) => setPanel(Math.round(e.nativeEvent.layout.height))}>
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        <View style={styles.numbers}>
          {numbers.map((n, i) => (
            <View key={n.label} accessible accessibilityLabel={`${n.label}: ${n.value}`}>
              <Text style={[styles.value, i === 0 && { color: light }]} maxFontSizeMultiplier={1.2}>
                {n.value}
              </Text>
              <Text style={styles.label} maxFontSizeMultiplier={1.2}>
                {n.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

/** Convite no canto do mapa: ele abre. Não recebe toque; quem recebe é o mapa inteiro. */
export function ExpandHint() {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.hint}>
      <MaterialCommunityIcons name="arrow-expand" size={18} color={colors.text} />
    </View>
  );
}

/** O percurso parado no meio de uma tela. Tocar abre ele na tela inteira. Ocupa todo o espaço que recebe. */
export function RouteCard(info: Info) {
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <View style={styles.fill}>
      <RouteOverview segments={info.segments} color={info.color} label="Mapa do percurso" />
      {/* Por cima: o mapa nativo ficaria com o toque. */}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => {
          haptic.tap();
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Abrir o mapa na tela inteira">
        <ExpandHint />
      </Pressable>
      <Modal visible={open} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
        <GestureHandlerRootView style={styles.fill}>
          <RouteExplorer {...info} onClose={close} />
          <HiddenLogo />
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
}

const useStyles = themed(({ colors }) => {
  const smoke = { backgroundColor: colors.smoke, borderWidth: 1, borderColor: colors.hairline } as const;
  return {
    fill: { flex: 1 },
    screen: { backgroundColor: colors.background },
    round: { ...smoke, width: MIN_TOUCH + 2, height: MIN_TOUCH + 2, borderRadius: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
    close: { position: 'absolute', left: 14 },
    tools: { position: 'absolute', right: 14, gap: 10 },
    panel: { ...smoke, position: 'absolute', left: 12, right: 12, maxWidth: 560, marginHorizontal: 'auto', borderRadius: 24, paddingHorizontal: 18, paddingVertical: 14, gap: 8 },
    title: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22, color: colors.text },
    numbers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16, rowGap: 6 },
    value: { fontFamily: fonts.title, fontSize: 19, lineHeight: 24, color: colors.text, fontVariant: ['tabular-nums'] },
    label: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
    hint: { ...smoke, position: 'absolute', top: 10, right: 10, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  };
});
