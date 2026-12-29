import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Input } from '@/components/workouts/fields';
import { SportFigure } from '@/components/sports/sport-figure';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, mix, themed, useTheme } from '@/theme';
import { findSports, MORE_SPORTS, type SportId } from '@/workouts/more-sports';

const SIDE = 16;
const GAP = 9;
const COLUMNS = 3;
const MAX_WIDTH = 560;
const HEADER = 60;
/** Cartão estreito, de celular pequeno: aqui "Tênis de mesa" só cabe com a letra menor. */
const NARROW = 108;
/** O nome, em cima do boneco. */
const NAME = 29;
/** O músculo aceso escurece no cartão: na cor pura ele sumiria no fundo, que é da mesma cor. */
const SHADE = ['#0b0c0d', 0.34] as const;
const [MIN_CARD, MAX_CARD] = [104, 132];

/** Um esporte, na cor dele. */
function Card({ id, width, height, index }: { id: SportId; width: number; height: number; index: number }) {
  const { sports } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const color = sports[id];
  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.duration(240).delay(index * 18)}>
      <Tap style={[styles.card, { width, height, backgroundColor: color }]} onPress={() => router.push({ pathname: '/esporte/[id]', params: { id } })} accessibilityLabel={MORE_SPORTS[id].label}>
        <Text style={[styles.name, width < NARROW && styles.tight]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
          {MORE_SPORTS[id].label}
        </Text>
        <SportFigure id={id} color={mix(color, ...SHADE)} width={width - 12} height={height - NAME - 5} />
      </Tap>
    </Animated.View>
  );
}

/** Mais esportes: os 17 em cartões, que cabem na tela sem rolar, e a busca. */
export default function MaisEsportesScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  /** `null`: a busca está fechada. */
  const [query, setQuery] = useState<string | null>(null);
  const found = findSports(query ?? '');
  const width = Math.floor((Math.min(window.width, MAX_WIDTH) - SIDE * 2 - GAP * (COLUMNS - 1)) / COLUMNS);
  const bottom = Math.max(insets.bottom, 12);
  const height = Math.min(MAX_CARD, Math.max(MIN_CARD, Math.floor((window.height - insets.top - HEADER - bottom - GAP * 5) / 6)));
  return (
    <View style={styles.screen}>
      <View style={[styles.head, { marginTop: insets.top }]}>
        <Pressable style={styles.button} onPress={() => (router.canGoBack() ? router.back() : router.replace('/treinos'))} accessibilityRole="button" accessibilityLabel="Voltar">
          <MaterialCommunityIcons name="chevron-left" size={30} color={colors.text} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.2}>
          Mais esportes
        </Text>
        <Tap style={styles.button} onPress={() => setQuery(query === null ? '' : null)} accessibilityLabel={query === null ? 'Buscar esporte' : 'Fechar a busca'}>
          <MaterialCommunityIcons name={query === null ? 'magnify' : 'close'} size={26} color={colors.text} />
        </Tap>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[styles.page, { paddingBottom: bottom }]}>
        {query !== null && <Input value={query} onChangeText={setQuery} autoFocus maxLength={30} autoCorrect={false} returnKeyType="search" placeholder="Buscar esporte" accessibilityLabel="Buscar esporte" />}
        <View style={styles.grid}>
          {found.map((id, i) => (
            <Card key={id} id={id} width={width} height={height} index={i} />
          ))}
        </View>
        {found.length === 0 && <Text style={styles.none}>Nenhum esporte com esse nome.</Text>}
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  head: { height: HEADER, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  button: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 27, lineHeight: 34, letterSpacing: -0.4, color: colors.text },
  page: { paddingHorizontal: SIDE, gap: 12, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  card: { borderRadius: 22, overflow: 'hidden', alignItems: 'center', boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.4)' },
  name: { height: NAME, paddingTop: 7, paddingHorizontal: 2, fontFamily: fonts.title, fontSize: 15, lineHeight: 20, letterSpacing: -0.2, color: colors.onColor },
  tight: { fontSize: 14, letterSpacing: -0.3 },
  none: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 40, color: colors.textSecondary },
}));
