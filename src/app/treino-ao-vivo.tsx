import { useKeepAwake } from 'expo-keep-awake';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, StyleSheet, View } from 'react-native';

import { ExerciseList } from '@/components/workouts/live/exercise-list';
import { Paused } from '@/components/workouts/live/paused';
import { Popups, stopPopup, type Popup } from '@/components/workouts/live/popups';
import { SetTable } from '@/components/workouts/live/set-table';
import { Summary } from '@/components/workouts/live/summary';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { colors, MODALITIES } from '@/theme';
import { doneSets, finish, IDLE_MS, idleMs, madeSets, nextIndex, resume, sessionActivity, setMinutes, type LiveSession } from '@/workouts/live';
import { useLiveSession } from '@/workouts/live-store';
import { openDrafts, saveWorkout } from '@/workouts/save';

const color = MODALITIES.gym.color;
/** De quanto em quanto tempo conferir se a pessoa esqueceu o treino ligado. */
const IDLE_CHECK_MS = 15_000;

/** "Depois: série 2 de Supino reto" */
function nextText(s: LiveSession): string {
  const i = nextIndex(s);
  const item = i === null ? undefined : s.items[i];
  return item ? `Depois: série ${madeSets(item).length + 1} de ${item.name}` : '';
}

/** A tela não apaga enquanto a pessoa treina. */
function KeepAwake() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/treinos'));

export default function TreinoAoVivoScreen() {
  const clock = useMoveClock();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const activities = useMyActivities(uid);
  const { session, apply, clear } = useLiveSession(uid);
  const [formDraft, setFormDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const focused = useIsFocused();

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
    if (session.phase === 'list' && session.items.length > 0) apply((s) => ({ ...s, phase: 'live' }));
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

  // Faltando série, primeiro confirma; sem nenhuma feita, não há o que salvar.
  const conclude = () => {
    if (doneSets(session) === 0) setPopup(stopPopup(session));
    else if (nextIndex(session) !== null) setPopup({ kind: 'finish' });
    else apply(finish);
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
          <SetTable
            session={session}
            history={history}
            color={color}
            clock={clock}
            apply={apply}
            onStop={() => setPopup(stopPopup(session))}
            onFinish={conclude}
            onMenu={(item) => setPopup({ kind: 'item', item })}
            onRest={() => setPopup({ kind: 'rest' })}
          />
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
          onBack={() => apply((s) => ({ ...s, phase: 'live' }))}
          onSave={save}
        />
      )}
      {popup && (
        <Popups
          popup={popup} session={session} color={color} show={setPopup} apply={apply} onLeave={leave} onDiscard={discard}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  loading: { marginTop: 120 },
});
