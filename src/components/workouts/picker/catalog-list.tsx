import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { FlatList, Text, useWindowDimensions, View } from 'react-native';
import Animated, { LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BehindGlass, Glass, newTarget } from '@/components/glass';
import type { Rect } from '@/components/glass-panel';
import { TextButton, type IconName } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, mix, themed, TIME, useTheme } from '@/theme';
import { lastCardio, minutesText } from '@/workouts/cardio';
import { findExercise, isCardio, sameName, type Equipment } from '@/workouts/catalog';
import { cardioFor, equipmentFor, musclesFor, NO_FILTER, sectionsFor, type Filter, type Kind, type Shelf } from '@/workouts/choose';
import { joinNames, kg } from '@/workouts/describe';
import { heaviest, lastSets } from '@/workouts/live';
import { MUSCLES, sideOf, type Muscle } from '@/workouts/muscles';
import { BodyMap, type BodyColors } from '../body-map';
import { Input } from '../fields';
import { MoveFigure } from '../move-figure';
import { Segments } from '../plan/segments';
import { EquipmentPanel } from './equipment-panel';
import { Gear } from './gear';
import { MusclePanel } from './muscle-panel';

/** Canto da doca. */
const DOCK = 30;

const toggled = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);

/** O que cabe no botão: "Peito e tríceps" ou, comprido, "Panturrilhas +2". */
const brief = (names: string[], room: number) => (joinNames(names).length <= room ? joinNames(names) : names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0]);

/** Um filtro na doca. Ligado, ele diz o que escolheu, e o X tira. */
function FilterButton({ label, value, color, art, onPress, onClear }: { label: string; value: string; color: string; art: ReactNode; onPress: (from: Rect) => void; onClear: () => void }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const place = useRef<ComponentRef<typeof View>>(null);
  const small = useWindowDimensions().width < 350;
  const on = value !== '';
  return (
    <View ref={place} style={styles.filter} collapsable={false}>
      <View style={styles.flex}>
        <Tap onPress={() => place.current?.measureInWindow((x, y, width, height) => onPress({ x, y, width, height }))} accessibilityLabel={on ? `${label}: ${value}` : `Filtrar por ${label.toLowerCase()}`}>
          <View style={styles.filterMain}>
            <View style={styles.art}>{art}</View>
            <Text style={[styles.filterText, small && styles.small, on && { fontFamily: fonts.title, color: lift(color, 0.45) }]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
              {on ? value : label}
            </Text>
          </View>
        </Tap>
      </View>
      {on && (
        <Pressable style={styles.x} onPress={onClear} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Limpar ${label.toLowerCase()}`}>
          <MaterialCommunityIcons name="close" size={18} color={colors.soft} />
        </Pressable>
      )}
    </View>
  );
}

type RowProps = {
  name: string;
  /** Lugar entre os escolhidos, a partir de 1. */
  order: number;
  taken?: string;
  last: string;
  color: string;
  onPress: () => void;
  onInfo?: () => void;
};

/** Um exercício por linha. Escolhido, ele acende, ganha o número da ordem. */
function Row({ name, order, taken, last, color, onPress, onInfo }: RowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const exercise = findExercise(name);
  const on = order > 0;
  return (
    <View style={[styles.row, on && { backgroundColor: mix(color, colors.background, 0.84) }]}>
      {on && <View style={[styles.tube, { backgroundColor: color, boxShadow: `0 0 10px ${color}` }]} />}
      <View style={styles.flex}>
        <Tap
          onPress={onPress} disabled={taken !== undefined} accessibilityRole={onInfo ? 'checkbox' : 'button'} aria-checked={onInfo && (on || taken !== undefined)}
          accessibilityLabel={`${name}${exercise ? `. ${exercise.equipment}, ${MUSCLES[exercise.primary]}` : ''}${taken ? `. ${taken}` : ''}`}>
          <View style={[styles.main, taken !== undefined && styles.taken]}>
            <View style={styles.figure}>
              {exercise ? (
                <MoveFigure id={exercise.id} color={color} size={76} />
              ) : (
                <MaterialCommunityIcons name="dumbbell" size={26} color={colors.textSecondary} />
              )}
              {on && (
                <Animated.View entering={reduce ? undefined : ZoomIn.duration(TIME.fade)} style={[styles.order, { backgroundColor: color }]}>
                  <Text style={styles.orderText} maxFontSizeMultiplier={1}>
                    {order}
                  </Text>
                </Animated.View>
              )}
            </View>
            <View style={styles.words}>
              <Text style={styles.name} numberOfLines={2}>
                {name}
              </Text>
              {exercise && (
                <Text style={styles.sub} numberOfLines={1}>
                  {MUSCLES[exercise.primary]} · {exercise.equipment}
                </Text>
              )}
            </View>
            {(taken ?? last) !== '' && <Text style={styles.last}>{taken ?? last}</Text>}
          </View>
        </Tap>
      </View>
      {onInfo && exercise ? (
        <Pressable style={styles.info} onPress={onInfo} accessibilityRole="button" accessibilityLabel={`Ver ${name}`}>
          <MaterialCommunityIcons name="information-outline" size={22} color={colors.textSecondary} />
        </Pressable>
      ) : (
        <View style={styles.edge} />
      )}
    </View>
  );
}

type Item = { key: string; title: string } | { key: string; name: string };

type Props = {
  kind: Kind;
  history: Activity[];
  color: string;
  /** Escolhidos, na ordem. */
  chosen?: string[];
  /** Os que já estão na ficha ou no treino, e o que dizer deles. */
  taken?: string[];
  takenLabel?: string;
  /** Filtro com que a lista abre. */
  muscle?: Muscle;
  /** `both`: a pessoa escolhe entre musculação e cardio no alto da lista. */
  shelves?: Shelf | 'both';
  /** O que a doca de vidro mostra em cima dos filtros, como os escolhidos. */
  tray?: ReactNode;
  onPress: (name: string) => void;
  /** Sem isso, tocar na linha já abre o exercício. */
  onInfo?: (name: string) => void;
  onCreate?: (name: string) => void;
};

/** O catálogo inteiro em uma lista corrida. A busca fica no alto; os filtros, em uma doca de vidro embaixo, perto do dedo. */
export function CatalogList({ kind, history, color, chosen = [], taken = [], takenLabel = '', muscle, shelves = 'lifts', tray, onPress, onInfo, onCreate }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [behind] = useState(newTarget);
  const [dock, setDock] = useState(80);
  const room = useWindowDimensions().width < 400 ? 11 : 16;
  const reduce = useReduceMotion();
  const [filter, setFilter] = useState<Filter>(muscle ? { ...NO_FILTER, muscles: [muscle] } : NO_FILTER);
  const [open, setOpen] = useState<{ what: 'equipment' | 'muscles'; from: Rect } | null>(null);
  const [picked, setPicked] = useState<Shelf>('lifts');
  const shelf = shelves === 'both' ? picked : shelves;
  const cardio = shelf === 'cardio';
  const free = filter.muscles.length + filter.equipment.length === 0;
  const sections = cardio
    ? cardioFor(filter.text)
    : [
        ...sectionsFor(kind, filter, history),
        // Quem digita "esteira" na musculação também acha.
        ...(shelves === 'both' && free && filter.text.trim() !== '' ? cardioFor(filter.text).map((s) => ({ ...s, title: 'Cardio' })) : []),
      ];
  const many = sections.reduce((sum, s) => sum + s.names.length, 0);
  const items: Item[] = sections.flatMap((s) => [...(s.title ? [{ key: s.title, title: s.title }] : []), ...s.names.map((name) => ({ key: name, name }))]);
  const typed = filter.text.trim();
  const canCreate = onCreate !== undefined && !cardio && typed.length > 1 && ![...chosen, ...taken, ...sections.flatMap((s) => s.names)].some((n) => sameName(n) === sameName(typed));
  const isTaken = (name: string) => taken.some((t) => sameName(t) === sameName(name));
  const best = (name: string) => {
    const past = isCardio(name) && kind === 'gym' ? lastCardio(history, name) : null;
    if (past) return minutesText(past.cardio.durationS);
    const set = kind === 'gym' ? heaviest(lastSets(history, name)) : undefined;
    return set && set.kg > 0 ? kg(set.kg) : '';
  };
  const toggleEquipment = (equipment: Equipment) => {
    haptic.select();
    setFilter((f) => ({ ...f, equipment: toggled(f.equipment, equipment) }));
  };
  const toggleMuscle = (m: Muscle) => {
    haptic.select();
    setFilter((f) => ({ ...f, muscles: toggled(f.muscles, m) }));
  };
  const painted: BodyColors = {};
  for (const m of filter.muscles) painted[m] = { color, level: 1 };
  return (
    <View style={styles.flex}>
      <BehindGlass target={behind}>
        <View style={styles.top}>
          <Input
            style={styles.search} value={filter.text} maxLength={60} placeholder="Buscar exercício" accessibilityLabel="Buscar exercício" autoCorrect={false} returnKeyType="search"
            onChangeText={(text) => setFilter((f) => ({ ...f, text }))}
          />
          <MaterialCommunityIcons name="magnify" size={21} color={colors.textSecondary} style={styles.lens} />
          {shelves === 'both' && (
            <View style={styles.shelves}>
              <Segments
                label="O que adicionar" value={shelf} color={color} options={SHELVES}
                onChange={(next) => {
                  haptic.select();
                  setPicked(next);
                }}
              />
            </View>
          )}
        </View>
        <FlatList
          data={items}
          extraData={chosen}
          keyExtractor={(i) => i.key}
          style={styles.list}
          contentContainerStyle={{ paddingBottom: insets.bottom + dock + 24 }}
          scrollIndicatorInsets={{ bottom: dock }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={12}
          maxToRenderPerBatch={8}
          windowSize={5}
          renderItem={({ item }) =>
            'title' in item ? (
              <Text style={styles.section} accessibilityRole="header">
                {item.title}
              </Text>
            ) : (
              <Row
                name={item.name} order={chosen.findIndex((c) => sameName(c) === sameName(item.name)) + 1} taken={isTaken(item.name) ? takenLabel : undefined} last={best(item.name)} color={color}
                onPress={() => onPress(item.name)} onInfo={onInfo && (() => onInfo(item.name))}
              />
            )
          }
          ListEmptyComponent={<Text style={styles.empty}>{cardio ? 'Nenhum aparelho assim. ' : 'Nenhum exercício assim. '}
              {cardio ? 'Tente outro nome.' : typed === '' ? 'Tire um dos filtros.' : 'Tente outro nome ou tire os filtros.'}</Text>}
          ListFooterComponent={
            canCreate ? (
              <Tap
                style={styles.create}
                onPress={() => {
                  onCreate(typed);
                  setFilter((f) => ({ ...f, text: '' }));
                }}>
                <MaterialCommunityIcons name="pencil-plus-outline" size={24} color={color} />
                <Text style={styles.createText}>Criar “{typed}”</Text>
              </Tap>
            ) : many > 0 && onCreate && !cardio ? (
              <Text style={styles.empty}>Não achou? Escreva o nome na busca para criar o seu.</Text>
            ) : !free && !cardio ? (
              <TextButton label="Limpar filtros" onPress={() => setFilter({ ...NO_FILTER, text: filter.text })} />
            ) : undefined
          }
        />
      </BehindGlass>
      {(!cardio || tray) && (
        <Animated.View
          layout={reduce ? undefined : LinearTransition.duration(220)} style={[styles.dock, { bottom: Math.max(insets.bottom, 12) }]} onLayout={(e) => setDock(e.nativeEvent.layout.height)}>
          <Glass radius={DOCK} target={behind} />
          {tray}
          {!cardio && (
            <View style={[styles.filters, Boolean(tray) && styles.under]}>
              <FilterButton
                label="Equipamento" value={brief(filter.equipment, room)} color={color} art={<Gear equipment={filter.equipment[0] ?? 'Halteres'} size={36} />}
                onPress={(from) => setOpen({ what: 'equipment', from })} onClear={() => setFilter((f) => ({ ...f, equipment: [] }))}
              />
              <View style={styles.wire} />
              <FilterButton
                label="Músculo" value={brief(filter.muscles.map((m) => MUSCLES[m]), room)} color={color} art={<BodyMap side={filter.muscles.length > 0 ? sideOf(filter.muscles[0]) : 'front'} height={46} colored={painted} />}
                onPress={(from) => setOpen({ what: 'muscles', from })} onClear={() => setFilter((f) => ({ ...f, muscles: [] }))}
              />
            </View>
          )}
        </Animated.View>
      )}
      {open?.what === 'equipment' && (
        <EquipmentPanel
          from={open.from} options={equipmentFor(kind, filter)} value={filter.equipment} many={many} color={color} onToggle={toggleEquipment} onClear={() => setFilter((f) => ({ ...f, equipment: [] }))}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.what === 'muscles' && (
        <MusclePanel
          from={open.from} options={musclesFor(kind, filter)} value={filter.muscles} many={many} color={color} onToggle={toggleMuscle} onClear={() => setFilter((f) => ({ ...f, muscles: [] }))}
          onClose={() => setOpen(null)}
        />
      )}
    </View>
  );
}

const SHELVES: { value: Shelf; text: string; icon: IconName }[] = [
  { value: 'lifts', text: 'Musculação', icon: 'dumbbell' },
  { value: 'cardio', text: 'Cardio', icon: 'heart-pulse' },
];

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors, shadow }) => ({
  flex: { flex: 1, minWidth: 0 },
  top: { ...column, paddingHorizontal: 16, paddingBottom: 8 },
  search: { paddingLeft: 42, borderWidth: 0, borderRadius: 14, backgroundColor: colors.veil },
  lens: { position: 'absolute', left: 29, top: 13, pointerEvents: 'none' },
  shelves: { marginTop: 8 },
  dock: { position: 'absolute', alignSelf: 'center', width: '94%', maxWidth: 520, borderRadius: DOCK, borderWidth: 1, borderColor: colors.hairline, boxShadow: `0 14px 40px ${shadow(0.55)}` },
  filters: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  /** Embaixo dos escolhidos. */
  under: { borderTopWidth: 1, borderTopColor: colors.hairline, marginHorizontal: 14, paddingHorizontal: 0 },
  wire: { width: 1, height: 28, backgroundColor: colors.hairline },
  filter: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' },
  filterMain: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 6 },
  art: { width: 38, height: 48, alignItems: 'center', justifyContent: 'center' },
  filterText: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15, letterSpacing: -0.3, color: colors.text },
  small: { fontSize: 13.5 },
  x: { width: 34, height: 48, alignItems: 'center', justifyContent: 'center' },
  list: { flex: 1, ...column },
  section: { fontFamily: fonts.title, fontSize: 19, lineHeight: 25, color: colors.text, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.divider },
  tube: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: 2 },
  main: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 88, paddingLeft: 12 },
  taken: { opacity: 0.5 },
  figure: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center' },
  order: { position: 'absolute', left: -2, top: 0, minWidth: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  orderText: { fontFamily: fonts.title, fontSize: 13, lineHeight: 17, color: colors.onColor },
  words: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontFamily: fonts.titleMedium, fontSize: 16.5, lineHeight: 21, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary },
  last: { fontFamily: fonts.number, fontSize: 14, color: colors.soft },
  info: { width: 48, height: 60, alignItems: 'center', justifyContent: 'center' },
  edge: { width: 16 },
  create: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingHorizontal: 34 },
  createText: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 16.5, color: colors.text },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 32, paddingVertical: 24 },
}));
