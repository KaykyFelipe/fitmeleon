import { useState } from 'react';
import { Text, TextInput, useWindowDimensions, View } from 'react-native';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Sheet, SheetScroll } from '@/components/sheet';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { inMeal, type Meal } from '@/nutrition/diet';
import { foodOfItem, fullAmount, nameOf, searchFoods, sumOf, usualItem, valuesOf, warningOf, weightUnit, type Avoid, type Food, type Item } from '@/nutrition/foods';
import { insideOf, lookalikes, rangeOf, sameWeight, type Plate, type Seen } from '@/nutrition/plate';
import { fonts, themed, useTheme } from '@/theme';
import { artOf, FoodArt } from './art';
import { FoodRow } from './food-row';
import { FoodSheet } from './food-sheet';
import { ValuesRow } from './values';

type Props = { plate: Plate; avoid: Avoid; color: string; /** A refeição em que a foto entra. */ meal?: Meal; onDone: (items: Item[], as?: Meal) => void; onClose: () => void };

/**
 * O que a IA viu no prato. É estimativa, e a tela diz isso com números: de quanto a quanto cada alimento pode ter. Tocar em um deles acerta
 * a quantidade ou troca por outro, as perguntas somam o que a foto não mostra, e o que a IA não viu entra por Faltou algo.
 */
export function PlateSheet({ plate, avoid, color, meal, onDone, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const window = useWindowDimensions();
  const [foods, setFoods] = useState<Seen[]>(plate.foods);
  const [said, setSaid] = useState<Record<number, boolean>>({});
  const [open, setOpen] = useState<number | null>(null);
  /** Escolhendo um alimento: no lugar de um da lista, pelo número dele, ou a mais. */
  const [hunt, setHunt] = useState<number | 'mais' | null>(null);
  const inside = insideOf(plate, avoid);
  const doubts = plate.doubts.filter((d) => !inside?.covers.includes(d));
  /** "Outro" abre o campo; o que ela escreve vira sugestão da nossa lista. */
  const [other, setOther] = useState<string | null>(null);
  const [plain, setPlain] = useState(false);
  const listed = inside?.options ?? [];
  const typed = other?.trim() ? searchFoods(other).filter((h) => !h.brand).slice(0, 4).map((h) => usualItem(h.food)) : [];
  const has = (item: Item) => foods.some((f) => f.item.food === item.food);
  const fill = (item: Item) => {
    haptic.select();
    setPlain(false);
    setFoods(has(item) ? foods.filter((f) => f.item.food !== item.food) : [...foods, { item, low: item.grams, high: item.grams }]);
  };
  const extra = doubts.filter((_, i) => said[i]).map((d) => d.item);
  const items = [...foods.map((f) => f.item), ...extra];
  const [low, high] = rangeOf(foods, sumOf(extra)[0]);

  const put = (i: number, item: Item) => {
    setOpen(null);
    // Acertado pela pessoa, o número é dela: a faixa some.
    if (JSON.stringify(item) !== JSON.stringify(foods[i]!.item)) setFoods(foods.map((f, k) => (k === i ? { item, low: item.grams, high: item.grams } : f)));
  };

  const choose = (food: Food) => {
    haptic.success();
    if (typeof hunt === 'number') put(hunt, sameWeight(foods[hunt]!.item, food));
    else {
      const item = usualItem(food);
      setFoods([...foods, { item, low: item.grams, high: item.grams }]);
    }
    setHunt(null);
  };

  const chip = (label: string, on: boolean, press: () => void, item?: Item) => (
    <Pressable key={label} style={[styles.chip, on && { backgroundColor: color, borderColor: color }]} onPress={press} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={label}>
      {item && <FoodArt art={artOf(item)} size={26} />}
      <Text style={[styles.replyText, on && { color: colors.onColor }]} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Pressable>
  );

  if (hunt !== null) return <Hunt wrong={typeof hunt === 'number' ? foods[hunt]!.item : null} plate={foods.map((f) => f.item)} avoid={avoid} color={color} onPick={choose} onClose={() => setHunt(null)} />;
  if (open !== null && foods[open])
    return (
      <FoodSheet
        item={foods[open].item} avoid={avoid} color={color} action="Pronto" onDone={(item) => put(open, item)} onClose={(item) => put(open, item)}
        other={{
          label: 'Não é isso',
          onPress: (item) => {
            put(open, item);
            setHunt(open);
          },
        }}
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
        {inside && (
          <View style={styles.inside}>
            <Text style={styles.ask}>{`Vi ${inside.bread}. O que tem dentro?`}</Text>
            <View style={styles.chips}>
              {listed.map((item) => chip(nameOf(item), has(item), () => fill(item), item))}
              {chip('Outro', other !== null, () => setOther(other === null ? '' : null))}
              {chip('Nada', plain, () => {
                haptic.select();
                setOther(null);
                setPlain(!plain);
                // Só sai o que entrou por aqui.
                if (!plain) setFoods(foods.filter((f) => plate.foods.some((p) => p.item.food === f.item.food)));
              })}
            </View>
            {other !== null && (
              <>
                <TextInput
                  style={styles.input} value={other} onChangeText={setOther} autoFocus placeholder="O que mais?" placeholderTextColor={colors.placeholder} autoCorrect={false} returnKeyType="done" accessibilityLabel="Outro recheio"
                />
                {typed.length > 0 && <View style={styles.chips}>{typed.map((item) => chip(nameOf(item), has(item), () => fill(item), item))}</View>}
              </>
            )}
          </View>
        )}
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
        <TextButton label="Faltou algo" onPress={() => setHunt('mais')} />
        {doubts.map((d, i) => (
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

/** Achar o alimento certo. Antes de escrever, o que a IA pode ter confundido com ele. */
function Hunt({ wrong, plate, avoid, color, onPick, onClose }: { wrong: Item | null; plate: Item[]; avoid: Avoid; color: string; onPick: (food: Food) => void; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const window = useWindowDimensions();
  const [text, setText] = useState('');
  const list = text.trim() ? searchFoods(text).filter((h) => !h.brand).map((h) => h.food).slice(0, 20) : wrong ? lookalikes(wrong, plate) : [];
  return (
    <Sheet visible title={wrong ? 'O que é, então?' : 'O que faltou?'} color={color} onClose={onClose}>
      <View>
        <TextInput
          style={styles.input} value={text} onChangeText={setText} autoFocus={!wrong} placeholder="Buscar alimento" placeholderTextColor={colors.placeholder} autoCorrect={false} returnKeyType="done" accessibilityLabel="Buscar alimento"
        />
      </View>
      <SheetScroll style={{ height: window.height * 0.42 }} keyboardShouldPersistTaps="handled">
        <View style={styles.list}>
          {list.map((food) => {
            const item = wrong ? sameWeight(wrong, food) : usualItem(food);
            return <FoodRow key={food.id} small art={artOf(item)} name={food.name} note={fullAmount(item)} warning={warningOf(food, avoid)} kcal={valuesOf(item)[0]} onPress={() => onPick(food)} />;
          })}
        </View>
      </SheetScroll>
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
  inside: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: colors.card },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 11, borderRadius: 20, borderWidth: 1, borderColor: colors.line },
  input: { height: 46, paddingHorizontal: 15, borderRadius: 23, borderWidth: 1, borderColor: colors.line, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 },
  reply: { minWidth: 50, minHeight: 40, paddingHorizontal: 11, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  replyText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
}));
