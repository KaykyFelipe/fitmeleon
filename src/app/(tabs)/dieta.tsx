import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClearEdge } from '@/components/apple-bar';
import { FIRST_DISC, MacroDiscs } from '@/components/diet/discs';
import { DayLog } from '@/components/diet/day-log';
import { landing } from '@/components/diet/landing';
import { MealSheet } from '@/components/diet/meal-sheet';
import { MealStack } from '@/components/diet/stack';
import { INVITE_FEET, INVITE_ROOM, TalkInvite } from '@/components/diet/talk/invite';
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
import type { Cue } from '@/leon/engine';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { eatenSum, EMPTY_DAY, isBlank, leonSays, MAX_MEALS, type Meal, type Option } from '@/nutrition/diet';
import { eat, uneat, useDiary, useDiet } from '@/nutrition/diet-store';
import { useParty } from '@/nutrition/talk-store';
import { useMyActivities } from '@/profile/data';
import { usePlan } from '@/profile/plan';
import { addDays } from '@/profile/stats';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { dayId } from '@/workouts/form';

const SIDE = 16;
const MAX_WIDTH = 560;
const LEON = 46;
const NONE = new Set<never>();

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
  const [edit, setEdit] = useState<Meal | null>(null);
  const [sorting, setSorting] = useState(false);
  const [which, setWhich] = useState<Meal | null>(null);
  const [swiped, setSwiped] = useState<string | null>(null);
  // A aba fica aberta de um dia para o outro: ao voltar, "Hoje" precisa ser hoje.
  useFocusEffect(useCallback(() => setNow(new Date()), []));

  const screen = useRef<ComponentRef<typeof View>>(null);
  const pile = useRef<ComponentRef<typeof View>>(null);
  const leon = useRef<ComponentRef<typeof View>>(null);
  const invite = useRef<ComponentRef<typeof View>>(null);
  /** Vai falar com o Leon. Na volta, as pastas e ele pulam para os lugares medidos agora, com a aba ainda à vista. */
  const talk = (to: '/conversa' | '/mudar-dieta') => {
    landing.start = null;
    if (screen.current) {
      // Com a dieta pronta, o convite some e a pilha sobe para o lugar dele.
      let gone = 0;
      invite.current?.measureLayout(screen.current, (x, y, _, tall) => {
        gone = tall;
        landing.start = { x: x + INVITE_FEET.x, y: y + tall - INVITE_ROOM - INVITE_FEET.y };
      });
      pile.current?.measureLayout(screen.current, (x, y, wide) => void (landing.pile = wide > 0 ? { x, y: y - gone } : null));
      leon.current?.measureLayout(screen.current, (x, y, wide, tall) => void (landing.leon = wide > 0 ? { x: x + (LEON * 1.7) / 2, y: y + tall - LEON * 1.6 * 0.08 } : null));
    }
    // As medidas chegam antes de a aba sair da tela.
    setTimeout(() => router.push(to), 0);
  };

  const date = addDays(now, -ago);
  const day = dayId(date);
  const activities = useMyActivities(uid);
  const all = activities.status === 'ready' ? activities.value : [];
  const { diet, eater } = useDiet(uid);
  const diary = useDiary(uid, day);
  /** O Leon, as dicas e a dieta pronta são de quem tem plano. */
  const plan = usePlan(uid);
  // Trocando de dia, o anterior fica na tela até o novo chegar: nada pisca nem sai do lugar duas vezes.
  const [last, setLast] = useState({ day, value: EMPTY_DAY });
  const shown = diary.status === 'loading' ? last : { day, value: diary.status === 'ready' ? diary.value : EMPTY_DAY };
  if (shown.day !== last.day || shown.value !== last.value) setLast(shown);
  const today = shown.value;
  const meals = diet.status === 'ready' ? diet.value.meals : [];
  const goals = eater.status === 'ready' ? eater.value.goals : null;
  const party = useParty();
  const blank = diet.status === 'ready' && meals.every(isBlank);
  /** O convite do Leon. Enquanto ele aparece, é lá que o Leon está. */
  const inviting = Boolean(plan) && blank && ago === 0;
  const usual = diet.status === 'ready' && diary.status === 'ready' ? leonSays(meals, today, goals, eater.status === 'ready' ? eater.value.waterMl : null, now.getHours(), ago === 0) : '';
  const says = (ago === 0 && party?.note) || usual;

  const undo = (id: string) => ({ label: 'Desfazer', onPress: () => uneat(uid, day, id) });
  const ate = (meal: Meal, option: Option) => {
    haptic.success();
    eat(uid, day, meal.id, { name: meal.name, items: option.items, option: option.id });
    notify(`${meal.name}: anotado`, { color, action: undo(meal.id) });
  };
  const check = (meal: Meal) => {
    if (diary.status === 'loading') return;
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
    <View ref={screen} style={styles.screen} collapsable={false}>
      <Light color={color} strength={0.14} />
      <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={{ paddingTop: 11, paddingBottom: bottom }} onScrollBeginDrag={() => setSwiped(null)}>
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={styles.column}>
          <DayBar ago={ago} onChange={setAgo} now={now} activities={all} color={color} />
          <View style={plan ? styles.discs : styles.alone}>
            <MacroDiscs eaten={eatenSum(today)} goals={goals} width={width} />
            {/* Ele fica de pé no primeiro círculo. Tocar nele muda a dieta. */}
            {plan && (
              <>
                <View ref={leon} collapsable={false} style={[styles.leon, { left: FIRST_DISC * width - (LEON * 1.7) / 2 }]} aria-hidden>
              {!inviting && <LeonMini size={LEON} mood={says} cues={HAPPY} />}
              {!inviting && says !== '' && (
                <Animated.Text key={says} entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={styles.says} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {says}
                </Animated.Text>
              )}
                </View>
                {/* O desenho sobe até a barra do dia. O toque, não: ali em cima é das setas e do calendário. */}
                {!inviting && <Pressable style={[styles.touch, { left: FIRST_DISC * width - LEON / 2 }]} onPress={() => talk(blank ? '/conversa' : '/mudar-dieta')} accessibilityRole="button" accessibilityLabel={`Leon: ${says}. ${blank ? 'Montar' : 'Mudar'} a dieta`} />}
              </>
            )}
          </View>

          <View style={styles.body}>
            {inviting && (
              <View ref={invite} collapsable={false}>
                <TalkInvite width={width - SIDE * 2} onPress={() => talk('/conversa')} />
              </View>
            )}
            <View style={styles.head}>
              <View style={styles.flex}>
                <Text style={styles.section} accessibilityRole="header" numberOfLines={1}>
                  Minhas refeições
                </Text>
                {sorting && <Text style={styles.tip}>Arraste. A da frente é a próxima.</Text>}
              </View>
              {sorting ? (
                <Tap style={[styles.ready, { backgroundColor: color }]} onPress={() => setSorting(false)}>
                  <Text style={styles.readyText}>Pronto</Text>
                </Tap>
              ) : (
                <>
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
                </>
              )}
            </View>
            {diet.status === 'error' ? (
              <Text style={card.text}>Não deu para carregar a sua dieta. Confira a internet.</Text>
            ) : diet.status === 'ready' && meals.length > 0 ? (
              <View ref={pile} collapsable={false}>
                <MealStack
                  key={party?.key} again={party !== null && !party.landed}
                  uid={uid} diet={diet.value} day={today} scene={shown.day} width={width - SIDE * 2} color={color} sorting={sorting && meals.length > 1} onSorting={setSorting} swiped={swiped} onSwiped={setSwiped}
                  onOpen={open} onCheck={check} onEdit={setEdit}
                />
              </View>
            ) : (
              diet.status === 'ready' && <TextButton label="Adicionar uma refeição" onPress={() => setSheet('meal')} />
            )}

            {plan === null && diet.status === 'ready' && (
              <View style={styles.invite}>
                <PlanInvite plan="plus" kcal={goals?.kcal} meals={meals.length} />
              </View>
            )}

            <DayLog uid={uid} dayId={shown.day} meals={meals} day={today} avoid={eater.status === 'ready' ? eater.value.avoid : NONE} color={color} swiped={swiped} onSwiped={setSwiped} />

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
      {edit && diet.status === 'ready' && <MealSheet uid={uid} diet={diet.value} eater={null} filled={false} meal={edit} color={color} onClose={() => setEdit(null)} />}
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
  leon: { position: 'absolute', top: 24 - LEON * 1.6, height: LEON * 1.6, flexDirection: 'row', alignItems: 'flex-end', right: 12, pointerEvents: 'none' },
  touch: { position: 'absolute', top: -20, height: MIN_TOUCH, right: 12 },
  says: { flex: 1, marginLeft: -6, marginBottom: 24, fontFamily: fonts.handwriting, fontSize: 21, lineHeight: 26, color: modalities.meal.color, transform: [{ rotate: '-2deg' }] },
  body: { paddingHorizontal: SIDE, marginTop: 4 },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH, marginRight: -6, marginBottom: 2, gap: 4 },
  flex: { flex: 1 },
  tip: { marginLeft: 4, fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textSecondary },
  ready: { height: 36, paddingHorizontal: 18, marginRight: 6, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  readyText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
  section: { fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text, marginLeft: 4 },
  scan: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 34, paddingHorizontal: 13, borderRadius: 17 },
  scanText: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 18, color: colors.onColor },
  add: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  invite: { marginTop: 14 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, padding: 10, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, backgroundColor: colors.card },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  choiceTitle: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
}));
