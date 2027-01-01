import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Sheet, SheetBody, SheetScroll } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import {
  amountText, countText, foodOf, foodOfItem, fullAmount, isDrink, nameOf, quickSwaps, swapsFor, unitName, unitStep, usualGrams, valuesOf, warningOf, weightUnit, withBrand, type Avoid, type Item, type Swap,
} from '@/nutrition/foods';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { artOf, FoodArt, looseArt } from './art';
import { FoodPhoto } from './food-photo';
import { FoodRow } from './food-row';
import { ValuesRow } from './values';

const MAX_GRAMS = 3000;
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);
/** De quanto em quanto o peso muda no botão. */
const gramStep = (grams: number) => (grams < 20 ? 1 : grams < 100 ? 5 : 10);

type Page = 'food' | 'swaps' | 'brands';
type Props = {
  item: Item;
  avoid: Avoid;
  color: string;
  /** Botão grande. */
  action: string;
  onDone: (item: Item) => void;
  /** Segunda escolha, mais leve que o botão grande. */
  other?: { label: string; onPress: (item: Item) => void };
  /** Só para o que já está na refeição. */
  onErase?: () => void;
  /** Fechar sem o botão. Quem edita guarda o que mudou. */
  onClose: (item: Item) => void;
  /** Já dentro de uma janela, como a câmera. */
  bare?: boolean;
};

/** Um alimento: marca, quantidade em medida caseira ou gramas, valores e o que dá para comer no lugar com as mesmas calorias. */
export function FoodSheet({ item: first, avoid, color, action, onDone, other, onErase, onClose, bare }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const [item, setItem] = useState(first);
  const [view, setView] = useState<Page>('food');
  /** O que está sendo digitado. `null`: o teclado está fechado. */
  const [typed, setTyped] = useState<string | null>(null);
  const food = foodOfItem(item);
  const known = foodOf(item.food);
  const unit = item.unit === null ? null : (food.units[item.unit] ?? null);
  const count = unit ? Math.round((item.grams / unit[1]) * 10) / 10 : item.grams;
  const brands = known?.brands ?? [];
  const swaps = typed === null ? swapsFor(item, avoid) : [];
  const warning = warningOf(food, avoid);

  const setCount = (n: number) => setItem({ ...item, grams: Math.min(MAX_GRAMS, Math.max(0, unit ? n * unit[1] : n)) });
  const step = (by: 1 | -1) => {
    const size = unit ? unitStep(unit[0]) : gramStep(by > 0 ? item.grams : item.grams - 0.5);
    // Anda para o próximo número redondo.
    const next = by > 0 ? Math.floor(count / size + 1.001) * size : Math.ceil(count / size - 1.001) * size;
    setTyped(null);
    setCount(Math.max(size, next));
  };
  const key = (k: string) => {
    const now = typed ?? '';
    const next = k === 'apagar' ? now.slice(0, -1) : k === ',' ? (now.includes(',') ? now : `${now || '0'},`) : (now + k).replace(/^0(?=\d)/, '');
    if (next.replace(',', '').length > 4 || (next.split(',')[1]?.length ?? 0) > 1) return;
    setTyped(next);
    setCount(Number(next.replace(',', '.')) || 0);
  };
  const measure = (to: number | null) => {
    setTyped(null);
    if (to === null) return setItem({ ...item, unit: null, grams: Math.max(1, Math.round(item.grams)) });
    const weight = food.units[to]![1];
    const size = unitStep(food.units[to]![0]);
    setItem({ ...item, unit: to, grams: Math.max(size, Math.round(item.grams / weight / size) * size) * weight });
  };
  const swap = ({ item: next }: Swap) => {
    haptic.success();
    setItem(next);
    setView('food');
  };

  /** A foto aberta na tela inteira. */
  const [photo, setPhoto] = useState<string | null>(null);
  const see = (art: string) => {
    haptic.tap();
    setPhoto(art);
  };

  const off = item.grams <= 0;
  const loose = looseArt(item);
  const main = (
    <>
      <View style={styles.head}>
        <Pressable style={({ pressed }) => pressed && styles.pressed} onPress={() => see(artOf(item))} accessibilityRole="button" accessibilityLabel={`Ver a foto de ${nameOf(item)}`}>
          <FoodArt art={artOf(item)} size={60} />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={2} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
            {nameOf(item)}
          </Text>
          {brands.length > 0 && (
            <Pressable style={({ pressed }) => [styles.brand, pressed && styles.pressed]} hitSlop={8} onPress={() => setView('brands')} accessibilityRole="button" accessibilityLabel={`Marca: ${item.brand ?? 'comum'}. Trocar`}>
              <Text style={[styles.brandText, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {item.brand ?? 'Escolher a marca'}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={18} color={color} />
            </Pressable>
          )}
          {warning && <Text style={styles.warning}>{warning}</Text>}
        </View>
        {onErase && (
          <Tap style={styles.bin} onPress={onErase} accessibilityLabel={`Excluir ${nameOf(item)}`}>
            <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.danger} />
          </Tap>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.units} style={styles.strip} accessibilityRole="radiogroup" keyboardShouldPersistTaps="handled">
        {[...food.units.map((u, i) => [i, capital(unitName(u[0]))] as const), [null, isDrink(food) ? 'ml' : 'Gramas'] as const].map(([to, label]) => {
          const on = item.unit === to;
          return (
            <Pressable key={label} style={[styles.unit, on && { backgroundColor: color }]} onPress={() => measure(to)} accessibilityRole="radio" aria-checked={on}>
              <Text style={[styles.unitText, on && { color: colors.onColor }]} maxFontSizeMultiplier={1.2}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {window.height > 700 && typed === null && loose && (
        <Pressable style={({ pressed }) => pressed && styles.pressed} onPress={() => see(loose)} accessible={false} aria-hidden>
          <Pieces art={loose} count={item.grams / (food.units[item.unit ?? 0]?.[1] ?? usualGrams(food))} />
        </Pressable>
      )}

      <View style={styles.amount}>
        <Tap style={styles.round} onPress={() => step(-1)} accessibilityLabel="Menos">
          <MaterialCommunityIcons name="minus" size={26} color={colors.text} />
        </Tap>
        <Pressable style={styles.number} onPress={() => setTyped(typed === null ? '' : null)} accessibilityRole="button" accessibilityLabel={`${fullAmount(item)}. Digitar a quantidade`}>
          <Text style={styles.count} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>
            {typed !== null ? typed || '0' : countText(count)}
            {!unit && <Text style={styles.small}> {weightUnit(food)}</Text>}
          </Text>
          {unit && (
            <Text style={styles.of} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {unitName(unit[0], count)} · {formatNumber(item.grams, 0)} {weightUnit(food)}
            </Text>
          )}
        </Pressable>
        <Tap style={styles.round} onPress={() => step(1)} accessibilityLabel="Mais">
          <MaterialCommunityIcons name="plus" size={26} color={colors.text} />
        </Tap>
      </View>

      <ValuesRow v={valuesOf(item)} />

      {typed !== null ? (
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.keys}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'apagar'].map((k) => (
            <View key={k} style={styles.keyPlace}>
              <Tap style={styles.key} onPress={() => key(k)} accessibilityLabel={k === ',' ? 'Vírgula' : capital(k)}>
                {k === 'apagar' ? <MaterialCommunityIcons name="backspace-outline" size={22} color={colors.text} /> : <Text style={styles.keyText}>{k}</Text>}
              </Tap>
            </View>
          ))}
        </Animated.View>
      ) : (
        swaps.length > 0 && (
          <View>
            <View style={styles.between}>
              <Text style={styles.section}>Trocar por</Text>
              {swaps.length > 4 && (
                <Pressable style={({ pressed }) => [styles.more, pressed && styles.pressed]} onPress={() => setView('swaps')} accessibilityRole="button">
                  <Text style={[styles.moreText, { color }]}>Mostrar mais</Text>
                </Pressable>
              )}
            </View>
            <View style={styles.swaps}>
              {quickSwaps(swaps).map((s) => (
                <View key={s.item.food} style={styles.flex}>
                  <Tap style={styles.swap} onPress={() => swap(s)} accessibilityLabel={`Trocar por ${nameOf(s.item)}, ${amountText(s.item)}`}>
                    <FoodArt art={foodOf(s.item.food)!.art} size={44} />
                    <Text style={styles.swapName} numberOfLines={2} maxFontSizeMultiplier={1.1}>
                      {nameOf(s.item)}
                    </Text>
                    <Text style={styles.swapAmount} numberOfLines={2} maxFontSizeMultiplier={1.1}>
                      {amountText(s.item)}
                    </Text>
                  </Tap>
                </View>
              ))}
            </View>
          </View>
        )
      )}
      <Cta label={action} color={color} disabled={off} onPress={() => onDone(item)} />
      {other && typed === null && <TextButton label={other.label} disabled={off} onPress={() => other.onPress(item)} />}
    </>
  );

  const back = (title: string, note?: string) => (
    <View style={styles.head}>
      <Pressable style={styles.back} onPress={() => setView('food')} accessibilityRole="button" accessibilityLabel="Voltar">
        <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
      </Pressable>
      <View style={styles.flex}>
        <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        {note && <Text style={styles.note}>{note}</Text>}
      </View>
    </View>
  );
  const tall = { maxHeight: window.height * 0.62 };
  const list = (rows: ReactNode) => (
    <SheetScroll style={[styles.list, tall]} keyboardShouldPersistTaps="handled">
      {rows}
    </SheetScroll>
  );
  const body =
    view === 'food' ? (
      <SheetScroll style={{ maxHeight: window.height * 0.84 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {main}
      </SheetScroll>
    ) : view === 'swaps' ? (
      <>
        {back(`Trocar ${nameOf(item).toLowerCase()}`, `As mesmas ${formatNumber(valuesOf(item)[0], 0)} kcal`)}
        {list(swaps.map((s) => <FoodRow key={s.item.food} art={foodOf(s.item.food)!.art} name={nameOf(s.item)} note={fullAmount(s.item)} kcal={s.kcal} onPress={() => swap(s)} />))}
      </>
    ) : (
      <>
        {back(nameOf(item), 'Escolha a marca')}
        {list(
          [null, ...brands].map((b) => {
            const name = b ? b[0] : null;
            const on = (item.brand ?? null) === name;
            const made = known ? withBrand(item, known, name) : item;
            return (
              <Pressable
                key={name ?? 'comum'} style={({ pressed }) => [styles.brandRow, pressed && styles.pressed]} accessibilityRole="radio" aria-checked={on}
                onPress={() => {
                  haptic.select();
                  setItem(made);
                  setView('food');
                }}>
                <FoodArt art={artOf(made)} size={46} />
                <View style={styles.flex}>
                  <Text style={[styles.brandName, on && { color }]} numberOfLines={1}>
                    {name ?? 'Sem marca'}
                  </Text>
                  <Text style={styles.note}>
                    {formatNumber(valuesOf(made)[0], 0)} kcal · {formatNumber(valuesOf(made)[1], 1)} g de proteína
                  </Text>
                </View>
                {on ? <MaterialCommunityIcons name="check" size={20} color={color} /> : <View style={styles.noCheck} />}
              </Pressable>
            );
          }),
        )}
      </>
    );

  const close = () => onClose(off ? first : item);
  const props = { title: '', header: <View />, color, onClose: close };
  const big = photo && <FoodPhoto art={photo} name={nameOf(item)} onClose={() => setPhoto(null)} />;
  return bare ? (
    <>
      <SheetBody {...props}>{body}</SheetBody>
      {big}
    </>
  ) : (
    <Sheet visible over={big ? { view: big, onClose: () => setPhoto(null) } : null} {...props}>
      {body}
    </Sheet>
  );
}

const MOST = 6;
/** O alimento repetido na quantidade escolhida, com um pedaço cortado para o que não fecha a conta. */
function Pieces({ art, count }: { art: string; count: number }) {
  const styles = useStyles();
  const shown = Math.min(MOST, Math.max(0.15, count));
  const whole = Math.ceil(shown - 0.05);
  const size = whole > 4 ? 46 : whole > 2 ? 56 : 66;
  return (
    <View style={styles.pieces} aria-hidden>
      {Array.from({ length: Math.max(1, whole) }, (_, i) => {
        const part = Math.min(1, shown - i);
        return (
          <View key={i} style={{ width: size * (part > 0.95 ? 1 : Math.max(0.2, part)), height: size, overflow: 'hidden' }}>
            <FoodArt art={art} size={size} />
          </View>
        );
      })}
      {count > MOST + 0.05 && <Text style={styles.extra}>×{countText(Math.round(count * 2) / 2)}</Text>}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, minWidth: 0 },
  body: { gap: 13 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  title: { fontFamily: fonts.title, fontSize: 21, lineHeight: 26, letterSpacing: -0.4, color: colors.text },
  brand: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2, minHeight: 28 },
  brandText: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 14.5, lineHeight: 20 },
  warning: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.alert },
  pressed: { opacity: 0.6 },
  bin: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  strip: { flexGrow: 0, borderRadius: 22, backgroundColor: colors.card },
  units: { flexGrow: 1 },
  unit: { flexGrow: 1, minHeight: 42, paddingHorizontal: 15, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  unitText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.textSecondary },
  pieces: { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  extra: { marginLeft: 6, fontFamily: fonts.titleMedium, fontSize: 17, color: colors.textSecondary },
  amount: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  round: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  number: { flex: 1, minHeight: 66, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: fonts.title, fontSize: 46, lineHeight: 50, letterSpacing: -1, color: colors.text, fontVariant: ['tabular-nums'] },
  small: { fontFamily: fonts.titleMedium, fontSize: 20, letterSpacing: 0, color: colors.textSecondary },
  of: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.textSecondary },
  keys: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3.5, marginVertical: -3.5 },
  keyPlace: { width: '33.333%', padding: 3.5 },
  key: { height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  keyText: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: MIN_TOUCH, marginTop: -4 },
  section: { fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text },
  more: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingLeft: 12 },
  moreText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
  swaps: { flexDirection: 'row', gap: 6 },
  swap: { minHeight: 122, paddingTop: 9, paddingBottom: 8, paddingHorizontal: 1, borderRadius: 16, alignItems: 'center', backgroundColor: colors.card },
  swapName: { marginTop: 5, textAlign: 'center', fontFamily: fonts.bodySemiBold, fontSize: 11.8, lineHeight: 15, letterSpacing: -0.15, color: colors.text },
  swapAmount: { marginTop: 'auto', textAlign: 'center', fontFamily: fonts.body, fontSize: 11.5, lineHeight: 14, color: colors.textSecondary },
  back: { width: 36, height: MIN_TOUCH, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
  note: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary },
  list: { marginHorizontal: -20 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingHorizontal: 20 },
  brandName: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  noCheck: { width: 20 },
}));
