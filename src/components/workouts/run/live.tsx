import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/onboarding/controls';
import { LiveMap } from '@/components/map/run-map';
import { Tap } from '@/components/tap';
import { Light } from '@/components/training/light';
import { formatDuration, formatNumber } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { activeMs, averagePace, isPaused, kmPace, kmText, rateText, rateUnit, segments, signalOf, type Signal } from '@/workouts/run';
import { kcalOf } from '@/workouts/calories';
import { LIVE_GAP, liveFonts } from '@/workouts/run-fonts';
import { RUN_KINDS } from '@/workouts/run-kinds';
import type { Run } from '@/workouts/run-store';
import { HoldRing } from './hold-ring';
import { SignalBars } from './signal';

const GPS: Record<Signal, string> = { searching: 'Sem sinal', weak: 'GPS fraco', good: 'GPS bom', strong: 'GPS forte' };

function Side({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Tap style={styles.side} onPress={onPress}>
      <View style={styles.sideIcon}>
        <MaterialCommunityIcons name={icon} size={27} color={colors.text} />
      </View>
      <Text style={styles.label} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Tap>
  );
}

const SAY = { '/km': 'por quilômetro', 'km/h': 'quilômetros por hora' };

/** Sem peso não há conta de calorias: no lugar do número, o caminho para informar. */
function AskWeight() {
  const styles = useStyles();
  return (
    <View style={[styles.stat, styles.low]}>
      <Tap style={styles.ask} onPress={() => router.push('/peso')} accessibilityLabel="Calorias: informar peso" accessibilityHint="A gravação continua">
        <Text style={styles.askText} maxFontSizeMultiplier={1.2}>
          Informar peso
        </Text>
        <Text style={styles.statLabel} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          Calorias
        </Text>
      </Tap>
    </View>
  );
}

/** Um número da corrida. A unidade vai no rótulo, para o número sair maior. */
function Stat({ label, value, unit, say, size }: { label: string; value: string; unit?: string; say?: string; size: number }) {
  const styles = useStyles();
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value === '--' ? 'ainda não medido' : `${value}${say ? ` ${say}` : ''}`}`}>
      <Text style={[styles.value, { fontSize: size, lineHeight: size * 1.18 }]} numberOfLines={1} maxFontSizeMultiplier={1}>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {label}
        {unit && ` (${unit})`}
      </Text>
    </View>
  );
}

type Props = {
  run: Run;
  color: string;
  /** `weight`: falta a pessoa informar o peso. `null`: não deu para ler. */
  weightKg: number | 'weight' | null;
  busy: boolean;
  message: string | null;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onAskFinish: () => void;
  onDiscard: () => void;
  onLeave: () => void;
  onLock: (locked: boolean) => void;
  locked: boolean;
};

/** Gravando: o mapa na tela inteira, com a faixa azul crescendo, e os números embaixo. Sair da tela não para a gravação. */
export function LiveRun({ run, color, weightKg, busy, message, onPause, onResume, onFinish, onAskFinish, onDiscard, onLeave, onLock, locked }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduce = useReduceMotion();
  const { session, track } = run;
  const { kind } = session;
  const { label, word } = RUN_KINDS[kind];
  const paused = isPaused(session);
  const now = useNow(paused ? null : 500);
  const light = lift(color, 0.55);

  const meters = session.distanceM;
  const km = kmText(meters);
  const next = Math.floor(meters / 1000) + 1;
  const left = Math.max(1, Math.ceil(next * 1000 - meters));
  const signal = signalOf(session.accuracy, now - session.seenAt);
  const time = formatDuration(Math.floor(activeMs(session, now) / 1000));
  const pace = rateText(kind, averagePace(session, now));
  const unit = rateUnit(kind);
  const kcal = typeof weightKg === 'number' ? formatNumber(Math.round(kcalOf(session.effort, weightKg))) : '--';
  const { big, small } = liveFonts(window, km, kcal, time);
  const [sheet, setSheet] = useState(340);
  const here = track[track.length - 1];

  return (
    <View style={styles.screen}>
      {here ? (
        <LiveMap
          segments={segments(track)}
          color={color}
          here={here}
          top={insets.top + 60}
          bottom={sheet}
          locked={locked}
          label={`Mapa do percurso, ${km} quilômetros`}
        />
      ) : (
        <>
          <Light color={color} />
          <View style={[styles.waiting, { paddingTop: insets.top + 60, paddingBottom: sheet }]}>
            <Text style={styles.hint}>{paused ? 'O mapa aparece aqui' : 'Esperando o GPS achar você. O tempo já está contando.'}</Text>
          </View>
        </>
      )}
      <View style={[styles.head, { paddingTop: insets.top + 8 }]}>
        {!locked && (
          <Tap style={styles.round} onPress={onLeave} accessibilityLabel="Sair da tela" accessibilityHint={`A ${word} continua gravando`}>
            <MaterialCommunityIcons name="chevron-down" size={27} color={colors.text} />
          </Tap>
        )}
        <View style={styles.name}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {label}
          </Text>
        </View>
        <View style={styles.chip}>
          {paused ? <MaterialCommunityIcons name="pause" size={15} color={light} /> : <SignalBars signal={signal} color={light} />}
          <Text style={styles.chipText}>{paused ? 'Pausada' : GPS[signal]}</Text>
        </View>
      </View>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + 10 }]} onLayout={(e) => setSheet(Math.round(e.nativeEvent.layout.height))}>
        <View style={styles.panel}>
          <View style={styles.row}>
            <Stat size={big} label="Distância" value={km} unit="km" say="quilômetros" />
            {weightKg === 'weight' ? <AskWeight /> : <Stat size={big} label="Calorias" value={kcal} unit="≈ kcal" say="quilocalorias, aproximado" />}
          </View>
          <View style={styles.row}>
            <Stat size={small} label="Tempo" value={time} />
            <Stat size={small} label={kind === 'ride' ? 'Média' : 'Ritmo médio'} value={pace} unit={unit} say={SAY[unit]} />
          </View>
          <View style={styles.bar}>
            <View style={[styles.done, { backgroundColor: color, width: `${(meters % 1000) / 10}%` }]} />
          </View>
          <View style={styles.foot}>
            <Text style={styles.hint}>
              {session.interrupted
                ? `O app fechou e a ${word} pausou sozinha. Toque em Continuar para seguir.`
                : `Faltam ${formatNumber(left)} m para o km ${next}`}
            </Text>
            {/* No primeiro quilômetro, seria o mesmo número da média. */}
            {session.kms.length > 0 && !session.interrupted && (
              <Text style={styles.hint}>
                Neste km: <Text style={styles.this}>{rateText(kind, kmPace(session, now))}</Text>
                {kind === 'ride' && ` ${unit}`}
              </Text>
            )}
          </View>
          {message && (
            <Text style={styles.message} accessibilityRole="alert">
              {message}
            </Text>
          )}
        </View>

        <Animated.View
          key={locked ? 'locked' : 'open'}
          entering={reduce ? undefined : FadeIn.duration(TIME.fade)}
          style={styles.controls}>
          {locked ? (
            <HoldRing icon="lock-open-variant-outline" label="Segure para destravar" onDone={() => onLock(false)} />
          ) : (
            <>
              {paused ? <Side icon="trash-can-outline" label="Descartar" onPress={onDiscard} /> : <Side icon="lock-outline" label="Travar" onPress={() => onLock(true)} />}
              <Tap style={styles.main} onPress={paused ? onResume : onPause} disabled={busy}>
                <View style={[styles.mainIcon, { backgroundColor: color }]}>
                  <MaterialCommunityIcons name={paused ? 'play' : 'pause'} size={52} color={colors.onColor} />
                </View>
                <Text style={styles.label} maxFontSizeMultiplier={1.2}>
                  {paused ? 'Continuar' : 'Pausar'}
                </Text>
              </Tap>
              <View style={styles.beside}>
                <HoldRing icon="flag-checkered" label="Segure para terminar" onDone={onFinish} onTap={onAskFinish} />
              </View>
            </>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  head: { ...column, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: colors.smoke, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, alignItems: 'flex-start' },
  title: { overflow: 'hidden', borderRadius: 19, paddingHorizontal: 15, backgroundColor: colors.smoke, fontFamily: fonts.title, fontSize: 18, lineHeight: 38, color: colors.text },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingLeft: 11, paddingRight: 14, borderRadius: 17, backgroundColor: colors.smoke },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  waiting: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  /** A folha dos números cobre o pé do mapa. */
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 16, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: colors.skyLine, backgroundColor: colors.background,
  },
  panel: { ...column, paddingHorizontal: 22, gap: 6 },
  row: { flexDirection: 'row', gap: LIVE_GAP },
  stat: { flex: 1, minWidth: 0 },
  value: { fontFamily: fonts.title, letterSpacing: -0.5, color: colors.text, fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.sky },
  bar: { height: 7, borderRadius: 5, marginTop: 6, backgroundColor: colors.skyTrack, overflow: 'hidden' },
  done: { height: 7, borderRadius: 5 },
  foot: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 },
  this: { fontFamily: fonts.bodyMedium, color: colors.text, fontVariant: ['tabular-nums'] },
  low: { justifyContent: 'flex-end' },
  ask: { minHeight: MIN_TOUCH, justifyContent: 'flex-end' },
  askText: { fontFamily: fonts.title, fontSize: 19, lineHeight: 26, marginBottom: 8, color: colors.text, textDecorationLine: 'underline' },
  hint: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.sky },
  message: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.danger, marginTop: 4 },
  controls: { ...column, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 22, paddingTop: 12, minHeight: 134 },
  /** Os menores ficam na altura do meio do botão grande. */
  beside: { marginTop: 15 },
  side: { width: 92, alignItems: 'center', gap: 7, marginTop: 15 },
  sideIcon: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.skyHigh, alignItems: 'center', justifyContent: 'center' },
  main: { width: 94, alignItems: 'center', gap: 6 },
  mainIcon: { width: 94, height: 94, borderRadius: 47, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.sky, textAlign: 'center' },
}));
