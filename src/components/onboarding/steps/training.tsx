import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { durationIndex, DURATIONS, durationText, toggle, type Muscle } from '@/onboarding/flow';
import { ACTIVITIES, LEVELS, MODALITY_OPTIONS, MUSCLES, PLACES, WEEK } from '@/onboarding/options';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { MuscleFigure } from '../art';
import { Chip, ChipRow, OptionCard, Segmented } from '../controls';
import { Wheel, WHEEL_HEIGHT, WHEEL_ROW } from '../dials';
import { DrawnStroke } from '../handwriting';
import { Reveal } from '../reveal';
import { Step, useStep } from '../step';

export function ModalitiesStep() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { answers, set } = useStep();
  const count = answers.modalities.length;
  const cta = count === 0 ? 'Continuar' : count === 1 ? 'Essa é a minha' : `Essas ${count} são as minhas`;
  return (
    <Step eyebrow="Pode escolher mais de uma" title="Qual é a sua cor?" cta={cta}>
      <View style={styles.grid}>
        {MODALITY_OPTIONS.map((o, i) => {
          const selected = answers.modalities.includes(o.value);
          const { color } = modalities[o.value];
          return (
            <Reveal key={o.value} index={i + 2} pop style={styles.gridCell}>
              <Pressable
                onPress={() => set({ modalities: toggle(answers.modalities, o.value) })}
                accessibilityRole="checkbox"
                aria-checked={selected}
                accessibilityLabel={o.label}>
                {({ pressed }) => (
                  <Animated.View
                    style={[
                      styles.modality,
                      {
                        borderColor: selected ? color : colors.cardBorder,
                        backgroundColor: selected ? color : colors.card,
                        transform: [{ scale: pressed ? 0.96 : 1 }],
                        transitionProperty: ['borderColor', 'backgroundColor', 'transform'],
                        transitionDuration: 260,
                      },
                    ]}>
                    <MaterialCommunityIcons name={o.icon} size={44} color={selected ? colors.onColor : color} />
                    <Text style={[styles.modalityLabel, selected && { color: colors.onColor }]}>{o.label}</Text>
                  </Animated.View>
                )}
              </Pressable>
            </Reveal>
          );
        })}
      </View>
    </Step>
  );
}

export function LevelStep() {
  const styles = useStyles();
  const { answers, set, color } = useStep();
  return (
    <Step eyebrow="Todo mundo começou de algum lugar" title="Há quanto tempo você treina?" cta="Continuar">
      <View style={styles.list}>
        {LEVELS.map((o, i) => (
          <Reveal key={o.value} index={i + 2}>
            <OptionCard {...o} color={color} selected={answers.level === o.value} onPress={() => set({ level: o.value })} />
          </Reveal>
        ))}
      </View>
    </Step>
  );
}

const MAX_MUSCLES = 3;

/** Metade final de um giro: o corpo aparece já de frente para a pessoa. */
function TurnIn({ children }: { children: ReactNode }) {
  const reduce = useReduceMotion();
  const p = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) p.set(withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }));
  }, [p, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: p.get(), transform: [{ perspective: 700 }, { rotateY: `${(1 - p.get()) * 85}deg` }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

export function MusclesStep() {
  const styles = useStyles();
  const { answers, set, next, color } = useStep();
  const [side, setSide] = useState<'frente' | 'costas'>('frente');
  const count = answers.muscles.length;
  const pick = (muscle: Muscle) => set({ muscles: toggle(answers.muscles, muscle, MAX_MUSCLES) });
  return (
    <Step
      eyebrow={`Escolha até ${MAX_MUSCLES}  ·  ${count}/${MAX_MUSCLES}`}
      title="Onde quer dar mais atenção?"
      cta="Foco nesses"
      skip={{ label: 'Corpo todo por igual', onPress: () => next({ muscles: [] }) }}>
      <Reveal index={2}>
        <Segmented options={[{ value: 'frente', label: 'Frente' }, { value: 'costas', label: 'Costas' }]} value={side} onChange={setSide} />
      </Reveal>
      <Reveal index={3} pop style={styles.center}>
        <TurnIn key={side}>
          <MuscleFigure side={side} selected={answers.muscles} color={color} onToggle={pick} />
        </TurnIn>
      </Reveal>
      <Reveal index={4}>
        <ChipRow>
          {MUSCLES.filter((m) => m.sides.includes(side)).map((m) => (
            <Chip
              key={m.value}
              label={m.label}
              color={color}
              selected={answers.muscles.includes(m.value)}
              onPress={() => pick(m.value)}
            />
          ))}
        </ChipRow>
      </Reveal>
    </Step>
  );
}

export function RoutineStep() {
  const { colors } = useTheme();
  /** Celular baixo: a roda perde a linha de cada ponta, para caber sem rolar. */
  const hidden = useWindowDimensions().height < 760 ? WHEEL_ROW : 0;
  const styles = useStyles();
  const { answers, set, color } = useStep();
  const count = answers.days.length;
  const cta = count === 0 ? 'Continuar' : `${count} ${count === 1 ? 'dia' : 'dias'}, ${durationText(answers.minutes)}`;
  return (
    <Step eyebrow="Pense numa semana normal" title="Em quais dias dá para treinar?" cta={cta} scroll={false}>
      <Reveal index={2}>
        <View style={styles.week}>
          {WEEK.map((d, i) => {
            const selected = answers.days.includes(i);
            return (
              <Pressable
                key={d.name}
                style={styles.day}
                onPress={() => set({ days: toggle(answers.days, i).sort((a, b) => a - b) })}
                accessibilityRole="checkbox"
                aria-checked={selected}
                accessibilityLabel={d.name}>
                <Text style={[styles.dayLetter, selected && { color: colors.text }]}>{d.letter}</Text>
                <Animated.View
                  style={[
                    styles.dayBox,
                    {
                      borderColor: selected ? color : colors.cardBorder,
                      backgroundColor: selected ? `${color}26` : colors.card,
                      transitionProperty: ['borderColor', 'backgroundColor'],
                      transitionDuration: 200,
                    },
                  ]}>
                  {/* O "certo" é riscado na hora, como num calendário de papel. */}
                  {selected && <DrawnStroke d="M4 15 C7 18 9 22 11 25 C15 15 20 8 28 3" length={46} width={28} height={26} viewBox="0 0 32 28" color={color} duration={300} />}
                </Animated.View>
              </Pressable>
            );
          })}
        </View>
      </Reveal>
      <Reveal index={3}>
        <Text style={styles.subtitle}>Por quanto tempo?</Text>
        <View style={[styles.window, { height: WHEEL_HEIGHT - hidden * 2 }]}>
          <View style={[styles.wheel, { top: -hidden }]}>
            <View style={styles.wheelBand} />
            <Wheel label="Tempo de treino" items={DURATIONS.map(durationText)} index={durationIndex(answers.minutes)} onChange={(i) => set({ minutes: DURATIONS[i] })} />
          </View>
        </View>
      </Reveal>
    </Step>
  );
}

export function PlaceStep() {
  const styles = useStyles();
  const { answers, set, color } = useStep();
  return (
    <Step eyebrow="Cada lugar tem seu treino" title="Onde você mais treina?" cta="É lá mesmo">
      <View style={styles.list}>
        {PLACES.map((o, i) => (
          <Reveal key={o.value} index={i + 2}>
            <OptionCard {...o} color={color} selected={answers.place === o.value} onPress={() => set({ place: o.value })} />
          </Reveal>
        ))}
      </View>
    </Step>
  );
}

export function ActivityStep() {
  const styles = useStyles();
  const { answers, set, color } = useStep();
  return (
    <Step eyebrow="Fora do treino" title="Como é o seu dia?" cta="Meu dia é assim">
      <View style={styles.list}>
        {ACTIVITIES.map((o, i) => (
          <Reveal key={o.value} index={i + 2}>
            <OptionCard {...o} color={color} selected={answers.activity === o.value} onPress={() => set({ activity: o.value })} />
          </Reveal>
        ))}
      </View>
    </Step>
  );
}

const useStyles = themed(({ colors }) => ({
  center: { alignItems: 'center' },
  list: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  gridCell: { width: '47%' },
  modality: { height: 140, borderRadius: 24, borderWidth: 1.5, padding: 18, justifyContent: 'space-between' },
  modalityLabel: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
  window: { overflow: 'hidden', width: 220, alignSelf: 'center' },
  wheel: { flexDirection: 'row', height: WHEEL_HEIGHT },
  wheelBand: {
    position: 'absolute', left: 0, right: 0, top: WHEEL_ROW * 2, height: WHEEL_ROW, borderRadius: 14, pointerEvents: 'none',
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder,
  },
  subtitle: { fontFamily: fonts.titleMedium, fontSize: 19, color: colors.text, textAlign: 'center', marginBottom: 14, marginTop: 8 },
  week: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  day: { flex: 1, alignItems: 'center', gap: 8 },
  dayLetter: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.textSecondary },
  dayBox: { width: '100%', maxWidth: 54, minHeight: MIN_TOUCH + 10, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
}));
