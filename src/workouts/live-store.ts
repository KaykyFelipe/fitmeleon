import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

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

/** O treino ao vivo pela metade neste aparelho, se houver. */
export const openLiveSession = read;

/** Guarda um treino já montado, por cima do que houver. A tela do treino ao vivo abre nele. */
export const putLiveSession = (uid: string, session: LiveSession) => AsyncStorage.setItem(key(uid), JSON.stringify(session));

/** Sessão guardada no aparelho a cada passo: fechar o app no meio do treino não perde nada. */
export function useLiveSession(uid: string | undefined) {
  const [session, setSession] = useState<LiveSession | null>(null);
  // Dois toques antes de a tela redesenhar precisam partir da sessão mais nova.
  const latest = useRef<LiveSession | null>(null);

  useEffect(() => {
    let alive = true;
    (uid ? read(uid) : Promise.resolve(null)).then((saved) => {
      if (!alive) return;
      latest.current = saved ?? newSession(newId());
      setSession(latest.current);
    });
    return () => {
      alive = false;
    };
  }, [uid]);

  return {
    session,
    apply: (change: (s: LiveSession) => LiveSession) => {
      if (!latest.current) return;
      const next = change(latest.current);
      if (next === latest.current) return;
      latest.current = next;
      setSession(next);
      if (!uid) return;
      (next.items.length > 0 ? AsyncStorage.setItem(key(uid), JSON.stringify(next)) : AsyncStorage.removeItem(key(uid))).catch(() => {});
    },
    clear: async () => {
      if (uid) await AsyncStorage.removeItem(key(uid)).catch(() => {});
      latest.current = newSession(newId());
      setSession(latest.current);
    },
  };
}
