import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, type SharedValue } from 'react-native-reanimated';

import { Cta, type IconName } from '@/components/onboarding/controls';
import { Sheet, SheetScroll } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, mix, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { findExercise, variantsOf } from '@/workouts/catalog';
import { blockAt, blocksOf, comboName, MAX_TOGETHER } from '@/workouts/combos';
import { comboText } from '@/workouts/describe';
import { onlyDigits } from '@/workouts/form';
import { MUSCLES } from '@/workouts/muscles';
import { changeExercise, distance, dropWhere, setDrops, setTotal, stepMeters, swapExercise, together, type DropWhere, type PlanExercise } from '@/workouts/plans';
import { ComboGuide } from '../combo-guide';
import { EquipmentPills } from '../equipment';
import { Thumb } from '../exercise-picker';
import { Input } from '../fields';
import { MoveFigure } from '../move-figure';
import { Stepper } from './stepper';

/** As contagens que mais se usam, a um toque. */
const REPS: Partial<Record<WorkoutModality, number[]>> = { gym: [6, 8, 10, 12, 15, 20], home: [10, 15, 20, 30], crossfit: [21, 30, 45, 50, 100] };
const DROPS: { value: Exclude<DropWhere, 'custom'>; label: string }[] = [
  { value: 'none', label: 'Não' },
  { value: 'last', label: 'Na última' },
  { value: 'all', label: 'Em todas' },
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

function Pill({ label, on, color, onPress }: { label: string; on: boolean; color: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.flex}>
      <Tap style={[styles.pill, { borderColor: on ? color : colors.line, backgroundColor: on ? mix(color, colors.background, 0.78) : colors.card }]} onPress={onPress} accessibilityRole="radio" aria-checked={on} accessibilityLabel={label}>
        <Text style={[styles.pillText, on && styles.on]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
          {label}
        </Text>
      </Tap>
    </View>
  );
}

function LinkRow({ icon, label, danger = false, onPress }: { icon: IconName; label: string; danger?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = danger ? colors.danger : colors.text;
  return (
    <Tap style={styles.link} onPress={onPress}>
      <MaterialCommunityIcons name={icon} size={21} color={tint} />
      <Text style={[styles.linkText, { color: tint }]}>{label}</Text>
    </Tap>
  );
}

type Props = {
  modality: WorkoutModality;
  list: PlanExercise[];
  index: number;
  color: string;
  clock: SharedValue<number>;
  /** Abre já na escolha do bi-set. */
  combining?: boolean;
  onChange: (next: (list: PlanExercise[]) => PlanExercise[]) => void;
  onRemove: () => void;
  onLearn: () => void;
  onClose: () => void;
};

/** Tudo de um exercício da ficha em um lugar só: o equipamento, os números, com quem se faz junto e o drop-set. Cada mudança já vale. */
export function ExerciseSheet({ modality, list, index, color, clock, combining = false, onChange, onRemove, onLearn, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const e = list[index];
  const gym = modality === 'gym';
  const run = modality === 'run';
  const partners = blocksOf(list)[blockAt(list, index)].filter((i) => i !== index);
  const [step, setStep] = useState<'main' | 'combine'>(combining ? 'combine' : 'main');
  const [chosen, setChosen] = useState<number[]>(partners);
  const known = findExercise(run ? 'Corrida' : e.name);
  const variants = run ? [] : variantsOf(e.name).filter((v) => !gym || v.kind === 'gym' || v.name === e.name);
  const where = dropWhere(e);
  const scroll = { maxHeight: window.height * 0.64 };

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
      <Sheet visible title="Fazer junto" color={color} onClose={onClose}>
        <SheetScroll style={scroll} contentContainerStyle={styles.content}>
          <ComboGuide size={size} color={color} />
          <Text style={styles.title}>
            Junto com {e.name.toLowerCase()}, fazer também:
          </Text>
          {list.length < 2 && <Text style={styles.text}>A ficha só tem este exercício. Adicione outro para juntar os dois.</Text>}
          <View style={styles.others}>
            {list.map((o, i) => {
              if (i === index) return null;
              const on = chosen.includes(i);
              const off = !on && size === MAX_TOGETHER;
              return (
                <Tap key={`${i}-${o.name}`} onPress={() => pick(i)} disabled={off} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={o.name}>
                  <View style={[styles.other, { borderColor: on ? color : colors.line }, on && { backgroundColor: mix(color, colors.background, 0.84) }, off && styles.off]}>
                    <Thumb name={o.name} color={color} clock={clock} />
                    <Text style={styles.name} numberOfLines={2}>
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
        <Cta label={size === 1 ? 'Deixar sozinho' : `Fazer ${comboName(size).toLowerCase()}`} icon={size === 1 ? undefined : 'link-variant'} color={color} onPress={combine} />
      </Sheet>
    );
  }

  const header = (
    <View style={styles.header}>
      <View style={styles.figure}>
        {known ? (
          <MoveFigure move={known.move} load={known.load} muscle={known.primary} color={color} width={92} height={78} clock={clock} />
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
            {MUSCLES[known.primary]} · {known.equipment}
          </Text>
        )}
      </View>
    </View>
  );
  const reps = REPS[modality];
  return (
    <Sheet visible title={e.name} color={color} onClose={onClose} header={header}>
      <SheetScroll style={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {variants.length > 1 && (
          <Part title="Equipamento" text="Cada um guarda a própria carga.">
            <EquipmentPills
              names={variants.map((v) => v.name)} value={known?.name ?? e.name} color={color} taken={list.filter((_, i) => i !== index).map((o) => findExercise(o.name)?.name ?? o.name)}
              onChange={(n) => {
                haptic.select();
                onChange((l) => swapExercise(l, index, n));
              }}
            />
          </Part>
        )}
        <View style={styles.numbers}>
          {gym && <Stepper title="Séries" value={e.sets} onStep={(up) => onChange((l) => changeExercise(l, index, { sets: e.sets + (up ? 1 : -1) }))} />}
          {run && <Stepper title="Vezes" value={e.sets} onStep={(up) => onChange((l) => changeExercise(l, index, { sets: e.sets + (up ? 1 : -1) }))} />}
          {run && <Stepper title="Distância" value={e.meters ?? 0} text={distance(e.meters ?? 0)} onStep={(up) => onChange((l) => stepMeters(l, index, up))} />}
          {(gym || modality === 'home') && <Stepper title="Repetições" value={e.reps} onStep={(up) => onChange((l) => changeExercise(l, index, { reps: e.reps + (up ? 1 : -1) }))} />}
        </View>
        {modality === 'crossfit' && (
          <Part title="Repetições" text="Sem número, ela fica livre.">
            <Input
              style={styles.total} value={e.reps > 0 ? String(e.reps) : ''} onChangeText={(t) => onChange((l) => setTotal(l, index, Number(onlyDigits(t)) || 0))} inputMode="numeric" maxLength={4}
              placeholder="livre" returnKeyType="done" accessibilityLabel={`Repetições de ${e.name}`}
            />
          </Part>
        )}
        {reps && (
          <View style={styles.pills}>
            {reps.map((n) => (
              <Pill key={n} label={`${n}`} on={e.reps === n} color={color} onPress={() => onChange((l) => (modality === 'crossfit' ? setTotal(l, index, n) : changeExercise(l, index, { reps: n })))} />
            ))}
          </View>
        )}
        {gym && (
          <>
            <Tap onPress={() => setStep('combine')} accessibilityLabel={`Bi-set e tri-set. ${comboText(list, index) ?? 'Este exercício é feito sozinho'}`}>
              <View style={[styles.combo, partners.length > 0 && { borderColor: color }]}>
                <MaterialCommunityIcons name="link-variant" size={23} color={partners.length > 0 ? color : colors.textSecondary} />
                <View style={styles.flex}>
                  <Text style={styles.title}>{partners.length > 0 ? comboName(partners.length + 1) : 'Bi-set ou tri-set'}</Text>
                  <Text style={styles.text}>{partners.length > 0 ? `Junto com ${partners.map((i) => list[i].name.toLowerCase()).join(' e ')}` : 'Emendar com outro, sem descanso'}</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
              </View>
            </Tap>
            <Part title="Drop-set" text="Baixar a carga e seguir, sem descansar.">
              <View style={styles.pills}>
                {DROPS.map((d) => (
                  <Pill key={d.value} label={d.label} on={where === d.value} color={color} onPress={() => onChange((l) => setDrops(l, index, d.value))} />
                ))}
              </View>
              {where === 'custom' && (
                <Animated.Text entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.text}>
                  Hoje está em algumas séries, como no treino que você fez.
                </Animated.Text>
              )}
            </Part>
          </>
        )}
        <View style={styles.links}>
          {known && !run && <LinkRow icon="human-male-board" label="Como se faz e evolução" onPress={onLearn} />}
          <LinkRow icon="trash-can-outline" label="Tirar da ficha" danger onPress={onRemove} />
        </View>
      </SheetScroll>
      <Cta label="Pronto" color={color} onPress={onClose} />
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, minWidth: 0 },
  content: { gap: 16, paddingBottom: 6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  figure: { width: 100, height: 86, borderRadius: 18, backgroundColor: colors.well, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  who: { flex: 1, minWidth: 0, gap: 2 },
  big: { fontFamily: fonts.title, fontSize: 21, lineHeight: 26, letterSpacing: -0.3, color: colors.text },
  part: { gap: 2 },
  control: { marginTop: 8, gap: 6 },
  title: { fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  total: { height: 56, borderRadius: 20, textAlign: 'center', fontFamily: fonts.title, fontSize: 24 },
  pills: { flexDirection: 'row', gap: 6 },
  pill: { height: MIN_TOUCH - 4, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 14.5, color: colors.textSecondary },
  on: { fontFamily: fonts.bodySemiBold, color: colors.text },
  combo: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH },
  linkText: { fontFamily: fonts.bodySemiBold, fontSize: 14.5 },
  others: { gap: 8 },
  other: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 14, borderRadius: 20, borderWidth: 1.5, backgroundColor: colors.card },
  off: { opacity: 0.4 },
  name: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 20, color: colors.text },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.title, fontSize: 14, lineHeight: 18, color: colors.onColor },
}));
