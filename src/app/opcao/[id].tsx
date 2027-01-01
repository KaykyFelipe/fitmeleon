import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { artOf, Collage } from '@/components/diet/art';
import { FoodRow } from '@/components/diet/food-row';
import { FoodSheet } from '@/components/diet/food-sheet';
import { DietHeader, leave } from '@/components/diet/header';
import { withOption } from '@/components/diet/target';
import { ValuesRow } from '@/components/diet/values';
import { DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { Light } from '@/components/training/light';
import { SwipeRow } from '@/components/workouts/swipe-row';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { isTicked, tick } from '@/nutrition/diet';
import { eat, saveDiet, setEaten, uneat, useDiary, useEater, useSavedDiet } from '@/nutrition/diet-store';
import { foodOfItem, fullAmount, nameOf, sumOf, valuesOf, warningOf, type Item } from '@/nutrition/foods';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { dayId } from '@/workouts/form';

/** Uma opção de refeição: a colagem, os números e cada alimento. */
export default function OpcaoScreen() {
  const { id, refeicao, dia } = useLocalSearchParams<{ id: string; refeicao: string; dia?: string }>();
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const uid = user?.uid;
  const { color } = modalities.meal;
  const day = dia ?? dayId(new Date());
  const saved = useSavedDiet(uid);
  const eater = useEater(uid);
  const diary = useDiary(uid, day);
  const [open, setOpen] = useState<number | null>(null);
  const [swiped, setSwiped] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const diet = saved.status === 'ready' ? saved.value : null;
  const meal = diet?.meals.find((m) => m.id === refeicao);
  const at = meal?.options.findIndex((o) => o.id === id) ?? -1;
  const option = meal?.options[at];
  const items = option?.items ?? [];
  const avoid = eater.status === 'ready' ? eater.value.avoid : new Set<never>();
  const eaten = diary.status === 'ready' ? diary.value.eaten[refeicao] : undefined;
  // Mudou depois de comer: o botão volta, para anotar de novo.
  const done = eaten?.option === id && JSON.stringify(eaten.items) === JSON.stringify(items);

  /** Marca só este alimento. De outra opção, o que já estava anotado fica junto. */
  const some = (item: Item) => {
    if (!meal || diary.status !== 'ready') return;
    haptic.select();
    const next = tick(eaten?.items ?? [], items, item);
    setEaten(uid, day, refeicao, { name: meal.name, items: next, option: !eaten || eaten.option === id ? id : undefined });
  };
  const change = (to: (items: Item[]) => Item[]) => diet && saveDiet(uid, withOption(diet, refeicao, id, to));
  const put = (i: number, item: Item) => {
    setOpen(null);
    if (JSON.stringify(item) !== JSON.stringify(items[i])) change((now) => now.map((x, k) => (k === i ? item : x)));
  };
  const erase = (i: number) => {
    setOpen(null);
    setSwiped(null);
    if (!diet) return;
    change((now) => now.filter((_, k) => k !== i));
    notify(`${nameOf(items[i]!)} saiu`, { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
  };
  const ate = () => {
    if (!meal) return;
    if (done) return uneat(uid, day, refeicao);
    haptic.success();
    eat(uid, day, refeicao, { name: meal.name, items, option: id });
    notify(`${meal.name}: anotado`, { color, action: { label: 'Desfazer', onPress: () => uneat(uid, day, refeicao) } });
    router.dismissTo('/dieta');
  };
  const drop = () => {
    if (!diet) return;
    setMenu(false);
    saveDiet(uid, { ...diet, meals: diet.meals.map((m) => (m.id === refeicao ? { ...m, options: m.options.filter((o) => o.id !== id) } : m)) });
    notify('Opção excluída', { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
    leave();
  };
  const add = () => router.push({ pathname: '/alimentos', params: { refeicao, opcao: id, dia: day } });
  const trade = (i: number) => router.push({ pathname: '/alimentos', params: { refeicao, opcao: id, dia: day, troca: i } });
  const art = Math.min(260, window.height * 0.3);

  return (
    <View style={styles.screen}>
      <Light color={color} strength={0.14} />
      <DietHeader title={option ? `Opção ${at + 1}` : 'Opção'} note={meal && `${meal.name} · ${meal.time}`} onMore={option && (() => setMenu(true))} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 96 }} onScrollBeginDrag={() => setSwiped(null)}>
        <View style={styles.column}>
          {saved.status === 'error' && <Text style={[card.text, styles.side]}>Não deu para carregar a opção. Confira a internet.</Text>}
          {saved.status === 'ready' && !option && <Text style={[card.text, styles.side]}>Esta opção não está mais na sua dieta.</Text>}
          {option && (
            <>
              <View style={styles.art}>
                <Collage items={items} size={art} />
              </View>
              <View style={styles.side}>
                <ValuesRow v={sumOf(items)} />
                <View style={styles.head}>
                  <Text style={styles.section} accessibilityRole="header">
                    Alimentos
                  </Text>
                  <Tap style={[styles.add, { backgroundColor: color }]} onPress={add} accessibilityLabel="Adicionar alimento">
                    <MaterialCommunityIcons name="plus" size={19} color={colors.onColor} />
                    <Text style={styles.addText} maxFontSizeMultiplier={1.1}>
                      Adicionar
                    </Text>
                  </Tap>
                </View>
              </View>
              {items.map((item, i) => (
                <Animated.View key={`${item.food}${item.name ?? ''}${items.slice(0, i).filter((x) => x.food === item.food).length}`} layout={reduce ? undefined : LinearTransition.duration(200)}>
                  <SwipeRow
                    label={`Excluir ${nameOf(item)}`} on={swiped === i} onSwiped={(on) => setSwiped(on ? i : null)} onErase={() => erase(i)}
                    other={{ word: 'Trocar', label: `Trocar ${nameOf(item)}`, color, onPress: () => trade(i) }}>
                    {(calm) => (
                      <FoodRow
                        art={artOf(item)} name={nameOf(item)} note={item.brand ? `${fullAmount(item)} · ${item.brand}` : fullAmount(item)} warning={warningOf(foodOfItem(item), avoid)} kcal={valuesOf(item)[0]}
                        onPress={calm(() => setOpen(i))} end={<Check on={isTicked(eaten?.items ?? [], item)} name={nameOf(item)} color={color} onPress={calm(() => some(item))} />}
                      />
                    )}
                  </SwipeRow>
                </Animated.View>
              ))}
            </>
          )}
        </View>
      </ScrollView>
      {option && (
        <View style={[styles.foot, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <Cta label={done ? 'Desmarcar' : items.length > 1 ? 'Comi tudo' : 'Comi essa'} icon={done ? 'undo-variant' : 'check-bold'} color={color} disabled={items.length === 0 || diary.status !== 'ready'} onPress={ate} />
        </View>
      )}

      {open !== null && items[open] && <FoodSheet key={open} item={items[open]} avoid={avoid} color={color} action="Pronto" onDone={(item) => put(open, item)} onClose={(item) => put(open, item)} onErase={() => erase(open)} />}
      <Sheet visible={menu} title={`Opção ${at + 1}`} color={color} onClose={() => setMenu(false)}>
        <DialogOption label="Excluir opção" danger onPress={drop} />
      </Sheet>
    </View>
  );
}

/** Marca que comeu só este alimento. */
function Check({ on, name, color, onPress }: { on: boolean; name: string; color: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={styles.check} onPress={onPress} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={`Comi: ${name}`}>
      <View style={[styles.ring, on && { backgroundColor: color, borderColor: color }]}>{on && <MaterialCommunityIcons name="check-bold" size={17} color={colors.onColor} />}</View>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  column: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  side: { paddingHorizontal: 16 },
  art: { alignItems: 'center', marginTop: 10, marginBottom: 4 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 6 },
  section: { marginLeft: 4, fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingLeft: 12, paddingRight: 15, borderRadius: 18 },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 18, color: colors.onColor },
  check: { width: MIN_TOUCH, height: MIN_TOUCH, marginLeft: -6, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.textSecondary, alignItems: 'center', justifyContent: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 10, backgroundColor: colors.background },
}));
