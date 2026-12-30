import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useSyncExternalStore } from 'react';

import { firebase, isFirebaseConfigured } from '@/lib/firebase';
import { DEMO_VIPS, isDemo } from './demo';
import { toPhotoUrl } from './data';

/**
 * A foto e o selo de VIP de cada pessoa, lidos do perfil dela uma vez e guardados na memória para o feed e os comentários. O post não leva
 * nenhum dos dois: o que muda no perfil muda em todos os lugares de uma vez.
 */
const faces = new Map<string, { url: string | null; vip: boolean; at: number }>();
const reading = new Set<string>();
const listeners = new Set<() => void>();
/** Depois disso, pergunta de novo. */
const FRESH_MS = 10 * 60_000;

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

function learn(id: string, url: string | null, vip = faces.get(id)?.vip ?? false) {
  const old = faces.get(id);
  faces.set(id, { url, vip, at: Date.now() });
  if (!old || old.url !== url || old.vip !== vip) listeners.forEach((l) => l());
}

async function read(id: string) {
  const known = faces.get(id);
  if (reading.has(id) || (known && Date.now() - known.at < FRESH_MS)) return;
  reading.add(id);
  try {
    const found = (await getDoc(doc(firebase().db, 'users', id))).data();
    learn(id, toPhotoUrl(found?.photoUrl), found?.vip === true);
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

/** Se a pessoa é VIP. */
export function useVip(id: string | undefined): boolean {
  useEffect(() => {
    if (id && isFirebaseConfigured && !isDemo()) void read(id);
  }, [id]);
  return useSyncExternalStore(listen, () => Boolean(id && (isDemo() ? DEMO_VIPS.includes(id) : faces.get(id)?.vip)), () => false);
}

/** A própria foto, assim que ela é salva. */
export const setFace = (id: string, url: string | null) => learn(id, url);
