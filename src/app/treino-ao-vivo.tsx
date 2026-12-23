import { useKeepAwake } from 'expo-keep-awake';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInUp, SlideOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseList } from '@/components/workouts/live/exercise-list';
import { LiveSet } from '@/components/workouts/live/live-set';
import { Paused } from '@/components/workouts/live/paused';
import { Popups, stopPopup, type Popup } from '@/components/workouts/live/popups';
import { Rest } from '@/components/workouts/live/rest';
import { Summary } from '@/components/workouts/live/summary';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { colors, fonts, MODALITIES } from '@/theme';
import { kg } from '@/workouts/describe';
import {
  changeRest, closeSet, endRest, heaviest, IDLE_MS, idleMs, isRecord, logSets, nextIndex, pause, pauseRest, resume, resumeRest, sessionActivity, setDial, setMinutes,
  skipItem, start, undoSet, type DoneSet, type LiveSession,
} from '@/workouts/live';
import { useLiveSession } from '@/workouts/live-store';
import { openDrafts, saveWorkout } from '@/workouts/save';

const color = MODALITIES.gym.color;
const RECORD_MS = 2600;
/** De quanto em quanto tempo conferir se a pessoa esqueceu o treino ligado. */
const IDLE_CHECK_MS = 15_000;

/** "Depois: série 2 de Supino reto" */
function nextText(s: LiveSession): string {
  const i = nextIndex(s);
  const item = i === null ? undefined : s.items[i];
  return item ? `Depois: série ${item.done.length + 1} de ${item.name}` : '';
}

/** A tela não apaga enquanto a pessoa treina. */
function KeepAwake() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/treinos'));

export default function TreinoAoVivoScreen() {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const activities = useMyActivities(uid);
  const { session, apply, clear } = useLiveSession(uid);
  const [record, setRecord] = useState<number | null>(null);
  const [formDraft, setFormDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const focused = useIsFocused();

  useEffect(() => {
    if (record === null) return;
    const timer = setTimeout(() => setRecord(null), RECORD_MS);
    return () => clearTimeout(timer);
  }, [record]);

  useEffect(() => {
    let alive = true;
    if (uid) openDrafts(uid).then((d) => alive && setFormDraft(d.includes('gym')));
    return () => {
      alive = false;
    };
  }, [uid]);

  // Com o relógio andando, sair sem querer deixaria o tempo contando: o voltar primeiro pergunta.
  const running = session !== null && session.startedAt !== null && session.phase !== 'end' && session.pausedAt === null;
  const back = () => {
    if (!session) return;
    if (session.phase === 'list' && nextIndex(session) !== null) apply((s) => start(s, Date.now()));
    else setPopup(stopPopup(session));
  };
  const onHardwareBack = useEffectEvent(back);
  useEffect(() => {
    if (!running || !focused) return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      onHardwareBack();
      return true;
    });
    return () => handler.remove();
  }, [focused, running]);

  const checkIdle = useEffectEvent(() => {
    if (!session || popup) return;
    const idle = idleMs(session, Date.now());
    if (idle >= IDLE_MS) setPopup({ kind: 'idle', idle });
  });
  useEffect(() => {
    if (!running || !focused) return;
    const first = setTimeout(checkIdle, 0);
    const timer = setInterval(checkIdle, IDLE_CHECK_MS);
    const app = AppState.addEventListener('change', (state) => state === 'active' && checkIdle());
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      app.remove();
    };
  }, [focused, running]);

  if (!session) {
    return (
      <View style={styles.screen}>
        <ActivityIndicator style={styles.loading} color={color} />
      </View>
    );
  }

  // Um treino salvo cuja sessão não foi apagada não pode competir com ele mesmo.
  const history = activities.status === 'ready' ? activities.value.filter((a) => a.id !== session.id) : [];

  const close = (set: { kg: number; reps: number }) => {
    const { name } = session.items[session.at];
    if (isRecord(session, name, set.kg, history)) setRecord(set.kg);
    apply((s) => closeSet(setDial(s, set), Date.now()));
  };

  const log = (sets: DoneSet[]) => {
    const { name } = session.items[session.at];
    const best = heaviest(sets);
    if (best && isRecord(session, name, best.kg, history)) setRecord(best.kg);
    setPopup(null);
    apply((s) => logSets(s, sets, Date.now()));
  };

  const skip = () => {
    const item = session.items[session.at];
    // Tudo feito: não há o que perguntar, é só seguir.
    if (item.done.length >= item.target) apply((s) => skipItem(s, Date.now()));
    else setPopup({ kind: 'skip' });
  };

  const discard = async () => {
    setPopup(null);
    await clear();
    leave();
  };

  const save = async () => {
    if (!uid) return;
    setSaving(true);
    setMessage(null);
    try {
      await saveWorkout(uid, session.id, sessionActivity(session, history));
      await clear();
      router.dismissTo('/treinos');
    } catch {
      setMessage('Não deu para salvar. O treino continua guardado neste aparelho: confira a internet e toque em Salvar de novo.');
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      {session.phase === 'list' && (
        <ExerciseList
          session={session}
          history={history}
          formDraft={formDraft}
          color={color}
          clock={clock}
          apply={apply}
          onBack={back}
          onCancel={() => setPopup({ kind: 'cancel' })}
        />
      )}
      {session.phase === 'live' && (
        <>
          <KeepAwake />
          <LiveSet
            key={`${session.at}-${session.items[session.at].name}`}
            session={session}
            history={history}
            color={color}
            clock={clock}
            onClose={close}
            onUndo={() => apply(undoSet)}
            onList={() => apply((s) => ({ ...s, phase: 'list' }))}
            onPause={() => apply((s) => pause(s, Date.now()))}
            onSkip={skip}
            onStop={() => setPopup(stopPopup(session))}
          />
          {session.rest && (
            <Rest
              rest={session.rest}
              next={nextText(session)}
              color={color}
              onChange={(seconds) => apply((s) => changeRest(s, seconds, Date.now()))}
              onPause={() => apply((s) => pauseRest(s, Date.now()))}
              onResume={() => apply((s) => resumeRest(s, Date.now()))}
              onEnd={() => apply(endRest)}
              onStop={() => setPopup(stopPopup(session))}
            />
          )}
          {session.pausedAt !== null && (
            <Paused
              session={session}
              next={nextText(session)}
              color={color}
              onResume={() => apply((s) => resume(s, Date.now()))}
              onLeave={leave}
              onCancel={() => setPopup({ kind: 'cancel' })}
            />
          )}
        </>
      )}
      {session.phase === 'end' && (
        <Summary
          session={session}
          history={history}
          color={color}
          saving={saving}
          disabled={demo || !uid || activities.status !== 'ready'}
          message={demo ? 'Os dados de exemplo estão ligados: salvar está desativado.' : message}
          onTitle={(title) => apply((s) => ({ ...s, title }))}
          onMinutes={(minutes) => apply((s) => setMinutes(s, minutes))}
          onBack={() => apply((s) => ({ ...s, phase: 'list' }))}
          onSave={save}
        />
      )}
      {popup && (
        <Popups
          popup={popup} session={session} history={history} color={color} show={setPopup} apply={apply} onLog={log} onLeave={leave} onDiscard={discard}
        />
      )}
      {record !== null && (
        <Animated.View
          entering={reduce ? undefined : SlideInUp.springify().damping(14)}
          exiting={reduce ? undefined : SlideOutUp.duration(260)}
          style={[styles.record, { top: insets.top + 14 }]}
          accessibilityRole="alert">
          <View style={styles.tag}>
            <Text style={styles.recordText}>Recorde: {kg(record)}</Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  loading: { marginTop: 120 },
  record: { position: 'absolute', left: 0, right: 0, zIndex: 9, alignItems: 'center', pointerEvents: 'none' },
  tag: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.text, transform: [{ rotate: '-3deg' }] },
  recordText: { fontFamily: fonts.title, fontSize: 20, color: colors.onColor },
});
