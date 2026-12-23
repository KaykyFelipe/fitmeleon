import { useSyncExternalStore } from 'react';

import { demoActivities, demoRoute } from '@/profile/demo';
import type { WorkoutModality } from '@/theme';
import { attachmentOf, type Comment, type Post } from './post';

/** Posts de exemplo, com pessoas inventadas. Vivem só na memória: dar energia, comentar e postar funcionam e nada é gravado. */
type State = { posts: Post[]; liked: string[]; comments: Record<string, Comment[]> };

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
      post('demo-caio', 'Caio', { type: 'run', text: 'Quebrei no 7, mas voltei andando firme.', place: 'Parque Ibirapuera', attachment: done('run'), likes: 41, comments: 2, at: hours(0.6) }),
      post('demo-bia', 'Bia', { text: 'Costas em dia! Subi a carga.', attachment: done('gym'), likes: 128, comments: 0, at: hours(2) }),
      post('demo-lu', 'Lu', { type: 'meal', text: 'Marmita da semana pronta: arroz, feijão, frango e muita couve.', likes: 73, at: hours(4) }),
      post('demo-theo', 'Théo', { type: 'crossfit', text: 'Hoje saiu!', attachment: done('crossfit'), likes: 56, at: hours(9) }),
      post('demo-nina', 'Nina', { type: 'home', text: 'Sala vira academia, sim.', attachment: done('home'), likes: 19, at: hours(27) }),
      post('demo-rafa', 'Rafa', { type: 'progress', text: 'Três meses sem faltar. Antes eu cansava na escada.', likes: 210, at: hours(50) }),
    ],
    liked: [],
    comments: {
      'demo-caio': [
        { id: 'c1', authorId: 'demo-bia', name: 'Bia', text: 'Voltar também é treino!', at: hours(0.5) },
        { id: 'c2', authorId: 'demo-lu', name: 'Lu', text: 'Sábado vou junto.', at: hours(0.2) },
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
  comment: (id: string, comment: Comment) =>
    change({ posts: edit(id, (p) => ({ ...p, comments: p.comments + 1 })), comments: { ...read().comments, [id]: [...(read().comments[id] ?? []), comment] } }),
  uncomment: (id: string, commentId: string) =>
    change({ posts: edit(id, (p) => ({ ...p, comments: p.comments - 1 })), comments: { ...read().comments, [id]: (read().comments[id] ?? []).filter((c) => c.id !== commentId) } }),
};
