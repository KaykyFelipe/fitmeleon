import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DietHeader, leave } from '@/components/diet/header';
import { MealSheet } from '@/components/diet/meal-sheet';
import { OptionCard } from '@/components/diet/option-card';
import { DialogOption } from '@/components/dialog';
import { useCard } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { Light } from '@/components/training/light';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { anotherOption, blankOption, MAX_OPTIONS, type Option } from '@/nutrition/diet';
import { saveDiet, useDiary, useEater, useSavedDiet } from '@/nutrition/diet-store';
import { usePlan } from '@/profile/plan';
import { fonts, STAGGER, themed, useTheme } from '@/theme';
import { dayId } from '@/workouts/form';

/** Uma refeição e as opções dela. */
export default function RefeicaoScreen() {
  const { id, dia } = useLocalSearchParams<{ id: string; dia?: string }>();
  const { modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const uid = user?.uid;
  const { color } = modalities.meal;
  const day = dia ?? dayId(new Date());
  const saved = useSavedDiet(uid);
  const eater = useEater(uid);
  const diary = useDiary(uid, day);
  const plan = usePlan(uid);
  const [sheet, setSheet] = useState<'menu' | 'edit' | 'add' | null>(null);
  const diet = saved.status === 'ready' ? saved.value : null;
  const meal = diet?.meals.find((m) => m.id === id);
  const eaten = diary.status === 'ready' ? diary.value.eaten[id] : undefined;
  const who = eater.status === 'ready' ? eater.value : null;

  const show = (option: Option) => router.push({ pathname: '/opcao/[id]', params: { id: option.id, refeicao: id, dia: day } });
  const add = (option: Option) => {
    if (!diet || !meal) return;
    setSheet(null);
    saveDiet(uid, { ...diet, meals: diet.meals.map((m) => (m.id === id ? { ...m, options: [...m.options, option] } : m)) });
    show(option);
  };
  const ready = sheet === 'add' && meal && diet ? anotherOption(meal, who?.avoid ?? new Set(), diet.changes) : null;
  const erase = () => {
    if (!diet || !meal) return;
    saveDiet(uid, { ...diet, meals: diet.meals.filter((m) => m.id !== id) });
    notify(`${meal.name} saiu da dieta`, { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
    leave();
  };

  return (
    <View style={styles.screen}>
      <Light color={color} strength={0.14} />
      <DietHeader title={meal?.name ?? 'Refeição'} note={meal?.time} onMore={meal && (() => setSheet('menu'))} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {saved.status === 'error' && <Text style={card.text}>Não deu para carregar a refeição. Confira a internet.</Text>}
        {saved.status === 'ready' && !meal && <Text style={card.text}>Esta refeição não está mais na sua dieta.</Text>}
        {meal?.options.map((o, i) => (
          <Animated.View key={o.id} entering={reduce ? undefined : FadeInDown.duration(260).delay(i * STAGGER)}>
            <OptionCard option={o} name={`Opção ${i + 1}`} done={eaten?.option === o.id} onPress={() => show(o)} />
          </Animated.View>
        ))}
        {meal && meal.options.length < MAX_OPTIONS && (
          <Tap style={styles.add} onPress={() => (plan ? setSheet('add') : add(blankOption()))}>
            <MaterialCommunityIcons name="plus" size={22} color={color} />
            <Text style={styles.addText}>Adicionar opção</Text>
          </Tap>
        )}
      </ScrollView>

      <Sheet visible={sheet === 'menu'} title={meal?.name ?? ''} color={color} onClose={() => setSheet(null)}>
        <DialogOption label="Mudar nome ou horário" onPress={() => setSheet('edit')} />
        <DialogOption label="Excluir refeição" danger onPress={erase} />
      </Sheet>
      <Sheet visible={sheet === 'add'} title="Adicionar opção" color={color} onClose={() => setSheet(null)}>
        {ready && <OptionCard small option={ready} name="Pronta" onPress={() => add(ready)} />}
        <DialogOption label="Montar do zero" onPress={() => add(blankOption())} />
      </Sheet>
      {sheet === 'edit' && diet && meal && <MealSheet uid={uid} diet={diet} eater={who} filled={Boolean(plan)} meal={meal} color={color} onClose={() => setSheet(null)} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 10, gap: 12 },
  add: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 27, borderWidth: StyleSheet.hairlineWidth * 2, borderStyle: 'dashed', borderColor: colors.glassStrong },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
}));
