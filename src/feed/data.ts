import {
  collection, deleteDoc, doc, getDoc, getDocs, increment, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, where, writeBatch,
  type DocumentData, type DocumentSnapshot,
} from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { list, num, remote, text, type Loaded, type Remote } from '@/profile/data';
import { isDemo, useDemo } from '@/profile/demo';
import { MODALITY_ORDER } from '@/profile/stats';
import { WOD_FORMATS } from '@/profile/types';
import { POST_TYPE_ORDER } from '@/theme';
import { toExercises } from '@/workouts/plan-store';
import { toKind } from '@/workouts/run-kinds';
import { withTimeout } from '@/workouts/save';
import { demo, useDemoFeed } from './demo';
import { deletePhotos, uploadPhotos, type LocalPhoto } from './photos';
import { DAY_MS, FEED_DAYS, type Attachment, type Comment, type Photo, type Post } from './post';

const MAX_POSTS = 40;
const MAX_MINE = 20;
const MAX_COMMENTS = 200;

const posts = () => collection(firebase().db, 'posts');
const postDoc = (id: string) => doc(posts(), id);
const commentsOf = (id: string) => collection(postDoc(id), 'comments');
const likeDoc = (id: string, uid: string) => doc(postDoc(id), 'likes', uid);
const blocks = () => collection(firebase().db, 'blocks');

const numbers = (v: unknown) => (Array.isArray(v) ? v.map(num).filter((n) => n !== null) : []);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** O post vem de outra pessoa: campo que falta ou não serve vira vazio, e o desenho só passa se for mesmo um desenho. */
function toAttachment(d: DocumentData | null | undefined): Attachment | null {
  const modality = MODALITY_ORDER.find((m) => m === d?.modality);
  if (!d || !modality) return null;
  return {
    modality,
    title: text(d.title),
    durationS: num(d.durationS) ?? 0,
    kind: modality === 'run' ? toKind(d.kind) : null,
    distanceM: num(d.distanceM) ?? 0,
    splits: numbers(d.splits).filter((s) => s > 0),
    shape: strings(d.shape).filter((s) => s.length < 8000 && /^M[\d. L]+$/.test(s)),
    volumeKg: num(d.volumeKg) ?? 0,
    sets: num(d.sets) ?? 0,
    exercises: toExercises(d.exercises),
    moves: strings(d.moves),
    rounds: num(d.rounds),
    wod: d.wod ? { format: WOD_FORMATS.find((f) => f === d.wod.format) ?? 'Outro', result: text(d.wod.result), rx: d.wod.rx === true } : null,
  };
}

function toPost(snap: DocumentSnapshot): Post | null {
  // Post recém-escrito ainda não tem a hora do servidor: vale a do aparelho.
  const d = snap.data({ serverTimestamps: 'estimate' });
  const type = POST_TYPE_ORDER.find((t) => t === d?.type);
  const at = d?.createdAt?.toDate?.() as Date | undefined;
  if (!d || !type || !at) return null;
  return {
    id: snap.id,
    authorId: text(d.authorId),
    name: text(d.author?.name) || 'Alguém',
    type,
    text: text(d.text),
    place: text(d.place) || null,
    visibility: d.visibility === 'public' ? 'public' : 'followers',
    attachment: toAttachment(d.attachment),
    photos: list(d.media)
      .map((m) => ({ url: text(m.url), path: text(m.path), width: num(m.width) ?? 1, height: num(m.height) ?? 1 }))
      .filter((m) => m.url.startsWith('https://firebasestorage.googleapis.com/')),
    likes: Math.max(0, num(d.likeCount) ?? 0),
    comments: Math.max(0, num(d.commentCount) ?? 0),
    at,
  };
}

export type Blocked = { id: string; name: string };

/** Quem a pessoa bloqueou e quem a bloqueou: os dois lados somem. `mine` são os que ela pode desbloquear. */
export function useBlocks(uid: string | undefined): { hidden: Set<string>; mine: Blocked[]; ready: boolean } {
  const [mine, setMine] = useState<{ uid: string; list: Blocked[] } | null>(null);
  const [others, setOthers] = useState<{ uid: string; list: string[] } | null>(null);
  useEffect(() => {
    if (!uid) return;
    const stops = [
      onSnapshot(
        query(blocks(), where('blockerId', '==', uid)),
        (snap) => setMine({ uid, list: snap.docs.map((d) => ({ id: text(d.data().blockedId), name: text(d.data().name) })) }),
        () => setMine({ uid, list: [] }),
      ),
      onSnapshot(
        query(blocks(), where('blockedId', '==', uid)),
        (snap) => setOthers({ uid, list: snap.docs.map((d) => text(d.data().blockerId)) }),
        () => setOthers({ uid, list: [] }),
      ),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid]);
  return useMemo(() => {
    const ready = mine?.uid === uid && others?.uid === uid;
    const list = mine && ready ? mine.list : [];
    return { hidden: new Set([...list.map((b) => b.id), ...(others && ready ? others.list : [])]), mine: list, ready };
  }, [mine, others, uid]);
}

/** Para você: os posts públicos da última semana e os da própria pessoa, do mais novo ao mais antigo. */
export function useFeed(uid: string | undefined): Remote<Post[]> {
  const sample = useDemo();
  const example = useDemoFeed();
  const blocked = useBlocks(uid);
  const [everyone, setEveryone] = useState<Loaded<Post[]> | null>(null);
  const [mine, setMine] = useState<Loaded<Post[]> | null>(null);

  useEffect(() => {
    if (!uid) return;
    const since = Timestamp.fromMillis(Date.now() - FEED_DAYS * DAY_MS);
    const recent = [where('createdAt', '>=', since), orderBy('createdAt', 'desc')] as const;
    const stops = ([[setEveryone, query(posts(), where('visibility', '==', 'public'), ...recent, limit(MAX_POSTS))], [setMine, query(posts(), where('authorId', '==', uid), ...recent, limit(MAX_MINE))]] as const).map(
      ([show, wanted]) =>
        onSnapshot(
          wanted,
          { includeMetadataChanges: true },
          (snap) => {
            // Sem internet, "nenhum post" pode ser só falta de cópia no aparelho.
            if (snap.empty && snap.metadata.fromCache) show({ uid, error: true });
            else show({ uid, value: snap.docs.map(toPost).filter((p) => p !== null) });
          },
          () => show({ uid, error: true }),
        ),
    );
    return () => stops.forEach((stop) => stop());
  }, [uid]);

  if (sample) return { status: 'ready', value: example.posts };
  // Sem Firebase não há de quem buscar: o mural está mesmo apagado.
  if (!uid) return { status: 'ready', value: [] };
  const [all, own] = [remote(everyone, uid), remote(mine, uid)];
  if (all.status !== 'ready') return own.status === 'ready' && own.value.length > 0 ? own : all;
  if (own.status === 'loading' || !blocked.ready) return { status: 'loading' };
  const found = new Map([...all.value, ...(own.status === 'ready' ? own.value : [])].map((p) => [p.id, p]));
  return { status: 'ready', value: [...found.values()].filter((p) => !blocked.hidden.has(p.authorId)).sort((a, b) => b.at.getTime() - a.at.getTime()) };
}

/** Um post só, para a tela dele. `null` quando foi apagado ou a pessoa não pode ver. */
export function usePost(id: string): Remote<Post | null> {
  const sample = useDemo();
  const example = useDemoFeed();
  const [state, setState] = useState<Loaded<Post | null> | null>(null);
  useEffect(() => {
    if (sample || !id) return;
    return onSnapshot(postDoc(id), (snap) => setState({ uid: id, value: toPost(snap) }), () => setState({ uid: id, value: null }));
  }, [id, sample]);
  return sample ? { status: 'ready', value: example.posts.find((p) => p.id === id) ?? null } : remote(state, id);
}

export function useComments(id: string, uid: string | undefined): Remote<Comment[]> {
  const sample = useDemo();
  const example = useDemoFeed();
  const { hidden } = useBlocks(uid);
  const [state, setState] = useState<Loaded<Comment[]> | null>(null);
  useEffect(() => {
    if (sample || !id) return;
    return onSnapshot(
      query(commentsOf(id), orderBy('createdAt', 'asc'), limit(MAX_COMMENTS)),
      (snap) =>
        setState({
          uid: id,
          value: snap.docs.map((c) => {
            const d = c.data({ serverTimestamps: 'estimate' });
            return { id: c.id, authorId: text(d.authorId), name: text(d.name) || 'Alguém', text: text(d.text), at: (d.createdAt?.toDate?.() as Date | undefined) ?? new Date() };
          }),
        }),
      () => setState({ uid: id, error: true }),
    );
  }, [id, sample]);
  if (sample) return { status: 'ready', value: example.comments[id] ?? [] };
  const found = remote(state, id);
  return found.status === 'ready' ? { status: 'ready', value: found.value.filter((c) => !hidden.has(c.authorId)) } : found;
}

/** Se a pessoa já deu energia. O número vem do post; `toggle` acende na hora e desfaz se não gravar. */
export function useEnergy(post: Post, uid: string | undefined): { on: boolean; toggle: () => void } {
  const sample = useDemo();
  const example = useDemoFeed();
  const [found, setFound] = useState<{ key: string; on: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const key = `${uid}/${post.id}`;
  useEffect(() => {
    if (sample || !uid) return;
    let alive = true;
    getDoc(likeDoc(post.id, uid)).then((snap) => alive && setFound({ key: `${uid}/${post.id}`, on: snap.exists() }), () => {});
    return () => {
      alive = false;
    };
  }, [post.id, sample, uid]);

  const on = sample ? example.liked.includes(post.id) : found?.key === key && found.on;
  const toggle = () => {
    if (sample) return demo.like(post.id, !on);
    // Sem saber se já deu, somar de novo seria recusado.
    if (!uid || busy || found?.key !== key) return;
    setBusy(true);
    setFound({ key, on: !on });
    const batch = writeBatch(firebase().db);
    if (on) batch.delete(likeDoc(post.id, uid));
    else batch.set(likeDoc(post.id, uid), { createdAt: serverTimestamp() });
    batch.update(postDoc(post.id), { likeCount: increment(on ? -1 : 1) });
    batch
      .commit()
      .catch(() => setFound({ key, on }))
      .finally(() => setBusy(false));
  };
  return { on, toggle };
}

export const newPostId = () => (isDemo() ? `demo-${Date.now()}` : doc(posts()).id);

type Draft = Pick<Post, 'id' | 'name' | 'type' | 'text' | 'place' | 'visibility' | 'attachment'> & { activityId: string | null; photos: LocalPhoto[] };

/** Separa a foto que não subiu, para a tela oferecer postar sem ela, do post que não gravou. */
export class PhotoError extends Error {}

/** O post e a marca de "já publicado" no treino entram juntos ou não entram. */
export async function publish(uid: string, { id, name, activityId, photos, ...content }: Draft) {
  if (isDemo()) {
    demo.add({ ...content, id, name, authorId: 'eu', photos: photos.map((p) => ({ url: p.uri, path: '', width: p.width, height: p.height })), likes: 0, comments: 0, at: new Date() });
    return;
  }
  let media: Photo[] = [];
  try {
    media = await uploadPhotos(uid, id, photos);
  } catch {
    throw new PhotoError();
  }
  const batch = writeBatch(firebase().db);
  batch.set(postDoc(id), {
    ...content, authorId: uid, author: { name }, media, publicRoute: null, likeCount: 0, commentCount: 0, lastComment: null, createdAt: serverTimestamp(),
  });
  if (activityId) batch.update(doc(firebase().db, 'users', uid, 'activities', activityId), { postId: id });
  await withTimeout(batch.commit());
}

/** Leva junto comentários e energias, e devolve o treino para poder ser publicado de novo. */
export async function deletePost(uid: string, post: Post) {
  if (isDemo()) return demo.remove(post.id);
  const [comments, likes, workouts] = await Promise.all([
    getDocs(query(commentsOf(post.id), limit(MAX_COMMENTS))),
    getDocs(query(collection(postDoc(post.id), 'likes'), limit(MAX_COMMENTS))),
    getDocs(query(collection(firebase().db, 'users', uid, 'activities'), where('postId', '==', post.id), limit(1))),
  ]);
  const batch = writeBatch(firebase().db);
  [...comments.docs, ...likes.docs].forEach((d) => batch.delete(d.ref));
  workouts.docs.forEach((d) => batch.update(d.ref, { postId: null }));
  batch.delete(postDoc(post.id));
  await withTimeout(batch.commit());
  await deletePhotos(post.photos);
}

export function addComment(uid: string, postId: string, name: string, body: string) {
  if (isDemo()) return Promise.resolve(demo.comment(postId, { id: `demo-${Date.now()}`, authorId: 'eu', name, text: body, at: new Date() }));
  const comment = doc(commentsOf(postId));
  const batch = writeBatch(firebase().db);
  batch.set(comment, { authorId: uid, name, text: body, createdAt: serverTimestamp() });
  batch.update(postDoc(postId), { commentCount: increment(1), lastComment: comment.id });
  return withTimeout(batch.commit());
}

export function removeComment(postId: string, commentId: string) {
  if (isDemo()) return Promise.resolve(demo.uncomment(postId, commentId));
  const batch = writeBatch(firebase().db);
  batch.delete(doc(commentsOf(postId), commentId));
  batch.update(postDoc(postId), { commentCount: increment(-1), lastComment: commentId });
  return withTimeout(batch.commit());
}

/** O nome fica guardado para a lista de Configurações, onde dá para desfazer. */
export function block(uid: string, who: Blocked) {
  if (isDemo()) return Promise.resolve(demo.hide(who.id));
  return withTimeout(setDoc(doc(blocks(), `${uid}_${who.id}`), { blockerId: uid, blockedId: who.id, name: who.name, createdAt: serverTimestamp() }));
}
export const unblock = (uid: string, id: string) => withTimeout(deleteDoc(doc(blocks(), `${uid}_${id}`)));

export const REPORT_REASONS = ['Ofensa ou assédio', 'Nudez ou conteúdo sexual', 'Risco à saúde', 'Propaganda ou golpe', 'Outro motivo'] as const;

export function report(uid: string, target: { postId: string; authorId: string; commentId?: string }, reason: (typeof REPORT_REASONS)[number]) {
  if (isDemo()) return Promise.resolve();
  return withTimeout(
    setDoc(doc(collection(firebase().db, 'reports')), { ...target, commentId: target.commentId ?? null, reporterId: uid, reason, status: 'open', createdAt: serverTimestamp() }),
  );
}
