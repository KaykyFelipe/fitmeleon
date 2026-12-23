import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn, type SharedValue } from 'react-native-reanimated';

import type { IconName } from '@/components/onboarding/controls';
import { TailUnderline } from '@/components/onboarding/handwriting';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts, mix, MIN_TOUCH } from '@/theme';
import { count, relativeDay } from '@/workouts/describe';
import { MAX_SETS, type DoneSet, type LiveItem } from '@/workouts/live';
import { Thumb } from '../exercise-picker';
import { HOLD_MS, HoldToMove } from './reorder';

export type Field = 'kg' | 'reps';
/** A linha aberta no teclado. `typed` é o que está sendo digitado; `null` enquanto vale o número guardado. */
export type Editing = { item: number; row: number; field: Field; typed: string | null };

export const ROW = 48;
const ROW_GAP = 4;
/** Do alto do cartão até a primeira linha: serve para rolar a tela até a linha que está no teclado. */
const PAD = 12;
const ABOVE_ROWS = PAD + 54 + 8 + MIN_TOUCH + 4 + 22;
export const rowTop = (row: number) => ABOVE_ROWS + row * (ROW + ROW_GAP);

export const number = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
/** "2 min", "1 min 30 s", "45 s" */
export const restText = (s: number) => [s >= 60 && `${Math.floor(s / 60)} min`, s % 60 > 0 && `${s % 60} s`].filter(Boolean).join(' ');
/** Os espaços fixos deixam a quebra só antes do ×, quando não cabe em uma linha. */
const setText = ({ kg, reps }: DoneSet) => (kg > 0 ? `${number(kg)}\u00a0kg ×\u00a0${reps}` : `${reps}\u00a0reps`);

type Props = {
  item: LiveItem;
  /** O que a pessoa fez da última vez, e quando. */
  last: { at: Date; sets: DoneSet[] } | null;
  now: Date;
  restS: number;
  /** É o exercício da vez. */
  current: boolean;
  /** Alguma série de hoje passou de tudo o que já foi feito. */
  record: boolean;
  editing: Editing | null;
  color: string;
  clock: SharedValue<number>;
  /** Quanto o dedo andou com o exercício na mão. */
  drag: SharedValue<number>;
  /** Segurou o nome: `y` é onde está o dedo, a partir do alto do cartão. */
  onGrab: (y: number) => void;
  onRelease: (done: boolean) => void;
  onField: (row: number, field: Field) => void;
  onCheck: (row: number) => void;
  onAdd: () => void;
  onRest: () => void;
  onMenu: () => void;
  onOpen: () => void;
  onReturn: () => void;
};

/** Um exercício do treino: uma linha por série, com a última vez ao lado do que será feito hoje. */
export function ExerciseCard({
  item, last, now, restS, current, record, editing, color, clock, drag, onGrab, onRelease, onField, onCheck, onAdd, onRest, onMenu, onOpen, onReturn,
}: Props) {
  const reduce = useReduceMotion();
  const light = mix(color, '#ffffff', 0.45);
  const soft = mix(color, colors.background, 0.82);
  const next = item.sets.findIndex((r) => !r.done);

  return (
    <View style={[styles.card, { borderColor: current ? color : mix(color, colors.background, 0.72) }]}>
      <View style={styles.top}>
        <HoldToMove drag={drag} onGrab={(y) => onGrab(PAD + y)} onRelease={onRelease}>
          {/* Segurar já é outra coisa: soltar depois não pode contar como toque e abrir a evolução. */}
          <Pressable
            style={styles.who} onPress={onOpen} onLongPress={() => {}} delayLongPress={HOLD_MS} accessibilityRole="button" accessibilityLabel={`Evolução e como se faz: ${item.name}`}
            accessibilityHint="Para mudar a ordem, use as opções do exercício">
            <Thumb name={item.name} color={color} clock={clock} />
            <View style={styles.flex}>
              <Text style={styles.name} numberOfLines={2} maxFontSizeMultiplier={1.2}>
                {item.name}
              </Text>
              <Text style={styles.last} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {last ? `Última vez: ${relativeDay(last.at, now).toLowerCase()}` : 'Primeira vez neste exercício'}
              </Text>
            </View>
          </Pressable>
        </HoldToMove>
        <Pressable style={styles.menu} onPress={onMenu} accessibilityRole="button" accessibilityLabel={`Opções de ${item.name}`}>
          <MaterialCommunityIcons name="dots-vertical" size={24} color={colors.textSecondary} />
        </Pressable>
      </View>

      {item.skipped ? (
        <Tap style={[styles.add, { backgroundColor: soft }]} onPress={onReturn}>
          <MaterialCommunityIcons name="undo" size={18} color={colors.text} />
          <Text style={styles.addText}>Pulado hoje. Voltar a fazer</Text>
        </Tap>
      ) : (
        <>
          <View style={styles.chips}>
            <Pressable style={styles.chipTouch} onPress={onRest} accessibilityRole="button" accessibilityLabel={`Descanso de ${restText(restS)}. Mudar`}>
              <View style={[styles.chip, { backgroundColor: soft }]}>
                <MaterialCommunityIcons name="timer-outline" size={17} color={light} />
                <Text style={styles.chipText} maxFontSizeMultiplier={1.2}>
                  Descanso {restText(restS)}
                </Text>
              </View>
            </Pressable>
            {record && (
              <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(11)} style={styles.record} accessible accessibilityRole="alert" accessibilityLabel="Recorde!">
                <Text style={styles.recordText} maxFontSizeMultiplier={1}>
                  recorde!
                </Text>
                <TailUnderline width={84} color={color} />
              </Animated.View>
            )}
          </View>

          <View style={styles.head} aria-hidden>
            <Text style={[styles.headText, styles.index]}>Série</Text>
            <Text style={[styles.headText, styles.before]}>Última vez</Text>
            <Text style={[styles.headText, styles.kg]}>kg</Text>
            <Text style={[styles.headText, styles.reps]}>Reps</Text>
            <View style={styles.check} />
          </View>

          {item.sets.map((row, i) => {
            const old = last?.sets[i];
            const open = editing?.row === i ? editing : null;
            const more = old !== undefined && row.kg > old.kg;
            const cell = (field: Field) => {
              const active = open?.field === field;
              const value = field === 'kg' ? number(row.kg) : String(row.reps);
              const spoken = field === 'kg' ? `carga ${value} quilos` : count(row.reps, 'repetição', 'repetições');
              return (
                <Pressable
                  style={[
                    styles.cell, styles[field], !row.done && { borderColor: mix(color, colors.background, 0.6) }, active && { borderColor: color, borderWidth: 2.5, backgroundColor: soft },
                  ]}
                  onPress={() => onField(i, field)}
                  accessibilityRole="button"
                  accessibilityLabel={`Série ${i + 1}, ${spoken}. Mudar`}>
                  <Text
                    style={[styles.value, (row.done || row.own || active) && styles.lit, field === 'kg' && more && { color: light }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    maxFontSizeMultiplier={1.1}>
                    {active && open.typed !== null ? open.typed || ' ' : value}
                  </Text>
                </Pressable>
              );
            };
            return (
              <Animated.View
                key={i}
                style={[
                  styles.row,
                  { backgroundColor: row.done ? mix(color, colors.background, 0.72) : current && i === next ? '#ffffff0d' : 'transparent' },
                  !reduce && { transitionProperty: 'backgroundColor', transitionDuration: 220 },
                ]}>
                <Text style={[styles.index, styles.order, row.done && { color: light }]} maxFontSizeMultiplier={1.1}>
                  {i + 1}
                </Text>
                <Text
                  style={[styles.before, styles.old]} numberOfLines={2} maxFontSizeMultiplier={1.1}
                  accessibilityLabel={old ? `Última vez: ${setText(old)}` : 'Sem última vez'}>
                  {old ? setText(old) : '–'}
                </Text>
                {cell('kg')}
                {cell('reps')}
                <Pressable
                  style={styles.check}
                  onPress={() => onCheck(i)}
                  accessibilityRole="checkbox"
                  aria-checked={row.done}
                  accessibilityLabel={`Série ${i + 1} de ${item.name} feita`}>
                  <View style={[styles.box, { backgroundColor: row.done ? color : soft }]}>
                    <Tick key={String(row.done)} done={row.done} />
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}

          {item.sets.length < MAX_SETS && (
            <Tap style={[styles.add, { backgroundColor: soft }]} onPress={onAdd} accessibilityLabel={`Adicionar série em ${item.name}`}>
              <MaterialCommunityIcons name="plus" size={19} color={colors.text} />
              <Text style={styles.addText}>Adicionar série</Text>
            </Tap>
          )}
        </>
      )}
    </View>
  );
}

/** Feita a série, o visto entra com um pulo. */
function Tick({ done }: { done: boolean }) {
  const reduce = useReduceMotion();
  const icon: IconName = 'check-bold';
  return (
    <Animated.View entering={done && !reduce ? ZoomIn.springify().damping(10) : undefined}>
      <MaterialCommunityIcons name={icon} size={20} color={done ? colors.onColor : colors.glassStrong} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, borderWidth: 1.5, backgroundColor: '#131218', paddingHorizontal: 10, paddingVertical: PAD },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 54 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  name: { fontFamily: fonts.title, fontSize: 19, lineHeight: 23, letterSpacing: -0.3, color: colors.text },
  last: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  menu: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', marginRight: -6 },
  chips: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: MIN_TOUCH, marginTop: 8, marginBottom: 4 },
  chipTouch: { height: MIN_TOUCH, justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, borderRadius: 17, paddingHorizontal: 12 },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  record: { marginRight: 6, transform: [{ rotate: '-5deg' }] },
  recordText: { fontFamily: fonts.handwriting, fontSize: 25, lineHeight: 27, color: colors.text, textAlign: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 22, paddingHorizontal: 4 },
  headText: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: colors.textSecondary, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, height: ROW, marginBottom: ROW_GAP, paddingHorizontal: 4, borderRadius: 16 },
  index: { width: 32, textAlign: 'center' },
  order: { fontFamily: fonts.title, fontSize: 16, color: colors.text },
  before: { flex: 1.25, minWidth: 0, textAlign: 'center' },
  old: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.textSecondary },
  kg: { flex: 1.05, minWidth: 0 },
  reps: { flex: 0.8, minWidth: 0 },
  /** 44 de altura: a borda clara é o campo, e a linha inteira ajuda no toque. */
  cell: { height: MIN_TOUCH, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  value: { fontFamily: fonts.title, fontSize: 19, color: '#a59ebc' },
  lit: { color: colors.text },
  check: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  box: { width: MIN_TOUCH, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: MIN_TOUCH, borderRadius: 22, marginTop: 6 },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
});
