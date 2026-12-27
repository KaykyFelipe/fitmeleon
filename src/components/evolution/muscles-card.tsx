import { router } from 'expo-router';
import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { WhenSeen } from '@/components/profile/seen';
import { Tap } from '@/components/tap';
import { BodyMap, type BodyColors } from '@/components/workouts/body-map';
import { formatNumber } from '@/lib/format';
import { muscleSets, PERIODS, type Period } from '@/profile/panel';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, STAGGER, themed, useTheme } from '@/theme';
import { count, joinNames } from '@/workouts/describe';
import { MUSCLE_IDS, MUSCLES, type Muscle } from '@/workouts/muscles';
import { CardHead } from './card-head';
import { ShareBar } from './share-bar';

const FIRST = 5;
/** Altura do corpo. Em tela estreita ele encolhe, para os nomes caberem ao lado. */
const [BODY, SMALL_BODY, NARROW] = [186, 156, 380];

/** Séries de musculação por músculo no período: o corpo de um lado e os números do outro. Some para quem não fez nenhuma. */
export function MusclesCard({ activities, period }: { activities: Activity[]; period: Period }) {
  const { modalities } = useTheme();
  const card = useCard();
  const styles = useStyles();
  const height = useWindowDimensions().width < NARROW ? SMALL_BODY : BODY;
  const [tapped, setTapped] = useState<Muscle | null>(null);
  const [all, setAll] = useState(false);
  const sets = muscleSets(activities, period);
  const list = [...sets];
  if (list.length === 0) return null;
  const { color } = modalities.gym;
  const { label } = PERIODS.find((p) => p.value === period.id) ?? PERIODS[0];
  const most = list[0][1];
  // Um botão para mostrar só mais um ocuparia o lugar dele.
  const first = list.length > FIRST + 1 ? FIRST : list.length;
  const none = MUSCLE_IDS.filter((m) => !sets.has(m));
  const colored: BodyColors = {};
  // A cor mais fraca ainda precisa aparecer no fundo escuro.
  for (const [m, n] of list) colored[m] = { color, level: 0.3 + (n / most) * 0.7 };
  // O músculo tocado no corpo aparece na lista, mesmo fora dos primeiros.
  const shown = list.filter(([m], i) => all || i < first || m === tapped);
  const pick = (m: Muscle) => setTapped(m === tapped ? null : m);

  return (
    <WhenSeen style={[card.box, styles.box]}>
      {(seen) => (
        <>
          <CardHead title="Músculos" side={`séries em ${label}`} />
          <View style={styles.row}>
            <View style={[styles.bodies, { minHeight: height }]}>
              {seen && (['front', 'back'] as const).map((side) => <BodyMap key={side} side={side} height={height} colored={colored} selected={tapped} onPress={pick} cascade />)}
            </View>
            <View style={styles.list}>
              {shown.map(([m, n], i) => (
                <Tap key={m} style={styles.item} onPress={() => pick(m)} accessibilityLabel={`${MUSCLES[m]}: ${count(n, 'série', 'séries')}`} aria-selected={m === tapped}>
                  <View style={styles.words}>
                    <Text style={[styles.name, m === tapped && styles.on]}>{MUSCLES[m]}</Text>
                    <Text style={styles.value}>{formatNumber(n)}</Text>
                  </View>
                  <ShareBar share={seen ? n / most : 0} color={color} delay={Math.min(i, 8) * STAGGER} />
                </Tap>
              ))}
            </View>
          </View>
          {tapped && !sets.has(tapped) && <Text style={[styles.value, styles.center]}>{MUSCLES[tapped]}: nenhuma série no período.</Text>}
          {tapped ? (
            <TextButton label="Ver exercícios deste músculo" onPress={() => router.push({ pathname: '/exercicios', params: { musculo: tapped, esporte: 'gym' } })} />
          ) : (
            list.length > first && <TextButton label={all ? 'Mostrar menos' : `Ver todos os ${list.length}`} onPress={() => setAll(!all)} />
          )}
          {none.length > 0 && <Text style={styles.small}>Sem nenhuma série no período: {joinNames(none.map((m) => MUSCLES[m])).toLowerCase()}.</Text>}
        </>
      )}
    </WhenSeen>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { gap: 8, paddingVertical: 14 },
  row: { flexDirection: 'row', gap: 16 },
  bodies: { flexDirection: 'row', gap: 4, paddingTop: 8 },
  list: { flex: 1 },
  item: { minHeight: MIN_TOUCH, justifyContent: 'center', gap: 5 },
  words: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  name: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text },
  on: { fontFamily: fonts.bodySemiBold },
  value: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 17, color: colors.text },
  center: { textAlign: 'center' },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
}));
