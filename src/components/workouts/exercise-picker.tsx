import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { Chip, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import type { Activity } from '@/profile/types';
import { Tap } from '@/components/tap';
import { fonts, themed, useTheme } from '@/theme';
import { EQUIPMENT, findExercise, sameName, type Equipment } from '@/workouts/catalog';
import { choices, equipmentFor, type Choice, type Kind } from '@/workouts/choose';
import { count, relativeDay } from '@/workouts/describe';
import type { lastWorkout } from '@/workouts/live';
import { MUSCLES, type Muscle } from '@/workouts/muscles';
import { EquipmentPills } from './equipment';
import { AddButton, Input } from './fields';
import { MoveFigure } from './move-figure';
import { MuscleTiles } from './muscle-tiles';

type Look = { color: string; clock: SharedValue<number> };

/** Boneco pequeno do exercício, para listas. */
export function Thumb({ name, color, clock }: Look & { name: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const exercise = findExercise(name);
  return (
    <View style={styles.thumb}>
      {exercise ? (
        <MoveFigure move={exercise.move} load={exercise.load} muscle={exercise.primary} color={color} width={60} height={54} clock={clock} />
      ) : (
        <MaterialCommunityIcons name="dumbbell" size={24} color={colors.textSecondary} />
      )}
    </View>
  );
}

type LastProps = Look & { title: string; last: NonNullable<ReturnType<typeof lastWorkout>>; onPress: () => void };

/** Atalho para partir dos exercícios do último treino de musculação. */
export function LastWorkoutCard({ title, last, color, clock, onPress }: LastProps) {
  const card = useCard();
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [card.box, { borderColor: color }, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.name}>{title}</Text>
          <Text style={card.text}>
            {last.activity.title}, {relativeDay(last.activity.startAt, new Date()).toLowerCase()}. {count(last.names.length, 'exercício', 'exercícios')}.
          </Text>
        </View>
        <MaterialCommunityIcons name="repeat" size={24} color={color} />
      </View>
      <View style={styles.thumbs}>
        {last.names.slice(0, 4).map((n) => (
          <Thumb key={n} name={n} color={color} clock={clock} />
        ))}
      </View>
    </Pressable>
  );
}

type PickerProps = Look & {
  /** `moves` traz primeiro os movimentos funcionais, para WOD e treino em casa. */
  kind?: Kind;
  chosen: string[];
  history: Activity[];
  onPick: (name: string) => void;
  /** Tocar de novo em um já escolhido tira ele da lista. */
  onDrop?: (name: string) => void;
};

/** Quantos cartões aparecem de cada vez: cada boneco é redesenhado a todo quadro. */
const PAGE = 8;

function ChoiceCard({ choice, chosen, color, clock, onPick, onDrop }: Look & { choice: Choice; chosen: string[]; onPick: (name: string) => void; onDrop?: (name: string) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const has = (n: string) => chosen.some((c) => sameName(c) === sameName(n));
  const [shown, setShown] = useState(() => choice.names.find(has) ?? choice.first);
  const exercise = findExercise(shown);
  const on = has(shown);
  const toggle = () => (on ? onDrop?.(shown) : onPick(shown));
  return (
    <View style={[styles.choice, on && { borderColor: color }]}>
      <Tap style={styles.pick} onPress={toggle} disabled={on && !onDrop} accessibilityLabel={`${on ? 'Tirar' : 'Colocar'} ${shown}${exercise ? `. ${MUSCLES[exercise.primary]}, ${exercise.equipment}` : ''}`}>
        <Thumb name={shown} color={color} clock={clock} />
        <View style={styles.flex}>
          <Text style={styles.choiceName} numberOfLines={2}>
            {shown}
          </Text>
          {exercise && (
            <Text style={styles.sub}>
              {MUSCLES[exercise.primary]}
              {choice.names.length === 1 && ` · ${exercise.equipment}`}
            </Text>
          )}
        </View>
        <View style={[styles.add, { borderColor: color }, on && { backgroundColor: color }]}>
          <MaterialCommunityIcons name={on ? 'check-bold' : 'plus'} size={20} color={on ? colors.onColor : color} />
        </View>
      </Tap>
      {choice.names.length > 1 && <EquipmentPills names={choice.names} value={shown} color={color} onChange={setShown} />}
    </View>
  );
}

/**
 * Escolher exercícios: primeiro o músculo, pelo desenho do corpo, e depois o equipamento. As variações do mesmo exercício ficam em um cartão só.
 * Quem sabe o nome escreve.
 */
export function ExercisePicker({ kind = 'gym', chosen, history, color, clock, onPick, onDrop }: PickerProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [pages, setPages] = useState(1);
  const [width, setWidth] = useState(0);
  const typed = query.trim();
  const list = choices(kind, { text: typed, muscle, equipment }, history);
  const kinds = equipmentFor(kind, muscle, EQUIPMENT);
  const custom = typed.length > 1 && ![...chosen, ...list.flatMap((c) => c.names)].some((n) => sameName(n) === sameName(typed));
  const filtered = Boolean(muscle || equipment || typed);
  const choose = (next: Muscle | null) => {
    setMuscle(next);
    setEquipment(null);
    setPages(1);
  };
  return (
    <View style={styles.picker} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View>
        <Input
          style={styles.search} value={query} maxLength={60} placeholder="Procurar pelo nome" accessibilityLabel="Procurar exercício" autoCorrect={false}
          onChangeText={(t) => {
            setQuery(t);
            setPages(1);
          }}
        />
        <MaterialCommunityIcons name="magnify" size={21} color={colors.textSecondary} style={styles.lens} />
      </View>
      {typed === '' && (
        <>
          <Text style={styles.label}>Qual músculo?</Text>
          {width > 0 && <MuscleTiles value={muscle} width={width} color={color} onChange={choose} />}
        </>
      )}
      {(muscle || typed !== '') && kinds.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.bleed} contentContainerStyle={styles.chips}>
          <Chip single label="Todos" selected={!equipment} onPress={() => setEquipment(null)} color={color} />
          {kinds.map((q) => (
            <Chip key={q} single label={q} selected={equipment === q} onPress={() => setEquipment(equipment === q ? null : q)} color={color} />
          ))}
        </ScrollView>
      )}
      <Text style={styles.label} accessibilityLiveRegion="polite">
        {!filtered ? 'Mais usados' : `${muscle ? `${MUSCLES[muscle]} · ` : ''}${count(list.length, 'exercício', 'exercícios')}`}
      </Text>
      {list.slice(0, pages * PAGE).map((c) => (
        <ChoiceCard key={`${c.key} ${c.first}`} choice={c} chosen={chosen} color={color} clock={clock} onPick={onPick} onDrop={onDrop} />
      ))}
      {list.length > pages * PAGE && <TextButton label="Mostrar mais" onPress={() => setPages(pages + 1)} />}
      {custom && (
        <AddButton
          label={`Criar “${typed}”`} color={color}
          onPress={() => {
            onPick(typed);
            setQuery('');
          }}
        />
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.7 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  thumbs: { flexDirection: 'row', gap: 8 },
  thumb: { width: 64, height: 60, borderRadius: 14, backgroundColor: colors.well, alignItems: 'center', justifyContent: 'center' },
  picker: { gap: 12 },
  search: { paddingLeft: 42, borderRadius: 24 },
  lens: { position: 'absolute', left: 14, top: 13, pointerEvents: 'none' },
  label: { fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text, marginTop: 2 },
  choice: { padding: 10, gap: 10, borderRadius: 20, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  choiceName: { fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 20, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textSecondary },
  add: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: 2 },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
}));
