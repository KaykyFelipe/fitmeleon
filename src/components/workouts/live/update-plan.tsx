import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { fonts, MIN_TOUCH, mix, themed, useTheme } from '@/theme';
import { sameName } from '@/workouts/catalog';
import { comboName } from '@/workouts/combos';
import { count, joinNames } from '@/workouts/describe';
import type { LiveSession } from '@/workouts/live';
import { dropText, MAX_PLAN_EXERCISES, planChanges, updatedExercises, type Accept, type Plan, type PlanExercise } from '@/workouts/plans';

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

/** Fim do treino: a ordem nova, com o bi-set, o drop-set e os exercícios de hoje podem ir para a ficha, juntos ou separados. */
export function UpdatePlan({ plan, session, color, onAnswer, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { height } = useWindowDimensions();
  // Linhas inteiras e um pedaço da próxima, para se ver que a lista continua.
  const room = Math.max(4, Math.floor((height * 0.24) / ROW)) * ROW + 14;
  const { order, joined, drops, added, left } = planChanges(plan, session);
  const [accept, setAccept] = useState<Accept>({ order: true, drops: true, added: true });
  const combo = joined && comboName(joined.size).toLowerCase();
  const dropped = drops.length > 2 ? count(drops.length, 'exercício', 'exercícios') : joinNames(drops).toLowerCase();
  const news = joinNames(added.map((e) => e.name));
  /** O que mudou: o nome curto, para marcar, e a frase de quando é só isso. */
  const all: { key: keyof Accept; label: string; text: string }[] = [
    {
      key: 'order',
      label: joined?.how === 'new' ? (order ? `A nova ordem e o ${combo}` : `O ${combo}`) : joined ? `${order ? 'A nova ordem, sem' : 'Sem'} o ${combo}` : 'A nova ordem',
      text: joined?.how === 'new' ? `Hoje você fez ${combo}.` : joined ? `Hoje você separou o ${combo}.` : 'Hoje você fez em outra ordem.',
    },
    { key: 'drops', label: `O drop-set em ${dropped}`, text: `Hoje você fez drop-set em ${dropped}.` },
    { key: 'added', label: news, text: `Hoje você adicionou ${news}.` },
  ];
  const changed = { order: order || joined !== null, drops: drops.length > 0, added: added.length > 0 };
  const parts = all.filter(({ key }) => changed[key]);
  const chosen = { order: changed.order && accept.order, drops: changed.drops && accept.drops, added: changed.added && accept.added };
  const exercises = updatedExercises(plan, session, chosen);
  const full = left.length > 0 ? ` A ficha vai até ${MAX_PLAN_EXERCISES} exercícios. Só no treino de hoje: ${joinNames(left)}.` : '';
  /** Quantas vezes o nome aparece: o mesmo exercício pode entrar de novo. */
  const times = (list: PlanExercise[], name: string) => list.filter((e) => sameName(e.name) === sameName(name)).length;

  const check = ({ key, label }: (typeof all)[number]) => (
    <Pressable
      key={key} style={styles.check} onPress={() => setAccept({ ...accept, [key]: !accept[key] })} accessibilityRole="checkbox" aria-checked={accept[key]}
      accessibilityLabel={label}>
      <MaterialCommunityIcons name={accept[key] ? 'checkbox-marked' : 'checkbox-blank-outline'} size={26} color={accept[key] ? color : colors.textSecondary} />
      <Text style={styles.checkText}>{label}</Text>
    </Pressable>
  );

  return (
    <Dialog
      title="Atualizar a ficha?"
      text={`${parts.length === 1 ? parts[0].text : 'Hoje foi diferente. O que vai para a ficha?'}${full}`}
      onClose={onClose}>
      {parts.length > 1 && <View>{parts.map(check)}</View>}
      <View style={[styles.box, { backgroundColor: mix(color, colors.background, 0.84) }]}>
        <Text style={styles.head} numberOfLines={1}>
          Como fica: {plan.name}
        </Text>
        {/* Ficha grande rola aqui dentro: a resposta continua à vista. */}
        <ScrollView nestedScrollEnabled style={{ maxHeight: room }} contentContainerStyle={styles.list}>
          {exercises.map((e, i) => (
            <View key={i} style={styles.row}>
              <Text style={styles.number}>{i + 1}</Text>
              {e.joined && <MaterialCommunityIcons name="link-variant" size={16} color={color} accessibilityLabel="Junto com o de cima" />}
              <Text style={styles.name} numberOfLines={1}>
                {e.name}
              </Text>
              {dropText(e) && (
                <Text style={[styles.tag, styles.soft, { backgroundColor: mix(color, colors.background, 0.6) }]} accessibilityLabel={dropText(e) ?? undefined}>
                  drop
                </Text>
              )}
              {times(exercises.slice(0, i + 1), e.name) > times(plan.exercises, e.name) && <Text style={[styles.tag, { backgroundColor: color }]}>novo</Text>}
            </View>
          ))}
        </ScrollView>
      </View>
      <Cta label="Atualizar a ficha" onPress={() => onAnswer(exercises)} disabled={!chosen.order && !chosen.drops && !chosen.added} color={color} />
      <DialogOption label="Não, foi só hoje" onPress={() => onAnswer(null)} />
    </Dialog>
  );
}

const useStyles = themed(({ colors }) => ({
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH },
  checkText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  box: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 4 },
  list: { gap: ROW - 24 },
  head: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
  number: { width: 20, fontFamily: fonts.title, fontSize: 15, color: colors.textSecondary },
  name: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  soft: { color: colors.text },
  tag: { fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: 18, color: colors.onColor, borderRadius: 9, paddingHorizontal: 8, overflow: 'hidden' },
}));
