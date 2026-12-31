import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Sheet, SheetScroll } from '@/components/sheet';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { inMeal, type Meal } from '@/nutrition/diet';
import { foodOfItem, fullAmount, nameOf, sumOf, valuesOf, warningOf, weightUnit, type Avoid, type Item } from '@/nutrition/foods';
import { rangeOf, type Plate, type Seen } from '@/nutrition/plate';
import { fonts, themed, useTheme } from '@/theme';
import { artOf } from './art';
import { FoodRow } from './food-row';
import { FoodSheet } from './food-sheet';
import { ValuesRow } from './values';

type Props = { plate: Plate; avoid: Avoid; color: string; /** A refeição em que a foto entra. */ meal?: Meal; onDone: (items: Item[], as?: Meal) => void; onClose: () => void };

/**
 * O que a IA viu no prato. É estimativa, e a tela diz isso com números: de quanto a quanto cada alimento pode ter. Tocar em um deles acerta
 * a quantidade, e as perguntas somam o que a foto não mostra.
 */
export function PlateSheet({ plate, avoid, color, meal, onDone, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const window = useWindowDimensions();
  const [foods, setFoods] = useState<Seen[]>(plate.foods);
  const [said, setSaid] = useState<Record<number, boolean>>({});
  const [open, setOpen] = useState<number | null>(null);
  const extra = plate.doubts.filter((_, i) => said[i]).map((d) => d.item);
  const items = [...foods.map((f) => f.item), ...extra];
  const [low, high] = rangeOf(foods, sumOf(extra)[0]);

  const put = (i: number, item: Item) => {
    setOpen(null);
    // Acertado pela pessoa, o número é dela: a faixa some.
    if (JSON.stringify(item) !== JSON.stringify(foods[i]!.item)) setFoods(foods.map((f, k) => (k === i ? { item, low: item.grams, high: item.grams } : f)));
  };

  if (open !== null && foods[open])
    return (
      <FoodSheet
        item={foods[open].item} avoid={avoid} color={color} action="Pronto" onDone={(item) => put(open, item)} onClose={(item) => put(open, item)}
        onErase={() => {
          setFoods(foods.filter((_, k) => k !== open));
          setOpen(null);
        }}
      />
    );
  return (
    <Sheet visible title="No seu prato" color={color} onClose={onClose} right={high > low ? <Text style={styles.range}>{`entre ${formatNumber(low, 0)} e ${formatNumber(high, 0)} kcal`}</Text> : undefined}>
      <SheetScroll style={{ maxHeight: window.height * 0.66 }} contentContainerStyle={styles.body}>
        <ValuesRow v={sumOf(items)} />
        {plate.sure === 'baixa' && <Text style={styles.note}>Não dá para ter certeza por esta foto. Confira as quantidades.</Text>}
        {plate.note !== '' && <Text style={styles.note}>{plate.note}</Text>}
        <View style={styles.list}>
          {foods.map(({ item, low: a, high: b }, i) => {
            const unit = weightUnit(foodOfItem(item));
            return (
              <FoodRow
                key={`${item.food}${i}`} art={artOf(item)} name={nameOf(item)} warning={warningOf(foodOfItem(item), avoid)} kcal={valuesOf(item)[0]} onPress={() => setOpen(i)}
                note={b - a > 1 ? `${formatNumber(item.grams, 0)} ${unit} (de ${formatNumber(a, 0)} a ${formatNumber(b, 0)})` : fullAmount(item)}
              />
            );
          })}
        </View>
        {plate.doubts.map((d, i) => (
          <View key={d.ask} style={styles.doubt}>
            <View style={styles.flex}>
              <Text style={styles.ask}>{d.ask}</Text>
              <Text style={styles.more}>
                {nameOf(d.item)}: {fullAmount(d.item)}, {formatNumber(valuesOf(d.item)[0], 0)} kcal
              </Text>
              {warningOf(foodOfItem(d.item), avoid) && <Text style={styles.warning}>{warningOf(foodOfItem(d.item), avoid)}</Text>}
            </View>
            {([['Sim', true], ['Não', false]] as const).map(([label, value]) => {
              const on = said[i] === value;
              return (
                <Pressable
                  key={label} style={[styles.reply, on && { backgroundColor: color, borderColor: color }]} accessibilityRole="radio" aria-checked={on} accessibilityLabel={`${d.ask} ${label}`}
                  onPress={() => {
                    haptic.select();
                    setSaid({ ...said, [i]: value });
                  }}>
                  <Text style={[styles.replyText, on && { color: colors.onColor }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </SheetScroll>
      <Cta label={meal ? `Comi ${inMeal(meal)}` : 'Comi isso'} color={color} disabled={items.length === 0} onPress={() => onDone(items, meal)} />
      {meal && <TextButton label="Comi fora das refeições" disabled={items.length === 0} onPress={() => onDone(items)} />}
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, minWidth: 0 },
  body: { gap: 12 },
  range: { fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  note: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  list: { marginHorizontal: -16 },
  doubt: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 58, paddingVertical: 9, paddingLeft: 15, paddingRight: 9, borderRadius: 18, backgroundColor: colors.card },
  ask: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  more: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  warning: { fontFamily: fonts.bodySemiBold, fontSize: 12.5, lineHeight: 17, color: colors.alert },
  reply: { minWidth: 50, minHeight: 40, paddingHorizontal: 11, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  replyText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
}));
