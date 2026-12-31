import { useState } from 'react';
import { Text, View } from 'react-native';

import { notify } from '@/components/toast';
import { SwipeRow } from '@/components/workouts/swipe-row';
import { formatNumber } from '@/lib/format';
import { logOf, type Day, type Meal } from '@/nutrition/diet';
import { setEaten } from '@/nutrition/diet-store';
import { foodOfItem, fullAmount, nameOf, valuesOf, warningOf, type Avoid, type Item } from '@/nutrition/foods';
import { fonts, themed } from '@/theme';
import { artOf } from './art';
import { FoodRow } from './food-row';
import { FoodSheet } from './food-sheet';

type Props = { uid: string | undefined; dayId: string; meals: Meal[]; day: Day; avoid: Avoid; color: string; swiped: string | null; onSwiped: (id: string | null) => void };

/** Tudo o que a pessoa comeu no dia, por refeição. Tocar acerta a quantidade; puxar para a esquerda tira só aquele alimento. */
export function DayLog({ uid, dayId, meals, day, avoid, color, swiped, onSwiped }: Props) {
  const styles = useStyles();
  const [open, setOpen] = useState<{ entry: string; at: number; item: Item } | null>(null);
  const groups = logOf(meals, day);
  if (groups.length === 0) return null;

  const change = (entry: string, items: Item[]) => day.eaten[entry] && setEaten(uid, dayId, entry, { ...day.eaten[entry], items });
  const erase = (entry: string, at: number) => {
    const was = day.eaten[entry];
    onSwiped(null);
    setOpen(null);
    if (!was) return;
    change(entry, was.items.filter((_, i) => i !== at));
    notify(`${nameOf(was.items[at]!)} saiu`, { color, action: { label: 'Desfazer', onPress: () => setEaten(uid, dayId, entry, was) } });
  };
  const put = (item: Item) => {
    if (!open) return;
    setOpen(null);
    if (JSON.stringify(item) !== JSON.stringify(open.item)) change(open.entry, day.eaten[open.entry]!.items.map((x, i) => (i === open.at ? item : x)));
  };

  return (
    <>
      <Text style={styles.title} accessibilityRole="header">
        O que comi
      </Text>
      <View style={styles.list}>
        {groups.map((g) => (
          <View key={g.id} style={styles.group}>
            <View style={styles.head} accessible accessibilityRole="header">
              <Text style={styles.meal} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {g.name}
              </Text>
              <Text style={styles.kcal} maxFontSizeMultiplier={1.2}>
                {formatNumber(g.kcal, 0)} kcal
              </Text>
            </View>
            {g.foods.map(({ entry, at, item }) => {
              const id = `comi ${entry} ${at}`;
              return (
                <SwipeRow key={`${entry}${item.food}${item.name ?? ''}${at}`} label={`Excluir ${nameOf(item)}`} on={swiped === id} onSwiped={(on) => onSwiped(on ? id : null)} onErase={() => erase(entry, at)}>
                  {(calm) => <FoodRow small art={artOf(item)} name={nameOf(item)} note={fullAmount(item)} warning={warningOf(foodOfItem(item), avoid)} kcal={valuesOf(item)[0]} end={null} onPress={calm(() => setOpen({ entry, at, item }))} />}
                </SwipeRow>
              );
            })}
          </View>
        ))}
      </View>
      {open && <FoodSheet item={open.item} avoid={avoid} color={color} action="Pronto" onDone={put} onClose={put} onErase={() => erase(open.entry, open.at)} />}
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  title: { marginTop: 20, marginBottom: 9, marginLeft: 4, fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text },
  list: { gap: 10 },
  group: { paddingBottom: 5, borderRadius: 20, borderCurve: 'continuous', backgroundColor: colors.card, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  meal: { flexShrink: 1, fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  kcal: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 18, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
}));
