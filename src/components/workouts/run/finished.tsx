import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ActivityIndicator, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RouteCard } from '@/components/map/route-explorer';
import { ShareUp } from '@/components/feed/icons';
import { TailUnderline, WriteOn } from '@/components/onboarding/handwriting';
import { TextButton } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { Light } from '@/components/training/light';
import { formatDuration, formatNumber } from '@/lib/format';
import type { Activity } from '@/profile/types';
import { fonts, themed, useTheme } from '@/theme';
import { relativeDay } from '@/workouts/describe';
import { activeMs, averagePace, elevation, isFastestKm, isLongest, kmText, rateText, rateUnit, runActivity, segments, splits } from '@/workouts/run';
import { finishedFonts } from '@/workouts/run-fonts';
import { RUN_KINDS } from '@/workouts/run-kinds';
import type { Run } from '@/workouts/run-store';
import { kcalText, useBurned } from '@/workouts/use-burned';
import { SplitsCard } from './splits-card';

const hour = (ms: number) => {
  const d = new Date(ms);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};

type Props = { uid: string | undefined; run: Run; history: Activity[]; color: string; sending: boolean; demo: boolean; onRetry: () => void; onDone: () => void; onPost: () => void; onShare: () => void };

/** Fim da corrida, da caminhada ou da pedalada. Ela já se salvou: a pessoa só olha e sai. */
export function Finished({ uid, run, history, color, sending, demo, onRetry, onDone, onPost, onShare }: Props) {
  const { lift } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { session, track } = run;
  const { kind } = session;
  const { word } = RUN_KINDS[kind];
  const end = session.endedAt ?? session.seenAt;
  const light = lift(color, 0.42);
  const kms = splits(session);
  // Depois de salva, ela mesma entra no histórico.
  const others = history.filter((a) => a.id !== session.id);
  const km = kmText(session.distanceM);
  const time = formatDuration(activeMs(session, end) / 1000);
  const pace = rateText(kind, averagePace(session, end));
  const calories = useBurned(uid, { id: session.id, ...runActivity(session) });
  const height = elevation(session);
  const more = [
    ...(calories && calories !== 'weight' ? [{ label: 'Calorias', value: kcalText(calories), unit: 'kcal' }] : []),
    ...(height ? [{ label: 'Elevação', value: formatNumber(height.gain), unit: 'm' }, { label: 'Elevação média', value: formatNumber(height.mean), unit: 'm' }] : []),
  ];
  const longest = isLongest(kind, session.distanceM, others);
  const { main, other } = finishedFonts(width, [km, time, pace]);
  const status = demo
    ? { icon: 'test-tube', text: `Dados de exemplo ligados: a ${word} fica só neste aparelho` } as const
    : session.saved
      ? { icon: 'check', text: 'Já está salva' } as const
      : { icon: 'cloud-off-outline', text: 'Guardada neste aparelho. Ela sobe para a sua conta quando a internet voltar' } as const;

  return (
    <View style={styles.screen}>
      <Light color={color} />
      <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={[styles.content, { paddingTop: 18 }]}>
        <View>
          <Text style={styles.title} accessibilityRole="header">
            {runActivity(session).title}
          </Text>
          <Text style={styles.when}>
            {relativeDay(new Date(session.startedAt), new Date(end))}, das {hour(session.startedAt)} às {hour(end)}
          </Text>
        </View>
        <View style={[styles.route, longest && styles.below]}>
          {track.length > 1 ? (
            <RouteCard
              segments={segments(track)}
              color={color}
              title={runActivity(session).title}
              numbers={[{ label: 'km', value: km }, { label: 'tempo', value: time }, { label: rateUnit(kind), value: pace }]}
            />
          ) : (
            <Text style={styles.empty}>O GPS não achou pontos suficientes para mostrar o percurso.</Text>
          )}
          {longest && (
            <View style={styles.longest}>
              <WriteOn text="a mais longa!" size={31} delay={500} />
              <TailUnderline width={112} color={color} delay={850} />
            </View>
          )}
        </View>
        <View style={styles.numbers}>
          <View>
            <Text style={styles.label}>Distância</Text>
            <Text style={[styles.value, { fontSize: main }]} maxFontSizeMultiplier={1.1}>
              {km}
              <Text style={styles.unit}> km</Text>
            </Text>
          </View>
          <View>
            <Text style={styles.label}>Tempo</Text>
            <Text style={[styles.value, { fontSize: other }]} maxFontSizeMultiplier={1.1}>
              {time}
            </Text>
          </View>
          <View>
            <Text style={styles.label}>{kind === 'ride' ? 'Média' : 'Ritmo'}</Text>
            <Text style={[styles.value, { fontSize: other }]} maxFontSizeMultiplier={1.1}>
              {pace}
              <Text style={styles.unit}> {rateUnit(kind)}</Text>
            </Text>
          </View>
        </View>
        {more.length > 0 && (
          <View style={[styles.numbers, styles.more]}>
            {more.map(({ label, value, unit }) => (
              <View key={label}>
                <Text style={styles.label}>{label}</Text>
                <Text style={[styles.value, { fontSize: other }]} maxFontSizeMultiplier={1.1}>
                  {value}
                  <Text style={styles.unit}> {unit}</Text>
                </Text>
              </View>
            ))}
          </View>
        )}
        <SplitsCard kind={kind} splits={kms} color={color} record={isFastestKm(kind, kms, others)} />
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.status} accessibilityLiveRegion="polite">
          {sending ? <ActivityIndicator size="small" color={light} /> : <MaterialCommunityIcons name={status.icon} size={18} color={light} />}
          <Text style={styles.statusText}>{sending ? `Salvando a ${word}` : status.text}</Text>
        </View>
        {!sending && !session.saved && !demo && <TextButton label="Tentar salvar agora" onPress={onRetry} />}
        {/* Só depois de salva: as duas telas buscam a atividade no histórico. */}
        {session.saved && !demo && (
          <View style={styles.outside}>
            <View style={styles.half}>
              <Tap style={[styles.post, { borderColor: color }]} onPress={onPost}>
                <MaterialCommunityIcons name="lightning-bolt" size={20} color={light} />
                <Text style={styles.postText}>Postar</Text>
              </Tap>
            </View>
            <View style={styles.half}>
              <Tap style={[styles.post, { borderColor: color }]} onPress={onShare}>
                <ShareUp size={20} color={light} />
                <Text style={styles.postText}>Compartilhar</Text>
              </Tap>
            </View>
          </View>
        )}
        <Tap style={[styles.done, { backgroundColor: color }]} onPress={onDone}>
          <Text style={styles.doneText}>Concluir</Text>
        </Tap>
      </View>
    </View>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { ...column, flexGrow: 1, paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
  title: { fontFamily: fonts.title, fontSize: 25, lineHeight: 32, color: colors.text, marginLeft: 4 },
  when: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.sky, marginLeft: 4 },
  route: { flexGrow: 1, height: 240, justifyContent: 'center' },
  /** Abre lugar para a frase em cima do percurso. */
  below: { height: 276, paddingTop: 48 },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.sky, textAlign: 'center', paddingHorizontal: 40 },
  longest: { position: 'absolute', left: 4, top: 0, transform: [{ rotate: '-4deg' }] },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, paddingHorizontal: 4 },
  more: { justifyContent: 'flex-start', columnGap: 22 },
  label: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.sky },
  value: { fontFamily: fonts.title, lineHeight: 50, color: colors.text, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sky },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 24 },
  statusText: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 18, color: colors.sky, textAlign: 'center' },
  /** Um embaixo do outro quando a letra do celular é grande. */
  outside: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  half: { flexGrow: 1 },
  post: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, minHeight: 52, borderRadius: 26, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  postText: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22, color: colors.text },
  done: { minHeight: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontFamily: fonts.title, fontSize: 20, lineHeight: 26, color: colors.onColor },
}));
