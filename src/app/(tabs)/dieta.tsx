import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClearEdge } from '@/components/apple-bar';
import { FIRST_DISC, MacroDiscs } from '@/components/diet/discs';
import { FoodRow } from '@/components/diet/food-row';
import { MealSheet } from '@/components/diet/meal-sheet';
import { MealStack } from '@/components/diet/stack';
import { WhichSheet } from '@/components/diet/which-sheet';
import { LeonMini } from '@/components/leon/mini';
import { PlanInvite } from '@/components/plan-invite';
import { TextButton } from '@/components/onboarding/controls';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { DayBar } from '@/components/training/day-bar';
import { DayCards } from '@/components/training/day-cards';
import { Light } from '@/components/training/light';
import { SwipeRow } from '@/components/workouts/swipe-row';
import type { Cue } from '@/leon/engine';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { artOf } from '@/components/diet/art';
import { eatenSum, EMPTY_DAY, isBlank, extrasOf, leonSays, MAX_MEALS, pileOf, type Meal, type Option } from '@/nutrition/diet';
import { eat, uneat, useDiary, useDiet } from '@/nutrition/diet-store';
import { fullAmount } from '@/nutrition/foods';
import { useMyActivities } from '@/profile/data';
import { usePlan } from '@/profile/plan';
import { addDays } from '@/profile/stats';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { count } from '@/workouts/describe';
import { dayId } from '@/workouts/form';

const SIDE = 16;
const MAX_WIDTH = 560;
const LEON = 46;

/** O que ele faz quando a frase muda. */
const HAPPY: Cue[] = [{ do: 'look', x: 0.5, y: -0.1 }, { do: 'face', at: 0.25, face: 'happy' }, { do: 'hop', at: 0.35, power: 0.45 }, { do: 'face', at: 2.2, face: 'calm' }, { do: 'look', at: 2.3, x: 0.6, y: 0.4 }];

export default function DietaScreen() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace(false);
  const reduce = useReduceMotion();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const { user } = useAuth();
  const uid = user?.uid;
  const { color } = modalities.meal;
  /** Quantos dias atrás a tela mostra; 0 é hoje. */
  const [ago, setAgo] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [sheet, setSheet] = useState<'more' | 'meal' | null>(null);
  const [which, setWhich] = useState<Meal | null>(null);
  const [swiped, setSwiped] = useState<string | null>(null);
  // A aba fica aberta de um dia para o outro: ao voltar, "Hoje" precisa ser hoje.
  useFocusEffect(useCallback(() => setNow(new Date()), []));

  const date = addDays(now, -ago);
  const day = dayId(date);
  const activities = useMyActivities(uid);
  const all = activities.status === 'ready' ? activities.value : [];
  const { diet, eater } = useDiet(uid);
  const diary = useDiary(uid, day);
  /** O Leon, as dicas e a dieta pronta são de quem tem plano. */
  const plan = usePlan(uid);
  const today = diary.status === 'ready' ? diary.value : EMPTY_DAY;
  const meals = diet.status === 'ready' ? diet.value.meals : [];
  const goals = eater.status === 'ready' ? eater.value.goals : null;
  const pile = pileOf(meals, today);
  const extras = extrasOf(meals, today);
  const says = diet.status === 'ready' && diary.status === 'ready' ? leonSays(meals, today, goals, eater.status === 'ready' ? eater.value.waterMl : null, now.getHours(), ago === 0) : '';

  const undo = (id: string) => ({ label: 'Desfazer', onPress: () => uneat(uid, day, id) });
  const ate = (meal: Meal, option: Option) => {
    haptic.success();
    eat(uid, day, meal.id, { name: meal.name, items: option.items, option: option.id });
    notify(`${meal.name}: anotado`, { color, action: undo(meal.id) });
  };
  const check = (meal: Meal) => {
    if (diary.status !== 'ready') return notify('Não deu para ler o seu dia. Confira a internet.', { bad: true });
    if (today.eaten[meal.id]) return uneat(uid, day, meal.id);
    const full = meal.options.filter((o) => o.items.length > 0);
    if (full.length === 1) return ate(meal, full[0]!);
    if (full.length === 0) return open(meal);
    setWhich(meal);
  };
  const open = (meal: Meal) => {
    // Ainda vazia: vai direto para onde se põe a comida.
    if (meal.options.length === 1 && isBlank(meal)) return router.push({ pathname: '/opcao/[id]', params: { id: meal.options[0]!.id, refeicao: meal.id, dia: day } });
    router.push({ pathname: '/refeicao/[id]', params: { id: meal.id, dia: day } });
  };
  const go = (to: '/alimentos' | '/escanear') => {
    setSheet(null);
    router.push({ pathname: to, params: { dia: day } });
  };

  return (
    <View style={styles.screen}>
      <Light color={color} strength={0.14} />
      <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={{ paddingTop: 11, paddingBottom: bottom }} onScrollBeginDrag={() => setSwiped(null)}>
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={styles.column}>
          <DayBar ago={ago} onChange={setAgo} now={now} activities={all} color={color} />
          <View style={plan ? styles.discs : styles.alone}>
            <MacroDiscs eaten={eatenSum(today)} goals={goals} width={width} />
            {/* Ele fica de pé no primeiro círculo. Tocar nele muda a dieta. */}
            {plan && <Pressable style={[styles.leon, { left: FIRST_DISC * width - (LEON * 1.7) / 2 }]} onPress={() => router.push('/mudar-dieta')} accessibilityRole="button" accessibilityLabel={`Leon: ${says}. Mudar a dieta`}>
              <LeonMini size={LEON} mood={says} cues={HAPPY} />
              {says !== '' && (
                <Animated.Text key={says} entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={styles.says} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {says}
                </Animated.Text>
              )}
            </Pressable>}
          </View>

          <View style={styles.body}>
            <View style={styles.head}>
              <Text style={styles.section} accessibilityRole="header" numberOfLines={1}>
                Minhas refeições
              </Text>
              <Tap style={[styles.scan, { backgroundColor: color }]} onPress={() => go('/escanear')} accessibilityLabel="Escanear um prato ou um código de barras">
                <MaterialCommunityIcons name="line-scan" size={17} color={colors.onColor} />
                <Text style={styles.scanText} maxFontSizeMultiplier={1.1}>
                  Escanear
                </Text>
              </Tap>
              <Tap style={styles.add} onPress={() => setSheet('more')} accessibilityLabel="Adicionar refeição ou alimento">
                <View style={[styles.plus, { borderColor: color }]}>
                  <MaterialCommunityIcons name="plus" size={20} color={color} />
                </View>
              </Tap>
            </View>
            {diet.status === 'error' ? (
              <Text style={card.text}>Não deu para carregar a sua dieta. Confira a internet.</Text>
            ) : pile.length > 0 ? (
              <MealStack key={day} pile={pile} eaten={(id) => Boolean(today.eaten[id])} width={width - SIDE * 2} onOpen={open} onCheck={check} />
            ) : (
              diet.status === 'ready' && <TextButton label="Adicionar uma refeição" onPress={() => setSheet('meal')} />
            )}

            {plan === null && diet.status === 'ready' && (
              <View style={styles.invite}>
                <PlanInvite plan="plus" kcal={goals?.kcal} meals={meals.length} />
              </View>
            )}

            {extras.length > 0 && (
              <>
                <Text style={[styles.section, styles.also]} accessibilityRole="header">
                  Também comi
                </Text>
                <View style={styles.extras}>
                  {extras.map(([id, e]) => (
                    <SwipeRow
                      key={id} label={`Excluir ${e.name}`} on={swiped === id} onSwiped={(on) => setSwiped(on ? id : null)}
                      onErase={() => {
                        setSwiped(null);
                        uneat(uid, day, id);
                        notify(`${e.name} saiu`, { color, action: { label: 'Desfazer', onPress: () => eat(uid, day, id, { name: e.name, items: e.items }) } });
                      }}>
                      {() => <FoodRow art={e.items[0] ? artOf(e.items[0]) : 'prato'} name={e.name} note={e.items.length === 1 ? fullAmount(e.items[0]!) : count(e.items.length, 'alimento', 'alimentos')} kcal={e.v[0]} />}
                    </SwipeRow>
                  ))}
                </View>
              </>
            )}

            <DayCards uid={uid} day={date} now={now} activities={all} color={color} width={width - SIDE * 2} flat />
          </View>
        </Animated.View>
        <ClearEdge />
      </ScrollView>

      <Sheet visible={sheet === 'more'} onClose={() => setSheet(null)} title="Adicionar" color={color}>
        <Choice icon="silverware-fork-knife" title="Comi outra coisa" color={color} onPress={() => go('/alimentos')} />
        {meals.length < MAX_MEALS && diet.status === 'ready' && <Choice icon="folder-plus" title="Nova refeição" color={color} onPress={() => setSheet('meal')} />}
      </Sheet>
      {sheet === 'meal' && diet.status === 'ready' && <MealSheet uid={uid} diet={diet.value} eater={eater.status === 'ready' ? eater.value : null} filled={Boolean(plan)} color={color} onClose={() => setSheet(null)} />}
      {which && (
        <WhichSheet
          meal={which} color={color} onClose={() => setWhich(null)}
          onPick={(option) => {
            ate(which, option);
            setWhich(null);
          }}
        />
      )}
    </View>
  );
}

function Choice({ icon, title, color, onPress }: { icon: 'silverware-fork-knife' | 'folder-plus'; title: string; color: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Tap style={styles.choice} onPress={onPress}>
      <View style={[styles.round, { backgroundColor: color }]}>
        <MaterialCommunityIcons name={icon} size={23} color={colors.onColor} />
      </View>
      <Text style={styles.choiceTitle}>{title}</Text>
    </Tap>
  );
}

const useStyles = themed(({ colors, modalities }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  /** Espaço para o Leon em cima dos círculos. */
  discs: { marginTop: 26 },
  alone: { marginTop: 4 },
  leon: { position: 'absolute', top: 24 - LEON * 1.6, flexDirection: 'row', alignItems: 'flex-end', right: 12 },
  says: { flex: 1, marginLeft: -6, marginBottom: 24, fontFamily: fonts.handwriting, fontSize: 21, lineHeight: 26, color: modalities.meal.color, transform: [{ rotate: '-2deg' }] },
  body: { paddingHorizontal: SIDE, marginTop: 4 },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH, marginRight: -6, marginBottom: 2, gap: 4 },
  section: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text, marginLeft: 4 },
  scan: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 34, paddingHorizontal: 13, borderRadius: 17 },
  scanText: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 18, color: colors.onColor },
  add: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  invite: { marginTop: 14 },
  also: { flex: undefined, marginTop: 18, marginBottom: 6 },
  extras: { borderRadius: 20, backgroundColor: colors.card, overflow: 'hidden' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, padding: 10, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, backgroundColor: colors.card },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  choiceTitle: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
}));
