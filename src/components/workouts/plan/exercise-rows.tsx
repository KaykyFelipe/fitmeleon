import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Fragment, useState } from 'react';
import { Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown, FadeOut, LinearTransition, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Option } from '@/components/hold/drop';
import { Holdable, type Carry } from '@/components/hold/holdable';
import { HoldMenu, useMenu, type Done, type Opened } from '@/components/hold/menu';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, mix, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { blocksOf, comboName } from '@/workouts/combos';
import { count } from '@/workouts/describe';
import { distance, dropText, exerciseText, type PlanExercise } from '@/workouts/plans';
import { Thumb } from '../exercise-picker';

/** "4 séries de 10", "45 repetições", "6 × 400 m" */
export function amount(modality: WorkoutModality, e: PlanExercise): string {
  if (modality === 'gym') return `${count(e.sets, 'série', 'séries')} de ${e.reps}`;
  if (modality === 'run') return `${e.sets > 1 ? `${e.sets} × ` : ''}${distance(e.meters ?? 0)}`;
  return exerciseText(modality, e) || 'Repetições livres';
}

/** O menu de vidro com uma lista de opções. */
export function RowMenu({ options, label, onOpen, onLeave, onClosed, ...opened }: Opened & Done & { options: Option[]; label: string; onOpen?: () => void }) {
  const menu = useMenu({ onLeave, onClosed, dropped: opened.dropped });
  return <HoldMenu {...opened} menu={menu} options={options.map((o) => ({ ...o, onPress: () => menu.close(o.onPress) }))} open={{ label, onPress: onOpen }} />;
}

type RowProps = { modality: WorkoutModality; exercise: PlanExercise; letter: string | null; color: string; clock: SharedValue<number>; /** Deixa o lugar do risco de arrastar, que fica por cima. */ grip?: boolean };

/** Um exercício da ficha: o desenho, o nome, o equipamento e quanto fazer. */
function Row({ modality, exercise: e, letter, color, clock, grip = false }: RowProps) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const known = modality === 'run' ? undefined : findExercise(e.name);
  const drop = modality === 'gym' ? dropText(e) : null;
  return (
    <View style={styles.row}>
      <View>
        <Thumb name={modality === 'run' ? 'Corrida' : e.name} color={color} clock={clock} />
        {letter && (
          <View style={[styles.letter, { backgroundColor: color }]}>
            <Text style={styles.letterText} maxFontSizeMultiplier={1}>
              {letter}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.flex}>
        <Text style={styles.name} numberOfLines={2}>
          {e.name}
        </Text>
        <Text style={styles.text}>
          <Text style={styles.amount}>{amount(modality, e)}</Text>
          {known && ` · ${known.equipment}`}
        </Text>
        {drop && (
          <View style={styles.note}>
            <MaterialCommunityIcons name="arrow-down-bold" size={14} color={lift(color, 0.45)} />
            <Text style={[styles.text, { color: lift(color, 0.45) }]}>{drop}</Text>
          </View>
        )}
      </View>
      {grip ? <View style={styles.room} /> : <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />}
    </View>
  );
}

/** O risco de arrastar: pega na hora, sem precisar segurar. */
function Grip({ carry, label }: { carry: Carry; label: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { drag, onGrab, onRelease } = carry;
  const on = useSharedValue(false);
  const pan = Gesture.Pan()
    .minDistance(2)
    .onStart((e) => {
      on.set(true);
      drag.set(0);
      scheduleOnRN(onGrab, e.absoluteY);
    })
    .onUpdate((e) => drag.set(e.translationY))
    .onFinalize((_, done) => {
      if (on.get()) scheduleOnRN(onRelease, done);
      on.set(false);
    });
  return (
    <GestureDetector gesture={pan} touchAction="none">
      <View style={styles.grip} accessible accessibilityLabel={`Arrastar ${label}`} accessibilityHint="Segure o exercício para ver outras formas de mudar o lugar" collapsable={false}>
        <MaterialCommunityIcons name="drag-horizontal-variant" size={24} color={colors.textSecondary} />
      </View>
    </GestureDetector>
  );
}

type Props = {
  modality: WorkoutModality;
  exercises: PlanExercise[];
  color: string;
  clock: SharedValue<number>;
  drag: SharedValue<number>;
  /** Toque: abre a folha do exercício. */
  onOpen: (index: number) => void;
  options: (index: number) => Option[];
  onGrab: (block: number, y: number) => void;
  onRelease: (done: boolean) => void;
};

/** Os exercícios da ficha. O que se faz junto fica em um cartão só, com o que acontece entre um e outro escrito no meio. */
export function ExerciseRows({ modality, exercises, color, clock, drag, onOpen, options, onGrab, onRelease }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [first] = useState(exercises.length);
  const light = lift(color, 0.45);
  const blocks = blocksOf(exercises);
  return blocks.map((block, b) => {
    const combo = block.length > 1;
    const carry: Carry | undefined = blocks.length > 1 ? { drag, onGrab: (y) => onGrab(b, y), onRelease } : undefined;
    return (
      <Animated.View
        key={modality === 'run' ? `${b}` : exercises[block[0]].name}
        // Só os que entram depois surgem: a lista que já estava lá não pisca.
        entering={reduce || block[0] < first ? undefined : FadeInDown.duration(240)}
        exiting={reduce ? undefined : FadeOut.duration(TIME.touch)}
        layout={reduce ? undefined : LinearTransition.duration(200)}
        style={[styles.card, combo && { borderColor: mix(color, colors.background, 0.4) }]}>
        {combo && (
          <View style={styles.head}>
            <MaterialCommunityIcons name="link-variant" size={17} color={light} />
            <Text style={[styles.combo, { color: light }]}>{comboName(block.length)}</Text>
            <Text style={styles.text}>um atrás do outro</Text>
          </View>
        )}
        {block.map((i, k) => {
          const e = exercises[i];
          const row = (grip: boolean) => <Row modality={modality} exercise={e} letter={combo ? 'ABC'[k] : null} color={color} clock={clock} grip={grip} />;
          const grips = carry !== undefined && k === 0;
          return (
            <Fragment key={i}>
              {k > 0 && (
                <View style={styles.between}>
                  <View style={[styles.wire, { backgroundColor: color }]} />
                  <Text style={styles.small}>sem descanso</Text>
                </View>
              )}
              <View>
                <Holdable
                  radius={20} preview={() => <View style={styles.preview}>{row(false)}</View>} carry={carry}
                  menu={(opened, done) => <RowMenu {...opened} {...done} options={options(i)} label={`Editar ${e.name}`} onOpen={() => onOpen(i)} />}>
                  {(held) => (
                    <Tap onPress={held.tapped(() => onOpen(i))} accessibilityLabel={`${e.name}. ${amount(modality, e)}`} accessibilityHint="Toque para editar, segure para ver as opções">
                      {row(grips)}
                    </Tap>
                  )}
                </Holdable>
                {/* Ao lado do cartão, e não dentro: soltar o risco não pode contar como toque. */}
                {grips && <Grip carry={carry} label={e.name} />}
              </View>
            </Fragment>
          );
        })}
        {combo && (
          <View style={[styles.between, styles.last]}>
            <MaterialCommunityIcons name="timer-sand" size={14} color={colors.textSecondary} />
            <Text style={styles.small}>descansa aqui e repete</Text>
          </View>
        )}
      </Animated.View>
    );
  });
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, minWidth: 0, gap: 1 },
  card: { borderRadius: 22, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  preview: { minHeight: 80, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 10 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 21, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  amount: { fontFamily: fonts.bodySemiBold, color: colors.soft },
  note: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  letter: { position: 'absolute', left: -3, top: -3, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontFamily: fonts.title, fontSize: 12.5, lineHeight: 16, color: colors.onColor },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 2 },
  combo: { fontFamily: fonts.title, fontSize: 15, lineHeight: 20 },
  between: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 38, minHeight: 20, marginVertical: -1 },
  last: { paddingBottom: 8 },
  wire: { width: 3, height: 18, borderRadius: 2 },
  small: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  room: { width: 34 },
  grip: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 52, alignItems: 'center', justifyContent: 'center' },
}));
