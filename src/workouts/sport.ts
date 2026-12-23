import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { useEffect, useSyncExternalStore } from 'react';

import { firebase } from '@/lib/firebase';
import type { WorkoutModality } from '@/theme';
import { latest, toChoice, type SportChoice } from './sports';

/**
 * Último tipo de treino aberto. Fica no banco, para valer em qualquer aparelho, e no aparelho, para abrir na hora e sem
 * internet. `null` é quem ainda não escolheu nenhum: a aba se chama Treinos.
 */
type State = { uid: string | undefined; choice: SportChoice | null };

let state: State = { uid: undefined, choice: null };
const listeners = new Set<() => void>();
const show = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

const key = (uid: string | undefined) => `fitmeleon.tipo.${uid ?? 'aparelho'}`;
const settings = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'settings');

const readLocal = async (uid: string | undefined): Promise<SportChoice | null> => {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(key(uid))) ?? 'null');
    return toChoice(saved?.sport, saved?.at);
  } catch {
    return null;
  }
};
const writeLocal = (uid: string | undefined, choice: SportChoice) => AsyncStorage.setItem(key(uid), JSON.stringify(choice)).catch(() => {});

const readServer = async (uid: string): Promise<SportChoice | null> => {
  try {
    const data = (await getDoc(settings(uid))).data();
    return toChoice(data?.sport, data?.sportAt?.toMillis?.());
  } catch {
    return null;
  }
};
/** Sem internet a gravação se perde quando o app fecha; o aparelho lembra e tenta de novo na próxima abertura. */
const writeServer = (uid: string, { sport, at }: SportChoice) =>
  setDoc(settings(uid), { sport, sportAt: Timestamp.fromMillis(at) }, { merge: true }).catch(() => {});

async function load(uid: string | undefined) {
  if (state.uid !== uid) show({ uid, choice: null });
  // A pessoa pode escolher enquanto o app ainda lê: a escolha dela é a mais nova e ganha das outras.
  const settle = (found: SportChoice | null) => {
    const next = latest(state.choice, found);
    if (state.uid === uid && next !== state.choice) show({ uid, choice: next });
  };
  const local = await readLocal(uid);
  settle(local);
  if (!uid) return;
  const server = await readServer(uid);
  settle(server);
  if (state.uid !== uid || !state.choice) return;
  if (state.choice.at > (server?.at ?? -1)) writeServer(uid, state.choice);
  if (state.choice.at > (local?.at ?? -1)) writeLocal(uid, state.choice);
}

/** Uma vez só, nas abas: troca de conta troca também o tipo aberto. */
export function useSportSync(uid: string | undefined) {
  useEffect(() => {
    load(uid);
  }, [uid]);
}

export function chooseSport(sport: WorkoutModality) {
  const choice = { sport, at: Date.now() };
  show({ ...state, choice });
  writeLocal(state.uid, choice);
  if (state.uid) writeServer(state.uid, choice);
}

export function useSport(): WorkoutModality | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state.choice?.sport ?? null,
    () => null,
  );
}
