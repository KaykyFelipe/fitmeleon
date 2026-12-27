import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useSyncExternalStore } from 'react';

import { firebase, isFirebaseConfigured } from '@/lib/firebase';
import { isDemo } from './demo';
import { toPhotoUrl } from './data';

/**
 * A foto de cada pessoa, lida do perfil dela uma vez e guardada na memória para o feed e os comentários. O post não leva a foto:
 * quem troca a sua troca em todos os lugares de uma vez.
 */
const faces = new Map<string, { url: string | null; at: number }>();
const reading = new Set<string>();
const listeners = new Set<() => void>();
/** Depois disso, pergunta de novo. */
const FRESH_MS = 10 * 60_000;

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

function learn(id: string, url: string | null) {
  const old = faces.get(id);
  faces.set(id, { url, at: Date.now() });
  if (!old || old.url !== url) listeners.forEach((l) => l());
}

async function read(id: string) {
  const known = faces.get(id);
  if (reading.has(id) || (known && Date.now() - known.at < FRESH_MS)) return;
  reading.add(id);
  try {
    learn(id, toPhotoUrl((await getDoc(doc(firebase().db, 'users', id))).data()?.photoUrl));
  } catch {
    // Sem internet, fica a inicial; a próxima vez que a pessoa aparecer, tenta de novo.
  } finally {
    reading.delete(id);
  }
}

/** Endereço da foto, ou `null` para mostrar a inicial. */
export function useFace(id: string | undefined): string | null {
  useEffect(() => {
    if (id && isFirebaseConfigured && !isDemo()) void read(id);
  }, [id]);
  return useSyncExternalStore(listen, () => (id ? (faces.get(id)?.url ?? null) : null), () => null);
}

/** A própria foto, assim que ela é salva. */
export const setFace = learn;
