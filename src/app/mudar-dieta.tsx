import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FoodArt } from '@/components/diet/art';
import { INK } from '@/components/diet/folder';
import { DietHeader } from '@/components/diet/header';
import { Fill } from '@/components/diet/option-card';
import { LeonMini } from '@/components/leon/mini';
import { Chip, ChipRow, Cta, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { notify } from '@/components/toast';
import { Light } from '@/components/training/light';
import type { Cue } from '@/leon/engine';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { CHANGES, difference, isBlank, rebuild, type Change, type Diet } from '@/nutrition/diet';
import { saveDiet, useEater, useSavedDiet } from '@/nutrition/diet-store';
import { amountText, foodOfItem, nameOf } from '@/nutrition/foods';
import { usePlan } from '@/profile/plan';
import { fonts, STAGGER, themed, useTheme } from '@/theme';

const ASK: Cue[] = [{ do: 'look', x: 0.1, y: 0.7 }, { do: 'face', at: 0.4, face: 'wide' }, { do: 'hop', at: 0.5, power: 0.6 }, { do: 'face', at: 1.8, face: 'calm' }];
const DONE: Cue[] = [{ do: 'spin', at: 0.1, time: 0.6 }, { do: 'face', at: 0.5, face: 'happy' }, { do: 'hop', at: 0.8 }, { do: 'look', at: 1.6, x: 0.1, y: 0.8 }];
const SHOWN = 8;

/** O Leon pergunta o que mudar, monta a dieta de novo e mostra o que mudou antes de valer. */
export default function MudarDietaScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const uid = user?.uid;
  const { color } = modalities.meal;
  const saved = useSavedDiet(uid);
  const eater = useEater(uid);
  const plan = usePlan(uid);
  const [picked, setPicked] = useState<Change[] | null>(null);
  const [next, setNext] = useState<Diet | null>(null);
  const diet = saved.status === 'ready' ? saved.value : null;
  const who = eater.status === 'ready' ? eater.value : null;
  const wants = picked ?? diet?.changes ?? [];
  const news = useMemo(() => (diet && next ? difference(diet, next) : []), [diet, next]);
  const gone = diet && next ? diet.meals.filter((m) => !next.meals.some((x) => x.id === m.id)) : [];

  const make = () => diet && who && setNext(rebuild(diet, who.kinds, who.goals, who.avoid, wants));
  const use = () => {
    if (!diet || !next) return;
    saveDiet(uid, next);
    notify('Dieta nova', { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
    router.dismissTo('/dieta');
  };

  const blank = diet?.meals.every(isBlank) === true;

  if (plan === null) return <Redirect href="/dieta" />;
  return (
    <View style={styles.screen}>
      <Light color={color} strength={0.14} />
      <DietHeader title="" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={place.leon}>
          <LeonMini size={92} mood={next ? 'nova' : 'pergunta'} cues={next ? DONE : ASK} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {next ? 'Sua dieta nova' : blank ? 'Como você quer a sua dieta?' : 'O que você quer mudar?'}
        </Text>
        {(saved.status === 'error' || eater.status === 'error') && <Text style={card.text}>Não deu para carregar a sua dieta. Confira a internet.</Text>}
        {!next ? (
          <>
            <ChipRow>
              {CHANGES.map((c) => {
                const on = wants.includes(c.id);
                return <Chip key={c.id} label={c.label} selected={on} color={color} onPress={() => setPicked(on ? wants.filter((x) => x !== c.id) : [...wants, c.id])} />;
              })}
            </ChipRow>
            <View style={place.foot}>
              <Cta label={blank ? 'Montar dieta' : 'Refazer dieta'} color={color} disabled={!diet || !who} onPress={make} />
            </View>
          </>
        ) : (
          <>
            {gone.length > 0 && <Text style={styles.gone}>Sai: {gone.map((m) => m.name.toLowerCase()).join(', ')}</Text>}
            {news.slice(0, SHOWN).map(({ meal, was, now }, i) => (
              <Animated.View key={`${meal}${now.food}`} entering={reduce ? undefined : FadeInDown.duration(260).delay(i * STAGGER)} style={place.card}>
                <Fill />
                <View style={place.words}>
                  <Text style={place.meal} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                    {meal}
                    {was && ' · '}
                    {was && <Text style={place.was}>{nameOf(was)}</Text>}
                  </Text>
                  <Text style={place.now} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                    {nameOf(now)}
                  </Text>
                  <Text style={place.amount} maxFontSizeMultiplier={1.1}>
                    {amountText(now)}
                  </Text>
                </View>
                <FoodArt art={foodOfItem(now).art} size={78} />
              </Animated.View>
            ))}
            {news.length > SHOWN && <Text style={styles.gone}>e mais {news.length - SHOWN}</Text>}
            {news.length === 0 && gone.length === 0 && <Text style={styles.gone}>Ela já está assim: só as quantidades voltam às sugeridas.</Text>}
            <View style={place.foot}>
              <Cta label="Usar esta" color={color} onPress={use} />
              <TextButton label="Mudar outra coisa" onPress={() => setNext(null)} />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const place = StyleSheet.create({
  leon: { alignItems: 'center', marginTop: -30 },
  card: { flexDirection: 'row', alignItems: 'center', minHeight: 84, paddingRight: 8, borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
  words: { flex: 1, paddingVertical: 10, paddingLeft: 16 },
  meal: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: INK },
  was: { textDecorationLine: 'line-through' },
  now: { fontFamily: fonts.title, fontSize: 20, lineHeight: 25, letterSpacing: -0.3, color: INK },
  amount: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 19, color: INK },
  foot: { marginTop: 14, gap: 4 },
});
const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, gap: 10 },
  title: { textAlign: 'center', marginBottom: 10, fontFamily: fonts.title, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: colors.text },
  gone: { textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 20, color: colors.textSecondary },
}));
