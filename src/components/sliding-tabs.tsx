import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, themed, TIME } from '@/theme';

type Props<T extends string> = {
  tabs: readonly T[];
  active: T;
  onChange: (tab: T) => void;
  /** Fora da tela: sai do toque e da ordem de foco. */
  hidden?: boolean;
  /** Letra de título, no topo do Início. */
  titled?: boolean;
  /** Páginas que deslizam com o dedo: a barrinha acompanha onde elas estão. Sem isto, ela anda sozinha até a ativa. */
  position?: SharedValue<number>;
  /** O mesmo espaço entre os nomes, no lugar de colunas iguais: com quatro abas, os nomes curtos pareciam fora do lugar. */
  even?: boolean;
};

const BAR = 48;

/** Abas de texto do Início e do Perfil. A barrinha verde desliza até a ativa em 320 ms. */
export function SlidingTabs<T extends string>({ tabs, active, onChange, hidden = false, titled = false, position, even = false }: Props<T>) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const index = tabs.indexOf(active);
  const own = useSharedValue(index);
  const at = position ?? own;

  useEffect(() => {
    own.set(withTiming(index, { duration: reduce ? 0 : TIME.swap, easing: Easing.out(Easing.cubic) }));
  }, [index, own, reduce]);

  const tabWidth = width / tabs.length;
  const [middles, setMiddles] = useState<number[]>([]);
  const spots = tabs.map((_, i) => (even && middles[i] !== undefined ? middles[i] : (i + 0.5) * tabWidth));
  const steps = tabs.map((_, i) => i);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(at.get(), steps, spots) - BAR / 2 }] }));

  return (
    <View style={styles.tabs} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {tabs.map((tab) => (
        <Pressable
          key={tab}
          onPress={() => onChange(tab)}
          disabled={hidden}
          tabIndex={hidden ? -1 : 0}
          accessibilityRole="tab"
          aria-selected={tab === active}
          onLayout={
            even
              ? ({ nativeEvent: { layout } }) => {
                  const middle = layout.x + layout.width / 2;
                  setMiddles((old) => tabs.map((_, i) => (i === tabs.indexOf(tab) ? middle : (old[i] ?? (i + 0.5) * tabWidth))));
                }
              : undefined
          }
          style={[styles.tab, even && styles.even]}>
          {/* Reserva a largura da letra mais grossa: sem isto, as abas andariam um pouco a cada troca. */}
          {even && (
            <Text style={[styles.text, styles.textActive, styles.ghost]} numberOfLines={1} maxFontSizeMultiplier={1.3} aria-hidden>
              {tab}
            </Text>
          )}
          <Text style={[styles.text, tab === active && styles.textActive, titled && styles.titled]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {tab}
          </Text>
        </Pressable>
      ))}
      {width > 0 && <Animated.View style={[styles.bar, bar]} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  even: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto' },
  ghost: { height: 0, opacity: 0 },
  text: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSecondary },
  textActive: { fontFamily: fonts.bodySemiBold, color: colors.text },
  titled: { fontFamily: fonts.titleMedium, fontSize: 16 },
  bar: { position: 'absolute', left: 0, bottom: 0, width: BAR, height: 3, borderRadius: 2, backgroundColor: colors.action },
}));
