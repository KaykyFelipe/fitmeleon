import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { PlanLogo } from '@/components/plan-logo';
import { Pressable } from '@/components/pressable';
import { Sheet, SheetScroll } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { useAuth } from '@/lib/auth';
import { usePlan } from '@/profile/plan';
import { planGives, type Give, type PaidPlan } from '@/profile/plan-gives';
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

/**
 * O que o Plus e o PRO liberam: primeiro o que já existe, depois o que está a caminho. A venda ainda não existe: a folha diz "em breve", e
 * nenhum botão cobra nada. `top` entra no lugar do nome do plano, como o selo de quem foi tocado.
 */
export function PlanSheet({ first, kcal, meals, top, onClose }: { first: PaidPlan; kcal?: number; meals?: number; top?: ReactNode; onClose: () => void }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const window = useWindowDimensions();
  const { user } = useAuth();
  const has = usePlan(user?.uid);
  const [plan, setPlan] = useState<PaidPlan>(first);
  const tints = { plus: modalities.run.color, pro: modalities.meal.color };
  const gives = planGives(plan, { kcal, meals });
  const row = (g: Give, i: number) => (
    <View key={g.title} style={[styles.give, i > 0 && styles.line]}>
      <MaterialCommunityIcons name={g.icon} size={24} color={tints[plan]} />
      <View style={styles.flex}>
        <Text style={styles.title}>{g.title}</Text>
        <Text style={styles.text}>{g.text}</Text>
      </View>
    </View>
  );
  return (
    <Sheet
      visible title={`Fitmeleon ${NAMES[plan]}`} color={tints[plan]} onClose={onClose}
      header={
        <>
          {top}
          <View style={styles.head}>
            <PlanLogo plan={plan} size={17} color={tints[plan]} />
            <Text style={[styles.soon, { color: tints[plan] }]} maxFontSizeMultiplier={1.1}>
              {has === plan ? 'seu plano' : 'em breve'}
            </Text>
          </View>
        </>
      }>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['plus', 'pro'] as const).map((id) => (
          <Pressable key={id} style={[styles.tab, plan === id && { backgroundColor: tints[id] }]} onPress={() => setPlan(id)} accessibilityRole="tab" aria-selected={plan === id}>
            <Text style={[styles.tabText, plan === id && { color: colors.onColor }]}>{NAMES[id]}</Text>
          </Pressable>
        ))}
      </View>
      {/* A mesma altura nos dois: trocar de plano não faz a folha pular. */}
      <SheetScroll key={plan} style={{ height: Math.min(420, window.height * (top ? 0.36 : 0.45)) }}>
        {gives.filter((g) => !g.soon).map(row)}
        <Text style={[styles.soon, styles.coming, { color: tints[plan] }]} accessibilityRole="header" maxFontSizeMultiplier={1.1}>
          a caminho
        </Text>
        {gives.filter((g) => g.soon).map(row)}
      </SheetScroll>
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
  coming: { marginTop: 10, marginBottom: 2 },
  give: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 63 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
}));
