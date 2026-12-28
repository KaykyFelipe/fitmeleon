import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { Vibration } from 'react-native';

import { onRecorded, recorderOn, seaGap, startRecorder, stopRecorder } from '@/lib/gps-recorder';
import { isDemo } from '@/profile/demo';
import { endRun, interrupt, isPaused, newRun, pauseRun, record, reopen, resumeRun, type Fix, type RunSession, type TrackPoint } from './run';
import { RUN_KINDS, toKind, type RunKind } from './run-kinds';
import { saveRun } from './save';

/**
 * A corrida, caminhada ou pedalada no aparelho; aqui, tudo se chama corrida. Fica fora das telas porque os pontos chegam também com o app em segundo plano, sem tela nenhuma.
 * Cada ponto é guardado na hora: se o app fechar, a corrida continua de onde parou.
 */
export type Run = { uid: string; session: RunSession; track: TrackPoint[] };

/** Sem o Firebase configurado não há conta: a corrida grava e fica só no aparelho. */
export const NO_ACCOUNT = 'sem-conta';

/** Corrida aberta e corridas terminadas que ainda não subiram, por conta. */
type Index = { open: string | null; waiting: string[] };
/** De quem é a corrida que o GPS está gravando neste aparelho. */
const OWNER_KEY = 'fitmeleon.corridas.dono';
/** A corrida cuja tela está abrindo. A marca só some quando a tela fica de pé: se o app cair nela, a próxima abertura não insiste. */
const OPENING_KEY = 'fitmeleon.corrida.abrindo';
const indexKey = (uid: string) => `fitmeleon.corridas.${uid}`;
const runKey = (id: string) => `fitmeleon.corrida.${id}`;
const blockKey = (id: string, n: number) => `${runKey(id)}.${n}`;

/** O percurso é guardado em blocos: gravar um ponto não reescreve a corrida inteira. */
const BLOCK = 200;
/** Uma pausa esquecida não pode gastar a bateria com o GPS. Continuar liga de novo. */
const PAUSE_LIMIT_MS = 30 * 60_000;
const BUZZ_MS = 700;

type Saved = { session: RunSession; points: number };
type Packed = [lat: number, lng: number, at: number, cut?: 1];
const pack = ({ lat, lng, at, cut }: TrackPoint): Packed => {
  const [a, b] = [Math.round(lat * 1e6) / 1e6, Math.round(lng * 1e6) / 1e6];
  return cut ? [a, b, at, 1] : [a, b, at];
};
const unpack = ([lat, lng, at, cut]: Packed): TrackPoint => (cut ? { lat, lng, at, cut: true } : { lat, lng, at });

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
const readIndex = async (uid: string): Promise<Index> => ({ open: null, waiting: [], ...(await readJson<Index>(indexKey(uid))) });

async function readRun(uid: string, id: string): Promise<Run | null> {
  const saved = await readJson<Saved>(runKey(id));
  if (!saved?.session) return null;
  // Uma corrida começada em versão antiga do app não tem todos os campos: `newRun` completa.
  const blocks = await Promise.all(Array.from({ length: Math.ceil(saved.points / BLOCK) }, (_, n) => readJson<Packed[]>(blockKey(id, n))));
  return { uid, session: { ...newRun(id, saved.session.startedAt, saved.session.vibrate), ...saved.session, kind: toKind(saved.session.kind) }, track: blocks.flatMap((b) => b ?? []).slice(0, saved.points).map(unpack) };
}

/** As gravações entram em fila: uma lenta não pode terminar depois da seguinte e desfazê-la. */
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job);
  queue = next.catch(() => {});
  return next;
}

/** Guarda a corrida e os blocos do percurso mudados desde o ponto `from`. */
function store({ session, track }: Run, from: number) {
  const pairs: [string, string][] = [[runKey(session.id), JSON.stringify({ session, points: track.length } satisfies Saved)]];
  if (track.length > from) {
    for (let n = Math.floor(from / BLOCK); n * BLOCK < track.length; n++) {
      pairs.push([blockKey(session.id, n), JSON.stringify(track.slice(n * BLOCK, (n + 1) * BLOCK).map(pack))]);
    }
  }
  return enqueue(() => AsyncStorage.multiSet(pairs));
}

const changeIndex = (uid: string, change: (i: Index) => Index) =>
  enqueue(async () => {
    const next = change(await readIndex(uid));
    await AsyncStorage.setItem(indexKey(uid), JSON.stringify(next));
    if (state.uid === uid) show({ waiting: next.waiting.length });
  });

const forget = (id: string, points: number) =>
  enqueue(() => AsyncStorage.multiRemove([runKey(id), ...Array.from({ length: Math.ceil(points / BLOCK) }, (_, n) => blockKey(id, n))]));

/** O que está na memória. `uid` é a conta já lida do aparelho. */
type State = { uid: string | null; run: Run | null; waiting: number; sending: boolean; fell: boolean };
let state: State = { uid: null, run: null, waiting: 0, sending: false, fell: false };
const listeners = new Set<() => void>();
function show(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Muda a corrida aberta e guarda. Um erro ao guardar não derruba a corrida: ela segue na memória. */
function change(next: Run, from = next.track.length) {
  show({ uid: next.uid, run: next });
  return store(next, from).catch(() => {});
}

/** Antes de mostrar a tela da corrida. Precisa estar gravado antes de ela abrir: uma queda não dá tempo de guardar nada. */
export const screenOpening = () => AsyncStorage.setItem(OPENING_KEY, state.run?.session.id ?? '').catch(() => {});
/** A tela da corrida abriu e ficou de pé. */
export function screenHeld() {
  AsyncStorage.removeItem(OPENING_KEY).catch(() => {});
  if (state.fell) show({ fell: false });
}

/** O app fechou com uma corrida aberta: ao voltar, a tela dela abre sozinha, uma vez. */
let cameBack = false;
export function takeComeback(): boolean {
  const was = cameBack;
  cameBack = false;
  return was;
}

let loading: Promise<void> | null = null;
/** Lê a corrida aberta da conta, uma vez só mesmo que a tela e o GPS peçam juntos. */
function load(uid: string): Promise<void> {
  if (state.uid === uid) return Promise.resolve();
  // Outra conta ainda está sendo lida: espera e confere de novo.
  if (loading) return loading.then(() => load(uid));
  loading = readIndex(uid)
    .then(async ({ open, waiting }) => {
      const run = open ? await readRun(uid, open) : null;
      const fell = running(run) && (await AsyncStorage.getItem(OPENING_KEY).catch(() => null)) === run.session.id;
      cameBack = running(run) && !fell;
      show({ uid, run, waiting: waiting.length, fell });
      if (!running(run) || !fell) return;
      // A tela dela derrubou o app: a corrida pausa, o GPS desliga e a pessoa decide na aba.
      await change({ ...run, session: interrupt(run.session) });
      await stopRecorder().catch(() => {});
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

const turnOn = ({ kind }: RunSession) => startRecorder(`${RUN_KINDS[kind].label} em andamento`);
const running = (run: Run | null): run is Run => run !== null && run.session.endedAt === null;

onRecorded(async (fixes: Fix[]) => {
  // O sistema pode ter reaberto o app só para entregar os pontos: a corrida precisa voltar do aparelho primeiro.
  if (state.uid === null) {
    const owner = await AsyncStorage.getItem(OWNER_KEY).catch(() => null);
    if (owner) await load(owner);
  }
  const { run } = state;
  if (!running(run)) return stopRecorder();
  const pause = run.session.pauses.find((p) => p.to === null);
  if (pause && Date.now() - pause.from > PAUSE_LIMIT_MS) return stopRecorder();
  const { session, added } = record(run.session, fixes);
  if (session.vibrate && session.kms.length > run.session.kms.length) Vibration.vibrate(BUZZ_MS);
  await change({ ...run, session, track: added.length > 0 ? [...run.track, ...added] : run.track }, run.track.length);
});

/** A tela abriu: se o app tinha sido fechado, a corrida volta do aparelho e o GPS religa. */
async function restore(uid: string) {
  if (state.uid === uid) return;
  await load(uid);
  if (state.uid !== uid) return;
  if (!running(state.run)) return stopRecorder();
  const run = state.run;
  const session = reopen(run.session, Date.now());
  if (session !== run.session) await change({ ...run, session });
  else if (!isPaused(session) && !(await recorderOn())) await turnOn(session);
}

/** Larga daqui a `delay` milissegundos: o GPS já liga na contagem, enquanto o app está na tela com certeza. */
export async function beginRun(uid: string, kind: RunKind, delay: number, vibrate: boolean) {
  await load(uid);
  if (running(state.run)) return;
  const id = `corrida_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  const run: Run = { uid, session: newRun(id, Date.now() + delay, vibrate, kind), track: [] };
  await enqueue(() => AsyncStorage.setItem(OWNER_KEY, uid)).catch(() => {});
  await changeIndex(uid, (i) => ({ ...i, open: id })).catch(() => {});
  await change(run);
  await screenOpening();
  try {
    await turnOn(run.session);
  } catch (error) {
    await discardRun();
    throw error;
  }
  // Só com o app na tela, e sem fazer a largada esperar.
  seaGap().then((sea) => {
    if (sea !== null && running(state.run) && state.run.session.id === id) change({ ...state.run, session: { ...state.run.session, sea } });
  });
}

/** Tocou na contagem: vale a partir de agora. */
export function skipCount() {
  const { run } = state;
  const now = Date.now();
  if (running(run) && now < run.session.startedAt) change({ ...run, session: { ...run.session, startedAt: now, seenAt: now } });
}

export function pauseNow() {
  if (running(state.run)) change({ ...state.run, session: pauseRun(state.run.session, Date.now()) });
}

export async function resumeNow() {
  if (!running(state.run)) return;
  if (!(await recorderOn())) await turnOn(state.run.session);
  if (running(state.run)) await change({ ...state.run, session: resumeRun(state.run.session, Date.now()) });
}

export async function finishRun() {
  const { run } = state;
  if (!running(run)) return;
  const { id } = run.session;
  // A fila vem primeiro: se o app cair no meio, a corrida já está na lista do que falta subir.
  const queued = changeIndex(run.uid, (i) => ({ open: null, waiting: [...i.waiting.filter((w) => w !== id), id] })).catch(() => {});
  show({ sending: true, fell: false });
  await change({ ...run, session: endRun(run.session, Date.now()) });
  await queued;
  await stopRecorder().catch(() => {});
  await sendRuns(run.uid);
}

/** Joga fora a corrida aberta. */
export async function discardRun() {
  const { run } = state;
  if (!running(run)) return;
  show({ uid: run.uid, run: null, fell: false });
  await stopRecorder().catch(() => {});
  await changeIndex(run.uid, (i) => ({ ...i, open: null })).catch(() => {});
  await forget(run.session.id, run.track.length).catch(() => {});
}

/** Sai do resumo. O que não subiu continua guardado e sobe depois. */
export function closeRun() {
  if (state.run && !running(state.run)) show({ run: null });
}

async function sendAll(uid: string) {
  try {
    const { waiting } = await readIndex(uid);
    if (waiting.length === 0 || uid === NO_ACCOUNT || isDemo()) return;
    show({ sending: true });
    for (const id of waiting) {
      const run = state.run?.session.id === id ? state.run : await readRun(uid, id);
      if (run) await saveRun(uid, run.session, run.track);
      await changeIndex(uid, (i) => ({ ...i, waiting: i.waiting.filter((w) => w !== id) }));
      if (run) await forget(id, run.track.length);
      if (state.run?.session.id === id) show({ run: { ...state.run, session: { ...state.run.session, saved: true } } });
    }
  } catch {
    // Sem internet: a tela mostra que a corrida ficou no aparelho.
  } finally {
    show({ sending: false });
  }
}

let sends: Promise<void> = Promise.resolve();
/** Manda para a conta as corridas terminadas que ainda estão só no aparelho. Uma falha deixa a corrida na fila para a próxima vez. */
export function sendRuns(uid: string): Promise<void> {
  sends = sends.then(() => sendAll(uid));
  return sends;
}

/** A corrida da pessoa neste aparelho: aberta, pausada ou recém-terminada. */
export function useRun(uid: string) {
  const { uid: loaded, run, waiting, sending, fell } = useSyncExternalStore(subscribe, () => state, () => state);
  useEffect(() => {
    restore(uid).catch(() => {});
  }, [uid]);
  const mine = loaded === uid;
  return { ready: mine, run: mine ? run : null, waiting: mine ? waiting : 0, sending, fell: mine && fell };
}
