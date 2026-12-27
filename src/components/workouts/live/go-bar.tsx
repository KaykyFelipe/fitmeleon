import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import type { LiveItem, Place } from '@/workouts/live';
import { number } from './exercise-card';
import { useBarStyles, Small } from './rest-bar';

type Props = {
  go: Place;
  items: LiveItem[];
  color: string;
  /** Com o teclado aberto sobra pouca altura: fica só o que fazer e o pular. */
  slim: boolean;
  onShow: () => void;
  onSkip: () => void;
};

/** No lugar do descanso, o que vem sem ele: a carga mais baixa do drop-set ou o outro exercício do bi-set. */
export function GoBar({ go, items, color, slim, onShow, onSkip }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const barStyles = useBarStyles();
  const reduce = useReduceMotion();
  const narrow = useWindowDimensions().width < 360;
  const item = items[go.item];
  const { kg, reps, drop } = item.sets[go.row];
  const label = drop ? 'Baixe a carga, sem descansar' : 'Agora, sem descansar';
  const load = kg > 0 ? `${number(kg)} kg` : drop ? 'Sem carga' : `${reps} reps`;
  const value = [styles.value, narrow && styles.valueNarrow, slim && styles.valueSlim];
  return (
    <Animated.View
      entering={reduce ? undefined : SlideInDown.duration(TIME.swap)}
      exiting={reduce ? undefined : SlideOutDown.duration(TIME.fade)}
      style={[barStyles.bar, slim && barStyles.slim, { backgroundColor: color }]}>
      <Pressable style={styles.what} onPress={onShow} accessibilityRole="button" accessibilityLiveRegion="polite" accessibilityLabel={`${label}: ${drop ? '' : `${item.name}, `}${load}`}>
        <MaterialCommunityIcons name={drop ? 'arrow-down-bold' : 'arrow-right-bold'} size={slim || narrow ? 22 : 30} color={colors.onColor} />
        <View style={styles.flex}>
          {!slim && (
            <Text style={[barStyles.labelText, narrow && styles.labelNarrow]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {label}
            </Text>
          )}
          {/* Nome comprido encolhe; a carga aparece sempre. */}
          <View style={styles.line}>
            {!drop && (
              <Text style={[value, styles.shrink]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {item.name}
              </Text>
            )}
            <Text style={[value, drop ? styles.shrink : styles.whole]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {drop ? `${load} até onde der` : `, ${load}`}
            </Text>
          </View>
        </View>
      </Pressable>
      <Small label="Pular" spoken={drop ? 'Pular o drop-set e descansar' : `Pular ${item.name} nesta volta e descansar`} onPress={onSkip} strong />
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  whole: { flexShrink: 0 },
  what: { flex: 1, minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: -6 },
  line: { flexDirection: 'row' },
  value: { fontFamily: fonts.title, fontSize: 19, lineHeight: 25, letterSpacing: -0.3, color: colors.onColor },
  valueNarrow: { fontSize: 16.5, lineHeight: 22 },
  labelNarrow: { fontSize: 11.5 },
  valueSlim: { fontSize: 16, lineHeight: 21 },
}));
