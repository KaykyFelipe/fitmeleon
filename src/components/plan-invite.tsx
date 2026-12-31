import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { PlanLogo } from '@/components/plan-logo';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { planGives, type PaidPlan } from '@/profile/plan-gives';
import { fonts, MIN_TOUCH, mix, themed, useTheme } from '@/theme';

const INVITE = {
  plus: { icon: 'silverware-fork-knife', title: 'Sua dieta montada pela IA' },
  pro: { icon: 'dumbbell', title: 'Seu treino montado pela IA' },
} as const;
const NAMES = { plus: 'Plus', pro: 'PRO' } as const;

/** O convite para quem ainda não tem o plano. Tocar mostra o que ele libera. */
export function PlanInvite({ plan, kcal, meals }: { plan: PaidPlan; kcal?: number; meals?: number }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const tint = { plus: modalities.run.color, pro: modalities.meal.color }[plan];
  const { icon, title } = INVITE[plan];
  return (
    <>
      <Tap style={[styles.card, { borderColor: mix(tint, colors.card, 0.45), backgroundColor: mix(tint, colors.card, 0.86) }]} onPress={() => setOpen(true)} accessibilityLabel={`${title}. Conhecer o Fitmeleon ${NAMES[plan]}`}>
        <View style={[styles.round, { backgroundColor: tint }]}>
          <MaterialCommunityIcons name={icon} size={21} color={colors.onColor} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} maxFontSizeMultiplier={1.2}>
            {title}
          </Text>
          <PlanLogo plan={plan} size={11} color={tint} />
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={tint} />
      </Tap>
      {open && <PlanSheet first={plan} kcal={kcal} meals={meals} onClose={() => setOpen(false)} />}
    </>
  );
}

/** O que o Plus e o PRO liberam. A venda ainda não existe: a folha diz "em breve", e nenhum botão cobra nada. */
export function PlanSheet({ first, kcal, meals, onClose }: { first: PaidPlan; kcal?: number; meals?: number; onClose: () => void }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const [plan, setPlan] = useState<PaidPlan>(first);
  const tints = { plus: modalities.run.color, pro: modalities.meal.color };
  return (
    <Sheet
      visible title={`Fitmeleon ${NAMES[plan]}`} color={tints[plan]} onClose={onClose}
      header={
        <View style={styles.head}>
          <PlanLogo plan={plan} size={17} color={tints[plan]} />
          <Text style={[styles.soon, { color: tints[plan] }]} maxFontSizeMultiplier={1.1}>
            em breve
          </Text>
        </View>
      }>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['plus', 'pro'] as const).map((id) => (
          <Pressable key={id} style={[styles.tab, plan === id && { backgroundColor: tints[id] }]} onPress={() => setPlan(id)} accessibilityRole="tab" aria-selected={plan === id}>
            <Text style={[styles.tabText, plan === id && { color: colors.onColor }]}>{NAMES[id]}</Text>
          </Pressable>
        ))}
      </View>
      {/* A altura do maior: trocar de plano não faz a folha pular. */}
      <View style={styles.gives}>
        {planGives(plan, { kcal, meals }).map((g, i) => (
          <View key={g.title} style={[styles.give, i > 0 && styles.line]}>
            <MaterialCommunityIcons name={g.icon} size={24} color={tints[plan]} />
            <View style={styles.flex}>
              <Text style={styles.title}>{g.title}</Text>
              <Text style={styles.text}>{g.text}</Text>
            </View>
          </View>
        ))}
      </View>
      <Cta label="Entendi" color={tints[plan]} onPress={onClose} />
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, minWidth: 0, gap: 3 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 34 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 10, paddingLeft: 12, paddingRight: 10, borderRadius: 20, borderWidth: 1 },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 21, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  soon: { fontFamily: fonts.handwriting, fontSize: 22, lineHeight: 27 },
  tabs: { flexDirection: 'row', padding: 3, borderRadius: 24, backgroundColor: colors.divider },
  tab: { flex: 1, minHeight: MIN_TOUCH - 4, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontFamily: fonts.title, fontSize: 16, color: colors.textSecondary },
  gives: { minHeight: 189 },
  give: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 63 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
}));
