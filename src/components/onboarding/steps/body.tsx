import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { ARRIVE, LeonSpot, useLeon } from '@/components/leon/stage';
import { Pressable } from '@/components/pressable';
import { LossDialog } from '@/components/profile/loss-dialog';
import type { Place } from '@/leon/engine';
import { formatDay, formatNumber } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { ageOn, clamp, EMPTY_ANSWERS, firstName, formatHeight, formatWeight, LB_PER_KG, paceRange, projection, targetRange, weightPlace, type Answers, type WeightPlace } from '@/onboarding/flow';
import { GOALS } from '@/onboarding/options';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { BodyShape } from '../body-shape';
import { OptionCard, Segmented } from '../controls';
import { Ruler } from '../dials';
import { DrawnStroke, WriteOn } from '../handwriting';
import { Reveal } from '../reveal';
import { Step, useStep } from '../step';
import { useSvgId } from '../use-svg-id';

export function GoalStep() {
  const styles = useStyles();
  const { answers, set, color } = useStep();
  return (
    <Step eyebrow="Sem resposta certa" title="O que você quer alcançar?" underline cta="É isso que eu quero">
      <View style={styles.list}>
        {GOALS.map((o, i) => (
          <Reveal key={o.value} index={i + 2}>
            <OptionCard {...o} color={color} selected={answers.goal === o.value} onPress={() => set({ goal: o.value })} />
          </Reveal>
        ))}
      </View>
    </Step>
  );
}

/** Dado sensível (LGPD): a autorização é separada dos termos e aparece junto da pergunta, antes da resposta. */
function BodyNotice() {
  const styles = useStyles();
  return (
    <Text style={styles.notice}>
      Ao responder, você autoriza o app a guardar silhueta, altura, peso, metas e alergias. Só você vê. Eles saem com a conta, ou quando você pedir por e-mail.
    </Text>
  );
}

const SHAPES = [0, 0.2, 0.4, 0.6, 0.8, 1];

export function ShapeStep() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { answers, set, next, color } = useStep();
  return (
    <Step
      eyebrow="Sem certo nem errado"
      title="Com qual você se parece hoje?"
      cta="Estou assim hoje"
      onCta={() => next({ bodyConsent: true })}
      footer={<BodyNotice />}
      skip={{ label: 'Prefiro pular', onPress: () => next({ bodyShape: null }) }}>
      <View style={styles.shapes}>
        {SHAPES.map((w, i) => {
          const selected = answers.bodyShape === i;
          return (
            <Reveal key={w} index={i + 2} style={styles.shapeCell}>
              <Pressable
                onPress={() => set({ bodyShape: i })}
                accessibilityRole="radio"
                aria-checked={selected}
                accessibilityLabel={`Silhueta ${i + 1} de ${SHAPES.length}, da mais fina para a mais larga`}>
                <Animated.View
                  style={[
                    styles.shape,
                    {
                      borderColor: selected ? color : colors.cardBorder,
                      backgroundColor: selected ? `${color}26` : colors.card,
                      transform: [{ scale: selected ? 1.04 : 1 }],
                      transitionProperty: ['borderColor', 'backgroundColor', 'transform'],
                      transitionDuration: 220,
                    },
                  ]}>
                  <BodyShape width={w} color={selected ? color : '#5b626a'} />
                </Animated.View>
              </Pressable>
            </Reveal>
          );
        })}
      </View>
    </Step>
  );
}

const HEIGHT = { min: 120, max: 220 };
const CLIMBER = 66;

export function HeightStep() {
  const styles = useStyles();
  const { answers, set, next, color } = useStep();
  const { heightCm, heightUnit } = answers;
  const { act } = useLeon();
  // Em tela curta a barra encolhe, para a régua não ficar escondida embaixo do aviso.
  const bar = useWindowDimensions().height < 720 ? 72 : 150;
  const fillOf = (cm: number) => 18 + ((cm - HEIGHT.min) / (HEIGHT.max - HEIGHT.min)) * (bar - 18);
  const fill = fillOf(heightCm);
  /** O chão da barra. O Leon fica em cima dela e sobe com a altura. */
  const floor = useRef<Place | null>(null);
  const change = (cm: number) => {
    set({ heightCm: cm });
    if (floor.current) act([{ do: 'glide', to: { ...floor.current, y: floor.current.y - fillOf(cm) }, time: 0.18 }, { do: 'kick', to: { squash: cm > heightCm ? -0.8 : 0.8, tail: cm > heightCm ? -60 : 60 } }]);
  };
  return (
    <Step
      eyebrow="Agora, as medidas"
      title="Qual é a sua altura?"
      cta="É essa"
      onCta={() => next({ bodyConsent: true })}
      footer={answers.bodyConsent !== true && <BodyNotice />}
      skip={{ label: 'Prefiro não informar', onPress: () => next({ bodyConsent: false, bodyShape: null, allergies: [] }) }}>
      <Reveal index={2}>
        <Segmented options={[{ value: 'cm', label: 'cm' }, { value: 'ft', label: 'ft' }]} value={heightUnit} onChange={(v) => set({ heightUnit: v })} />
      </Reveal>
      <Reveal index={3} style={styles.climb}>
        <View style={[styles.barBox, { height: bar + CLIMBER + 4 }]}>
          <LeonSpot
            size={CLIMBER}
            style={[styles.climber, { bottom: fill }]}
            onPlace={(p) => {
              floor.current ??= { ...p, y: p.y + fill };
            }}
            cues={[{ do: 'side', side: 1 }, { do: 'look', x: 0.2, y: -0.9 }, { do: 'face', at: 0.3, face: 'wide' }, { do: 'look', at: 1.1, x: 0.5, y: 0.8 }, { do: 'face', at: 1.5, face: 'happy' }, { do: 'face', at: 2.8, face: 'calm' }]}
          />
          <View style={[styles.bar, { height: bar }]}>
            <Animated.View style={[styles.barFill, { height: fill, backgroundColor: color, transitionProperty: 'height', transitionDuration: 160 }]} />
          </View>
        </View>
        <Text style={styles.big}>
          {formatHeight(heightCm, heightUnit)}
          {heightUnit === 'cm' && <Text style={styles.unit}> cm</Text>}
        </Text>
      </Reveal>
      <Reveal index={4}>
        <Ruler label="altura" {...HEIGHT} step={1} major={10} value={heightCm} color={color} onChange={change} format={(v) => formatHeight(v, heightUnit)} />
      </Reveal>
    </Step>
  );
}

/** Régua de peso na unidade escolhida. O valor guardado é sempre em quilos. */
function WeightRuler({ label, kg, range, unit, color, onChange }: {
  label: string; kg: number; range: { min: number; max: number }; unit: Answers['weightUnit']; color: string; onChange: (kg: number) => void;
}) {
  if (unit === 'lb') {
    return (
      <Ruler
        key="lb"
        label={label}
        min={Math.ceil(range.min * LB_PER_KG)}
        max={Math.floor(range.max * LB_PER_KG)}
        step={1}
        major={10}
        value={Math.round(kg * LB_PER_KG)}
        color={color}
        onChange={(lb) => onChange(clamp(Number((lb / LB_PER_KG).toFixed(1)), range))}
        format={(v) => String(v)}
      />
    );
  }
  return <Ruler key="kg" label={label} {...range} step={0.5} major={10} value={kg} color={color} onChange={onChange} format={(v) => formatWeight(v, 'kg')} />;
}

function BigWeight({ kg, unit }: { kg: number; unit: Answers['weightUnit'] }) {
  const styles = useStyles();
  return (
    <Text style={[styles.big, styles.centerText]}>
      {formatWeight(kg, unit)}
      <Text style={styles.unit}> {unit}</Text>
    </Text>
  );
}

/** Um camaleão de verdade pesa mais ou menos isso. */
const LEON_KG = 0.1;

export function WeightStep() {
  const styles = useStyles();
  const { answers, set, next, color, today } = useStep();
  const [place, setPlace] = useState<WeightPlace | null>(null);
  const { act } = useLeon();
  const reduce = useReduceMotion();
  const { weightKg, weightUnit } = answers;
  // A balança mostra primeiro o peso dele. Quem já respondeu, ou mexe na régua, vê logo o próprio.
  const [mine, setMine] = useState(!reduce && weightKg === EMPTY_ANSWERS.weightKg);
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!mine) return;
    const timer = setTimeout(() => {
      setMine(false);
      setAsked(true);
    }, (ARRIVE + 2) * 1000);
    return () => clearTimeout(timer);
  }, [mine]);
  const change = (kg: number) => {
    setMine(false);
    set({ weightKg: kg });
    act([{ do: 'kick', to: { squash: kg > weightKg ? -1.2 : 0.9 } }]);
  };
  /** Quem quer perder sem ter o que perder confirma antes de escolher a meta. */
  const go = () => {
    const at = answers.goal === 'perder' ? weightPlace(answers, today) : 'acima';
    if (at === 'acima') next();
    else setPlace(at);
  };
  return (
    <Step eyebrow="É só um número de partida" title="Quanto você pesa hoje?" cta="Esse é meu peso" onCta={go}>
      <Reveal index={2}>
        <Segmented options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={weightUnit} onChange={(v) => set({ weightUnit: v })} />
      </Reveal>
      <View>
        <View style={styles.scaleTop}>
          <LeonSpot
            size={86}
            style={styles.beside}
            cues={[
              { do: 'side', side: 1 }, { do: 'look', x: 0.2, y: 0.9 }, { do: 'face', at: 0.25, face: 'wow' }, { do: 'face', at: 0.9, face: 'happy' }, { do: 'face', at: 2.1, face: 'wide' },
              { do: 'look', at: 2.1, x: 0, y: 0.1 }, { do: 'face', at: 3.6, face: 'calm' }, { do: 'look', at: 3.6, x: 0.2, y: 0.8 },
            ]}
          />
          <View style={styles.saying} pointerEvents="none">
            {mine && <WriteOn text="esse é o meu!" size={24} delay={(ARRIVE + 0.5) * 1000} />}
            {asked && <WriteOn text="e o seu?" size={26} color={color} />}
          </View>
        </View>
        <View style={styles.plate} />
        <View style={styles.foot} />
        <Reveal key={mine ? 'leon' : 'pessoa'} index={mine ? 3 : 0} pop>
          <BigWeight kg={mine ? LEON_KG : weightKg} unit={weightUnit} />
        </Reveal>
      </View>
      <Reveal index={4}>
        <WeightRuler label="peso" kg={weightKg} range={{ min: 35, max: 250 }} unit={weightUnit} color={color} onChange={change} />
      </Reveal>
      {place && place !== 'acima' && (
        <LossDialog
          place={place} color={color} onClose={() => setPlace(null)}
          onPick={(goal) => {
            setPlace(null);
            next({ goal });
          }}
        />
      )}
    </Step>
  );
}

export function TargetStep() {
  const styles = useStyles();
  const { answers, set, next, color } = useStep();
  const { weightKg, weightUnit, goal } = answers;
  const range = targetRange(answers) ?? { min: weightKg, max: weightKg };
  const suggestion = goal === 'perder' ? weightKg - 5 : goal === 'ganhar' ? weightKg + 3 : weightKg;
  const target = clamp(answers.targetKg ?? suggestion, range);
  const diff = target - weightKg;
  const note = diff === 0 ? 'mesmo peso, outro corpo' : `${formatWeight(Math.abs(diff), weightUnit)} ${weightUnit} a ${diff < 0 ? 'menos' : 'mais'}`;
  return (
    <Step eyebrow="E a meta?" title="Em que peso você quer chegar?" cta="Quero chegar lá" onCta={() => next({ targetKg: target })}>
      <Reveal index={2} pop>
        <BigWeight kg={target} unit={weightUnit} />
        <View style={styles.note}>
          <Text style={[styles.noteText, { color }]}>{note}</Text>
        </View>
      </Reveal>
      <Reveal index={3}>
        <WeightRuler label="meta de peso" kg={target} range={range} unit={weightUnit} color={color} onChange={(kg) => set({ targetKg: kg })} />
      </Reveal>
      {goal !== 'ganhar' && (
        <Reveal index={4}>
          <Text style={styles.small}>A régua para no menor peso saudável para a sua altura.</Text>
        </Reveal>
      )}
    </Step>
  );
}

const PACE_LEVELS = [
  { until: 0.4, label: 'Leve', text: 'Mais fácil de manter', tint: 'action' },
  { until: 0.75, label: 'Equilibrado', text: 'Um bom meio-termo', tint: 'gold' },
  { until: 1, label: 'Puxado', text: 'Pede mais disciplina', tint: 'warm' },
] as const;

export function PaceStep() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { answers, set, next, today } = useStep();
  const range = paceRange(answers, ageOn(answers.birth, today));
  const pace = clamp(answers.paceKg ?? Number(((range.min + range.max) / 2).toFixed(1)), range);
  const levelOf = (v: number) => PACE_LEVELS.find((l) => (v - range.min) / (range.max - range.min || 1) <= l.until + 1e-6)!;
  const level = levelOf(pace);
  const color = colors[level.tint];
  const unit = answers.weightUnit;
  const { act } = useLeon();
  const jog = (at: number) => 5 + 11 * ((at - range.min) / (range.max - range.min || 1));
  /** Ele corre sem sair do lugar, na pressa do ritmo escolhido. */
  const change = (v: number) => {
    set({ paceKg: v });
    act([{ do: 'set', to: { walk: 1, jog: jog(v) } }, { do: 'paint', color: colors[levelOf(v).tint], drops: false }]);
  };
  const perWeek = (kg: number) => formatNumber(unit === 'kg' ? kg : kg * LB_PER_KG, 1);
  return (
    <Step eyebrow="No seu tempo" title="Em que ritmo?" cta="Vou nesse ritmo" onCta={() => next({ paceKg: pace })}>
      <LeonSpot size={92} cues={[{ do: 'side', side: 1 }, { do: 'look', x: 0.6, y: 0 }, { do: 'paint', at: 0.1, color }, { do: 'set', at: 0.3, to: { walk: 1, jog: jog(pace) } }]} />
      <Reveal index={3}>
        <Text style={[styles.big, styles.centerText]}>
          {perWeek(pace)}
          <Text style={styles.unit}> {unit}/semana</Text>
        </Text>
        <Text style={[styles.level, { color }]}>{level.label}</Text>
        <Text style={styles.small}>{level.text}</Text>
      </Reveal>
      <Reveal index={4}>
        <Ruler
          key={`${range.min}-${range.max}`}
          label="ritmo por semana"
          {...range}
          step={0.1}
          major={2}
          spacing={30}
          value={pace}
          color={color}
          onChange={change}
          format={perWeek}
        />
      </Reveal>
    </Step>
  );
}

export function ProjectionStep() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { answers, today, color } = useStep();
  const area = useSvgId('area');
  const [result] = useState(() => projection(answers, today));
  if (!result) return <Step title="Tudo certo" cta="Continuar" />;
  const target = answers.targetKg ?? answers.weightKg;
  const losing = target < answers.weightKg;
  const sameYear = result.date.getFullYear() === today.getFullYear();
  const date = formatDay(result.date, !sameYear);
  const curve = losing ? 'M10 20 C70 70 150 118 290 122' : 'M10 122 C80 112 170 70 290 20';
  const weight = (kg: number) => `${formatWeight(kg, answers.weightUnit)} ${answers.weightUnit}`;

  return (
    <Step eyebrow={`Combinado, ${firstName(answers.name)}`} title={`Dá para chegar lá perto de ${date}`} cta="Quero esse caminho">
      <Reveal index={2}>
        <View style={styles.chart} accessible accessibilityLabel={`De ${weight(answers.weightKg)} hoje a ${weight(target)} em ${result.weeks} semanas`}>
          <Svg width={300} height={150} viewBox="0 0 300 150" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id={area} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={0.32} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={`${curve} V145 H10 Z`} fill={`url(#${area})`} />
            <Line x1={10} y1={145} x2={290} y2={145} stroke={colors.cardBorder} strokeWidth={1} strokeDasharray="4 5" />
          </Svg>
          <DrawnStroke d={curve} length={340} width={300} height={150} viewBox="0 0 300 150" color={color} delay={350} duration={1300} />
          <Text style={[styles.chartLabel, { left: 0 }, losing ? { top: -14 } : { top: 92 }]}>{weight(answers.weightKg)}</Text>
          <Reveal delay={1500} pop style={[styles.chartEnd, losing ? { top: 88 } : { top: -16 }]}>
            <Text style={[styles.chartLabelText, { color }]}>{weight(target)}</Text>
          </Reveal>
        </View>
        <View style={styles.axis}>
          <Text style={styles.small}>hoje</Text>
          <Text style={styles.small}>
            {result.weeks} {result.weeks === 1 ? 'semana' : 'semanas'}
          </Text>
        </View>
      </Reveal>
      <WriteOn text="um passo de cada vez" size={24} color={color} delay={1700} />
      <Reveal index={4}>
        <Text style={styles.small}>É uma estimativa, não uma promessa. Fale com um profissional de saúde antes de mudar treino ou alimentação.</Text>
      </Reveal>
    </Step>
  );
}

const useStyles = themed(({ colors }) => ({
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  list: { gap: 10 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, color: colors.textSecondary, textAlign: 'center' },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textSecondary, textAlign: 'center' },
  notice: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary, textAlign: 'center', marginBottom: 6 },
  shapes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  shapeCell: { width: '31%' },
  shape: { alignItems: 'center', paddingVertical: 14, borderRadius: 18, borderWidth: 1.5 },
  climb: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 22 },
  barBox: { width: CLIMBER * 1.25, alignItems: 'center', justifyContent: 'flex-end' },
  climber: { position: 'absolute', left: 0 },
  bar: { width: 34, borderRadius: 12, backgroundColor: colors.divider, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: 34, borderRadius: 12 },
  scaleTop: { alignItems: 'center' },
  /** Um pouco para o lado, para a fala caber na frente dele. */
  beside: { marginRight: 56 },
  saying: { position: 'absolute', right: 0, bottom: 34, width: '38%', alignItems: 'center' },
  plate: { alignSelf: 'center', width: 200, height: 16, borderRadius: 8, backgroundColor: colors.soft },
  foot: { alignSelf: 'center', width: 168, height: 14, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, backgroundColor: colors.glass, marginBottom: 6 },
  big: { fontFamily: fonts.title, fontSize: 56, lineHeight: 66, color: colors.text, alignSelf: 'center', minWidth: 130 },
  unit: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.textSecondary },
  note: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  noteText: { fontFamily: fonts.handwriting, fontSize: 24 },
  level: { fontFamily: fonts.handwriting, fontSize: 28, textAlign: 'center' },
  chart: { width: 300, height: 150, alignSelf: 'center', marginTop: 16 },
  chartLabel: { position: 'absolute', fontFamily: fonts.number, fontSize: 15, color: colors.text },
  chartEnd: { position: 'absolute', right: 0 },
  chartLabelText: { fontFamily: fonts.title, fontSize: 18 },
  axis: { width: 300, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
}));
