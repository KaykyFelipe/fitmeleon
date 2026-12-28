import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Capsule, Orb } from '@/components/capsule';
import { Sheet, SheetScroll } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { kmLabel } from '@/workouts/cardio';
import { findExercise, variantsOf } from '@/workouts/catalog';
import { blockAt, blocksOf, comboName, MAX_TOGETHER } from '@/workouts/combos';
import { onlyDigits } from '@/workouts/form';
import { MUSCLES } from '@/workouts/muscles';
import { changeExercise, distance, dropWhere, setDrops, setPlanMinutes, setTotal, stepMeters, stepPlanMeters, swapExercise, together, type DropWhere, type PlanExercise } from '@/workouts/plans';
import { ComboGuide } from '../combo-guide';
import { MinutesWheel } from '../live/minutes-sheet';
import { Thumb } from '../thumb';
import { Input } from '../fields';
import { MoveFigure, useMoveClock } from '../move-figure';
import { EquipmentTiles } from '../picker/equipment-tiles';
import { Segments } from './segments';
import { Stepper } from './stepper';

/** Lado do manequim no alto da folha. */
const FIGURE = 132;
const SMALL_FIGURE = 96;
/** O que a folha tem fora da parte que rola: alça, cabeçalho e folga no alto. */
const AROUND = 270;

/** As contagens que mais se usam, a um toque. */
const REPS: Partial<Record<WorkoutModality, number[]>> = { gym: [6, 8, 10, 12, 15, 20], home: [10, 15, 20, 30], crossfit: [21, 30, 45, 50, 100] };
const DROPS: { value: Exclude<DropWhere, 'custom'>; text: string }[] = [
  { value: 'none', text: 'Não' },
  { value: 'last', text: 'Na última' },
  { value: 'all', text: 'Em todas' },
];

/** Um assunto da folha: o nome, a explicação em uma linha e o controle. */
function Part({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.part}>
      <Text style={styles.title}>{title}</Text>
      {text && <Text style={styles.text}>{text}</Text>}
      <View style={styles.control}>{children}</View>
    </View>
  );
}

type Props = {
  modality: WorkoutModality;
  list: PlanExercise[];
  index: number;
  color: string;
  /** Abre já na escolha do bi-set. */
  combining?: boolean;
  onChange: (next: (list: PlanExercise[]) => PlanExercise[]) => void;
  onRemove: () => void;
  onLearn: () => void;
  onClose: () => void;
};

/** Tudo de um exercício da ficha em um lugar só: o equipamento, os números, com quem se faz junto e o drop-set. Cada mudança já vale. */
export function ExerciseSheet({ modality, list, index, color, combining = false, onChange, onRemove, onLearn, onClose }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const clock = useMoveClock();
  const e = list[index];
  const gym = modality === 'gym';
  const run = modality === 'run';
  /** Cardio: o tempo na roda, sem séries, bi-set nem drop-set. */
  const minutes = gym ? e.minutes : undefined;
  const lifts = gym && minutes === undefined;
  const partners = blocksOf(list)[blockAt(list, index)].filter((i) => i !== index);
  const [step, setStep] = useState<'main' | 'combine'>(combining ? 'combine' : 'main');
  const [chosen, setChosen] = useState<number[]>(partners);
  const known = findExercise(run ? 'Corrida' : e.name);
  const variants = run ? [] : variantsOf(e.name).filter((v) => !gym || v.kind === 'gym' || v.name === e.name);
  const where = dropWhere(e);
  const small = window.width < 350;
  const figure = small ? SMALL_FIGURE : FIGURE;
  const scroll = { maxHeight: Math.min(window.height * 0.68, window.height - AROUND) };

  const pick = (i: number) => {
    haptic.select();
    setChosen((c) => (c.includes(i) ? c.filter((k) => k !== i) : c.length < MAX_TOGETHER - 1 ? [...c, i] : c));
  };
  const combine = () => {
    if (chosen.length > 0) haptic.success();
    onChange((l) => together(l, [index, ...chosen]));
    onClose();
  };

  if (step === 'combine') {
    const size = chosen.length + 1;
    /** Na ordem da ficha: é nela que os exercícios se fazem. */
    const order = [index, ...chosen].sort((a, b) => a - b);
    return (
      <Sheet
        visible title="Fazer junto" color={color} perch onClose={onClose}
        right={<Capsule label={size === 1 ? 'Deixar sozinho' : `Fazer ${comboName(size).toLowerCase()}`} color={color} disabled={size === 1 && partners.length === 0} onPress={combine} />}>
        <SheetScroll style={scroll} contentContainerStyle={styles.content}>
          <ComboGuide size={size} color={color} />
          <Text style={styles.title}>
            Junto com {e.name.toLowerCase()}, fazer também:
          </Text>
          {list.filter((o) => o.minutes === undefined).length < 2 && <Text style={styles.text}>A ficha só tem este exercício de musculação. Adicione outro para juntar os dois.</Text>}
          <View>
            {list.map((o, i) => {
              if (i === index || o.minutes !== undefined) return null;
              const on = chosen.includes(i);
              const off = !on && size === MAX_TOGETHER;
              return (
                <Tap key={`${i}-${o.name}`} onPress={() => pick(i)} disabled={off} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={o.name}>
                  <View style={[styles.other, off && styles.off]}>
                    <Thumb name={o.name} color={color} />
                    <Text style={[styles.name, on && { color: lift(color, 0.45) }]} numberOfLines={2}>
                      {o.name}
                    </Text>
                    <View style={[styles.check, { borderColor: on ? color : colors.glassStrong }, on && { backgroundColor: color }]}>
                      {on && (
                        <Text style={styles.letter} maxFontSizeMultiplier={1}>
                          {'ABC'[order.indexOf(i)]}
                        </Text>
                      )}
                    </View>
                  </View>
                </Tap>
              );
            })}
          </View>
        </SheetScroll>
      </Sheet>
    );
  }

  const header = (
    <View style={styles.header}>
      <View style={[styles.figure, { width: figure, height: figure }]}>
        {known ? (
          <MoveFigure id={known.id} color={color} size={figure} clock={clock} full />
        ) : (
          <MaterialCommunityIcons name="dumbbell" size={30} color={colors.textSecondary} />
        )}
      </View>
      <View style={styles.who}>
        <Text style={styles.big} numberOfLines={3} accessibilityRole="header">
          {e.name}
        </Text>
        {known && !run && (
          <Text style={styles.text}>
            {minutes === undefined ? MUSCLES[known.primary] : 'Cardio'} · {known.equipment}
          </Text>
        )}
        <View style={[styles.orbs, small && styles.near]}>
          {lifts && list.filter((o) => o.minutes === undefined).length > 1 && (
            <Orb
              icon="link-variant" caption={partners.length > 0 ? comboName(partners.length + 1) : 'Juntar'} fill={partners.length > 0 ? color : undefined}
              label={partners.length > 0 ? `${comboName(partners.length + 1)}, junto com ${partners.map((i) => list[i].name.toLowerCase()).join(' e ')}` : 'Fazer bi-set ou tri-set'} onPress={() => setStep('combine')}
            />
          )}
          {known && !run && <Orb icon="chart-line-variant" caption={minutes === undefined ? 'Evolução' : 'Como se faz'} label="Como se faz e evolução" onPress={onLearn} />}
          <Orb icon="trash-can-outline" caption="Tirar" label="Tirar da ficha" color={colors.danger} onPress={onRemove} />
        </View>
      </View>
    </View>
  );
  const reps = REPS[modality];
  return (
    <Sheet visible title={e.name} color={color} perch onClose={onClose} header={header}>
      <SheetScroll style={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {variants.length > 1 && (
          <View style={styles.part}>
            <EquipmentTiles
              names={variants.map((v) => v.name)} value={known?.name ?? e.name} color={color} taken={list.filter((_, i) => i !== index).map((o) => findExercise(o.name)?.name ?? o.name)}
              onChange={(n) => {
                haptic.select();
                onChange((l) => swapExercise(l, index, n));
              }}
            />
          </View>
        )}
        {minutes !== undefined && (
          <View>
            <MinutesWheel start={minutes} color={color} onChange={(n) => onChange((l) => setPlanMinutes(l, index, n))} />
            <Stepper title="Distância" value={e.meters ?? 0} text={e.meters ? kmLabel(e.meters) : 'livre'} onStep={(up) => onChange((l) => stepPlanMeters(l, index, up))} />
          </View>
        )}
        <View>
          {lifts && <Stepper title="Séries" value={e.sets} onStep={(up) => onChange((l) => changeExercise(l, index, { sets: e.sets + (up ? 1 : -1) }))} />}
          {run && <Stepper title="Vezes" value={e.sets} onStep={(up) => onChange((l) => changeExercise(l, index, { sets: e.sets + (up ? 1 : -1) }))} />}
          {run && <Stepper title="Distância" value={e.meters ?? 0} text={distance(e.meters ?? 0)} onStep={(up) => onChange((l) => stepMeters(l, index, up))} />}
          {(lifts || modality === 'home') && <Stepper title="Repetições" value={e.reps} onStep={(up) => onChange((l) => changeExercise(l, index, { reps: e.reps + (up ? 1 : -1) }))} />}
        </View>
        {modality === 'crossfit' && (
          <Part title="Repetições" text="Sem número, ela fica livre.">
            <Input
              style={styles.total} value={e.reps > 0 ? String(e.reps) : ''} onChangeText={(t) => onChange((l) => setTotal(l, index, Number(onlyDigits(t)) || 0))} inputMode="numeric" maxLength={4}
              placeholder="livre" returnKeyType="done" accessibilityLabel={`Repetições de ${e.name}`}
            />
          </Part>
        )}
        {reps && minutes === undefined && (
          <Segments
            label="Repetições mais comuns" options={reps.map((n) => ({ value: n, text: `${n}` }))} value={e.reps} color={color}
            onChange={(n) => onChange((l) => (modality === 'crossfit' ? setTotal(l, index, n) : changeExercise(l, index, { reps: n })))}
          />
        )}
        {lifts && (
          <>
            <Part title="Drop-set" text="Baixar a carga e seguir, sem descansar.">
              <Segments label="Drop-set" options={DROPS} value={where === 'custom' ? null : where} color={color} onChange={(d) => onChange((l) => setDrops(l, index, d))} />
              {where === 'custom' && (
                <Animated.Text entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.text}>
                  Hoje está em algumas séries, como no treino que você fez.
                </Animated.Text>
              )}
            </Part>
          </>
        )}
      </SheetScroll>
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, minWidth: 0 },
  content: { gap: 16, paddingBottom: 6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginLeft: -8 },
  figure: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  who: { flex: 1, minWidth: 0, gap: 2 },
  big: { fontFamily: fonts.title, fontSize: 21, lineHeight: 26, letterSpacing: -0.3, color: colors.text },
  part: { gap: 2 },
  control: { marginTop: 10, gap: 6 },
  title: { fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary },
  total: { height: 56, borderRadius: 14, borderWidth: 0, backgroundColor: colors.veil, textAlign: 'center', fontFamily: fonts.title, fontSize: 24 },
  orbs: { flexDirection: 'row', gap: 16, marginTop: 10 },
  near: { gap: 8 },
  other: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, paddingLeft: 4, paddingRight: 12, borderRadius: 12, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  off: { opacity: 0.4 },
  name: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 20, color: colors.text },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.title, fontSize: 14, lineHeight: 18, color: colors.onColor },
}));
