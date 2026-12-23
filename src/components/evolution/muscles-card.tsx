import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TextButton } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { WhenSeen } from '@/components/profile/seen';
import { Tap } from '@/components/tap';
import { BodyMap, type BodyColors } from '@/components/workouts/body-map';
import { muscleSets, type Period } from '@/profile/panel';
import type { Activity } from '@/profile/types';
import { colors, fonts, MIN_TOUCH, MODALITIES, STAGGER } from '@/theme';
import { count, joinNames } from '@/workouts/describe';
import { MUSCLE_IDS, MUSCLES, type Muscle } from '@/workouts/muscles';
import { ShareBar } from './share-bar';

const FIRST = 5;

/** Séries de musculação por músculo no período. Some para quem não fez nenhuma. */
export function MusclesCard({ activities, period }: { activities: Activity[]; period: Period }) {
  const [tapped, setTapped] = useState<Muscle | null>(null);
  const [all, setAll] = useState(false);
  const sets = muscleSets(activities, period);
  const list = [...sets];
  if (list.length === 0) return null;
  const { color } = MODALITIES.gym;
  const most = list[0][1];
  const none = MUSCLE_IDS.filter((m) => !sets.has(m));
  const colored: BodyColors = {};
  // A cor mais fraca ainda precisa aparecer no fundo escuro.
  for (const [m, n] of list) colored[m] = { color, level: 0.3 + (n / most) * 0.7 };
  // O músculo tocado no corpo aparece na lista, mesmo fora dos primeiros.
  const shown = list.filter(([m], i) => all || i < FIRST || m === tapped);
  const pick = (m: Muscle) => setTapped(m === tapped ? null : m);

  return (
    <WhenSeen style={card.box}>
      {(seen) => (
        <>
          <View style={styles.title}>
            <Text style={card.title} accessibilityRole="header">
              Músculos treinados
            </Text>
            <Text style={card.text}>Séries de musculação em que cada um trabalhou, como principal ou ajudando.</Text>
          </View>
          <View style={styles.bodies}>
            {seen && (['front', 'back'] as const).map((side) => <BodyMap key={side} side={side} height={216} colored={colored} selected={tapped} onPress={pick} cascade />)}
          </View>
          {tapped && !sets.has(tapped) && <Text style={styles.missing}>{MUSCLES[tapped]}: nenhuma série no período.</Text>}
          <View>
            {shown.map(([m, n], i) => (
              <Tap key={m} style={styles.row} onPress={() => pick(m)} accessibilityLabel={`${MUSCLES[m]}: ${count(n, 'série', 'séries')}`} aria-selected={m === tapped}>
                <Text style={[styles.name, m === tapped && styles.on]}>{MUSCLES[m]}</Text>
                <ShareBar share={seen ? n / most : 0} color={color} delay={Math.min(i, 8) * STAGGER} />
                <Text style={styles.value}>{n.toLocaleString('pt-BR')}</Text>
              </Tap>
            ))}
          </View>
          {list.length > FIRST && <TextButton label={all ? 'Mostrar menos' : `Ver todos os ${list.length}`} onPress={() => setAll(!all)} />}
          {none.length > 0 && <Text style={card.text}>Sem nenhuma série no período: {joinNames(none.map((m) => MUSCLES[m])).toLowerCase()}.</Text>}
        </>
      )}
    </WhenSeen>
  );
}

const styles = StyleSheet.create({
  title: { gap: 2 },
  bodies: { flexDirection: 'row', justifyContent: 'center', gap: 24, height: 216 },
  missing: { textAlign: 'center', fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  row: { minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { width: 124, fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSecondary },
  on: { fontFamily: fonts.bodySemiBold, color: colors.text },
  value: { width: 40, textAlign: 'right', fontFamily: fonts.titleMedium, fontSize: 15, color: colors.text },
});
