import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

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
};

const BAR = 48;

/** Abas de texto do Início e do Perfil. A barrinha verde desliza até a ativa em 320 ms. */
export function SlidingTabs<T extends string>({ tabs, active, onChange, hidden = false, titled = false, position }: Props<T>) {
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
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: at.get() * tabWidth + (tabWidth - BAR) / 2 }] }));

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
          style={styles.tab}>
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
  text: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSecondary },
  textActive: { fontFamily: fonts.bodySemiBold, color: colors.text },
  titled: { fontFamily: fonts.titleMedium, fontSize: 16 },
  bar: { position: 'absolute', left: 0, bottom: 0, width: BAR, height: 3, borderRadius: 2, backgroundColor: colors.action },
}));
