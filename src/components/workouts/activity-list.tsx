import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import type { Activity } from '@/profile/types';
import { fonts, themed } from '@/theme';
import { ActivityRow } from './activity-row';

const PAGE = 20;

/** Aba Atividades do Perfil, da mais nova à mais antiga. */
export function ActivityList({ activities, now }: { activities: Activity[]; now: Date }) {
  const card = useCard();
  const styles = useStyles();
  const [shown, setShown] = useState(PAGE);

  if (activities.length === 0) {
    return (
      <View style={[card.box, styles.empty]}>
        <Text style={styles.emptyTitle}>Nenhum treino ainda</Text>
        <Text style={[card.text, styles.center]}>Registre o primeiro e ele aparece aqui, no gráfico e na sua sequência.</Text>
        <Pressable style={card.outline} onPress={() => router.navigate('/treinos')} accessibilityRole="button">
          <Text style={card.outlineText}>Registrar treino</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {activities.slice(0, shown).map((a, i) => (
        <ActivityRow key={a.id} activity={a} now={now} index={i} />
      ))}
      {activities.length > shown && (
        <Pressable style={card.outline} onPress={() => setShown(shown + PAGE)} accessibilityRole="button">
          <Text style={card.outlineText}>Mostrar mais</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  list: { gap: 10 },
  empty: { alignItems: 'center', paddingVertical: 32 },
  emptyTitle: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
  center: { textAlign: 'center' },
}));
