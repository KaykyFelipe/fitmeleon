import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { colors, fonts, mix, MIN_TOUCH } from '@/theme';
import { joinNames } from '@/workouts/describe';
import type { LiveSession } from '@/workouts/live';
import { MAX_PLAN_EXERCISES, planChanges, updatedExercises, type Plan, type PlanExercise } from '@/workouts/plans';

/** Altura de uma linha da lista, com o espaço até a próxima. */
const ROW = 29;

type Props = {
  plan: Plan;
  session: LiveSession;
  color: string;
  /** `null` é "foi só hoje": a ficha fica como está. */
  onAnswer: (exercises: PlanExercise[] | null) => void;
  onClose: () => void;
};

/** Fim do treino: a ordem nova e os exercícios de hoje podem ir para a ficha, juntos ou separados. */
export function UpdatePlan({ plan, session, color, onAnswer, onClose }: Props) {
  const { height } = useWindowDimensions();
  // Linhas inteiras e um pedaço da próxima, para se ver que a lista continua.
  const room = Math.max(4, Math.floor((height * 0.24) / ROW)) * ROW + 14;
  const { order, added, left } = planChanges(plan, session);
  const [accept, setAccept] = useState({ order: true, added: true });
  const news = joinNames(added.map((e) => e.name));
  const both = order && added.length > 0;
  const chosen = { order: order && accept.order, added: added.length > 0 && accept.added };
  const exercises = updatedExercises(plan, session, chosen);
  const full = left.length > 0 ? ` A ficha vai até ${MAX_PLAN_EXERCISES} exercícios. Só no treino de hoje: ${joinNames(left)}.` : '';

  const check = (key: 'order' | 'added', label: string) => (
    <Pressable
      style={styles.check} onPress={() => setAccept({ ...accept, [key]: !accept[key] })} accessibilityRole="checkbox" aria-checked={accept[key]}
      accessibilityLabel={label}>
      <MaterialCommunityIcons name={accept[key] ? 'checkbox-marked' : 'checkbox-blank-outline'} size={26} color={accept[key] ? color : colors.textSecondary} />
      <Text style={styles.checkText}>{label}</Text>
    </Pressable>
  );

  return (
    <Dialog
      title="Atualizar a ficha?"
      text={`${both ? 'Hoje foi diferente. O que vai para a ficha?' : order ? 'Hoje você fez em outra ordem.' : `Hoje você adicionou ${news}.`}${full}`}
      onClose={onClose}>
      {both && (
        <View>
          {check('order', 'A nova ordem')}
          {check('added', news)}
        </View>
      )}
      <View style={[styles.box, { backgroundColor: mix(color, colors.background, 0.84) }]}>
        <Text style={styles.head} numberOfLines={1}>
          Como fica: {plan.name}
        </Text>
        {/* Ficha grande rola aqui dentro: a resposta continua à vista. */}
        <ScrollView nestedScrollEnabled style={{ maxHeight: room }} contentContainerStyle={styles.list}>
          {exercises.map((e, i) => (
            <View key={i} style={styles.row}>
              <Text style={styles.number}>{i + 1}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {e.name}
              </Text>
              {!plan.exercises.includes(e) && <Text style={[styles.tag, { backgroundColor: color }]}>novo</Text>}
            </View>
          ))}
        </ScrollView>
      </View>
      <Cta label="Atualizar a ficha" onPress={() => onAnswer(exercises)} disabled={!chosen.order && !chosen.added} color={color} />
      <DialogOption label="Não, foi só hoje" onPress={() => onAnswer(null)} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH },
  checkText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  box: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 4 },
  list: { gap: ROW - 24 },
  head: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
  number: { width: 20, fontFamily: fonts.title, fontSize: 15, color: colors.textSecondary },
  name: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  tag: { fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: 18, color: colors.onColor, borderRadius: 9, paddingHorizontal: 8, overflow: 'hidden' },
});
