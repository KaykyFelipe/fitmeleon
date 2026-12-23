import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { Light } from '@/components/training/light';
import { formatDuration } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { colors, fonts, mix, MIN_TOUCH, TIME } from '@/theme';
import { activeMs, averagePace, isPaused, kmPace, kmText, paceText, segments, signalOf, type Signal } from '@/workouts/run';
import type { Run } from '@/workouts/run-store';
import { HoldRing } from './hold-ring';
import { RouteTail } from './route-tail';
import { SignalBars } from './signal';

const GPS: Record<Signal, string> = { searching: 'Sem sinal', weak: 'GPS fraco', good: 'GPS bom', strong: 'GPS forte' };

function Side({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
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

function Stat({ label, value, unit, size }: { label: string; value: string; unit?: string; size: number }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value === '--' ? 'ainda não medido' : value}${unit && value !== '--' ? ' por quilômetro' : ''}`}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.stat, { fontSize: size }]} maxFontSizeMultiplier={1.1}>
        {value}
        {unit && <Text style={styles.unit}> {unit}</Text>}
      </Text>
    </View>
  );
}

type Props = {
  run: Run;
  color: string;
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

/** Correndo: a distância é o que se lê de relance. Sair da tela não para a corrida. */
export function LiveRun({ run, color, busy, message, onPause, onResume, onFinish, onAskFinish, onDiscard, onLeave, onLock, locked }: Props) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduce = useReduceMotion();
  const [room, setRoom] = useState(0);
  const { session, track } = run;
  const paused = isPaused(session);
  const now = useNow(paused ? null : 500);
  const light = mix(color, '#ffffff', 0.55);

  const meters = session.distanceM;
  const km = kmText(meters);
  const next = Math.floor(meters / 1000) + 1;
  const left = Math.max(1, Math.ceil(next * 1000 - meters));
  const signal = signalOf(session.accuracy, now - session.seenAt);
  // A vírgula ocupa meia letra. O número precisa caber na largura e, em celular baixo, deixar lugar para o percurso.
  const big = Math.min(136, (room - 58) / ((km.length - 0.5) * 0.6), window.height * 0.17);

  const time = formatDuration(Math.floor(activeMs(session, now) / 1000));
  // Depois de uma hora, o tempo ganha duas casas.
  const small = Math.min(29, room * (time.length > 5 ? 0.077 : 0.085));

  return (
    <View style={styles.screen}>
      <Light color={color} />
      <View style={[styles.head, { paddingTop: insets.top + 8 }]}>
        {!locked && (
          <Tap style={styles.round} onPress={onLeave} accessibilityLabel="Sair da tela" accessibilityHint="A corrida continua gravando">
            <MaterialCommunityIcons name="chevron-down" size={27} color={colors.text} />
          </Tap>
        )}
        <Text style={[styles.title, locked && styles.titleAlone]} numberOfLines={1} accessibilityRole="header">
          Corrida livre
        </Text>
        <View style={styles.chip}>
          {paused ? <MaterialCommunityIcons name="pause" size={15} color={light} /> : <SignalBars signal={signal} color={light} />}
          <Text style={styles.chipText}>{paused ? 'Pausada' : GPS[signal]}</Text>
        </View>
      </View>

      <View style={styles.route}>
        {track.length > 0 ? (
          <RouteTail segments={segments(track)} color={color} runner={paused ? 'paused' : 'moving'} label={`Desenho do percurso, ${km} quilômetros`} />
        ) : (
          <View style={styles.waiting}>
            <Text style={styles.hint}>{paused ? 'O percurso aparece aqui' : 'Esperando o GPS achar você. O tempo já está contando.'}</Text>
          </View>
        )}
      </View>

      <View style={styles.panel} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
        {room > 0 && (
          <Text style={[styles.distance, { fontSize: big, lineHeight: big * 1.02 }]} numberOfLines={1} maxFontSizeMultiplier={1} accessibilityLabel={`${km} quilômetros`}>
            {km}
            <Text style={[styles.km, { color: light }]}> km</Text>
          </Text>
        )}
        <View style={styles.stats}>
          <Stat size={small} label="Tempo" value={time} />
          <Stat size={small} label="Ritmo médio" value={paceText(averagePace(session, now))} unit="/km" />
          <Stat size={small} label="Neste km" value={paceText(kmPace(session, now))} unit="/km" />
        </View>
        <View style={styles.bar}>
          <View style={[styles.done, { backgroundColor: color, width: `${(meters % 1000) / 10}%` }]} />
        </View>
        <Text style={styles.hint}>
          {session.interrupted
            ? 'O app fechou e a corrida pausou sozinha. Toque em Continuar para seguir.'
            : `Faltam ${left.toLocaleString('pt-BR')} m para o km ${next}`}
        </Text>
        {message && (
          <Text style={styles.message} accessibilityRole="alert">
            {message}
          </Text>
        )}
      </View>

      <Animated.View
        key={locked ? 'locked' : 'open'}
        entering={reduce ? undefined : FadeIn.duration(TIME.fade)}
        style={[styles.controls, { paddingBottom: insets.bottom + 18 }]}>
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
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  head: { ...column, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 21, lineHeight: 28, color: colors.text },
  titleAlone: { marginLeft: 10, lineHeight: MIN_TOUCH },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingLeft: 10, paddingRight: 13, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.09)' },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  route: { ...column, flex: 1, minHeight: 110 },
  waiting: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  panel: { ...column, paddingHorizontal: 24 },
  distance: { fontFamily: fonts.title, letterSpacing: -4, color: colors.text },
  km: { fontSize: 32, letterSpacing: 0 },
  stats: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 6 },
  statLabel: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: '#b9c4d4' },
  stat: { fontFamily: fonts.title, lineHeight: 37, color: colors.text, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: fonts.bodyMedium, fontSize: 13, color: '#b9c4d4' },
  bar: { height: 9, borderRadius: 5, marginTop: 10, marginBottom: 7, backgroundColor: '#1d2733', overflow: 'hidden' },
  done: { height: 9, borderRadius: 5 },
  hint: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: '#b9c4d4' },
  message: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: '#ff8a7d', marginTop: 4 },
  controls: { ...column, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 22, paddingTop: 14, minHeight: 150 },
  /** Os menores ficam na altura do meio do botão grande. */
  beside: { marginTop: 15 },
  side: { width: 92, alignItems: 'center', gap: 7, marginTop: 15 },
  sideIcon: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#1a222d', alignItems: 'center', justifyContent: 'center' },
  main: { width: 94, alignItems: 'center', gap: 6 },
  mainIcon: { width: 94, height: 94, borderRadius: 47, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: '#dbe4f0', textAlign: 'center' },
});
