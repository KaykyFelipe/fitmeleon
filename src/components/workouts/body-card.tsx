import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { modalityLabel } from '@/components/profile/modality-picker';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { colors, fonts, MODALITIES, type WorkoutModality } from '@/theme';
import { bodyPaint, type Paint } from '@/workouts/body-paint';
import { count, relativeDay } from '@/workouts/describe';
import { MUSCLES, type Muscle } from '@/workouts/muscles';
import { BodyMap, type BodyColors } from './body-map';

const HEIGHT = 316;

function done({ modality, done: n }: Paint): string {
  if (modality === 'gym') return count(n, 'série', 'séries');
  if (modality === 'run') return `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
  return count(n, 'treino', 'treinos');
}

/** O corpo pintado pelos treinos dos últimos 7 dias do esporte aberto, com o detalhe do músculo tocado. */
export function BodyCard({ activities, now, sport }: { activities: Activity[]; now: Date; sport: WorkoutModality }) {
  const reduce = useReduceMotion();
  const glow = useSvgId('brilho');
  const paint = bodyPaint(activities, now);
  const [tapped, setTapped] = useState<Muscle | null>(null);

  // Sem toque, mostra o músculo mais trabalhado.
  const strongest = [...paint].sort((a, b) => b[1].level - a[1].level)[0]?.[0] ?? null;
  const muscle = tapped ?? strongest;
  const info = muscle && paint.get(muscle);

  const colored: BodyColors = {};
  // A cor mais fraca ainda precisa aparecer no fundo escuro.
  for (const [m, p] of paint) colored[m] = { color: MODALITIES[p.modality].color, level: 0.4 + p.level * 0.6 };

  const summary = paint.size
    ? `Corpo pintado pelos últimos 7 dias: ${[...paint].map(([m, p]) => `${MUSCLES[m]}, ${modalityLabel(p.modality)}`).join('; ')}.`
    : 'Corpo ainda sem cor nos últimos 7 dias.';

  return (
    <View>
      <View style={styles.stage} accessibilityLabel={summary}>
        {/* Só enfeite: sem isto, o brilho fica na frente do corpo e engole o toque. */}
        <View style={styles.glow}>
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id={glow} cx="50%" cy="48%" rx="55%" ry="52%">
                <Stop offset="0" stopColor={MODALITIES[sport].color} stopOpacity={0.18} />
                <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${glow})`} />
          </Svg>
        </View>
        <BodyMap side="front" height={HEIGHT} colored={colored} selected={muscle} onPress={setTapped} cascade />
        <BodyMap side="back" height={HEIGHT} colored={colored} selected={muscle} onPress={setTapped} cascade />
      </View>

      {muscle ? (
        <Pressable
          style={({ pressed }) => [styles.tag, pressed && styles.pressed]}
          onPress={() => router.push({ pathname: '/exercicios', params: { musculo: muscle, esporte: sport } })}
          accessibilityRole="button"
          accessibilityHint="Abre os exercícios deste músculo">
          <Animated.View key={muscle} entering={reduce ? undefined : FadeIn.duration(220)} style={styles.tagRow}>
            <View style={styles.flex}>
              <Text style={styles.name}>{MUSCLES[muscle]}</Text>
              <Text style={styles.sub}>
                {info ? `${modalityLabel(info.modality)} · ${relativeDay(info.last, now)}` : 'Sem treino nos últimos 7 dias'}
              </Text>
            </View>
            {info && <Text style={[styles.value, { color: MODALITIES[info.modality].color }]}>{done(info)}</Text>}
          </Animated.View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
        </Pressable>
      ) : (
        <View style={styles.tag}>
          <View style={styles.flex}>
            <Text style={styles.name}>Seu corpo ainda está sem cor</Text>
            <Text style={styles.sub}>{sport === 'run' ? 'Cada corrida pinta as pernas de azul.' : 'Registre um treino e os músculos que você usou ganham a cor dele.'}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginHorizontal: -16, paddingTop: 8, paddingBottom: 16 },
  glow: { ...StyleSheet.absoluteFill, pointerEvents: 'none', zIndex: -1 },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 68, paddingVertical: 12, paddingLeft: 16, paddingRight: 12, borderRadius: 18,
    borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card,
  },
  tagRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  pressed: { opacity: 0.7 },
  flex: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  value: { fontFamily: fonts.title, fontSize: 21 },
});
