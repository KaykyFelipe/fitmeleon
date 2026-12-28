import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chameleon } from '@/components/onboarding/chameleon';
import { Tap } from '@/components/tap';
import { Light } from '@/components/training/light';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, STAGGER, themed, useTheme } from '@/theme';
import { RUN_KIND_ORDER, RUN_KINDS, type RunKind } from '@/workouts/run-kinds';
import { TailPill, TRAILS } from './tail-pill';

const MAX_WIDTH = 560;
const SIDE = 16;

type Props = {
  /** O tipo da última atividade gravada, destacado na lista. */
  last: RunKind | null;
  color: string;
  onPick: (kind: RunKind) => void;
  onClose: () => void;
};

/** Primeira tela de Iniciar treino: o tipo da atividade. O toque já leva para a tela do GPS. */
export function Pick({ last, color, onPick, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  // Em celular baixo, o camaleão encolhe ou dá lugar, para as cinco opções aparecerem sem rolar.
  const eye = Math.min(132, height - insets.top - insets.bottom - 560);
  return (
    <View style={styles.screen}>
      <Light color={color} />
      <View style={[styles.head, { paddingTop: insets.top + 8 }]}>
        <Tap style={styles.close} onPress={onClose} accessibilityLabel="Fechar">
          <MaterialCommunityIcons name="close" size={24} color={colors.text} />
        </Tap>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.top}>
          {eye >= 48 && <Chameleon size={eye} color={color} look={{ x: 0.1, y: 0.9 }} background={colors.skyDeep} />}
          <Text style={styles.title} accessibilityRole="header">
            Qual vai ser hoje?
          </Text>
        </View>
        {RUN_KIND_ORDER.map((kind, i) => (
          <Animated.View key={kind} entering={reduce ? undefined : FadeInDown.duration(260).delay(i * STAGGER)}>
            <TailPill
              title={RUN_KINDS[kind].label} text={kind === last ? 'Da última vez' : RUN_KINDS[kind].hint} icon={RUN_KINDS[kind].icon}
              trail={TRAILS[kind]} color={color} width={Math.min(width, MAX_WIDTH) - SIDE * 2} strong={kind === last} delay={160 + i * STAGGER} onPress={() => onPick(kind)}
            />
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const column = { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  head: { ...column, paddingHorizontal: 12 },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  content: { ...column, flexGrow: 1, justifyContent: 'center', gap: 12, paddingHorizontal: SIDE },
  top: { alignItems: 'center', gap: 10, marginBottom: 12 },
  title: { fontFamily: fonts.title, fontSize: 28, lineHeight: 34, color: colors.text, textAlign: 'center' },
}));
