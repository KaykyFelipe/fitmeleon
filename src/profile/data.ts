import {
  collection, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, type DocumentData,
} from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { toSport } from '@/workouts/more-sports';
import { toKind } from '@/workouts/run-kinds';
import { MODALITY_ORDER } from './stats';
import { DEMO_PROFILE, demoActivities, useDemo } from './demo';
import { WOD_FORMATS, type Activity, type Profile } from './types';

/** Bastam para o gráfico e para a sequência; acima disso, o servidor vai guardar os totais prontos (etapa 4). */
const MAX_ACTIVITIES = 1000;
export const OUR_FILES = 'https://firebasestorage.googleapis.com/';

export const text = (v: unknown): string => (typeof v === 'string' ? v : '');
export const list = (v: unknown): DocumentData[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
export const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Um registro incompleto não pode derrubar a tela: sem data ou modalidade conhecida, ele fica de fora. */
function toActivity(id: string, d: DocumentData): Activity | null {
  const modality = MODALITY_ORDER.find((m) => m === d.modality);
  const startAt = d.startAt?.toDate?.() as Date | undefined;
  const sport = modality === 'sport' ? toSport(d.sport) : null;
  if (!modality || !startAt || (modality === 'sport' && !sport)) return null;
  return {
    id,
    modality,
    ...((d.source === 'apple_health' || d.source === 'health_connect') && { fromHealth: true }),
    title: text(d.title),
    startAt,
    durationS: num(d.durationS) ?? 0,
    calories: num(d.calories),
    run: d.run
      ? {
          kind: toKind(d.run.kind),
          distanceM: num(d.run.distanceM) ?? 0,
          elevationM: num(d.run.elevationM),
          altitudeM: num(d.run.altitudeM),
          splits: Array.isArray(d.run.splits) ? (d.run.splits as unknown[]).map(num).filter((s): s is number => s !== null && s > 0) : [],
          ...(num(d.run.met) && { met: num(d.run.met) as number }),
        }
      : null,
    ...(sport && { sport }),
    sets: list(d.sets).map((s) => ({
      exercise: text(s.exercise),
      reps: num(s.reps) ?? 0,
      weightKg: num(s.weightKg) ?? 0,
      record: s.record === true,
      ...(s.drop === true && { drop: true }),
      ...(s.joined === true && { joined: true }),
    })),
    ...(list(d.cardio).length > 0 && {
      cardio: list(d.cardio).map((c) => ({ exercise: text(c.exercise), durationS: num(c.durationS) ?? 0, distanceM: num(c.distanceM), at: num(c.at) ?? 0 })),
    }),
    wod: d.wod
      ? {
          name: text(d.wod.name),
          format: WOD_FORMATS.find((f) => f === d.wod.format) ?? 'Outro',
          result: text(d.wod.result),
          rx: d.wod.rx === true,
          record: d.wod.record === true,
        }
      : null,
    moves: list(d.moves).map((m) => ({ name: text(m.name), reps: num(m.reps) })),
    rounds: num(d.rounds),
    planId: text(d.planId) || null,
    postId: text(d.postId) || null,
  };
}

/** Só entra imagem guardada no nosso Storage: um endereço de fora contaria a alguém quem abriu o app. */
export const toPhotoUrl = (v: unknown): string | null => (text(v).startsWith(OUR_FILES) ? text(v) : null);

const toProfile = (d: DocumentData): Profile => ({
  name: text(d.name),
  bio: text(d.bio),
  photoUrl: toPhotoUrl(d.photoUrl),
  privateAccount: d.privateAccount === true,
  followers: num(d.counts?.followers) ?? 0,
  following: num(d.counts?.following) ?? 0,
});

export type Loaded<T> = { uid: string; value: T } | { uid: string; error: true };
/** O Firebase recusou por falta das regras ou dos índices novos, e não por falta de internet. */
export const notPublished = (e: unknown): boolean => ['permission-denied', 'failed-precondition'].includes(String((e as { code?: unknown } | null)?.code));

export type Remote<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; value: T };

/** O que foi lido de uma conta nunca aparece em outra. */
export function remote<T>(state: Loaded<T> | null, uid: string | undefined): Remote<T> {
  if (!state || state.uid !== uid) return { status: 'loading' };
  return 'error' in state ? { status: 'error' } : { status: 'ready', value: state.value };
}

/** Perfil público da pessoa logada; `null` enquanto ela não salvou nada. */
export function useMyProfile(uid: string | undefined): Remote<Profile | null> {
  const demo = useDemo();
  const [state, setState] = useState<Loaded<Profile | null> | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(firebase().db, 'users', uid),
      { includeMetadataChanges: true },
      (snap) => {
        // Sem internet, "não existe" pode ser só falta de cópia no aparelho.
        if (!snap.exists() && snap.metadata.fromCache) setState({ uid, error: true });
        else setState({ uid, value: snap.exists() ? toProfile(snap.data()) : null });
      },
      () => setState({ uid, error: true }),
    );
  }, [uid]);
  return demo ? { status: 'ready', value: DEMO_PROFILE } : remote(state, uid);
}

export function useMyActivities(uid: string | undefined): Remote<Activity[]> {
  const demo = useDemo();
  const example = useMemo(() => (demo ? demoActivities(new Date()) : []), [demo]);
  const [state, setState] = useState<Loaded<Activity[]> | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      query(collection(firebase().db, 'users', uid, 'activities'), orderBy('startAt', 'desc'), limit(MAX_ACTIVITIES)),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.empty && snap.metadata.fromCache) setState({ uid, error: true });
        else setState({ uid, value: snap.docs.map((d) => toActivity(d.id, d.data())).filter((a) => a !== null) });
      },
      () => setState({ uid, error: true }),
    );
  }, [uid]);
  return demo ? { status: 'ready', value: example } : remote(state, uid);
}

/** Primeiro nome dito no onboarding. É privado: só vira público quando a pessoa salva o perfil. */
export function useOnboardingName(uid: string | undefined): string {
  const [found, setFound] = useState<{ uid: string; name: string } | null>(null);
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    getDoc(doc(firebase().db, 'users', uid, 'private', 'onboarding'))
      .then((snap) => {
        const name = snap.data()?.name;
        if (alive && typeof name === 'string') setFound({ uid, name: name.trim().split(/\s+/)[0] });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [uid]);
  return found && found.uid === uid ? found.name : '';
}

export type ProfileEdit = Pick<Profile, 'name' | 'bio' | 'photoUrl' | 'privateAccount'>;

export async function saveProfile(uid: string, edit: ProfileEdit, exists: boolean) {
  const ref = doc(firebase().db, 'users', uid);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (exists) {
    await updateDoc(ref, { ...edit, timeZone });
    return;
  }
  await setDoc(ref, {
    ...edit,
    username: null,
    timeZone,
    defaultPostVisibility: null,
    counts: { activities: 0, followers: 0, following: 0 },
    createdAt: serverTimestamp(),
  });
}
