import { useKeepAwake } from 'expo-keep-awake';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, View } from 'react-native';

import { BehindGlass } from '@/components/glass';
import { ExerciseList } from '@/components/workouts/live/exercise-list';
import { Paused } from '@/components/workouts/live/paused';
import { Popups, stopPopup, type Popup } from '@/components/workouts/live/popups';
import { SetTable } from '@/components/workouts/live/set-table';
import { Summary } from '@/components/workouts/live/summary';
import { UpdatePlan } from '@/components/workouts/live/update-plan';
import { ExercisePicker } from '@/components/workouts/picker/picker';
import { useAuth } from '@/lib/auth';
import { afterWindow } from '@/lib/leave';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { celebrate } from '@/profile/streak-show';
import { shareAfter } from '@/share/open';
import { themed, useTheme } from '@/theme';
import { addItems, closeCardio, doneSets, finish, IDLE_MS, idleMs, nextIndex, replaceItem, resume, rowName, sessionActivity, setMinutes, turn, type LiveSession } from '@/workouts/live';
import { useLiveSession, useOnScreen } from '@/workouts/live-store';
import { savePlan, useMyPlans } from '@/workouts/plan-store';
import { minutesText } from '@/workouts/cardio';
import { hasChanges, planChanges, type PlanExercise } from '@/workouts/plans';
import { openDrafts, saveWorkout } from '@/workouts/save';

/** De quanto em quanto tempo conferir se a pessoa esqueceu o treino ligado. */
const IDLE_CHECK_MS = 15_000;

/** "Depois: série 2 de Supino reto" */
function nextText(s: LiveSession): string {
  const next = turn(s);
  const timer = next && s.items[next.item].cardio;
  if (timer) return `Depois: ${s.items[next.item].name}, ${minutesText(timer.goalS)}`;
  return next ? `Depois: ${rowName(s.items[next.item], next.row).toLowerCase()} de ${s.items[next.item].name}` : '';
}

/** A tela não apaga enquanto a pessoa treina. */
function KeepAwake() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}

/** Volta para as abas, na que estava aberta: lá, a barra mostra o treino que continua. */
const leave = () => (router.canDismiss() ? router.dismissAll() : router.replace('/treinos'));

export default function TreinoAoVivoScreen() {
  const { color } = useTheme().modalities.gym;
  const styles = useStyles();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const activities = useMyActivities(uid);
  const plans = useMyPlans(uid);
  const { session, apply, clear } = useLiveSession(uid);
  const [formDraft, setFormDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  /** Escolhendo exercícios novos ou, com o número, o que entra no lugar de um. */
  const [picking, setPicking] = useState<{ instead?: number } | null>(null);
  /** Respondendo se a ficha muda. */
  const [asking, setAsking] = useState(false);
  /** Tocou em Salvar e compartilhar. */
  const [sharing, setSharing] = useState(false);
  const focused = useIsFocused();
  useOnScreen();

  useEffect(() => {
    let alive = true;
    if (uid) openDrafts(uid).then((d) => alive && setFormDraft(d.includes('gym')));
    return () => {
      alive = false;
    };
  }, [uid]);

  const running = session !== null && session.startedAt !== null && session.phase !== 'end' && session.pausedAt === null;
  // O voltar do celular minimiza, como a seta. Quem está escolhendo exercício só fecha a escolha.
  const live = session?.phase === 'live';
  useEffect(() => {
    if (!live || !focused) return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      leave();
      return true;
    });
    return () => handler.remove();
  }, [focused, live]);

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
    // O cardio que está correndo também conta: concluir guarda o que já foi feito dele.
    const closed = closeCardio(session, Date.now());
    if (doneSets(closed) === 0) setPopup(stopPopup(session));
    else if (nextIndex(closed) !== null) setPopup({ kind: 'finish' });
    else apply((s) => finish(s, Date.now()));
  };

  const discard = async () => {
    setPopup(null);
    await clear();
    afterWindow(leave);
  };

  const swapping = picking?.instead === undefined ? undefined : session.items[picking.instead];
  const plan = plans.status === 'ready' ? plans.value.find((p) => p.id === session.planId) : undefined;
  const changes = plan && planChanges(plan, session);

  const save = async (exercises: PlanExercise[] | null, sharing: boolean) => {
    if (!uid) return;
    setAsking(false);
    setSaving(true);
    setMessage(null);
    try {
      // A ficha vai primeiro: se o treino falhar depois, tentar de novo não pergunta outra vez.
      if (plan && exercises) await savePlan(uid, { ...plan, exercises }, false);
      const saved = sessionActivity(session, history);
      await saveWorkout(uid, session.id, saved);
      await clear();
      const next = sharing ? shareAfter(session.id) : '/treinos';
      if (!celebrate(history, { id: session.id, ...saved }, next)) router.dismissTo(next);
    } catch {
      setMessage('Não deu para salvar. O treino continua guardado neste aparelho: confira a internet e toque em Salvar de novo.');
      setSaving(false);
    }
  };

  const tryToSave = (share: boolean) => {
    setSharing(share);
    if (changes && hasChanges(changes)) setAsking(true);
    else save(null, share);
  };

  return (
    <BehindGlass>
      <View style={styles.screen}>
        {session.phase === 'list' && (
          <ExerciseList
            session={session}
            history={history}
            formDraft={formDraft}
            color={color}
            apply={apply}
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
              apply={apply}
              onMinimize={leave}
              onCancel={() => setPopup({ kind: 'cancel' })}
              onFinish={conclude}
              onMenu={(item, spot) => setPopup({ kind: 'item', item, spot })}
              onDrop={(item) => setPopup({ kind: 'drop', item })}
              onRest={() => setPopup({ kind: 'rest' })}
              onMinutes={(item) => setPopup({ kind: 'minutes', item })}
              onAdd={() => setPicking({})}
            />
            {picking && (
              <ExercisePicker
                title={swapping ? 'Substituir exercício' : 'Adicionar exercícios'}
                modality="gym"
                kind="gym"
                cardio={swapping ? Boolean(swapping.cardio) : true}
                taken={session.items.map((i) => i.name)}
                takenLabel="No treino"
                history={history}
                instead={swapping?.name}
                onAdd={(names) => {
                  apply((s) => (picking.instead === undefined ? addItems(s, names, history) : replaceItem(s, picking.instead, names[0], history, Date.now())));
                  setPicking(null);
                }}
                onClose={() => setPicking(null)}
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
            disabled={demo || !uid || activities.status !== 'ready' || (session.planId !== null && plans.status === 'loading')}
            message={demo ? 'Os dados de exemplo estão ligados: salvar está desativado.' : message}
            onTitle={(title) => apply((s) => ({ ...s, title }))}
            onMinutes={(minutes) => apply((s) => setMinutes(s, minutes))}
            onBack={() => apply((s) => ({ ...s, phase: 'live' }))}
            onSave={() => tryToSave(false)}
            onShare={() => tryToSave(true)}
          />
        )}
        {asking && plan && <UpdatePlan plan={plan} session={session} color={color} onAnswer={(exercises) => save(exercises, sharing)} onClose={() => setAsking(false)} />}
        {popup && (
          <Popups
            popup={popup} session={session} color={color} show={setPopup} apply={apply} onLeave={leave} onDiscard={discard} onReplace={(item) => setPicking({ instead: item })}
          />
        )}
      </View>
    </BehindGlass>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  loading: { marginTop: 120 },
}));
