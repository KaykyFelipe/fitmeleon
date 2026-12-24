import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { BodyMap } from '@/components/workouts/body-map';
import { Input } from '@/components/workouts/fields';
import { MoveFigure, useMoveClock } from '@/components/workouts/move-figure';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, useTheme, type WorkoutModality } from '@/theme';
import { EQUIPMENT, searchExercises, type Equipment, type Exercise } from '@/workouts/catalog';
import { count } from '@/workouts/describe';
import { MUSCLE_IDS, MUSCLES, sideOf, type Muscle, type Side } from '@/workouts/muscles';
import { sportOf } from '@/workouts/open-exercise';

function Row({ exercise, clock, sport }: { exercise: Exercise; clock: SharedValue<number>; sport: WorkoutModality }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/exercicio/[id]', params: { id: exercise.id, esporte: sport } })}
      accessibilityRole="button"
      accessibilityLabel={`${exercise.name}. ${MUSCLES[exercise.primary]}, ${exercise.equipment}`}>
      <View style={styles.thumb}>
        <MoveFigure move={exercise.move} load={exercise.load} muscle={exercise.primary} color={modalities[sport].color} width={62} height={58} clock={clock} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.name}>{exercise.name}</Text>
        <Text style={styles.sub}>
          {MUSCLES[exercise.primary]} · {exercise.equipment}
        </Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
    </Pressable>
  );
}

export default function ExerciciosScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const params = useLocalSearchParams<{ musculo?: string; esporte?: string }>();
  const sport = sportOf(params.esporte);
  const { color } = modalities[sport];
  const first = MUSCLE_IDS.find((m) => m === params.musculo) ?? null;
  const [muscle, setMuscle] = useState<Muscle | null>(first);
  const [side, setSide] = useState<Side>(first ? sideOf(first) : 'front');
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [text, setText] = useState('');

  const found = searchExercises({ text, muscle, equipment }, MUSCLES);
  const filtered = Boolean(muscle || equipment || text.trim());

  const clear = () => {
    setMuscle(null);
    setEquipment(null);
    setText('');
  };

  const header = (
    <View style={styles.header}>
      <View style={[card.box, styles.picker]}>
        <Animated.View key={side} entering={reduce ? undefined : FadeIn.duration(260)}>
          <BodyMap
            side={side}
            height={212}
            colored={muscle ? { [muscle]: { color, level: 1 } } : {}}
            selected={muscle}
            onPress={(m) => setMuscle(m === muscle ? null : m)}
          />
        </Animated.View>
        <View style={styles.pickerText}>
          <Text style={styles.pickerTitle}>{muscle ? MUSCLES[muscle] : 'Toque no músculo que quer treinar'}</Text>
          <Text style={card.text}>{filtered ? count(found.length, 'exercício', 'exercícios') : 'A lista muda junto com o corpo.'}</Text>
          <View style={styles.buttons}>
            <Pressable style={card.outline} onPress={() => setSide(side === 'front' ? 'back' : 'front')} accessibilityRole="button">
              <Text style={card.outlineText}>{side === 'front' ? 'Ver costas' : 'Ver frente'}</Text>
            </Pressable>
            {filtered && (
              <Pressable style={card.outline} onPress={clear} accessibilityRole="button" accessibilityLabel="Limpar filtros">
                <Text style={card.outlineText}>Limpar</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
      <Input value={text} onChangeText={setText} placeholder="Nome ou músculo" accessibilityLabel="Procurar exercício" autoCorrect={false} maxLength={60} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.bleed} contentContainerStyle={styles.chips}>
        {EQUIPMENT.map((e) => (
          <Chip key={e} label={e} selected={equipment === e} color={color} onPress={() => setEquipment(equipment === e ? null : e)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Exercícios" fallback="/treinos" />
      <FlatList
        data={found}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <Row exercise={item} clock={clock} sport={sport} />}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={[card.text, styles.empty]}>Nenhum exercício assim. Tente outro músculo, equipamento ou nome.</Text>}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        // Poucos bonecos montados por vez: cada um é redesenhado a todo quadro.
        initialNumToRender={6}
        maxToRenderPerBatch={4}
        windowSize={3}
      />
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { gap: 12, paddingBottom: 4 },
  flex: { flex: 1, gap: 2 },
  picker: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  pickerText: { flex: 1, gap: 6 },
  pickerTitle: { fontFamily: fonts.titleMedium, fontSize: 21, lineHeight: 26, color: colors.text },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card,
  },
  pressed: { opacity: 0.7 },
  thumb: { width: 66, height: 64, borderRadius: 14, backgroundColor: colors.well, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontFamily: fonts.titleMedium, fontSize: 16, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  empty: { textAlign: 'center', paddingVertical: 32 },
}));
