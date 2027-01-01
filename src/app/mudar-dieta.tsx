import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAiGate } from '@/components/diet/ai-gate';
import { artOf, FoodArt } from '@/components/diet/art';
import { Care } from '@/components/diet/care';
import { INK } from '@/components/diet/folder';
import { DietHeader } from '@/components/diet/header';
import { Fill } from '@/components/diet/option-card';
import { Composer } from '@/components/diet/talk/composer';
import { Hunt, preyOf } from '@/components/diet/talk/hunt';
import { LeonMini } from '@/components/leon/mini';
import { LeonStage } from '@/components/leon/stage';
import { Chip, ChipRow, Cta, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { notify } from '@/components/toast';
import { Light } from '@/components/training/light';
import type { Cue } from '@/leon/engine';
import { useAuth } from '@/lib/auth';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { useCare } from '@/nutrition/care';
import { CHANGES, isBlank, rebuild, type Change, type Diet } from '@/nutrition/diet';
import { saveDiet, useEater, useSavedDiet, type Eater } from '@/nutrition/diet-store';
import { amountText, nameOf, valuesOf } from '@/nutrition/foods';
import { avoidWith, DIET_FAILS, dietChanged, lostOf, MAX_SAID, newsOf, NO_WISHES, orderFor, passing, refusals, type DietFail } from '@/nutrition/talk';
import { demoSaid } from '@/nutrition/talk-demo';
import { askLeon, usePass } from '@/nutrition/talk-store';
import { fonts, STAGGER, themed, useTheme } from '@/theme';

const ASK: Cue[] = [{ do: 'look', x: 0.1, y: 0.7 }, { do: 'face', at: 0.4, face: 'wide' }, { do: 'hop', at: 0.5, power: 0.6 }, { do: 'face', at: 1.8, face: 'calm' }];
const DONE: Cue[] = [{ do: 'face', at: 0.1, face: 'happy' }, { do: 'hop', at: 0.2 }, { do: 'look', at: 1.6, x: 0.1, y: 0.8 }];
const SAD: Cue[] = [{ do: 'face', face: 'wide' }, { do: 'look', at: 0.1, x: 0.1, y: 0.8 }];
const SHOWN = 8;
/** Mudando, a pasta é uma só. */
const FOLDER = [{ id: 'dieta', name: 'Sua dieta', kind: 'almoco' as const }];

type Phase = { at: 'ask'; why?: DietFail } | { at: 'working'; made?: { diet: Diet; note: string } } | { at: 'new'; diet: Diet; note: string };

/** O que você quer mudar? Ela toca ou escreve, o Leon troca, e ela vê o antes e o depois antes de valer. */
export default function MudarDietaScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const typing = useKeyboardOpen();
  const small = useWindowDimensions().height < 740;
  const { user } = useAuth();
  const uid = user?.uid;
  const { color } = modalities.meal;
  const saved = useSavedDiet(uid);
  const eater = useEater(uid);
  const pass = usePass(uid);
  const care = useCare(uid);
  const ai = useAiGate(uid, color);
  const [chips, setChips] = useState<Change[]>([]);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>({ at: 'ask' });
  const waiting = useRef<{ stop: () => void } | null>(null);
  useEffect(() => () => waiting.current?.stop(), []);
  const diet = saved.status === 'ready' ? saved.value : null;
  const who = eater.status === 'ready' ? eater.value : null;
  const ready = Boolean(diet && who && pass && (chips.length > 0 || text.trim()));

  const make = async () => {
    if (!diet || !who || !pass) return;
    haptic.success();
    setPhase({ at: 'working' });
    const order = orderFor(diet.wishes ?? NO_WISHES, who, diet.meals, { text, chips });
    const asked = askLeon(uid, pass, order, () => demoSaid(order), () => {});
    waiting.current = asked;
    const said = await asked.answer;
    if (waiting.current !== asked) return;
    waiting.current = null;
    const next = typeof said === 'string' ? null : dietChanged(said, diet, who, chips);
    if (!next || typeof said === 'string') return setPhase({ at: 'ask', why: typeof said === 'string' ? said : 'erro' });
    setPhase({ at: 'working', made: { diet: next, note: said.note } });
  };
  const cancel = () => {
    waiting.current?.stop();
    waiting.current = null;
    setPhase({ at: 'ask' });
  };
  /** Sem a IA, as opções de toque ainda refazem a dieta com as refeições prontas. */
  const plain = (diet: Diet, who: Eater) => rebuild(diet, who.kinds, who.goals, avoidWith(who.avoid, diet.wishes), [...new Set([...diet.changes, ...chips])]);
  const plainly = () => diet && who && setPhase({ at: 'new', diet: plain(diet, who), note: '' });
  const use = (next: Diet) => {
    saveDiet(uid, next);
    notify('Dieta nova', { color, action: { label: 'Desfazer', onPress: () => diet && saveDiet(uid, diet) } });
    router.dismissTo('/dieta');
  };

  if (pass === null) return <Redirect href="/dieta" />;
  if (diet && diet.meals.every(isBlank)) return <Redirect href="/conversa" />;
  if (care.clear !== true)
    return (
      <View style={styles.screen}>
        <Light color={color} strength={0.14} />
        {care.clear === false && <Care color={color} onClear={care.say} />}
      </View>
    );
  const why = phase.at === 'ask' ? phase.why : undefined;
  if (phase.at === 'working' && diet && who) {
    const { made } = phase;
    const news = made ? newsOf(diet, made.diet).map((x) => preyOf(x.now.food, x.now)) : null;
    const pass = passing(plain(diet, who), who.avoid, diet.wishes ?? NO_WISHES, text).flat();
    return (
      <View style={styles.screen}>
        <Light color={color} strength={0.14} />
        <LeonStage>
          <Hunt
            color={color} folders={FOLDER} ready={[news]} over={Boolean(made)} passing={[[...new Set(pass)].map((id) => preyOf(id))]} refused={refusals(diet.wishes ?? NO_WISHES, who.avoid)}
            opening="deixa comigo..." closing={() => 'achei!'} floor={Math.max(insets.bottom, 16) + 76}
            onEnd={() => {
              if (!made) return;
              haptic.success();
              setPhase({ at: 'new', ...made });
            }}
          />
          <View style={[styles.foot, place.last, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            <TextButton label="Cancelar" onPress={cancel} />
          </View>
        </LeonStage>
      </View>
    );
  }
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <Light color={color} strength={0.14} />
      <DietHeader title="" />
      <ScrollView style={place.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!typing && (
          <View style={place.leon}>
            <LeonMini size={small ? 64 : 92} mood={why ?? phase.at} cues={why ? SAD : phase.at === 'new' ? DONE : ASK} />
          </View>
        )}
        {phase.at === 'ask' && (
          <>
            <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
              O que você quer mudar?
            </Text>
            {(saved.status === 'error' || eater.status === 'error') && <Text style={card.text}>Não deu para carregar a sua dieta. Confira a internet.</Text>}
            <ChipRow>
              {CHANGES.map((c) => {
                const on = chips.includes(c.id);
                return <Chip key={c.id} label={c.label} selected={on} color={color} onPress={() => setChips(on ? chips.filter((x) => x !== c.id) : [...chips, c.id])} />;
              })}
            </ChipRow>
            {why && <Text style={styles.why}>{DIET_FAILS[why]}</Text>}
            {why && why !== 'ajuda' && why !== 'fora' && chips.length > 0 && <TextButton label="Mudar com as refeições prontas" onPress={plainly} />}
          </>
        )}
        {phase.at === 'new' && diet && <News before={diet} after={phase.diet} note={phase.note} reduce={reduce} color={color} />}
      </ScrollView>
      <View style={[styles.foot, { paddingBottom: typing ? 10 : Math.max(insets.bottom, 16) + 8 }]}>
        {phase.at === 'ask' && (
          <>
            <Composer value={text} onChange={setText} color={color} most={MAX_SAID} placeholder="Ou escreva: troca o feijão por batata" />
            <Cta label="Ver como fica" color={color} disabled={!ready} onPress={() => ai.run(() => void make())} />
            {!typing && <TextButton label="Responder tudo de novo" onPress={() => router.push('/conversa')} />}
          </>
        )}
        {phase.at === 'new' && (
          <>
            <Cta label="Usar" color={color} onPress={() => use(phase.diet)} />
            <TextButton label="Mudar outra coisa" onPress={() => setPhase({ at: 'ask' })} />
          </>
        )}
      </View>
      {ai.dialog}
    </KeyboardAvoidingView>
  );
}

/** O antes e o depois, comida por comida. */
function News({ before, after, note, reduce, color }: { before: Diet; after: Diet; note: string; reduce: boolean; color: string }) {
  const styles = useStyles();
  const news = newsOf(before, after);
  const gone = [...before.meals.filter((m) => !after.meals.some((x) => x.id === m.id)).map((m) => m.name), ...lostOf(before, after).map((x) => `${nameOf(x.item)} (${x.meal.toLowerCase()})`)];
  const enter = (i: number) => (reduce ? undefined : FadeInDown.duration(260).delay(i * STAGGER));
  return (
    <>
      <Text style={[styles.says, { color }]} maxFontSizeMultiplier={1.2}>{note || 'ficou assim'}</Text>
      {news.slice(0, SHOWN).map(({ meal, was, now }, i) => (
        <Animated.View key={`${meal}${now.food}${now.grams}`} entering={enter(i)} style={place.card}>
          <Fill />
          <View style={place.words}>
            <Text style={place.meal} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {meal}
              {was && ' · '}
              {was && <Text style={place.was}>{was.food === now.food ? amountText(was) : nameOf(was)}</Text>}
            </Text>
            <Text style={place.now} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {nameOf(now)}
            </Text>
            <Text style={place.amount} maxFontSizeMultiplier={1.1}>
              {amountText(now)} · {formatNumber(valuesOf(now)[0], 0)} kcal
            </Text>
          </View>
          <FoodArt art={artOf(now)} size={78} />
        </Animated.View>
      ))}
      {news.length > SHOWN && <Text style={styles.gone}>e mais {news.length - SHOWN}</Text>}
      {gone.length > 0 && <Text style={styles.gone}>Sai: {gone.join(', ')}</Text>}
      {news.length === 0 && gone.length === 0 && <Text style={styles.gone}>Ela já está assim.</Text>}
    </>
  );
}

const place = StyleSheet.create({
  flex: { flex: 1 },
  last: { marginTop: 'auto' },
  leon: { alignItems: 'center', marginTop: -30 },
  card: { flexDirection: 'row', alignItems: 'center', minHeight: 84, paddingRight: 8, borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
  words: { flex: 1, paddingVertical: 10, paddingLeft: 16 },
  meal: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: INK },
  was: { textDecorationLine: 'line-through' },
  now: { fontFamily: fonts.title, fontSize: 20, lineHeight: 25, letterSpacing: -0.3, color: INK },
  amount: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 19, color: INK },
});
const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  title: { textAlign: 'center', marginBottom: 10, fontFamily: fonts.title, fontSize: 31, lineHeight: 36, letterSpacing: -0.9, color: colors.text },
  says: { textAlign: 'center', marginBottom: 8, fontFamily: fonts.handwriting, fontSize: 30, lineHeight: 36, transform: [{ rotate: '-2deg' }] },
  gone: { textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 20, color: colors.textSecondary },
  why: { textAlign: 'center', marginTop: 8, fontFamily: fonts.bodyMedium, fontSize: 15.5, lineHeight: 22, color: colors.text },
  foot: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8, gap: 8 },
}));
