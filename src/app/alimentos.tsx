import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FoodRow } from '@/components/diet/food-row';
import { artOf } from '@/components/diet/art';
import { FoodSheet } from '@/components/diet/food-sheet';
import { DietHeader } from '@/components/diet/header';
import { OwnFoodSheet } from '@/components/diet/own-food-sheet';
import { useTarget } from '@/components/diet/target';
import { TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { newKey } from '@/nutrition/diet';
import { ownItem, saveOwnFood, useEater, useOwnFoods } from '@/nutrition/diet-store';
import { FILTERS, fullAmount, nameOf, plain, searchFoods, swapsFor, usualItem, valuesOf, warningOf, withBrand, type FilterId, type Item } from '@/nutrition/foods';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/** Quantas trocas com as mesmas calorias aparecem antes da lista toda. */
const EQUAL = 6;

type Row = { key: string; item: Item; art: string; warning: string | null };

/** A lista de alimentos, com busca pelo nome ou pela marca. Trocando um alimento, começa pelos que dão as mesmas calorias. */
export default function AlimentosScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { uid, color, params, fixed, old, add, record, close } = useTarget();
  const eater = useEater(uid);
  const own = useOwnFoods(uid);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<FilterId>('tudo');
  const [open, setOpen] = useState<Item | null>(null);
  const [adding, setAdding] = useState(false);
  const wanted = useDeferredValue(text);
  const avoid = eater.status === 'ready' ? eater.value.avoid : null;

  const rows = useMemo((): Row[] => {
    const q = plain(wanted);
    const mine = filter === 'tudo' && (q || Object.keys(own).length > 0) ? Object.entries(own).filter(([, f]) => plain(f.name).includes(q)) : [];
    return [
      ...mine.map(([id, f]) => ({ key: `eu-${id}`, item: ownItem(f), art: 'prato', warning: null })),
      ...searchFoods(wanted, filter).map(({ food, brand }) => {
        const item = brand ? withBrand(usualItem(food), food, brand) : usualItem(food);
        return { key: food.id, item, art: artOf(item), warning: avoid && warningOf(food, avoid) };
      }),
    ];
  }, [avoid, filter, own, wanted]);

  const equal = useMemo(() => (old && avoid ? swapsFor(old, avoid).slice(0, EQUAL) : []), [avoid, old]);
  /** Trocado uma vez, a tela está fechando: outro toque não troca de novo. */
  const left = useRef(false);

  const done = (item: Item) => {
    if (left.current) return;
    setOpen(null);
    haptic.success();
    add(item);
    if (fixed && !old) return;
    left.current = true;
    close();
  };
  const row = ({ item, art, warning }: Omit<Row, 'key'>) => (
    <FoodRow
      art={art} name={nameOf(item)} note={`${Math.round(valuesOf(item)[0])} kcal · ${fullAmount(item)}${item.brand ? ` · ${item.brand}` : ''}`} warning={warning} onPress={() => setOpen(item)}
      end={
        <Tap style={styles.plus} onPress={() => (old ? done(item) : add(item))} accessibilityLabel={`${old ? 'Trocar por' : 'Adicionar'} ${nameOf(item)}, ${fullAmount(item)}`}>
          <MaterialCommunityIcons name={old ? 'swap-horizontal' : 'plus'} size={22} color={colors.text} />
        </Tap>
      }
    />
  );

  return (
    <View style={styles.screen}>
      <DietHeader>
        <View style={styles.field}>
          <MaterialCommunityIcons name="magnify" size={21} color={colors.textSecondary} />
          <TextInput
            style={styles.input} value={text} onChangeText={setText} placeholder={old ? `Trocar ${nameOf(old).toLowerCase()} por` : 'Buscar alimento ou marca'} placeholderTextColor={colors.placeholder} autoCorrect={false} returnKeyType="search" accessibilityLabel="Buscar alimento ou marca"
          />
          {text !== '' && (
            <Pressable style={styles.icon} onPress={() => setText('')} accessibilityRole="button" accessibilityLabel="Limpar a busca">
              <MaterialCommunityIcons name="close" size={19} color={colors.textSecondary} />
            </Pressable>
          )}
          <Pressable style={styles.icon} onPress={() => router.push({ pathname: '/escanear', params: { ...params, modo: 'codigo' } })} accessibilityRole="button" accessibilityLabel="Ler código de barras">
            <MaterialCommunityIcons name="barcode-scan" size={23} color={color} />
          </Pressable>
        </View>
      </DietHeader>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup">
          {FILTERS.map((f) => {
            const on = f.id === filter;
            return (
              <Pressable key={f.id} style={[styles.filter, on && { backgroundColor: color }]} hitSlop={{ top: 5, bottom: 5 }} onPress={() => setFilter(f.id)} accessibilityRole="radio" aria-checked={on}>
                <Text style={[styles.filterText, on && { color: colors.onColor }]} maxFontSizeMultiplier={1.2}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <FlatList
        key={filter}
        data={rows}
        keyExtractor={(r) => r.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={12}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        ItemSeparatorComponent={Line}
        renderItem={({ item }) => row(item)}
        ListHeaderComponent={
          old && equal.length > 0 && filter === 'tudo' && wanted === '' ? (
            <View>
              <Text style={styles.section} accessibilityRole="header">
                Mesmas calorias ({Math.round(valuesOf(old)[0])} kcal)
              </Text>
              {equal.map(({ item }, i) => (
                <View key={item.food}>
                  {i > 0 && <Line />}
                  {row({ item, art: artOf(item), warning: null })}
                </View>
              ))}
              <Text style={styles.section} accessibilityRole="header">
                Todos os alimentos
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={<Text style={styles.empty}>Não achei esse alimento.</Text>}
        ListFooterComponent={<TextButton label="Cadastrar um alimento" onPress={() => setAdding(true)} />}
      />
      {open && avoid && (
        <FoodSheet
          item={open} avoid={avoid} color={color} action={old ? 'Trocar' : fixed ? 'Adicionar' : 'Comi isso'} onDone={done} onClose={() => setOpen(null)}
          other={old || !fixed ? undefined : { label: 'Já comi, só anotar', onPress: (item) => { setOpen(null); record([item], nameOf(item)); } }}
        />
      )}
      {adding && (
        <OwnFoodSheet
          name={text} color={color} onClose={() => setAdding(false)}
          onSave={(food) => {
            saveOwnFood(uid, newKey(), food);
            setAdding(false);
            setOpen(ownItem(food));
          }}
        />
      )}
    </View>
  );
}

function Line() {
  const styles = useStyles();
  return <View style={styles.line} />;
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  field: { flex: 1, minWidth: 0, height: 48, marginRight: 8, paddingLeft: 14, paddingRight: 4, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 24, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card },
  input: { flex: 1, minWidth: 0, height: 46, padding: 0, fontFamily: fonts.body, fontSize: 16, color: colors.text },
  icon: { width: 38, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: 8, paddingHorizontal: 16, paddingVertical: 6 },
  filter: { minHeight: 34, paddingHorizontal: 15, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  filterText: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, color: colors.text },
  list: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  section: { marginTop: 10, marginBottom: 2, marginLeft: 20, fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text },
  plus: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  line: { height: 1, marginLeft: 75, marginRight: 16, backgroundColor: colors.divider },
  empty: { paddingTop: 36, paddingBottom: 6, textAlign: 'center', fontFamily: fonts.body, fontSize: 15, color: colors.textSecondary },
}));
