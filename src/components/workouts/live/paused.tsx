import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME } from '@/theme';
import { clockText, elapsedMs, type LiveSession } from '@/workouts/live';

type Props = { session: LiveSession; next: string; color: string; onResume: () => void; onLeave: () => void; onCancel: () => void };

/** Treino pausado: o relógio fica parado até a pessoa voltar, mesmo com o app fechado. */
export function Paused({ session, next, color, onResume, onLeave, onCancel }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  // Com `pausedAt` preenchido, o tempo não depende da hora de agora.
  const clock = clockText(elapsedMs(session, session.pausedAt ?? 0));
  return (
    <Animated.View
      style={[styles.screen, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}
      entering={reduce ? undefined : FadeIn.duration(TIME.fade)}
      exiting={reduce ? undefined : FadeOut.duration(TIME.fade)}
      accessibilityViewIsModal>
      <View style={styles.middle}>
        <View style={[styles.icon, { borderColor: color }]}>
          <MaterialCommunityIcons name="pause" size={44} color={color} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          Treino pausado
        </Text>
        <Text style={styles.clock} accessibilityLabel={`Tempo de treino: ${clock}`}>
          {clock}
        </Text>
        <Text style={styles.text}>{next}</Text>
      </View>
      <View style={styles.actions}>
        <Cta label="Continuar treino" icon="play" onPress={onResume} color={color} />
        <TextButton label="Sair e voltar depois" onPress={onLeave} />
        <TextButton label="Cancelar treino" onPress={onCancel} />
      </View>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  /** Por cima do descanso, que também para. */
  screen: { ...StyleSheet.absoluteFill, zIndex: 6, backgroundColor: colors.background, paddingHorizontal: 16 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  icon: { width: 88, height: 88, borderRadius: 44, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { fontFamily: fonts.title, fontSize: 24, color: colors.text },
  clock: { fontFamily: fonts.title, fontSize: 64, lineHeight: 74, color: colors.text, fontVariant: ['tabular-nums'] },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.textSecondary, textAlign: 'center' },
  actions: { width: '100%', maxWidth: 528, alignSelf: 'center', gap: 6 },
}));
