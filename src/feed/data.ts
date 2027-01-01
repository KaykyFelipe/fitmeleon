import {
  collection, deleteDoc, doc, getDoc, getDocs, increment, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, where, writeBatch,
  type DocumentData, type DocumentSnapshot,
} from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { list, num, OUR_FILES, remote, text, type Loaded, type Remote } from '@/profile/data';
import { isDemo, useDemo } from '@/profile/demo';
import { MODALITY_ORDER } from '@/profile/stats';
import { WOD_FORMATS } from '@/profile/types';
import { POST_TYPE_ORDER } from '@/theme';
import { toExercises } from '@/workouts/plan-store';
import { toSport } from '@/workouts/more-sports';
import { toKind } from '@/workouts/run-kinds';
import { withTimeout } from '@/workouts/save';
import { demo, useDemoFeed } from './demo';
import { useFollows } from './follows';
import { knowLikes, type Liked } from './likes';
import { deleteMedia, uploadMedia, type LocalMedia } from './photos';
import { DAY_MS, FEED_DAYS, safeRoute, type Attachment, type Clip, type Comment, type Photo, type Post } from './post';
import { useSuspended } from './suspended';

const MAX_POSTS = 40;
const MAX_MINE = 20;
const MAX_COMMENTS = 200;

const posts = () => collection(firebase().db, 'posts');
const postDoc = (id: string) => doc(posts(), id);
const commentsOf = (id: string) => collection(postDoc(id), 'comments');
const blocks = () => collection(firebase().db, 'blocks');

const numbers = (v: unknown) => (Array.isArray(v) ? v.map(num).filter((n) => n !== null) : []);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** O post vem de outra pessoa: campo que falta ou não serve vira vazio, e o percurso só passa se for mesmo um percurso. */
function toAttachment(d: DocumentData | null | undefined): Attachment | null {
  const modality = MODALITY_ORDER.find((m) => m === d?.modality);
  const sport = modality === 'sport' ? toSport(d?.sport) : null;
  if (!d || !modality || (modality === 'sport' && !sport)) return null;
  return {
    modality,
    title: text(d.title),
    durationS: num(d.durationS) ?? 0,
    kind: modality === 'run' ? toKind(d.kind) : null,
    distanceM: num(d.distanceM) ?? 0,
    splits: numbers(d.splits).filter((s) => s > 0),
    route: safeRoute(strings(d.route)),
    volumeKg: num(d.volumeKg) ?? 0,
    sets: num(d.sets) ?? 0,
    exercises: toExercises(d.exercises),
    moves: strings(d.moves),
    rounds: num(d.rounds),
    wod: d.wod ? { format: WOD_FORMATS.find((f) => f === d.wod.format) ?? 'Outro', result: text(d.wod.result), rx: d.wod.rx === true } : null,
    ...(sport && { sport: { id: sport.id, nums: sport.nums, picks: sport.picks } }),
  };
}

/** O vídeo só passa se estiver no nosso armazenamento, como a foto. */
function toClip(v: DocumentData | null | undefined): { video?: Clip } {
  const url = text(v?.url);
  return url.startsWith(OUR_FILES) ? { video: { url, path: text(v?.path), durationS: num(v?.durationS) ?? 0 } } : {};
}

export function toPost(snap: DocumentSnapshot): Post | null {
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
      .map((m) => ({ url: text(m.url), path: text(m.path), width: num(m.width) ?? 1, height: num(m.height) ?? 1, ...toClip(m.video) }))
      .filter((m) => m.url.startsWith(OUR_FILES)),
    likes: Math.max(0, num(d.likeCount) ?? 0),
    comments: Math.max(0, num(d.commentCount) ?? 0),
    at,
  };
}

/** Quanto a lista espera para já abrir com as curtidas certas. Numa rede ruim, ela abre sem elas. */
const LIKES_WAIT_MS = 1500;

/** Mostra a lista só quando já se sabe o que a pessoa curtiu nela. O que chega depois passa na frente do que esperava. */
function withLikes(uid: string | undefined): (targets: Liked[], show: () => void) => void {
  let turn = 0;
  return (targets, show) => {
    const mine = ++turn;
    const wait = uid ? knowLikes(uid, targets) : null;
    if (!wait) return show();
    void Promise.race([wait, new Promise((r) => setTimeout(r, LIKES_WAIT_MS))]).then(() => mine === turn && show());
  };
}
const likedPost = (p: Post): Liked => ({ postId: p.id, likes: p.likes });

export type Blocked = { id: string; name: string };

/** Quem a pessoa bloqueou, quem a bloqueou e quem está suspenso: todos somem. `mine` são os que ela pode desbloquear. */
export function useBlocks(uid: string | undefined): { hidden: Set<string>; mine: Blocked[]; ready: boolean } {
  const suspended = useSuspended(isDemo() ? undefined : uid);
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
    return { hidden: new Set([...list.map((b) => b.id), ...(others && ready ? others.list : []), ...[...suspended].filter((id) => id !== uid)]), mine: list, ready };
  }, [mine, others, suspended, uid]);
}

/** Cada pessoa seguida é uma escuta no banco: sem servidor, é o app que junta os posts "Só seguidores". */
const MAX_FOLLOWED = 60;
const MAX_EACH = 10;

/** Os posts "Só seguidores" de quem aceitou a pessoa. Cada um chega quando chegar: o resto do feed não espera por eles. */
function useFollowedPosts(uid: string | undefined, turn: number): Post[] {
  const sample = useDemo();
  const follows = useFollows(uid);
  const accepted = follows ? [...follows].flatMap(([id, status]) => (status === 'accepted' ? [id] : [])).slice(0, MAX_FOLLOWED).join(' ') : '';
  const [found, setFound] = useState<{ uid: string; by: Record<string, Post[]> } | null>(null);
  useEffect(() => {
    if (sample || !uid || !accepted) return;
    const since = Timestamp.fromMillis(Date.now() - FEED_DAYS * DAY_MS);
    const put = (id: string, value: Post[]) => setFound((f) => ({ uid, by: { ...(f?.uid === uid ? f.by : {}), [id]: value } }));
    const stops = accepted.split(' ').map((id) => {
      const ready = withLikes(uid);
      return onSnapshot(
        query(posts(), where('authorId', '==', id), where('visibility', '==', 'followers'), where('createdAt', '>=', since), orderBy('createdAt', 'desc'), limit(MAX_EACH)),
        (snap) => {
          const value = snap.docs.map(toPost).filter((p) => p !== null);
          ready(value.map(likedPost), () => put(id, value));
        },
        // Deixou de ser aceita, ou o banco ainda não tem a regra: os posts dessa pessoa saem da tela.
        () => put(id, []),
      );
    });
    return () => stops.forEach((stop) => stop());
  }, [accepted, sample, turn, uid]);
  return useMemo(() => (found?.uid === uid && accepted ? accepted.split(' ').flatMap((id) => found?.by[id] ?? []) : []), [accepted, found, uid]);
}

/** Sem resposta do servidor até aqui, a busca conta como falha. */
const REFRESH_MS = 10_000;

/**
 * Para você: os posts públicos da última semana, os de quem a pessoa segue e os dela, do mais novo ao mais antigo.
 * O segundo item busca tudo de novo no servidor, com a lista de antes na tela. Responde falso se ele não respondeu.
 */
export function useFeed(uid: string | undefined): [Remote<Post[]>, () => Promise<boolean>] {
  const sample = useDemo();
  const example = useDemoFeed();
  const blocked = useBlocks(uid);
  const [everyone, setEveryone] = useState<Loaded<Post[]> | null>(null);
  const [mine, setMine] = useState<Loaded<Post[]> | null>(null);
  const [turn, setTurn] = useState(0);
  const followed = useFollowedPosts(uid, turn);
  const waiting = useRef<((ok: boolean) => void) | null>(null);
  const local = sample || !uid;
  const refresh = useCallback(
    () =>
      local
        ? Promise.resolve(true)
        : new Promise<boolean>((resolve) => {
            const end = (ok: boolean) => {
              clearTimeout(timer);
              if (waiting.current === end) waiting.current = null;
              resolve(ok);
            };
            const timer = setTimeout(() => end(false), REFRESH_MS);
            waiting.current?.(false);
            waiting.current = end;
            setTurn((n) => n + 1);
          }),
    [local],
  );

  useEffect(() => {
    if (!uid) return;
    const missing = new Set(['everyone', 'mine']);
    const heard = (who: string, ok: boolean) => {
      missing.delete(who);
      if (!ok || missing.size === 0) waiting.current?.(ok);
    };
    const since = Timestamp.fromMillis(Date.now() - FEED_DAYS * DAY_MS);
    const recent = [where('createdAt', '>=', since), orderBy('createdAt', 'desc')] as const;
    const stops = ([['everyone', setEveryone, query(posts(), where('visibility', '==', 'public'), ...recent, limit(MAX_POSTS))], ['mine', setMine, query(posts(), where('authorId', '==', uid), ...recent, limit(MAX_MINE))]] as const).map(
      ([who, show, wanted]) => {
        const ready = withLikes(uid);
        // Numa busca que falhou, o que já estava na tela continua.
        const failed = () => show((before) => (before?.uid === uid && 'value' in before ? before : { uid, error: true }));
        return onSnapshot(
          wanted,
          { includeMetadataChanges: true },
          (snap) => {
            // Sem internet, "nenhum post" pode ser só falta de cópia no aparelho.
            if (snap.empty && snap.metadata.fromCache) failed();
            else {
              const value = snap.docs.map(toPost).filter((p) => p !== null);
              ready(value.map(likedPost), () => {
                show({ uid, value });
                if (!snap.metadata.fromCache) heard(who, true);
              });
            }
          },
          () => {
            failed();
            heard(who, false);
          },
        );
      },
    );
    return () => stops.forEach((stop) => stop());
  }, [turn, uid]);

  if (sample) return [{ status: 'ready', value: example.posts }, refresh];
  // Sem Firebase não há de quem buscar: o mural está mesmo apagado.
  if (!uid) return [{ status: 'ready', value: [] }, refresh];
  const [all, own] = [remote(everyone, uid), remote(mine, uid)];
  if (all.status !== 'ready') return [own.status === 'ready' && own.value.length > 0 ? own : all, refresh];
  if (own.status === 'loading' || !blocked.ready) return [{ status: 'loading' }, refresh];
  const found = new Map([...all.value, ...followed, ...(own.status === 'ready' ? own.value : [])].map((p) => [p.id, p]));
  return [{ status: 'ready', value: [...found.values()].filter((p) => !blocked.hidden.has(p.authorId)).sort((a, b) => b.at.getTime() - a.at.getTime()) }, refresh];
}

/** Quantos posts o perfil traz de cada vez. */
export const PAGE_POSTS = 15;
/** O que dá para ver de quem está no perfil: tudo, no próprio; o aberto; ou também o que é só para seguidores. */
export type Reach = 'mine' | 'open' | 'accepted';

/** Os posts de uma pessoa, do mais novo ao mais antigo, até `size`. `more` diz se ainda há outros. Sem `id`, não busca nada. */
export function usePersonPosts(id: string | undefined, reach: Reach, uid: string | undefined, size: number): { posts: Remote<Post[]>; more: boolean } {
  const sample = useDemo();
  const example = useDemoFeed();
  const key = `${id} ${reach}`;
  const [found, setFound] = useState<{ key: string; by: Record<string, Post[] | 'error'>; full: Record<string, boolean> } | null>(null);
  useEffect(() => {
    if (sample || !id) return;
    const parts = reach === 'mine' ? ['all'] : reach === 'accepted' ? ['public', 'followers'] : ['public'];
    const put = (part: string, value: Post[] | 'error', full: boolean) =>
      setFound((f) => {
        const same = f?.key === `${id} ${reach}` ? f : null;
        // Numa busca que falhou, o que já estava na tela continua.
        if (value === 'error' && Array.isArray(same?.by[part])) return same;
        return { key: `${id} ${reach}`, by: { ...same?.by, [part]: value }, full: { ...same?.full, [part]: full } };
      });
    const stops = parts.map((part) => {
      const ready = withLikes(uid);
      return onSnapshot(
        query(posts(), where('authorId', '==', id), ...(part === 'all' ? [] : [where('visibility', '==', part)]), orderBy('createdAt', 'desc'), limit(size)),
        { includeMetadataChanges: true },
        (snap) => {
          // Sem internet, "nenhum post" pode ser só falta de cópia no aparelho.
          if (snap.empty && snap.metadata.fromCache) return put(part, 'error', false);
          const value = snap.docs.map(toPost).filter((p) => p !== null);
          ready(value.map(likedPost), () => put(part, value, snap.size === size));
        },
        () => put(part, 'error', false),
      );
    });
    return () => stops.forEach((stop) => stop());
  }, [id, reach, sample, size, uid]);
  return useMemo(() => {
    if (sample) return { posts: { status: 'ready', value: example.posts.filter((p) => p.authorId === id) }, more: false };
    const by = found?.key === key ? Object.values(found.by) : [];
    const full = found?.key === key && Object.values(found.full).some(Boolean);
    if (by.length < (reach === 'accepted' ? 2 : 1)) return { posts: { status: 'loading' }, more: false };
    if (by.every((p) => p === 'error')) return { posts: { status: 'error' }, more: false };
    const all = new Map(by.flatMap((p) => (p === 'error' ? [] : p)).map((p) => [p.id, p]));
    const value = [...all.values()].sort((a, b) => b.at.getTime() - a.at.getTime());
    // Cada busca traz até `size`: passar disso deixaria um buraco entre a mais curta e a mais longa.
    return { posts: { status: 'ready', value: value.slice(0, size) }, more: full || value.length > size };
  }, [example.posts, found, id, key, reach, sample, size]);
}

/** Um post só, para a tela dele. `null` quando foi apagado ou a pessoa não pode ver. */
export function usePost(id: string, uid: string | undefined): Remote<Post | null> {
  const sample = useDemo();
  const example = useDemoFeed();
  const [state, setState] = useState<Loaded<Post | null> | null>(null);
  useEffect(() => {
    if (sample || !id) return;
    const ready = withLikes(uid);
    return onSnapshot(
      postDoc(id),
      (snap) => {
        const value = toPost(snap);
        ready(value ? [likedPost(value)] : [], () => setState({ uid: id, value }));
      },
      () => setState({ uid: id, value: null }),
    );
  }, [id, sample, uid]);
  return sample ? { status: 'ready', value: example.posts.find((p) => p.id === id) ?? null } : remote(state, id);
}

export function useComments(id: string, uid: string | undefined): Remote<Comment[]> {
  const sample = useDemo();
  const example = useDemoFeed();
  const { hidden } = useBlocks(uid);
  const [state, setState] = useState<Loaded<Comment[]> | null>(null);
  useEffect(() => {
    if (sample || !id) return;
    const ready = withLikes(uid);
    return onSnapshot(
      query(commentsOf(id), orderBy('createdAt', 'asc'), limit(MAX_COMMENTS)),
      (snap) => {
        const value = snap.docs.map((c): Comment => {
          const d = c.data({ serverTimestamps: 'estimate' });
          return {
            id: c.id,
            authorId: text(d.authorId),
            name: text(d.name) || 'Alguém',
            text: text(d.text),
            at: (d.createdAt?.toDate?.() as Date | undefined) ?? new Date(),
            parentId: text(d.parentId) || null,
            likes: Math.max(0, num(d.likeCount) ?? 0),
            replies: Math.max(0, num(d.replyCount) ?? 0),
          };
        });
        ready(value.map((c) => ({ postId: id, commentId: c.id, likes: c.likes })), () => setState({ uid: id, value }));
      },
      () => setState({ uid: id, error: true }),
    );
  }, [id, sample, uid]);
  if (sample) return { status: 'ready', value: example.comments[id] ?? [] };
  const found = remote(state, id);
  return found.status === 'ready' ? { status: 'ready', value: found.value.filter((c) => !hidden.has(c.authorId)) } : found;
}

export const newPostId = () => (isDemo() ? `demo-${Date.now()}` : doc(posts()).id);

type Draft = Pick<Post, 'id' | 'name' | 'type' | 'text' | 'place' | 'visibility' | 'attachment'> & { activityId: string | null; photos: LocalMedia[] };

/** Separa a foto que não subiu, para a tela oferecer postar sem ela, do post que não gravou. */
export class PhotoError extends Error {}

/** O post e a marca de "já publicado" no treino entram juntos ou não entram. */
export async function publish(uid: string, { id, name, activityId, photos, ...content }: Draft, onStep?: (text: string) => void) {
  if (isDemo()) {
    demo.add({ ...content, id, name, authorId: 'eu', photos: photos.map((p) => ({ url: p.uri, path: '', width: p.width, height: p.height, ...(p.video && { video: { url: p.video.uri, path: '', durationS: Math.round(p.video.edit.end - p.video.edit.start) } }) })), likes: 0, comments: 0, at: new Date() });
    return;
  }
  let media: Photo[] = [];
  try {
    media = await uploadMedia(uid, id, photos, onStep);
  } catch (cause) {
    throw new PhotoError('as fotos ou o vídeo não subiram', { cause });
  }
  const batch = writeBatch(firebase().db);
  batch.set(postDoc(id), {
    ...content, authorId: uid, author: { name }, media, likeCount: 0, commentCount: 0, lastComment: null, createdAt: serverTimestamp(),
  });
  if (activityId) batch.update(doc(firebase().db, 'users', uid, 'activities', activityId), { postId: id });
  await withTimeout(batch.commit());
}

/** Leva junto comentários e curtidas, e devolve o treino para poder ser publicado de novo. */
export async function deletePost(uid: string, post: Post) {
  if (isDemo()) return demo.remove(post.id);
  const [comments, likes, workouts] = await Promise.all([
    getDocs(query(commentsOf(post.id), limit(MAX_COMMENTS))),
    getDocs(query(collection(postDoc(post.id), 'likes'), limit(MAX_COMMENTS))),
    getDocs(query(collection(firebase().db, 'users', uid, 'activities'), where('postId', '==', post.id), limit(1))),
  ]);
  const inside = await Promise.all(comments.docs.filter((c) => (num(c.data().likeCount) ?? 0) > 0).map((c) => getDocs(query(collection(c.ref, 'likes'), limit(MAX_COMMENTS)))));
  const batch = writeBatch(firebase().db);
  [...comments.docs, ...likes.docs, ...inside.flatMap((l) => l.docs)].forEach((d) => batch.delete(d.ref));
  workouts.docs.forEach((d) => batch.update(d.ref, { postId: null }));
  batch.delete(postDoc(post.id));
  await withTimeout(batch.commit());
  await deleteMedia(post.photos);
}

/** Responde ao post ou, com `parentId`, a um comentário dele. O post conta a conversa inteira; o comentário, só as respostas a ele. */
export function addComment(uid: string, postId: string, parentId: string | null, name: string, body: string) {
  if (isDemo()) return Promise.resolve(demo.comment(postId, { id: `demo-${Date.now()}`, authorId: 'eu', name, text: body, at: new Date(), parentId, likes: 0, replies: 0 }));
  const comment = doc(commentsOf(postId));
  const batch = writeBatch(firebase().db);
  batch.set(comment, { authorId: uid, name, text: body, parentId, likeCount: 0, replyCount: 0, lastReply: null, createdAt: serverTimestamp() });
  batch.update(postDoc(postId), { commentCount: increment(1), lastComment: comment.id });
  if (parentId) batch.update(doc(commentsOf(postId), parentId), { replyCount: increment(1), lastReply: comment.id });
  return withTimeout(batch.commit());
}

/** As respostas a ele continuam na conversa, sem ele. */
export async function removeComment(postId: string, { id: commentId, parentId }: Pick<Comment, 'id' | 'parentId'>) {
  if (isDemo()) return demo.uncomment(postId, commentId);
  const [likes, parent] = await Promise.all([
    getDocs(query(collection(doc(commentsOf(postId), commentId), 'likes'), limit(MAX_COMMENTS))),
    parentId ? getDoc(doc(commentsOf(postId), parentId)) : null,
  ]);
  const batch = writeBatch(firebase().db);
  batch.delete(doc(commentsOf(postId), commentId));
  likes.docs.forEach((l) => batch.delete(l.ref));
  batch.update(postDoc(postId), { commentCount: increment(-1), lastComment: commentId });
  if (parent?.exists()) batch.update(parent.ref, { replyCount: increment(-1), lastReply: commentId });
  await withTimeout(batch.commit());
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
