import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef } from 'react';
import { Text, View } from 'react-native';
import Animated, { ZoomIn, type SharedValue } from 'react-native-reanimated';

import type { Spot } from '@/components/hold/drop';
import type { IconName } from '@/components/onboarding/controls';
import { TailUnderline } from '@/components/onboarding/handwriting';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { formatNumber } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, mix, themed, useTheme } from '@/theme';
import { comboName, countSeries, seriesAt } from '@/workouts/combos';
import { count, joinNames, relativeDay } from '@/workouts/describe';
import { MAX_SETS, rowName, sameRow, type DoneSet, type LiveItem, type Place } from '@/workouts/live';
import { Thumb } from '../thumb';
import { HOLD_MS, HoldToMove } from './reorder';
import { SwipeRow } from '../swipe-row';

/** `km` é a distância de um cardio. */
export type Field = 'kg' | 'reps' | 'km';
/** A linha aberta no teclado. `typed` é o que está sendo digitado; `null` enquanto vale o número guardado. */
export type Editing = { item: number; row: number; field: Field; typed: string | null };

export const ROW = 48;
const ROW_GAP = 4;
/** No bi-set, um respiro entre uma volta e a outra. */
const ROUND_GAP = 10;
const PAD = 12;
/** A linha que liga os exercícios do bi-set. */
const LINK = 26;
/** Uma linha da tabela, com a volta em que ela é feita. */
export type Line = Place & { round: number };
/** Do alto da tabela até a linha `k`: serve para rolar a tela até ela. */
export const lineTop = (lines: Line[], k: number, together: boolean) => k * (ROW + ROW_GAP) + (together ? lines[k].round * ROUND_GAP : 0);

export const number = (n: number) => formatNumber(n, 2);
/** "2 min", "1 min 30 s", "45 s" */
export const restText = (s: number) => [s >= 60 && `${Math.floor(s / 60)} min`, s % 60 > 0 && `${s % 60} s`].filter(Boolean).join(' ');
/** Os espaços fixos deixam a quebra só antes do ×, quando não cabe em uma linha. */
const setText = ({ kg, reps }: DoneSet) => (kg > 0 ? `${number(kg)}\u00a0kg ×\u00a0${reps}` : `${reps}\u00a0reps`);

/** Quanto a carga baixou, em porcentagem, de 5 em 5: 48 para 38 kg são "20%", que é a conta que a pessoa faz. */
function lessLoad(above: number, kg: number): number {
  const less = above > 0 ? Math.round((1 - kg / above) * 100) : 0;
  return less < 3 ? less : Math.round(less / 5) * 5;
}

export type Member = {
  item: LiveItem;
  /** O lugar dele no treino. */
  at: number;
  /** O que a pessoa fez da última vez, e quando. */
  last: { at: Date; sets: DoneSet[] } | null;
  /** Alguma série de hoje passou de tudo o que já foi feito. */
  record: boolean;
};

type Props = {
  /** Um exercício ou, no bi-set e no tri-set, os que se fazem juntos. */
  members: Member[];
  /** As linhas na ordem em que se fazem. */
  lines: Line[];
  now: Date;
  restS: number;
  /** A linha da vez, se ela é deste cartão. */
  turn: Place | null;
  editing: Editing | null;
  color: string;
  /** Quanto o dedo andou com o exercício na mão. */
  drag: SharedValue<number>;
  /** Segurou o nome: `y` é onde está o dedo, a partir do alto do cartão. */
  onGrab: (y: number) => void;
  onRelease: (done: boolean) => void;
  /** Onde a tabela começa, a partir do alto do cartão. */
  onTable: (y: number) => void;
  onField: (place: Place, field: Field) => void;
  onCheck: (place: Place) => void;
  onAdd: () => void;
  /** `null`: não há carga para baixar. */
  onDrop: (() => void) | null;
  onRest: () => void;
  /** `spot` é onde a pessoa tocou: o menu cresce dali. */
  onMenu: (item: number, spot: Spot) => void;
  onOpen: (name: string) => void;
  onReturn: (item: number) => void;
  /** A linha afastada, com o botão de excluir à mostra. */
  swiped: Place | null;
  onSwiped: (place: Place | null) => void;
  /** Uma linha começou a sair. */
  onLeaving: () => void;
  onErase: (place: Place) => void;
};

/** Um exercício do treino, com uma linha por série e a última vez ao lado do que será feito hoje. No bi-set, os dois dividem o cartão e as voltas. */
export function ExerciseCard({
  members, lines, now, restS, turn, editing, color, drag, onGrab, onRelease, onTable, onField, onCheck, onAdd, onDrop, onRest, onMenu, onOpen, onReturn, swiped, onSwiped, onLeaving, onErase,
}: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const light = lift(color, 0.45);
  const soft = mix(color, colors.background, 0.82);
  const together = members.length > 1;
  const active = members.filter((m) => !m.item.skipped);
  const names = joinNames(active.map((m) => m.item.name));
  /** Onde começa cada exercício no cartão: segurar o segundo nome também tem que deixar a lista debaixo do dedo. */
  const tops = useRef<number[]>([]);

  return (
    <View style={[styles.card, { borderColor: turn ? color : mix(color, colors.background, 0.72) }]}>
      {members.map(({ item, at, last, record }, m) => (
        <View
          key={at}
          onLayout={(e) => {
            tops.current[m] = e.nativeEvent.layout.y + (m > 0 ? LINK : 0);
          }}>
          {m > 0 && (
            <View style={styles.link}>
              <View style={[styles.linkIcon, { backgroundColor: color }]}>
                <MaterialCommunityIcons name="link-variant" size={15} color={colors.onColor} />
              </View>
              {m === 1 && (
                <Text style={[styles.linkText, { color: light }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {comboName(members.length)}: um logo depois do outro
                </Text>
              )}
            </View>
          )}
          <View style={styles.top}>
            <HoldToMove drag={drag} onGrab={(y) => onGrab((tops.current[m] ?? PAD) + y)} onRelease={onRelease}>
              {/* Segurar já é outra coisa: soltar depois não pode contar como toque e abrir a evolução. */}
              <Pressable
                style={styles.who} onPress={() => onOpen(item.name)} onLongPress={() => {}} delayLongPress={HOLD_MS} accessibilityRole="button"
                accessibilityLabel={`Evolução e como se faz: ${item.name}`} accessibilityHint="Para mudar a ordem ou fazer bi-set, use as opções do exercício">
                <Thumb name={item.name} color={color} />
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={2} maxFontSizeMultiplier={1.2}>
                    {item.name}
                  </Text>
                  {together && record ? (
                    <Text style={[styles.last, styles.best, { color: light }]} numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityRole="alert">
                      Recorde hoje!
                    </Text>
                  ) : (
                    <Text style={styles.last} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                      {last ? `Última vez: ${relativeDay(last.at, now).toLowerCase()}` : 'Primeira vez neste exercício'}
                    </Text>
                  )}
                </View>
              </Pressable>
            </HoldToMove>
            <Pressable style={styles.menu} onPress={(e) => onMenu(at, { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })} accessibilityRole="button" accessibilityLabel={`Opções de ${item.name}`}>
              <MaterialCommunityIcons name="dots-vertical" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>
          {item.skipped && (
            <Tap style={[styles.add, { backgroundColor: soft }]} onPress={() => onReturn(at)} accessibilityLabel={`${item.name}: pulado hoje. Voltar a fazer`}>
              <MaterialCommunityIcons name="undo" size={18} color={colors.text} />
              <Text style={styles.addText}>Pulado hoje. Voltar a fazer</Text>
            </Tap>
          )}
        </View>
      ))}

      {active.length > 0 && (
        <>
          <View style={styles.chips}>
            <Pressable
              style={styles.chipTouch} onPress={onRest} accessibilityRole="button"
              accessibilityLabel={`Descanso de ${restText(restS)}${active.length > 1 ? ', só no fim da volta' : ''}. Mudar`}>
              <View style={[styles.chip, { backgroundColor: soft }]}>
                <MaterialCommunityIcons name="timer-outline" size={17} color={light} />
                <Text style={styles.chipText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  Descanso {restText(restS)}
                  {active.length > 1 && ', só no fim da volta'}
                </Text>
              </View>
            </Pressable>
            {!together && members[0].record && (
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

          <View onLayout={(e) => onTable(e.nativeEvent.layout.y)}>
            {lines.map((line, k) => {
              const m = members.findIndex((x) => x.at === line.item);
              const { item, last } = members[m];
              const row = item.sets[line.row];
              const { series, drop } = seriesAt(item.sets, line.row);
              const old = last ? sameRow(last.sets, item, line.row) : undefined;
              const open = editing?.item === line.item && editing.row === line.row ? editing : null;
              const mine = turn?.item === line.item && turn.row === line.row;
              const more = old !== undefined && row.kg > old.kg;
              const less = drop > 0 ? lessLoad(item.sets[line.row - 1].kg, row.kg) : 0;
              const name = rowName(item, line.row);
              const spokenName = together ? `${name} de ${item.name}` : name;
              const cell = (field: Field, calm: (run: () => void) => () => void) => {
                const active = open?.field === field;
                const value = field === 'kg' ? number(row.kg) : String(row.reps);
                const spoken = field === 'kg' ? `carga ${value} quilos` : count(row.reps, 'repetição', 'repetições');
                return (
                  <Pressable
                    style={[
                      styles.cell, field === 'kg' ? styles.kg : styles.reps, !row.done && { borderColor: mix(color, colors.background, 0.6) },
                      active && { borderColor: color, borderWidth: 2.5, backgroundColor: soft },
                    ]}
                    onPress={calm(() => onField(line, field))}
                    accessibilityRole="button"
                    accessibilityLabel={`${spokenName}, ${spoken}. Mudar`}>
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
                <SwipeRow
                  // Depois de excluir, as linhas de baixo mudam de número: elas são outras, e não a que acabou de sair.
                  key={`${line.item}-${line.row}-${item.cuts ?? 0}`}
                  label="Excluir a série"
                  height={ROW}
                  below={ROW_GAP}
                  above={together && k > 0 && lines[k - 1].round !== line.round ? ROUND_GAP : 0}
                  enters={drop > 0 && !item.cuts}
                  on={swiped?.item === line.item && swiped.row === line.row}
                  onSwiped={(on) => onSwiped(on ? line : null)}
                  onLeaving={onLeaving}
                  onErase={() => onErase(line)}>
                    {(calm) => (
                  <Animated.View
                      style={[
                        styles.row,
                        drop > 0 && styles.dropped,
                        { backgroundColor: row.done ? mix(color, colors.background, 0.72) : mine ? colors.veil : 'transparent' },
                        !reduce && { transitionProperty: 'backgroundColor', transitionDuration: 220 },
                      ]}>
                      {drop > 0 ? (
                        <View style={[styles.index, styles.arrow]} aria-hidden>
                          <MaterialCommunityIcons name="arrow-down-bold" size={19} color={light} />
                        </View>
                      ) : (
                        <Text style={[styles.index, styles.order, (row.done || m % 2 === 1) && { color: light }]} maxFontSizeMultiplier={1.1}>
                          {series + 1}
                          {together && 'ABC'[m]}
                        </Text>
                      )}
                      <Text
                        style={[styles.before, styles.old]} numberOfLines={2} maxFontSizeMultiplier={1.1}
                        accessibilityLabel={old ? `Última vez: ${setText(old)}` : less > 0 ? `${less}% a menos de carga` : 'Sem última vez'}>
                        {old ? setText(old) : less > 0 ? `−${less}%` : '–'}
                      </Text>
                      {cell('kg', calm)}
                      {cell('reps', calm)}
                      <Pressable
                        style={styles.check}
                        onPress={calm(() => onCheck(line))}
                        accessibilityRole="checkbox"
                        aria-checked={row.done}
                        accessibilityLabel={`${name} de ${item.name} feita`}
                        accessibilityActions={[{ name: 'delete', label: `Excluir ${name.toLowerCase()}` }]}
                        onAccessibilityAction={() => onErase(line)}>
                        <View style={[styles.box, { backgroundColor: row.done ? color : soft }]}>
                          <Tick key={String(row.done)} done={row.done} />
                        </View>
                      </Pressable>
                    </Animated.View>
                  )}
                </SwipeRow>
              );
            })}
          </View>

          <View style={styles.more}>
            {active.every((x) => countSeries(x.item.sets) < MAX_SETS) && (
              <View style={styles.flex}>
                <Tap style={[styles.add, { backgroundColor: soft }]} onPress={onAdd} accessibilityLabel={`Adicionar série em ${names}`}>
                  <MaterialCommunityIcons name="plus" size={19} color={colors.text} />
                  <Text style={styles.addText}>Série</Text>
                </Tap>
              </View>
            )}
            {onDrop && (
              <View style={styles.flex}>
                <Tap style={[styles.add, { backgroundColor: soft }]} onPress={onDrop} accessibilityLabel={`Drop-set em ${names}`} accessibilityHint="Baixa a carga e segue sem descansar">
                  <MaterialCommunityIcons name="arrow-down-bold" size={19} color={light} />
                  <Text style={styles.addText}>Drop-set</Text>
                </Tap>
              </View>
            )}
          </View>
        </>
      )}
    </View>
  );
}

/** Feita a série, o visto entra com um pulo. */
function Tick({ done }: { done: boolean }) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const icon: IconName = 'check-bold';
  return (
    <Animated.View entering={done && !reduce ? ZoomIn.springify().damping(10) : undefined}>
      <MaterialCommunityIcons name={icon} size={20} color={done ? colors.onColor : colors.glassStrong} />
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: { borderRadius: 26, borderWidth: 1.5, backgroundColor: colors.panel, paddingHorizontal: 10, paddingVertical: PAD },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 54 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  name: { fontFamily: fonts.title, fontSize: 19, lineHeight: 23, letterSpacing: -0.3, color: colors.text },
  last: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  best: { fontFamily: fonts.bodySemiBold },
  link: { flexDirection: 'row', alignItems: 'center', gap: 9, height: LINK, paddingLeft: 21 },
  linkIcon: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  linkText: { flex: 1, fontFamily: fonts.bodySemiBold, fontSize: 13.5 },
  menu: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', marginRight: -6 },
  chips: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: MIN_TOUCH, marginTop: 8, marginBottom: 4 },
  chipTouch: { height: MIN_TOUCH, justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, borderRadius: 17, paddingHorizontal: 12 },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  record: { marginRight: 6, transform: [{ rotate: '-5deg' }] },
  recordText: { fontFamily: fonts.handwriting, fontSize: 25, lineHeight: 27, color: colors.text, textAlign: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 22, paddingHorizontal: 4 },
  headText: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: colors.textSecondary, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, height: ROW, paddingHorizontal: 4, borderRadius: 16 },
  dropped: { marginLeft: 24 },
  index: { width: 32, textAlign: 'center' },
  arrow: { width: 24, alignItems: 'center' },
  order: { fontFamily: fonts.title, fontSize: 16, color: colors.text },
  before: { flex: 1.25, minWidth: 0, textAlign: 'center' },
  old: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.textSecondary },
  kg: { flex: 1.05, minWidth: 0 },
  reps: { flex: 0.8, minWidth: 0 },
  /** 44 de altura: a borda clara é o campo, e a linha inteira ajuda no toque. */
  cell: { height: MIN_TOUCH, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  value: { fontFamily: fonts.title, fontSize: 19, color: colors.lilac },
  lit: { color: colors.text },
  check: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  box: { width: MIN_TOUCH, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: MIN_TOUCH, borderRadius: 22, marginTop: 6 },
  more: { flexDirection: 'row', gap: 8 },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
}));
