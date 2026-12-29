import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

import { Glass, type Target } from '@/components/glass';
import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { between, named, seen } from '@/lib/shrink';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Ícone e nome de cada aba, na ordem da barra. */
export const TABS = {
  index: { icon: 'home-variant-outline', label: 'Início' },
  treinos: { icon: 'dumbbell', label: 'Treinos' },
  dieta: { icon: 'food-apple-outline', label: 'Dieta' },
  evolucao: { icon: 'chart-bar', label: 'Evolução' },
  perfil: { icon: 'account-outline', label: 'Perfil' },
} as const satisfies Record<string, { icon: IconName; label: string }>;
export type TabName = keyof typeof TABS;
export const TAB_NAMES = Object.keys(TABS) as TabName[];

const BORDER = StyleSheet.hairlineWidth;
/** Sozinha, a casa desce para o meio do círculo e cresce um pouco. */
const DOWN = 8;
const GROW = 0.14;

type ItemProps = {
  name: TabName;
  index: number;
  slot: number;
  /** Quanto o meio da casa anda até o meio do círculo. */
  home: number;
  height: number;
  focused: boolean;
  color: string;
  collapse: SharedValue<number>;
  hidden: boolean;
  onPress: () => void;
};

/** Uma aba da barra. Ao encolher, as outras correm para a casa e se apagam, da mais longe para a mais perto, e a casa perde o nome. */
function TabItem({ name, index, slot, home, height, focused, color, collapse, hidden, onPress }: ItemProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const stays = name === 'index';
  const { icon, label } = TABS[name];
  const lit = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    lit.set(reduce ? (focused ? 1 : 0) : withDelay(focused ? TIME.swap / 4 : 0, withTiming(focused ? 1 : 0, { duration: TIME.fade })));
  }, [focused, lit, reduce]);
  const on = useAnimatedStyle(() => ({ opacity: lit.get() }));
  const off = useAnimatedStyle(() => ({ opacity: 1 - lit.get() }));

  const move = useAnimatedStyle(() => {
    const p = collapse.get();
    if (stays) return { opacity: 1, transform: [{ translateX: p * home }, { scale: 1 }] };
    const see = seen(p, index, TAB_NAMES.length);
    return { opacity: see, transform: [{ translateX: -p * index * slot * 0.42 }, { scale: between(see, 0.55, 1) }] };
  }, [home, index, slot, stays]);
  const alone = useAnimatedStyle(() => {
    const p = stays ? collapse.get() : 0;
    return { transform: [{ translateY: p * DOWN }, { scale: 1 + p * GROW }] };
  }, [stays]);
  const word = useAnimatedStyle(() => ({ opacity: stays ? named(collapse.get()) : 1 }), [stays]);

  const face = (tone: string) => (
    <>
      <Animated.View style={alone}>
        <MaterialCommunityIcons name={icon} size={25} color={tone} />
      </Animated.View>
      <Animated.Text style={[styles.label, { color: tone }, word]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
        {label}
      </Animated.Text>
    </>
  );

  return (
    <Animated.View style={[{ width: slot }, move]}>
      <Pressable
        style={[styles.item, { height }]}
        onPress={onPress}
        disabled={hidden}
        tabIndex={hidden ? -1 : 0}
        aria-hidden={hidden}
        accessibilityRole="tab"
        aria-selected={focused}
        accessibilityLabel={label}>
        <Animated.View style={[styles.face, off]}>{face(colors.text)}</Animated.View>
        <Animated.View style={[styles.face, styles.faceLit, on]} aria-hidden>
          {face(color)}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

type Props = {
  width: number;
  height: number;
  padding: number;
  current: string;
  colorOf: (name: TabName) => string;
  /** 0 com a barra inteira, 1 com só a casa. */
  collapse: SharedValue<number>;
  compact: boolean;
  target?: Target;
  /** A marca de vidro na aba aberta, como na barra da Apple. Sem ela, a cápsula tem um fio em volta. */
  bubble?: boolean;
  onPress: (name: TabName) => void;
};

/** A cápsula das cinco abas, que encolhe até virar um botão redondo só com a casa. */
export function TabCapsule({ width, height, padding, current, colorOf, collapse, compact, target, bubble = false, onPress }: Props) {
  const styles = useStyles();
  const border = bubble ? 0 : BORDER;
  const inner = width - border * 2;
  const slot = (inner - padding * 2) / TAB_NAMES.length;
  const capsule = useAnimatedStyle(() => ({ width: width - collapse.get() * (width - height) }), [height, width]);
  const mark = useAnimatedStyle(() => {
    const p = collapse.get();
    const inset = between(p, padding, 0);
    return { left: inset, top: inset, bottom: inset, width: between(p, slot, height), opacity: 1 - between((p - 0.7) / 0.3, 0, 1) };
  }, [height, padding, slot]);
  return (
    <Animated.View style={[{ height, borderRadius: height / 2 }, !bubble && styles.line, capsule]} accessibilityRole="tablist">
      <Glass radius={height / 2} target={target} />
      <View style={[styles.cut, { borderRadius: height / 2 }]}>
        {bubble && current === 'index' && <Animated.View style={[styles.mark, { borderRadius: height / 2 }, mark]} />}
        <View style={[styles.row, { width: inner, paddingHorizontal: padding }]}>
          {TAB_NAMES.map((name, index) => (
            <TabItem
              key={name}
              name={name}
              index={index}
              slot={slot}
              home={height / 2 - border - padding - slot / 2}
              height={height}
              focused={current === name}
              color={colorOf(name)}
              collapse={collapse}
              hidden={compact && name !== 'index'}
              onPress={() => onPress(name)}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  line: { overflow: 'hidden', borderWidth: BORDER, borderColor: colors.hairline },
  /** Corta a fileira na borda da cápsula. O vidro fica de fora: o corte tiraria o brilho dele. */
  cut: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  mark: { position: 'absolute', backgroundColor: colors.veil, pointerEvents: 'none' },
  /** Largura fixa: ao encolher, a cápsula corta a fileira em vez de espremer os ícones. */
  row: { position: 'absolute', top: 0, bottom: 0, left: 0, flexDirection: 'row', alignItems: 'center' },
  item: { minWidth: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  /** Mais larga que a aba: "Evolução" cabe inteira em telas estreitas. */
  face: { alignItems: 'center', gap: 2, marginHorizontal: -10 },
  faceLit: { position: 'absolute' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 14 },
}));
