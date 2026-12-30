import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ExpandHint, RouteExplorer } from '@/components/map/route-explorer';
import { RoutePhoto } from '@/components/map/route-photo';
import { Pressable } from '@/components/pressable';
import { Sheet, SheetScroll } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { BodyMap } from '@/components/workouts/body-map';
import { MoveFigure } from '@/components/workouts/move-figure';
import { RecordsCard } from '@/components/workouts/records-card';
import { SplitsCard } from '@/components/workouts/run/splits-card';
import { musclesOf, numbersOf, type Attachment } from '@/feed/post';
import { decodePolyline } from '@/lib/geo';
import { afterWindow } from '@/lib/leave';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { comboText, count } from '@/workouts/describe';
import { exerciseText } from '@/workouts/plans';
import type { SetRecord } from '@/workouts/records';
import { kcalText, type Calories } from '@/workouts/use-burned';
import { workoutIcon } from './workout-chip';

const FIGURE = 60;

/** Um exercício, com o manequim dele dentro do aro. */
function Row({ name, side, note, color, index }: { name: string; side: string; note: string | null; color: string; index: number }) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const known = findExercise(name);
  return (
    <Animated.View entering={reduce || index > 9 ? undefined : FadeInDown.duration(240).delay(80 + index * 35)} style={styles.row} accessible accessibilityLabel={[name, side, note].filter(Boolean).join('. ')}>
      <View style={[styles.figure, { borderColor: color }]}>
        {known ? (
          <MoveFigure id={known.id} color={color} size={FIGURE} />
        ) : (
          <MaterialCommunityIcons name="dumbbell" size={20} color={color} />
        )}
      </View>
      <View style={styles.words}>
        <Text style={styles.name} numberOfLines={2}>
          {name}
        </Text>
        {note && <Text style={styles.note}>{note}</Text>}
      </View>
      {side !== '' && <Text style={styles.side}>{side}</Text>}
    </Animated.View>
  );
}

/** `plans`: já copiou, ou não cabe mais ficha; o botão leva para elas. */
export type Copy = { state: 'idle' | 'busy' | 'plans'; message: string | null; onPress: () => void; onPlans: () => void };
type Props = {
  attachment: Attachment;
  color: string;
  /** Na musculação dos outros: leva para as minhas fichas. */
  copy?: Copy;
  /** Só no treino da própria pessoa: o que não vai no post. */
  own?: { calories: Calories; records: SetRecord[] };
  /** Na hora de postar: a chave do mapa. */
  children?: ReactNode;
  onClose: () => void;
};

function Stat({ value, label, color, said = `${label}: ${value}` }: { value: string; label: string; color: string; said?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat} accessible accessibilityLabel={said}>
      <Text style={[styles.value, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.2}>
        {value}
      </Text>
      <Text style={styles.label} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </View>
  );
}

/** Sem o peso não há conta: no lugar do número, o caminho para informar. */
function CaloriesStat({ calories, color, onWeight }: { calories: Calories; color: string; onWeight: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  if (calories !== 'weight') {
    const said = calories ? `Calorias: ${calories.estimated ? 'cerca de ' : ''}${calories.kcal}. Só você vê` : 'Calorias: sem registro';
    return <Stat value={kcalText(calories)} label="kcal" color={colors.text} said={said} />;
  }
  return (
    <Pressable style={({ pressed }) => [styles.stat, pressed && styles.pressed]} hitSlop={8} onPress={onWeight} accessibilityRole="button" accessibilityLabel="Informar o peso para calcular as calorias">
      <Text style={styles.value} maxFontSizeMultiplier={1.2}>
        – kcal
      </Text>
      <Text style={[styles.label, styles.ask, { color }]} maxFontSizeMultiplier={1.2}>
        informar peso
      </Text>
    </Pressable>
  );
}

/** O treino inteiro de um post. Na corrida, o mapa vem primeiro e abre na tela inteira; nos outros, os números, o corpo pintado e os exercícios. */
export function WorkoutSheet({ attachment, color, copy, own, children, onClose }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const window = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [exploring, setExploring] = useState(false);
  const segments = useMemo(() => attachment.route.map(decodePolyline), [attachment.route]);
  const numbers = numbersOf(attachment);
  const light = lift(color, 0.25);
  const muscles = Object.fromEntries([...musclesOf(attachment)].map(([m, level]) => [m, { color, level }]));
  const body = Object.keys(muscles).length > 0;
  const rows =
    attachment.modality === 'gym'
      ? attachment.exercises.map((e, i) => ({ name: e.name, side: exerciseText('gym', e), note: [comboText(attachment.exercises, i), e.drops?.some((n) => n > 0) ? 'Com drop-set' : null].filter(Boolean).join(' · ') || null }))
      : attachment.moves.map((m) => {
          const [, reps, name] = /^(\d+) (.+)$/.exec(m) ?? [];
          return { name: name ?? m, side: reps ? `${reps}×` : '', note: null };
        });
  const title = attachment.title || 'Treino';
  // Os dois lados iguais: o título fica no meio.
  const end = copy ? 84 : MIN_TOUCH - 10;
  const header = (
    <View style={styles.header}>
      <View style={{ width: end }}>
        <Tap style={styles.close} onPress={onClose} accessibilityLabel="Fechar o treino">
          <MaterialCommunityIcons name="close" size={22} color={colors.text} />
        </Tap>
      </View>
      <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
        {title}
      </Text>
      <View style={[styles.right, { width: end }]}>
        {copy && (
          <Tap onPress={copy.state === 'idle' ? copy.onPress : copy.onPlans} disabled={copy.state === 'busy'} hitSlop={8} accessibilityLabel={copy.state === 'idle' ? 'Usar este treino como ficha' : 'Ver minhas fichas'}>
            <View style={[styles.use, { borderColor: color }, copy.state !== 'plans' && { backgroundColor: color }]}>
              {copy.state === 'busy' ? (
                <ActivityIndicator size="small" color={colors.onColor} />
              ) : (
                <Text style={[styles.useText, copy.state === 'plans' && { color: light }]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {copy.state === 'plans' ? 'Fichas' : 'Usar'}
                </Text>
              )}
            </View>
          </Tap>
        )}
      </View>
    </View>
  );
  return (
    <Sheet
      visible
      title={title}
      color={color}
      onClose={onClose}
      header={header}
      over={
        exploring
          ? {
              view: (
                <RouteExplorer
                  segments={segments}
                  color={color}
                  title={title}
                  numbers={own?.calories && own.calories !== 'weight' ? [...numbers, { value: kcalText(own.calories), label: 'kcal' }] : numbers}
                  trimmed
                  onClose={() => setExploring(false)}
                />
              ),
              onClose: () => setExploring(false),
            }
          : null
      }>
      <SheetScroll style={{ maxHeight: window.height * 0.68 }} contentContainerStyle={styles.content} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {copy?.message && (
          <Text style={styles.message} accessibilityRole="alert">
            {copy.message}
          </Text>
        )}
        {attachment.route.length > 0 && width > 0 && (
          <Tap style={styles.map} onPress={() => setExploring(true)} accessibilityLabel="Abrir o mapa na tela inteira">
            <RoutePhoto route={attachment.route} color={color} width={width} height={Math.round(width * 0.6)} />
            <ExpandHint />
          </Tap>
        )}
        <View style={styles.top}>
          <View style={styles.numbers}>
            {numbers.map((n, i) => (
              <Stat key={n.label} {...n} color={i === 0 ? light : colors.text} />
            ))}
            {own && (
              <CaloriesStat
                calories={own.calories}
                color={light}
                onWeight={() => {
                  onClose();
                  afterWindow(() => router.push('/peso'));
                }}
              />
            )}
          </View>
          {body && (
            <View style={styles.bodies} accessible accessibilityRole="image" accessibilityLabel="Músculos trabalhados no treino">
              <BodyMap side="front" height={104} colored={muscles} cascade />
              <BodyMap side="back" height={104} colored={muscles} cascade />
            </View>
          )}
        </View>
        {children}
        {attachment.splits.length > 0 && <SplitsCard kind={attachment.kind ?? 'run'} splits={attachment.splits} color={color} />}
        {own && <RecordsCard records={own.records} color={color} />}
        {rows.length > 0 && (
          <View>
            <View style={styles.heading}>
              <MaterialCommunityIcons name={workoutIcon(attachment)} size={16} color={light} />
              <Text style={[styles.headingText, { color: light }]}>
                {count(rows.length, attachment.modality === 'crossfit' ? 'movimento' : 'exercício', attachment.modality === 'crossfit' ? 'movimentos' : 'exercícios')}
              </Text>
            </View>
            {rows.map((r, i) => (
              <Row key={i} {...r} color={color} index={i} />
            ))}
          </View>
        )}
      </SheetScroll>
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  right: { alignItems: 'flex-end' },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, marginLeft: -11, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 18, lineHeight: 23, color: colors.text, textAlign: 'center' },
  use: { minWidth: 72, height: 34, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  useText: { fontFamily: fonts.title, fontSize: 14.5, lineHeight: 19, color: colors.onColor },
  content: { gap: 16, paddingBottom: 8 },
  message: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.soft },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  /** Dois a dois, sempre alinhados. */
  numbers: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  stat: { width: '50%', paddingRight: 8 },
  pressed: { opacity: 0.6 },
  ask: { fontFamily: fonts.bodySemiBold },
  value: { fontFamily: fonts.title, fontSize: 22, lineHeight: 27, color: colors.text, fontVariant: ['tabular-nums'] },
  label: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 16, color: colors.textSecondary },
  bodies: { flexDirection: 'row', gap: 6 },
  map: { borderRadius: 18, overflow: 'hidden' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  headingText: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: MIN_TOUCH + 20 },
  figure: { width: FIGURE, height: FIGURE, borderRadius: FIGURE / 2, borderWidth: 1.5, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  words: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  note: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  side: { fontFamily: fonts.title, fontSize: 15, color: colors.soft, fontVariant: ['tabular-nums'] },
}));
