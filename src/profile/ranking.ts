import {
  collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, where, writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { NOBODY, useAuthor } from '@/feed/author';
import { useBlocks } from '@/feed/data';
import { firebase } from '@/lib/firebase';
import { useNow } from '@/lib/now';
import { withTimeout } from '@/workouts/save';
import { notPublished, num, remote, text, useMyActivities, type Loaded, type Remote } from './data';
import { demoRanking, useDemo } from './demo';
import { board, rankOf, type Rank, type Ranked } from './rank';
import { MODALITY_ORDER } from './stats';

/** Quantos aparecem. Quem está depois disso vê só a própria posição, embaixo. */
const TOP = 50;

const ranking = () => collection(firebase().db, 'ranking');
const mineDoc = (uid: string) => doc(firebase().db, 'ranking', uid);

function toRanked(id: string, d: DocumentData | undefined): Ranked | null {
  const modality = MODALITY_ORDER.find((m) => m === d?.modality);
  const until = d?.until?.toDate?.() as Date | undefined;
  const days = num(d?.days);
  if (!d || !modality || !until || !days) return null;
  return { id, name: text(d.name) || 'Alguém', days, record: num(d.record) ?? days, modality, until };
}

type Mine = { name: string; private: boolean; rank: Rank | null };

const publish = (uid: string, { name, private: hidden, rank }: Mine) =>
  rank && setDoc(mineDoc(uid), { ...rank, until: Timestamp.fromDate(rank.until), name, private: hidden, at: serverTimestamp() });

/** A sequência da pessoa, como apareceria no Ranking. `null` enquanto carrega. */
function useMine(uid: string | undefined): Mine | null {
  const author = useAuthor(uid);
  const activities = useMyActivities(uid);
  const now = useNow(60_000);
  return useMemo(
    () => (author.ready && activities.status === 'ready' ? { name: author.name, private: author.private, rank: rankOf(activities.value, new Date(now)) } : null),
    [activities, author.name, author.private, author.ready, now],
  );
}

/** O que está publicado: `undefined` enquanto lê, `null` para quem não entrou. Uma recusa encerra a escuta: mudar `turn` escuta de novo. */
function usePublished(uid: string | undefined, turn = 0): DocumentData | null | undefined {
  const demo = useDemo();
  const [state, setState] = useState<{ uid: string; data: DocumentData | null } | null>(null);
  useEffect(() => {
    if (!uid || demo) return;
    return onSnapshot(
      mineDoc(uid),
      (snap) => {
        // Sem internet, "não existe" pode ser só falta de cópia no aparelho.
        if (snap.exists() || !snap.metadata.fromCache) setState({ uid, data: snap.data() ?? null });
      },
      () => setState({ uid, data: null }),
    );
  }, [demo, turn, uid]);
  return state && state.uid === uid ? state.data : undefined;
}

const answers = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'onboarding');

/**
 * `joined`: se ela tocou em Entrar. Mora nas respostas privadas dela (`rankingJoined`), e vale em qualquer celular. Antes todo mundo entrava sozinho,
 * com `rankingHidden`: esse campo só continua sendo escrito para as versões antigas do app.
 */
type Choice = { joined: boolean; named: boolean };

/** `undefined` enquanto o servidor não confirma: a cópia do aparelho pode não saber que ela saiu em outro celular. */
function useChoice(uid: string | undefined): Choice | undefined {
  const demo = useDemo();
  const [state, setState] = useState<{ uid: string; choice: Choice } | null>(null);
  useEffect(() => {
    if (!uid || demo) return;
    return onSnapshot(
      answers(uid),
      { includeMetadataChanges: true },
      (snap) => {
        // O que ela acabou de tocar já vale; o resto espera o servidor.
        if (snap.metadata.fromCache && !snap.metadata.hasPendingWrites) return;
        const joined = snap.data()?.rankingJoined === true;
        setState({ uid, choice: { joined, named: text(snap.data()?.name).trim() !== '' } });
      },
      () => {},
    );
  }, [demo, uid]);
  return state && state.uid === uid ? state.choice : undefined;
}

/** Quem acabou de pedir para sair: o que apagou pode chegar antes da escolha, e nesse meio-tempo nada pode ser publicado de novo. */
const gone = new Set<string>();

/** Enquanto a conta é excluída, nada volta para o Ranking. Devolve como desfazer, se a exclusão falhar. */
export function silenceRanking(uid: string): () => void {
  if (gone.has(uid)) return () => {};
  gone.add(uid);
  return () => void gone.delete(uid);
}

/** Sai do Ranking: a escolha e o que estava publicado mudam juntos. */
async function leaveRanking(uid: string) {
  const batch = writeBatch(firebase().db);
  batch.set(answers(uid), { rankingJoined: false, rankingHidden: true }, { merge: true });
  batch.delete(mineDoc(uid));
  gone.add(uid);
  await withTimeout(batch.commit()).catch((e) => {
    gone.delete(uid);
    throw e;
  });
}

/** Se a pessoa aparece no Ranking, e a chave que liga e desliga isso. Sem sequência, ela só aparece quando tiver uma. */
export function useRankMember(uid: string | undefined) {
  const demo = useDemo();
  const choice = useChoice(uid);
  const [sample, setSample] = useState(true);
  return {
    /** `undefined` enquanto carrega. */
    joined: demo ? sample : choice?.joined,
    // Quem publica é `useRankSync`, que está sempre ligado.
    join: async () => {
      if (demo) return setSample(true);
      if (!uid) return;
      gone.delete(uid);
      await withTimeout(setDoc(answers(uid), { rankingJoined: true, rankingHidden: false }, { merge: true }));
    },
    leave: async () => {
      if (demo) return setSample(false);
      if (uid) await leaveRanking(uid);
    },
  };
}

/** Só publica quem tocou em Entrar. Quem tinha entrado sozinho, em uma versão antiga, sai. Cada treino, troca de nome ou de privacidade atualiza o que os outros veem. */
export function useRankSync(uid: string | undefined) {
  const demo = useDemo();
  const mine = useMine(uid);
  const choice = useChoice(uid);
  const shown = usePublished(uid);
  const sent = useRef('');
  useEffect(() => {
    if (!uid || demo || !mine || !choice || shown === undefined) return;
    if (!choice.joined) {
      sent.current = '';
      if (shown) void deleteDoc(mineDoc(uid)).catch(() => {});
      return;
    }
    if (gone.has(uid)) return;
    // O nome do cadastro chega depois: sem esperar, ela entraria como "Alguém".
    if (mine.name === NOBODY && choice.named) return;
    const { rank } = mine;
    // Sem sequência, o que está lá já venceu e não aparece: só muda quem pode ver.
    if (!rank) {
      if (shown && shown.private !== mine.private) void deleteDoc(mineDoc(uid)).catch(() => {});
      return;
    }
    const same =
      shown && shown.private === mine.private && shown.name === mine.name && shown.days === rank.days && shown.record === rank.record &&
      shown.modality === rank.modality && shown.until?.toMillis?.() === rank.until.getTime();
    if (same) return;
    const key = JSON.stringify([uid, mine]);
    if (sent.current === key) return;
    sent.current = key;
    void publish(uid, mine)?.catch(() => {});
  }, [choice, demo, mine, shown, uid]);
}

async function readEveryone(): Promise<Ranked[]> {
  const found = await getDocs(
    query(ranking(), where('private', '==', false), where('until', '>', Timestamp.now()), orderBy('days', 'desc'), orderBy('record', 'desc'), orderBy('until', 'desc'), limit(TOP)),
  );
  return found.docs.map((d) => toRanked(d.id, d.data())).filter((r) => r !== null);
}

/** Quem a pessoa segue, e ela. Quem é privado e ainda não aceitou não pode ser lido, e fica de fora. */
async function readFollowed(uid: string): Promise<Ranked[]> {
  const follows = await getDocs(query(collection(firebase().db, 'follows'), where('followerId', '==', uid), where('status', '==', 'accepted'), limit(200)));
  const ids = [uid, ...follows.docs.map((d) => text(d.data().followeeId)).filter(Boolean)];
  const read = await Promise.all(ids.map((id) => getDoc(doc(ranking(), id)).then((d) => toRanked(id, d.data()), () => null)));
  return read.filter((r) => r !== null);
}

/** Quantas pessoas estão na frente de quem não coube na lista. */
async function readPlace({ days, record }: Rank): Promise<number> {
  const alive = [where('private', '==', false), where('until', '>', Timestamp.now())];
  const [more, tied] = await Promise.all([
    getCountFromServer(query(ranking(), ...alive, where('days', '>', days))),
    getCountFromServer(query(ranking(), ...alive, where('days', '==', days), where('record', '>', record))),
  ]);
  return more.data().count + tied.data().count + 1;
}

export type Circle = 'Seguindo' | 'Geral';
export type Board = {
  list: Remote<Ranked[]>;
  /** O erro é do Firebase, que ainda não tem as regras ou os índices do Ranking. Tentar de novo não resolve. */
  closed: boolean;
  /** A sequência da própria pessoa, mesmo sem ter entrado. */
  mine: { name: string; private: boolean; days: number } | null;
  /** A posição de quem não coube na lista. */
  place: number | null;
  again: () => void;
};

export function useRanking(uid: string | undefined, circle: Circle): Board {
  const demo = useDemo();
  const mine = useMine(uid);
  const [turn, setTurn] = useState(0);
  const shown = usePublished(uid, turn);
  const { hidden } = useBlocks(demo ? undefined : uid);
  const [read, setRead] = useState<(Loaded<Ranked[]> & { circle: Circle }) | null>(null);
  const [closed, setClosed] = useState(false);
  const [far, setFar] = useState<{ key: string; place: number } | null>(null);
  const version = shown === undefined ? null : `${shown?.days ?? ''}·${shown?.private ?? ''}·${shown?.until?.toMillis?.() ?? ''}`;

  useEffect(() => {
    if (!uid || demo || version === null) return;
    let alive = true;
    (circle === 'Geral' ? readEveryone() : readFollowed(uid)).then(
      (value) => alive && (setRead({ uid, circle, value }), setClosed(false)),
      (e) => alive && (setRead({ uid, circle, error: true }), setClosed(notPublished(e))),
    );
    return () => {
      alive = false;
    };
  }, [circle, demo, turn, uid, version]);

  const now = useNow(60_000);
  const loaded = remote(read?.circle === circle ? read : null, uid);
  const list: Remote<Ranked[]> = demo
    ? { status: 'ready', value: demoRanking(circle, new Date(now)) }
    : loaded.status === 'ready'
      ? { status: 'ready', value: board(loaded.value, hidden, new Date(now)) }
      : loaded;

  const rank = mine?.rank ?? null;
  const outside = circle === 'Geral' && Boolean(shown) && !shown?.private && rank && list.status === 'ready' && !list.value.some((r) => r.id === uid);
  const key = outside ? `${uid}·${rank.days}·${rank.record}·${turn}` : null;
  const wanted = useRef(rank);
  useEffect(() => {
    wanted.current = rank;
  }, [rank]);
  useEffect(() => {
    if (!key || demo || !wanted.current) return;
    let alive = true;
    readPlace(wanted.current).then((place) => alive && setFar({ key, place }), () => {});
    return () => {
      alive = false;
    };
  }, [demo, key]);

  const again = useCallback(() => setTurn((n) => n + 1), []);
  return {
    list,
    closed,
    mine: mine && { name: mine.name, private: mine.private, days: rank?.days ?? 0 },
    place: far && far.key === key ? far.place : null,
    again,
  };
}
