import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { BatterySheet } from '@/components/workouts/run/battery-sheet';
import { Before } from '@/components/workouts/run/before';
import { Countdown, COUNT_MS } from '@/components/workouts/run/countdown';
import { Finished } from '@/components/workouts/run/finished';
import { LiveRun } from '@/components/workouts/run/live';
import { Pick } from '@/components/workouts/run/pick';
import { useAuth } from '@/lib/auth';
import { openBatterySettings } from '@/lib/gps-recorder';
import { afterWindow } from '@/lib/leave';
import { useNow } from '@/lib/now';
import { useGps } from '@/lib/use-gps';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { celebrate } from '@/profile/streak-show';
import { useMyWeights } from '@/profile/weight-store';
import { themed, useTheme } from '@/theme';
import { weightAt } from '@/workouts/calories';
import { isPaused, runActivity, signalOf } from '@/workouts/run';
import { kindOf, RUN_KINDS, type RunKind } from '@/workouts/run-kinds';
import { beginRun, closeRun, discardRun, finishRun, NO_ACCOUNT, pauseNow, resumeNow, screenHeld, sendRuns, skipCount, takeComeback, useRun } from '@/workouts/run-store';

/** A explicação da bateria já apareceu sozinha uma vez neste aparelho. */
const BATTERY_KEY = 'fitmeleon.corrida.bateria';
/** Menos que isso, terminar pergunta se é para guardar. */
const SHORT_M = 50;
/** Depois desse tempo correndo na tela, ela abriu bem. */
const HELD_MS = 3000;

type Ask = 'finish' | 'discard' | 'short' | null;

function leave() {
  // Quem saiu pelo botão viu a tela funcionar.
  screenHeld();
  if (router.canGoBack()) router.back();
  else router.replace('/treinos');
}

/** Iniciar treino: tipo, antes de sair, contagem, gravando e fim. A gravação mora em `run-store`, e esta tela só mostra. */
export default function CorridaScreen() {
  const { color } = useTheme().modalities.run;
  const styles = useStyles();
  const { user } = useAuth();
  const uid = user?.uid ?? NO_ACCOUNT;
  const demo = useDemo();
  const activities = useMyActivities(user?.uid);
  const weights = useMyWeights(user?.uid);
  const { ready, run, sending } = useRun(uid);
  const [picked, setPicked] = useState<RunKind | null>(null);
  const [vibrate, setVibrate] = useState(true);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [battery, setBattery] = useState<'info' | 'start' | null>(null);
  const [ask, setAsk] = useState<Ask>(null);

  const before = ready && run === null;
  const { access, fix, ask: askGps } = useGps(before);
  const session = run?.session ?? null;
  const ended = session !== null && session.endedAt !== null;
  const now = useNow(before ? 1000 : session && !ended ? 100 : null);
  const counting = session !== null && !ended && now < session.startedAt;

  const history = activities.status === 'ready' ? activities.value : [];
  const weightKg = weights.status === 'ready' ? weightAt(weights.value?.entries ?? [], new Date(now)) : null;
  const lastRun = history.find((a) => a.run);
  const word = RUN_KINDS[session?.kind ?? 'run'].word;

  const start = async () => {
    if (!picked) return;
    setBattery(null);
    setBusy(true);
    setMessage(null);
    try {
      await beginRun(uid, picked, COUNT_MS, vibrate);
    } catch {
      setMessage('O GPS não respondeu. Confira a localização do celular e tente de novo.');
    }
    setBusy(false);
  };
  const tryStart = async () => {
    const seen = openBatterySettings ? await AsyncStorage.getItem(BATTERY_KEY).catch(() => '1') : '1';
    if (seen) return start();
    AsyncStorage.setItem(BATTERY_KEY, '1').catch(() => {});
    setBattery('start');
  };
  const resume = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await resumeNow();
    } catch {
      setMessage('O GPS não respondeu. Confira a localização do celular e toque em Continuar de novo.');
    }
    setBusy(false);
  };
  const finish = () => {
    setAsk(null);
    // A Sequência abre por cima; o resumo da corrida espera embaixo dela.
    if (run && activities.status === 'ready') celebrate(history, { id: run.session.id, ...runActivity(run.session) }, null);
    finishRun();
  };
  const end = () => ((run?.session.distanceM ?? 0) < SHORT_M ? setAsk('short') : finish());
  const discard = () => {
    setAsk(null);
    discardRun();
    afterWindow(leave);
  };
  const choose = (kind: RunKind | null) => {
    setMessage(null);
    setPicked(kind);
  };
  const done = () => {
    closeRun();
    router.dismissTo('/treinos');
  };

  // Quem já está aqui não precisa ser trazido de volta.
  useEffect(() => {
    if (ready) takeComeback();
  }, [ready]);

  const live = session !== null && !ended && !counting;
  useEffect(() => {
    if (!live) return;
    const timer = setTimeout(screenHeld, HELD_MS);
    return () => clearTimeout(timer);
  }, [live]);

  // O voltar do Android: antes de sair troca o tipo, na contagem desiste, travada não faz nada, e gravando só sai da tela.
  const onBack = useEffectEvent(() => {
    if (before && picked) choose(null);
    else if (counting) discardRun();
    else if (ended) done();
    else if (!locked) leave();
    return true;
  });
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => onBack());
    return () => handler.remove();
  }, []);

  if (!ready) {
    return (
      <View style={styles.screen}>
        <ActivityIndicator style={styles.loading} color={color} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {!run && !picked ? (
        <Pick last={lastRun ? kindOf(lastRun) : null} color={color} onPick={choose} onClose={leave} />
      ) : !run && picked ? (
        <Before
          kind={picked}
          access={access}
          signal={signalOf(fix?.accuracy ?? null, fix ? now - fix.at : 0)}
          here={fix}
          accuracy={fix?.accuracy ?? null}
          vibrate={vibrate}
          color={color}
          busy={busy}
          message={message}
          onVibrate={setVibrate}
          onAsk={askGps}
          onBattery={() => setBattery('info')}
          onStart={tryStart}
          onBack={() => choose(null)}
        />
      ) : !run ? null : counting ? (
        <Countdown startsAt={run.session.startedAt} color={color} onSkip={skipCount} />
      ) : ended ? (
        <Finished
          run={run}
          history={history}
          uid={user?.uid}
          color={color}
          sending={sending}
          demo={demo}
          onRetry={() => sendRuns(uid)}
          onDone={done}
          onPost={() => {
            closeRun();
            router.replace({ pathname: '/novo-post', params: { tipo: 'run' } });
          }}
          onShare={() => router.push(`/compartilhar/${run.session.id}`)}
        />
      ) : (
        <LiveRun
          run={run}
          color={color}
          weightKg={weightKg}
          busy={busy}
          message={message}
          locked={locked && !isPaused(run.session)}
          onLock={setLocked}
          onPause={pauseNow}
          onResume={resume}
          onFinish={end}
          onAskFinish={() => setAsk('finish')}
          onDiscard={() => setAsk('discard')}
          onLeave={leave}
        />
      )}

      <BatterySheet visible={battery !== null} color={color} onClose={() => setBattery(null)} onStart={battery === 'start' ? start : undefined} />
      {ask === 'finish' && (
        <Dialog title={`Terminar a ${word}?`} text="Para terminar direto, segure o botão da bandeira." onClose={() => setAsk(null)}>
          <Cta label="Terminar" icon="flag-checkered" color={color} onPress={end} />
          <DialogOption label="Continuar gravando" onPress={() => setAsk(null)} />
        </Dialog>
      )}
      {ask === 'short' && (
        <Dialog title={`Guardar esta ${word}?`} text={`Ela tem menos de ${SHORT_M} metros.`} onClose={() => setAsk(null)}>
          <Cta label="Continuar gravando" color={color} onPress={() => setAsk(null)} />
          <DialogOption label="Guardar assim mesmo" onPress={finish} />
          <DialogOption label="Descartar" danger onPress={discard} />
        </Dialog>
      )}
      {ask === 'discard' && (
        <Dialog title={`Descartar a ${word}?`} text="O percurso e o tempo somem, e não dá para desfazer." onClose={() => setAsk(null)}>
          <Cta label={`Manter a ${word}`} color={color} onPress={() => setAsk(null)} />
          <DialogOption label="Descartar" danger onPress={discard} />
        </Dialog>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  loading: { marginTop: 120 },
}));
