import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect, router, useIsFocused, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, type IconName } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { EditSheet } from '@/components/sports/edit-sheet';
import { Scene } from '@/components/sports/scene';
import { SportFigure } from '@/components/sports/sport-figure';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { formatNumber } from '@/lib/format';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { formatHours } from '@/profile/stats';
import { celebrate } from '@/profile/streak-show';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { EFFORTS, heroOf, MORE_SPORTS, newSport, rowPace, SET_COUNT, setKeys, sportData, swimMeters, toSportId, type SportForm, type SportId } from '@/workouts/more-sports';
import { newId, saveWorkout } from '@/workouts/save';
import { editOf, type Target } from '@/workouts/sport-edit';

const SIDE = 16;
const MAX_WIDTH = 560;
/** Em tela baixa o boneco para de encolher aqui, e a página rola. */
const MIN_FIGURE = 170;
const HEADER = 52;
/** O espaço embaixo dos pés do boneco. */
const FEET = 6;

type LineProps = { icon: IconName; label: string; value: string | null; color: string; first?: boolean; effort?: number | null; onPress?: () => void };

/** Uma linha da lista: o que é, à esquerda, e o valor, à direita. Tocar abre a roda. Sem `onPress`, o app é que faz a conta. */
function Line({ icon, label, value, color, first, effort, onPress }: LineProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      style={({ pressed }) => [styles.line, !first && styles.ruled, pressed && styles.pressed]}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label}: ${value ?? 'escolher'}`}>
      <MaterialCommunityIcons name={icon} size={22} color={color} />
      <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
      {effort !== undefined && (
        <View style={styles.bars}>
          {EFFORTS.map((e, i) => (
            <View key={e} style={[styles.bar, { height: 7 + i * 3.2 }, effort !== null && i <= effort && { backgroundColor: color }]} />
          ))}
        </View>
      )}
      <Text style={[styles.value, value === null && styles.empty]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {value ?? 'Escolher'}
      </Text>
      <View style={styles.turn}>{onPress && <MaterialCommunityIcons name="unfold-more-horizontal" size={17} color={colors.placeholder} />}</View>
    </Pressable>
  );
}

/** O número grande do meio da tela: o placar, os sets, a distância ou a conta do que se faz naquele esporte. */
function Hero({ id, form, onEdit }: { id: SportId; form: SportForm; onEdit: (t: Target) => void }) {
  const styles = useStyles();
  const { nums } = form;
  const hero = heroOf(id, form.picks);
  if (hero.kind === 'sets') {
    const sets = Array.from({ length: SET_COUNT }, (_, i) => setKeys(i).map((k) => nums[k] ?? 0));
    return (
      <View style={styles.table}>
        <View style={styles.sides}>
          {['Eu', 'Rival'].map((who) => (
            <Text key={who} style={styles.side} maxFontSizeMultiplier={1.2}>
              {who}
            </Text>
          ))}
        </View>
        {sets.map(([us, them], i) => (
          <Tap key={i} style={styles.set} onPress={() => onEdit({ set: i })} accessibilityLabel={`${i + 1}º set: ${us} a ${them}. Mudar`}>
            <Text style={styles.setName} maxFontSizeMultiplier={1.2}>
              {i + 1}º set
            </Text>
            {[[us, them], [them, us]].map(([mine, other], j) => (
              <Text key={j} style={[styles.setNumber, mine <= other && styles.dim]} maxFontSizeMultiplier={1.1}>
                {mine}
              </Text>
            ))}
          </Tap>
        ))}
      </View>
    );
  }
  if (hero.kind === 'versus') {
    const [us, them] = [nums.us ?? 0, nums.them ?? 0];
    const [mine, other] = hero.labels;
    const untouched = nums.us === undefined && nums.them === undefined;
    return (
      <Tap style={styles.versus} onPress={() => onEdit('hero')} accessibilityLabel={`${mine} ${us}, ${other} ${them}. Mudar`}>
        {[[us, mine] as const, [them, other] as const].map(([n, who]) => (
          <View key={who} style={styles.team}>
            <Text style={[styles.big, untouched && styles.dim]} maxFontSizeMultiplier={1.1}>
              {n}
            </Text>
            <Text style={styles.under} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {who}
            </Text>
          </View>
        ))}
        <Text style={styles.times} aria-hidden>
          x
        </Text>
      </Tap>
    );
  }
  const [value, word] = ((): [string, string] => {
    if (hero.kind === 'time') return [formatHours(form.durationS), hero.word];
    if (hero.kind === 'count') return [formatNumber(nums[hero.num] ?? 0), hero.word[nums[hero.num] === 1 ? 0 : 1]];
    return [formatNumber(hero.kind === 'pool' ? swimMeters(nums) : (nums.meters ?? 0)), 'metros'];
  })();
  return (
    <Tap style={styles.one} onPress={() => onEdit('hero')} accessibilityLabel={`${value} ${word}. Mudar`}>
      <Text style={[styles.big, value === '0' && styles.dim]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>
        {value}
      </Text>
      <Text style={styles.under} maxFontSizeMultiplier={1.2}>
        {word}
      </Text>
    </Tap>
  );
}

/** Só quando os treinos chegam: o registro novo repete as escolhas do último daquele esporte. */
function Register({ id, history, known }: { id: SportId; history: Activity[]; /** A lista de treinos chegou inteira. */ known: boolean }) {
  const { colors, sports } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const { user } = useAuth();
  const demo = useDemo();
  const clock = useMoveClock(useIsFocused());
  const { label, fields } = MORE_SPORTS[id];
  const color = sports[id];
  const [form, setForm] = useState(() => newSport(id, history.find((a) => a.sport?.id === id)));
  const [target, setTarget] = useState<Target | null>(null);
  // O id nasce com a tela: tentar de novo depois de uma falha grava por cima, sem duplicar.
  const [workoutId] = useState(newId);
  const [saving, setSaving] = useState<'save' | 'post' | null>(null);
  const [failed, setFailed] = useState(false);
  const [room, setRoom] = useState(0);
  const width = Math.min(window.width, MAX_WIDTH);
  const head = insets.top + HEADER;

  const save = async (how: 'save' | 'post') => {
    if (demo) return notify('Os dados de exemplo estão ligados: nada é salvo.', { bad: true });
    if (!user) return;
    setSaving(how);
    setFailed(false);
    const saved: Omit<Activity, 'id'> = {
      modality: 'sport', title: label, startAt: new Date(Date.now() - form.durationS * 1000), durationS: form.durationS, calories: null,
      run: null, sets: [], wod: null, moves: [], sport: sportData(id, form),
    };
    try {
      await saveWorkout(user.uid, workoutId, saved);
      const next: Href = how === 'post' ? { pathname: '/novo-post', params: { tipo: 'sport', treino: workoutId } } : '/treinos';
      if (!known || !celebrate(history, { id: workoutId, ...saved }, next)) {
        if (how === 'save') notify('Treino salvo');
        router.dismissTo(next);
      }
    } catch {
      setFailed(true);
      setSaving(null);
    }
  };

  const pace = id === 'remo' ? rowPace(form.nums.meters ?? 0, form.durationS) : null;
  return (
    <View style={styles.screen}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.page} bounces={false} overScrollMode="never">
        <View style={[styles.stage, { minHeight: head + MIN_FIGURE }]} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
          {room > 0 && (
            <>
              <Scene id={id} color={color} width={window.width} height={room} clear={head} />
              <View style={[styles.figure, { top: head }]}>
                <SportFigure id={id} color={color} width={width - 28} height={room - head - FEET} clock={clock} />
              </View>
            </>
          )}
        </View>
        <View style={styles.body}>
          <Hero id={id} form={form} onEdit={setTarget} />
          <View style={styles.list}>
            {fields.map((f, i) => (
              <Line
                key={f.label} first={i === 0} icon={f.icon} label={f.label} color={color} onPress={() => setTarget({ field: i })}
                value={'pick' in f ? (form.picks[f.pick] ?? null) : form.nums[f.num] !== undefined ? f.text(form.nums[f.num] ?? 0) : f.values[0] === 0 ? '0' : null}
              />
            ))}
            {id === 'remo' && <Line icon="speedometer" label="Ritmo" color={color} value={pace ?? '–'} />}
            {heroOf(id, form.picks).kind !== 'time' && <Line icon="clock-outline" label="Tempo" color={color} value={formatHours(form.durationS)} onPress={() => setTarget('time')} />}
            <Line icon="fire" label="Como foi" color={color} effort={form.effort} value={form.effort === null ? null : EFFORTS[form.effort]} onPress={() => setTarget('effort')} />
          </View>
          {failed && (
            <Text style={[card.text, styles.failed]} accessibilityRole="alert">
              Não deu para salvar. Confira a internet e tente de novo.
            </Text>
          )}
        </View>
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Tap style={styles.save} onPress={() => save('save')} disabled={saving !== null} accessibilityState={{ busy: saving === 'save' }}>
          <Text style={styles.saveText}>{saving === 'save' ? 'Salvando…' : 'Salvar'}</Text>
        </Tap>
        <View style={styles.post}>
          <Cta label="Postar" color={color} busy={saving === 'post'} disabled={saving === 'save'} onPress={() => save('post')} />
        </View>
      </View>
      <View style={[styles.head, { top: insets.top }]}>
        <Pressable style={styles.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/mais-esportes'))} accessibilityRole="button" accessibilityLabel="Voltar">
          <MaterialCommunityIcons name="chevron-left" size={30} color={colors.text} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
      </View>
      {target !== null && (
        <EditSheet
          edit={editOf(id, form, target)}
          color={color}
          onClose={() => setTarget(null)}
          onDone={(chosen) => {
            setForm((was) => ({ ...was, ...editOf(id, was, target).apply(chosen) }));
            setTarget(null);
          }}
        />
      )}
    </View>
  );
}

/** Um dos outros esportes: o boneco fazendo o gesto, um número grande e poucas linhas. Cada uma abre a roda. */
export default function EsporteScreen() {
  const styles = useStyles();
  const id = toSportId(useLocalSearchParams<{ id: string }>().id);
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  if (!id) return <Redirect href="/mais-esportes" />;
  if (activities.status === 'loading') return <View style={styles.screen} />;
  return <Register key={id} id={id} history={activities.status === 'ready' ? activities.value : []} known={activities.status === 'ready'} />;
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  page: { flexGrow: 1, width: '100%' },
  stage: { flexGrow: 1 },
  figure: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  head: { position: 'absolute', left: 6, right: 16, height: HEADER, flexDirection: 'row', alignItems: 'center', pointerEvents: 'box-none' },
  back: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  title: { flexShrink: 1, fontFamily: fonts.title, fontSize: 27, lineHeight: 34, letterSpacing: -0.4, color: colors.text },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: SIDE },

  big: { fontFamily: fonts.title, fontSize: 70, lineHeight: 76, letterSpacing: -2, textAlign: 'center', color: colors.text, fontVariant: ['tabular-nums'] },
  dim: { color: colors.placeholder },
  under: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, textAlign: 'center', color: colors.textSecondary },
  versus: { flexDirection: 'row', justifyContent: 'center', gap: 44, paddingVertical: 10 },
  team: { width: 130 },
  times: { position: 'absolute', left: 0, right: 0, top: 34, textAlign: 'center', fontFamily: fonts.title, fontSize: 26, lineHeight: 34, color: colors.placeholder },
  one: { alignItems: 'center', paddingVertical: 10 },
  table: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 10 },
  sides: { justifyContent: 'flex-end', marginRight: 10 },
  side: { height: 48, fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 48, color: colors.textSecondary },
  set: { width: 72, alignItems: 'center' },
  setName: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  setNumber: { height: 48, fontFamily: fonts.title, fontSize: 40, lineHeight: 48, color: colors.text, fontVariant: ['tabular-nums'] },

  list: { borderRadius: 24, borderCurve: 'continuous', paddingLeft: 16, paddingRight: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 49 },
  ruled: { borderTopWidth: 1, borderTopColor: colors.divider },
  pressed: { opacity: 0.6 },
  label: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.soft },
  value: { flexShrink: 1, fontFamily: fonts.title, fontSize: 18, color: colors.text, fontVariant: ['tabular-nums'] },
  empty: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.textSecondary },
  turn: { width: 17, marginLeft: -5 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 5, borderRadius: 2, backgroundColor: colors.thread },
  failed: { textAlign: 'center', marginTop: 10 },

  actions: { flexDirection: 'row', gap: 10, paddingTop: 14, paddingHorizontal: SIDE, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  save: { minWidth: 124, minHeight: 56, paddingHorizontal: 18, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.raised },
  saveText: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
  post: { flex: 1 },
}));
