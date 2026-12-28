import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useCard } from '@/components/profile/card';
import { WhenSeen } from '@/components/profile/seen';
import { Tap } from '@/components/tap';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { joinNames } from '@/workouts/describe';
import { MUSCLE_IDS, MUSCLES, type Muscle } from '@/workouts/muscles';
import { detailText, nextReady, reasonText, recoveryOf, STATE_NAMES, STATES, timeText, toTrain, type State } from '@/workouts/recovery';
import { CardHead } from './card-head';
import { LineBody } from './line-body';

const BODY = 280;
/** O dourado do modo claro é escuro, para servir de texto. No corpo ele pareceria marrom. */
const LIGHT_YELLOW = '#e5a50a';
const HINTS: Record<State, string> = { tired: 'Treinou há pouco', recovering: 'Descanso no fim', ready: 'Pode treinar', weak: '7 dias sem treino' };

/** O cansaço de cada músculo no corpo e até três dicas do que treinar. Vale para agora: o período da tela não muda nada aqui. */
export function TrainCard({ activities, now }: { activities: Activity[]; now: Date }) {
  const { dark, colors, modalities } = useTheme();
  const card = useCard();
  const styles = useStyles();
  const [tapped, setTapped] = useState<Muscle | null>(null);
  const all = recoveryOf(activities, now);
  const tints: Record<State, string> = { tired: colors.alert, recovering: dark ? colors.gold : LIGHT_YELLOW, ready: modalities.run.color, weak: colors.action };
  const paint = Object.fromEntries(MUSCLE_IDS.map((m) => [m, tints[all.get(m)!.state]])) as Record<Muscle, string>;
  const tips = toTrain(all);
  const next = nextReady(all);
  const info = tapped && all.get(tapped);
  const summary = STATES.map((s) => ({ name: STATE_NAMES[s], list: MUSCLE_IDS.filter((m) => all.get(m)!.state === s) }))
    .filter(({ list }) => list.length > 0)
    .map(({ name, list }) => `${name}: ${joinNames(list.map((m) => MUSCLES[m])).toLowerCase()}.`)
    .join(' ');

  return (
    <WhenSeen style={card.box}>
      {(seen) => (
        <>
          <CardHead title="O que treinar" side="agora" />
          <View style={styles.bodies} accessible accessibilityRole="image" accessibilityLabel={summary}>
            {seen && (['front', 'back'] as const).map((side) => <LineBody key={side} side={side} height={BODY} paint={paint} selected={tapped} onPress={(m) => setTapped(m === tapped ? null : m)} />)}
          </View>
          <View style={styles.detail} aria-live="polite">
            {tapped && info ? (
              <>
                <View style={styles.line}>
                  <View style={[styles.dot, { backgroundColor: tints[info.state] }]} />
                  <Text style={styles.name}>
                    {MUSCLES[tapped]}: {STATE_NAMES[info.state].toLowerCase()}
                  </Text>
                </View>
                <Text style={styles.small}>{detailText(info, now)}</Text>
              </>
            ) : (
              <Text style={[styles.small, styles.center]}>Toque em um músculo para ver o descanso</Text>
            )}
          </View>
          <View style={styles.legend}>
            {STATES.map((s) => (
              <View key={s} style={styles.key}>
                <View style={[styles.dot, styles.keyDot, { backgroundColor: tints[s] }]} />
                <View style={styles.flex}>
                  <Text style={styles.keyName}>{STATE_NAMES[s]}</Text>
                  <Text style={styles.keyHint}>{HINTS[s]}</Text>
                </View>
              </View>
            ))}
          </View>
          <View style={styles.tips}>
            <Text style={styles.title} accessibilityRole="header">
              Recomendações
            </Text>
            {tips.map((m) => {
              const why = reasonText(all.get(m)!, now);
              return (
                <Tap
                  key={m}
                  style={styles.tip}
                  onPress={() => router.push({ pathname: '/exercicios', params: { musculo: m, esporte: 'gym' } })}
                  accessibilityLabel={`${MUSCLES[m]}. ${why}`}
                  accessibilityHint="Abre os exercícios deste músculo">
                  <View style={[styles.dot, { backgroundColor: paint[m] }]} />
                  <View style={styles.flex}>
                    <Text style={styles.name}>{MUSCLES[m]}</Text>
                    <Text style={styles.small}>{why}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={colors.icon} />
                </Tap>
              );
            })}
            {tips.length === 0 && next && (
              <Text style={styles.small}>
                Todos os músculos estão descansando. O primeiro a ficar pronto: {MUSCLES[next].toLowerCase()}, em {timeText(all.get(next)!.leftH)}.
              </Text>
            )}
          </View>
          <Text style={styles.note}>Estimativa pelos treinos que você registrou. Se estiver com dor, descanse mais.</Text>
        </>
      )}
    </WhenSeen>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  bodies: { flexDirection: 'row', justifyContent: 'center', gap: 28, minHeight: BODY, paddingVertical: 4 },
  /** Altura de duas linhas de texto: tocar em outro músculo não empurra o que vem embaixo. */
  detail: { minHeight: 60, justifyContent: 'center', gap: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  center: { textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  key: { width: '50%', flexDirection: 'row', gap: 8, paddingRight: 8 },
  keyDot: { marginTop: 4 },
  keyName: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text },
  keyHint: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  tips: { borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 12, gap: 4 },
  title: { fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TOUCH + 8 },
  note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
}));
