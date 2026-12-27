import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { Gas, NeonCanvas, type Box } from '@/components/neon';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, STAGGER, themed, useTheme } from '@/theme';

/** O desenho de um post: foto redonda, fio, nome, texto, quadro com o halter, raio e números. */
const BOX: Box = [12, 4, 362, 246];
const POST =
  'M60 32a22 22 0 1 0 -44 0a22 22 0 1 0 44 0M38 62V206M76 22H190M76 42H146' +
  'M98 62H348Q370 62 370 84V174Q370 196 348 196H98Q76 196 76 174V84Q76 62 98 62Z';
const DUMBBELL = 'M184 129H262M184 102V156M169 112V146M262 102V156M277 112V146';
const SMALL = 'M44 214L32 232H42L38 246L52 226H42ZM84 230H114M146 230H164M330 230H370';
const MAX_WIDTH = 420;

type Props = {
  title: string;
  text: string;
  /** Quem acende este mural é a pessoa. Sem isto, só o desenho e o texto. */
  onLight?: () => void;
  color?: string;
  /** Falso enquanto ninguém o vê: a tentativa de acender espera a pessoa chegar. */
  awake?: boolean;
};

/** Mural sem posts: um post desenhado em tubos apagados, que falha tentando ligar e espera alguém acender. */
export function DarkMural({ title, text, onLight, color: given, awake = true }: Props) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  const reduce = useReduceMotion();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - 32;
  const light = useSharedValue(0);

  // Uma vez só por visita: tenta duas vezes, não firma e apaga.
  useEffect(() => {
    if (reduce || !awake) return;
    light.set(
      withDelay(
        500,
        withSequence(
          withTiming(0.9, { duration: 40 }), withTiming(0.05, { duration: 60 }), withTiming(0.55, { duration: 40 }), withTiming(0, { duration: 220 }),
          withDelay(420, withTiming(1, { duration: 45 })), withTiming(0.2, { duration: 50 }), withTiming(0.85, { duration: 60 }), withTiming(0, { duration: 700 }),
        ),
      ),
    );
    return () => light.set(0);
  }, [awake, light, reduce]);

  const enter = (i: number) => (reduce ? undefined : FadeInDown.duration(260).delay(120 + i * STAGGER));
  return (
    <View style={styles.box}>
      <NeonCanvas box={BOX} width={width}>
        {(unit) => (
          <>
            <Gas path={POST} color={color} stroke={4.5 * unit} light={light} />
            <Gas path={DUMBBELL} color={color} stroke={6.5 * unit} light={light} />
            <Gas path={SMALL} color={color} stroke={3.5 * unit} light={light} />
          </>
        )}
      </NeonCanvas>
      <Animated.View entering={enter(0)} style={styles.words}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.text}>{text}</Text>
      </Animated.View>
      {onLight && (
        <Animated.View entering={enter(1)}>
          <Tap style={[styles.button, { backgroundColor: color }]} onPress={onLight}>
            <MaterialCommunityIcons name="lightning-bolt" size={22} color={colors.onColor} />
            <Text style={styles.label}>Acender o mural</Text>
          </Tap>
        </Animated.View>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { alignItems: 'center', gap: 26 },
  words: { alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  title: { fontFamily: fonts.title, fontSize: 27, lineHeight: 33, letterSpacing: -0.4, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15.5, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 54, paddingHorizontal: 34, borderRadius: 27 },
  label: { fontFamily: fonts.title, fontSize: 16, color: colors.onColor },
}));
