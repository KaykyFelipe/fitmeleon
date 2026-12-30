import { doc, getDoc, onSnapshot, type DocumentData } from 'firebase/firestore';
import { useEffect, useSyncExternalStore } from 'react';

import { firebase, isFirebaseConfigured } from '@/lib/firebase';
import { badgeOf, type Badge } from './badge';
import { DEMO_BADGES, DEMO_NAMES, isDemo } from './demo';
import { toPhotoUrl } from './data';

/**
 * A foto, o selo e o que mais as listas mostram de cada pessoa, lidos do perfil dela uma vez e guardados na memória. O post não leva
 * a foto nem o selo: o que muda no perfil muda em todos os lugares de uma vez.
 */
type Known = {
  url: string | null;
  badge: Badge | null;
  /** Conta privada. `null` em quem ainda não tem perfil salvo. */
  closed: boolean | null;
  name: string;
  bio: string;
};
const faces = new Map<string, Known & { at: number }>();
const reading = new Set<string>();
const listeners = new Set<() => void>();
/** Depois disso, pergunta de novo. */
const FRESH_MS = 10 * 60_000;

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

function learn(id: string, next: Known) {
  const old = faces.get(id);
  faces.set(id, { ...next, at: Date.now() });
  if (!old || (Object.keys(next) as (keyof Known)[]).some((k) => old[k] !== next[k])) listeners.forEach((l) => l());
}

const toKnown = (d: DocumentData | undefined): Known => ({
  url: toPhotoUrl(d?.photoUrl),
  badge: badgeOf(d, Date.now()),
  closed: d ? d.privateAccount === true : null,
  name: typeof d?.name === 'string' ? d.name : '',
  bio: typeof d?.bio === 'string' ? d.bio : '',
});

/** A própria pessoa é acompanhada ao vivo: selo, nome e foto novos aparecem nos posts dela sem esperar. */
export const followFace = (id: string) =>
  onSnapshot(
    doc(firebase().db, 'users', id),
    (snap) => {
      if (snap.exists() || !snap.metadata.fromCache) learn(id, toKnown(snap.data()));
    },
    () => {},
  );

async function read(id: string) {
  const known = faces.get(id);
  if (reading.has(id) || (known && Date.now() - known.at < FRESH_MS)) return;
  reading.add(id);
  try {
    learn(id, toKnown((await getDoc(doc(firebase().db, 'users', id))).data()));
  } catch {
    // Sem internet, fica a inicial; a próxima vez que a pessoa aparecer, tenta de novo.
  } finally {
    reading.delete(id);
  }
}

function useKnown<K extends keyof Known>(id: string | undefined, what: K): Known[K] | undefined {
  useEffect(() => {
    if (id && isFirebaseConfigured && !isDemo()) void read(id);
  }, [id]);
  return useSyncExternalStore(listen, () => (id ? faces.get(id)?.[what] : undefined), () => undefined);
}

/** Endereço da foto, ou `null` para mostrar a inicial. */
export const useFace = (id: string | undefined): string | null => useKnown(id, 'url') ?? null;

/** O selo da pessoa. */
export function useBadge(id: string | undefined): Badge | null {
  const badge = useKnown(id, 'badge');
  return (isDemo() ? DEMO_BADGES[id ?? ''] : badge) ?? null;
}

/** Destas pessoas, as que têm perfil salvo. Enquanto não se sabe, a pessoa conta. */
export function useSaved(ids: string[]): string[] {
  const all = ids.join(' ');
  useEffect(() => {
    if (all && isFirebaseConfigured && !isDemo()) all.split(' ').forEach((id) => void read(id));
  }, [all]);
  const missing = useSyncExternalStore(listen, () => all.split(' ').filter((id) => faces.get(id)?.closed === null).join(' '), () => '');
  return ids.filter((id) => !missing.split(' ').includes(id));
}

/** Se a conta é privada: `undefined` enquanto não se sabe, `null` em quem ainda não tem perfil. */
export function useClosed(id: string | undefined): boolean | null | undefined {
  const closed = useKnown(id, 'closed');
  return isDemo() ? id === 'demo-theo' : closed;
}

export function useName(id: string): string {
  const name = useKnown(id, 'name');
  return (isDemo() ? DEMO_NAMES[id] : name) ?? '';
}
export const useBio = (id: string): string => useKnown(id, 'bio') ?? '';

/** A própria foto, assim que ela é salva. */
export function setFace(id: string, url: string | null) {
  const old = faces.get(id);
  learn(id, { badge: null, closed: false, name: '', bio: '', ...old, url });
}
