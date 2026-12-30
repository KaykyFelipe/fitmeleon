import { useSyncExternalStore } from 'react';

import { demoActivities, demoRoute } from '@/profile/demo';
import type { WorkoutModality } from '@/theme';
import type { FollowStatus } from '@/types/models';
import { attachmentOf, type Comment, type Post } from './post';

/** Posts de exemplo, com pessoas inventadas. Vivem só na memória: curtir, comentar e postar funcionam e nada é gravado. */
type State = { posts: Post[]; liked: string[]; following: Map<string, FollowStatus>; followers: { id: string; status: FollowStatus; at: number }[]; comments: Record<string, Comment[]> };

const hours = (n: number) => new Date(Date.now() - n * 3_600_000);

function start(): State {
  const list = demoActivities(new Date());
  const done = (modality: WorkoutModality) => {
    const a = list.find((x) => x.modality === modality)!;
    return attachmentOf(a, a.run ? [demoRoute(a.run.distanceM)] : []);
  };
  const post = (id: string, name: string, change: Partial<Post>): Post => ({
    id, authorId: id, name, type: 'gym', text: '', place: null, visibility: 'public', attachment: null, photos: [], likes: 0, comments: 0, at: new Date(), ...change,
  });
  return {
    posts: [
      post('demo-caio', 'Caio', { type: 'run', text: 'Quebrei no 7, mas voltei andando firme.', place: 'Parque Ibirapuera', attachment: done('run'), likes: 41, comments: 3, at: hours(0.6) }),
      post('demo-bia', 'Bia', { text: 'Costas em dia! Subi a carga.', attachment: done('gym'), likes: 128, comments: 0, at: hours(2) }),
      post('demo-lu', 'Lu', { type: 'meal', text: 'Marmita da semana pronta: arroz, feijão, frango e muita couve.', likes: 73, at: hours(4) }),
      post('demo-theo', 'Théo', { type: 'crossfit', text: 'Hoje saiu!', attachment: done('crossfit'), likes: 56, at: hours(9) }),
      post('demo-nina', 'Nina', { type: 'home', text: 'Sala vira academia, sim.', attachment: done('home'), likes: 19, at: hours(27) }),
      post('demo-rafa', 'Rafa', { type: 'progress', text: 'Três meses sem faltar. Antes eu cansava na escada.', likes: 210, at: hours(50) }),
    ],
    liked: [],
    following: new Map([['demo-bia', 'accepted']]),
    followers: [
      { id: 'demo-nina', status: 'pending', at: Date.now() },
      { id: 'demo-caio', status: 'accepted', at: Date.now() - 86_400_000 },
    ],
    comments: {
      'demo-caio': [
        { id: 'c1', authorId: 'demo-bia', name: 'Bia', text: 'Voltar também é treino!', at: hours(0.5), parentId: null, likes: 4, replies: 1 },
        { id: 'c2', authorId: 'demo-lu', name: 'Lu', text: 'Sábado vou junto.', at: hours(0.4), parentId: null, likes: 1, replies: 0 },
        { id: 'c3', authorId: 'demo-caio', name: 'Caio', text: 'Treino de paciência, né?', at: hours(0.2), parentId: 'c1', likes: 2, replies: 0 },
      ],
    },
  };
}

let state: State | null = null;
const listeners = new Set<() => void>();
const read = () => (state ??= start());
const change = (next: Partial<State>) => {
  state = { ...read(), ...next };
  listeners.forEach((l) => l());
};
const edit = (id: string, by: (p: Post) => Post) => read().posts.map((p) => (p.id === id ? by(p) : p));

const editComment = (post: string, id: string | null, by: (c: Comment) => Comment) => (read().comments[post] ?? []).map((c) => (c.id === id ? by(c) : c));

export const useDemoFeed = (): State =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    read,
  );

export const demo = {
  add: (post: Post) => change({ posts: [post, ...read().posts] }),
  remove: (id: string) => change({ posts: read().posts.filter((p) => p.id !== id) }),
  hide: (authorId: string) => change({ posts: read().posts.filter((p) => p.authorId !== authorId) }),
  like: (id: string, on: boolean) =>
    change({ posts: edit(id, (p) => ({ ...p, likes: p.likes + (on ? 1 : -1) })), liked: on ? [...read().liked, id] : read().liked.filter((x) => x !== id) }),
  follow: (id: string, next: FollowStatus | 'none') => {
    const following = new Map(read().following);
    if (next === 'none') following.delete(id);
    else following.set(id, next);
    change({ following });
  },
  answer: (id: string, yes: boolean) =>
    change({ followers: read().followers.flatMap((f) => (f.id !== id ? [f] : yes ? [{ ...f, status: 'accepted' as const }] : [])) }),
  comment: (id: string, comment: Comment) =>
    change({
      posts: edit(id, (p) => ({ ...p, comments: p.comments + 1 })),
      comments: { ...read().comments, [id]: [...editComment(id, comment.parentId, (c) => ({ ...c, replies: c.replies + 1 })), comment] },
    }),
  uncomment: (id: string, commentId: string) => {
    const gone = (read().comments[id] ?? []).find((c) => c.id === commentId);
    change({
      posts: edit(id, (p) => ({ ...p, comments: p.comments - 1 })),
      comments: { ...read().comments, [id]: editComment(id, gone?.parentId ?? null, (c) => ({ ...c, replies: c.replies - 1 })).filter((c) => c.id !== commentId) },
    });
  },
  likeComment: (id: string, commentId: string, on: boolean) =>
    change({
      comments: { ...read().comments, [id]: editComment(id, commentId, (c) => ({ ...c, likes: c.likes + (on ? 1 : -1) })) },
      liked: on ? [...read().liked, commentId] : read().liked.filter((x) => x !== commentId),
    }),
};
