import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { newSession, upgradeItem, type LiveSession } from './live';
import { newId } from './save';

const key = (uid: string) => `fitmeleon.aovivo.${uid}`;

async function read(uid: string): Promise<LiveSession | null> {
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    const saved = raw ? (JSON.parse(raw) as LiveSession) : null;
    if (!saved || !Array.isArray(saved.items) || saved.items.length === 0) return null;
    // Antes, adicionar exercício no meio do treino voltava para a montagem. Agora, começado, ele fica na tabela.
    const phase = saved.phase === 'list' && saved.startedAt ? 'live' : saved.phase;
    return { ...newSession(saved.id), ...saved, phase, items: saved.items.map(upgradeItem) };
  } catch {
    return null;
  }
}

/** O treino da conta `uid`, o mesmo para a tela dele e para a barra que o mostra minimizado. `null` enquanto lê do aparelho. */
let held: { uid: string | undefined; session: LiveSession | null; /** Quantas telas do treino estão abertas. */ screens: number } = { uid: undefined, session: null, screens: 0 };
/** De qual conta a leitura já foi pedida. */
let asked: { uid: string | undefined } | null = null;
const listeners = new Set<() => void>();
const change = (next: Partial<typeof held>) => {
  held = { ...held, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const now = () => held;
const useHeld = () => useSyncExternalStore(subscribe, now, now);

function open(uid: string | undefined) {
  if (asked && asked.uid === uid) return;
  const mine = (asked = { uid });
  change({ uid, session: null });
  (uid ? read(uid) : Promise.resolve(null)).then((saved) => {
    // No meio da leitura, outra conta pode ter entrado, ou um treino, começado.
    if (asked === mine && !held.session) change({ session: saved ?? newSession(newId()) });
  });
}

/** O treino ao vivo pela metade neste aparelho, se houver. */
export async function openLiveSession(uid: string): Promise<LiveSession | null> {
  if (held.uid !== uid || !held.session) return read(uid);
  return held.session.items.length > 0 ? held.session : null;
}

/** Guarda um treino já montado, por cima do que houver. A tela do treino ao vivo abre nele. */
export async function putLiveSession(uid: string, session: LiveSession) {
  await AsyncStorage.setItem(key(uid), JSON.stringify(session));
  asked = { uid };
  change({ uid, session });
}

/** Sessão guardada no aparelho a cada passo: fechar o app no meio do treino não perde nada. */
export function useLiveSession(uid: string | undefined) {
  const { uid: whose, session } = useHeld();
  useEffect(() => open(uid), [uid]);
  return {
    session: whose === uid ? session : null,
    /** A promessa termina com o passo já guardado no aparelho. */
    apply: async (step: (s: LiveSession) => LiveSession) => {
      // Dois toques antes de a tela redesenhar partem da sessão mais nova.
      const old = held.session;
      if (!old || held.uid !== uid) return;
      const next = step(old);
      if (next === old) return;
      change({ session: next });
      if (!uid) return;
      await (next.items.length > 0 ? AsyncStorage.setItem(key(uid), JSON.stringify(next)) : AsyncStorage.removeItem(key(uid))).catch(() => {});
    },
    clear: async () => {
      if (uid) await AsyncStorage.removeItem(key(uid)).catch(() => {});
      if (held.uid === uid) change({ session: newSession(newId()) });
    },
  };
}

const isRunning = (s: LiveSession | null) => s !== null && s.startedAt !== null && s.items.length > 0;

/** O treino com o relógio ligado, se houver. */
export function useRunning(): LiveSession | null {
  const { session } = useHeld();
  return isRunning(session) ? session : null;
}

/** Tem treino começado, e a tela dele não está aberta: é quando a barra aparece em cima das abas. */
export function useMinimized(): boolean {
  const { session, screens } = useHeld();
  return screens === 0 && isRunning(session);
}

/** A tela do treino avisa que está aberta. */
export function useOnScreen() {
  useEffect(() => {
    change({ screens: held.screens + 1 });
    return () => change({ screens: held.screens - 1 });
  }, []);
}
