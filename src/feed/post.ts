import type { Activity, WodFormat } from '@/profile/types';
import type { PostType, Theme, WorkoutModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { decodePolyline, distanceM, encodePolyline, simplifyRoute, type Point } from '../lib/geo.ts';
import { formatHours } from '../profile/stats.ts';
import { workoutPaint } from '../workouts/body-paint.ts';
import { kg, pace, relativeDay, shortDate, volumeKg } from '../workouts/describe.ts';
import { exercisesFrom, type PlanExercise } from '../workouts/plans.ts';
import { mainNumber, MORE_SPORTS, sportLines, type SportData } from '../workouts/more-sports.ts';
import { kindOf, kmh, kmhText, RUN_KINDS, type RunKind } from '../workouts/run-kinds.ts';
import { pathOf, routeShape } from '../workouts/run-shape.ts';
import { formatNumber } from '../lib/format.ts';

/** O que é um post e o que um treino leva para dentro dele (docs/especificacao.md, seções 3 e 6). Lógica pura. */

export type Visibility = 'public' | 'followers';
/** Foto de um post. No vídeo, ela é a capa: um app antigo mostra a capa no lugar dele. */
export type Photo = { url: string; path: string; width: number; height: number; video?: Clip };
export type Clip = { url: string; path: string; durationS: number };

/**
 * Cópia do treino que vai junto do post. Peso, batimento e calorias ficam de fora, e as regras do banco
 * recusam qualquer campo que não esteja aqui.
 */
export type Attachment = {
  modality: WorkoutModality;
  title: string;
  durationS: number;
  kind: RunKind | null;
  distanceM: number;
  /** Segundos de cada quilômetro completo. */
  splits: number[];
  /** O percurso de verdade, sem os 200 metros de cada ponta: um texto em formato polyline por trecho. Vazio sem mapa. */
  route: string[];
  volumeKg: number;
  sets: number;
  exercises: PlanExercise[];
  moves: string[];
  rounds: number | null;
  wod: { format: WodFormat; result: string; rx: boolean } | null;
  /** Só nos outros esportes. O esforço fica com a pessoa. */
  sport?: Omit<SportData, 'effort'>;
};

export type Post = {
  id: string;
  authorId: string;
  name: string;
  type: PostType;
  text: string;
  place: string | null;
  visibility: Visibility;
  attachment: Attachment | null;
  photos: Photo[];
  likes: number;
  comments: number;
  at: Date;
};

export type Comment = {
  id: string;
  authorId: string;
  name: string;
  text: string;
  at: Date;
  /** Comentário que este responde. `null` responde ao post. */
  parentId: string | null;
  likes: number;
  replies: number;
};

export const MAX_TEXT = 500;
export const MAX_COMMENT = 500;
export const MAX_PLACE = 60;
export const MAX_PHOTOS = 10;
/** Cada vídeo é preparado no celular antes de subir: mais que isto demoraria demais. */
export const MAX_VIDEOS = 2;
export const DAY_MS = 86_400_000;
/** O mural mostra a última semana. */
export const FEED_DAYS = 7;
export const SHAPE = { width: 1000, height: 600 } as const;
const HIDDEN_M = 200;

const waits = (a: Activity, now: number) => !a.postId && a.startAt.getTime() + a.durationS * 1000 > now - DAY_MS && a.startAt.getTime() <= now;

/** O último treino, de qualquer tipo, que terminou nas últimas 24 horas e ainda não foi publicado. */
export const lastToPost = (activities: Activity[], now: number): Activity | undefined => activities.find((a) => waits(a, now));

/**
 * O treino que o Novo post oferece: o último daquele tipo que terminou nas últimas 24 horas e ainda não foi publicado.
 * `chosen` é o que a pessoa escolheu no perfil: vale de qualquer dia, e nenhum outro do mesmo tipo entra no lugar dele.
 * A lista vem do mais novo para o mais antigo.
 */
export function readyToPost(activities: Activity[], type: PostType, now: number, chosen?: string): Activity | undefined {
  if (chosen) {
    const found = activities.find((a) => a.id === chosen);
    if (!found) return undefined;
    if (found.modality === type) return found.postId ? undefined : found;
  }
  return activities.find((a) => a.modality === type && waits(a, now));
}

/** O treino pronto entra sozinho no post, e só fica de fora se a pessoa tirou. Sem ele, o post não tem Ver treino. */
export const goesInPost = (ready: Activity | undefined, removed: string[]): boolean => ready !== undefined && !removed.includes(ready.id);

/** Tira os primeiros e os últimos metros, contados pelo caminho todo. Percurso curto demais some por inteiro. */
export function trimSegments(segments: Point[][], trimM = HIDDEN_M): Point[][] {
  let walked = 0;
  const at = segments.map((s) => s.map((p, i) => (walked += i ? distanceM(s[i - 1], p) : 0)));
  const total = walked;
  if (total <= trimM * 2) return [];
  return segments.map((s, i) => s.filter((_, j) => at[i][j] >= trimM && at[i][j] <= total - trimM)).filter((s) => s.length > 1);
}

/** O percurso como vai para o post. Quem mora onde a corrida começou não aparece: as pontas saem antes de gravar. */
export const publicRoute = (segments: Point[][]): string[] => simplifyRoute(trimSegments(segments)).map(encodePolyline);

/** Percurso que veio no post de outra pessoa: só passa o que for mesmo um caminho na Terra. */
export const safeRoute = (lines: string[]): string[] =>
  lines.slice(0, 20).filter((l) => {
    if (l.length > 4000 || !/^[?-~]+$/.test(l)) return false;
    const points = decodePolyline(l);
    return points.length > 1 && points.every((p) => Math.abs(p.lat) <= 85 && Math.abs(p.lng) <= 180);
  });

/** O percurso só como desenho, em um quadro de `SHAPE`: é o que aparece quando o mapa não carrega. */
export function drawing(route: string[]): string[] {
  const lines = route.map(decodePolyline);
  return (routeShape(lines, { ...SHAPE, pad: 0 })?.lines ?? []).filter((l) => l.length > 1).map(pathOf);
}

export function attachmentOf(a: Activity, segments: Point[][] = []): Attachment {
  return {
    modality: a.modality,
    title: a.title.slice(0, 80),
    durationS: a.durationS,
    kind: a.run ? kindOf(a) : null,
    distanceM: Math.round(a.run?.distanceM ?? 0),
    splits: (a.run?.splits ?? []).slice(0, 100),
    route: publicRoute(segments),
    volumeKg: Math.round(volumeKg(a)),
    // O drop-set é a mesma série com menos carga.
    sets: a.sets.filter((s) => !s.drop).length,
    exercises: exercisesFrom(a),
    moves: a.moves.slice(0, 20).map((m) => (m.reps ? `${m.reps} ${m.name}` : m.name)),
    rounds: a.rounds ?? null,
    wod: a.wod ? { format: a.wod.format, result: a.wod.result, rx: a.wod.rx } : null,
    ...(a.sport && { sport: { id: a.sport.id, nums: a.sport.nums, picks: a.sport.picks } }),
  };
}

/** Os números da faixa, no máximo três, do mais importante ao menos. */
export function numbersOf(a: Attachment): { value: string; label: string }[] {
  const time = a.durationS > 0 && { value: formatHours(a.durationS), label: 'tempo' };
  const list = (() => {
    switch (a.modality) {
      case 'run': {
        const paced = a.distanceM > 0 && a.durationS > 0;
        const speed = a.kind === 'ride' ? { value: kmhText(kmh(a.distanceM, a.durationS)), label: 'km/h' } : { value: pace(a.distanceM, a.durationS).replace('/km', ''), label: 'ritmo /km' };
        return [
          a.distanceM > 0 && { value: `${formatNumber(a.distanceM / 1000, 1)} km`, label: 'distância' },
          paced && speed,
          time,
        ];
      }
      case 'gym': {
        // Só cabem três: com cardio, os minutos dele entram no lugar das séries.
        const cardio = a.exercises.reduce((sum, e) => sum + (e.minutes ?? 0), 0);
        return [
          a.volumeKg > 0 && { value: kg(a.volumeKg), label: 'carga' },
          time,
          cardio > 0 ? { value: formatHours(cardio * 60), label: 'cardio' } : a.sets > 0 && { value: String(a.sets), label: a.sets === 1 ? 'série' : 'séries' },
        ];
      }
      case 'crossfit':
        return [a.wod?.result ? { value: a.wod.result, label: 'resultado' } : time, a.wod && { value: a.wod.rx ? 'RX' : 'Adaptado', label: a.wod.format }];
      case 'home':
        return [
          time,
          a.moves.length > 0 && { value: String(a.moves.length), label: a.moves.length === 1 ? 'exercício' : 'exercícios' },
          a.rounds !== null && a.rounds > 0 && { value: String(a.rounds), label: a.rounds === 1 ? 'round' : 'rounds' },
        ];
      case 'sport': {
        if (!a.sport) return [time];
        const main = mainNumber(a.sport);
        // Mais um: o que a pessoa fez naquele jogo. As linhas de cima já são o placar e o tempo.
        const [more] = sportLines(a.sport, a.durationS).filter(([label, value]) => ['Tipo', 'Jogo', 'Estilo', 'Treino', 'Posição', 'Prancha', 'Onde'].includes(label) && value.length <= 14);
        return [main, time, more && { value: more[1], label: more[0].toLowerCase() }];
      }
    }
  })();
  return list.filter((n) => typeof n === 'object' && n !== null);
}

/** Os números do treino em uma linha: "5,2 km · 5:10 ritmo /km · 27 min". */
export const lineOf = (a: Attachment): string =>
  numbersOf(a).map((n) => (/^[\d,.]+$/.test(n.value) ? `${n.value} ${n.label}` : n.label === 'cardio' ? `${n.value} de cardio` : n.value)).join(' · ');

/** Os treinos que a pessoa postou, como atividades. É o que os outros veem na aba Atividades dela: o que não foi postado fica com ela. */
export const postedActivities = (posts: Post[]): Activity[] =>
  posts.flatMap(({ id, at, attachment: a }) =>
    a
      ? [
          {
            id, modality: a.modality, title: a.title, startAt: at, durationS: a.durationS, calories: null,
            run: a.modality === 'run' ? { ...(a.kind && { kind: a.kind }), distanceM: a.distanceM, elevationM: null } : null,
            ...(a.sport && { sport: { ...a.sport, effort: null } }),
            sets: [], wod: null, moves: [], postId: id,
          },
        ]
      : [],
  );

/** "Treino", "Caminhada", "Futebol": o post tem o nome do que foi feito. */
export const labelOf = (type: PostType, labels: Record<PostType, { label: string }>, a: Attachment | null) =>
  type === 'run' && a?.kind ? RUN_KINDS[a.kind].label : type === 'sport' && a?.sport ? MORE_SPORTS[a.sport.id].label : labels[type].label;

/** A cor de um post: a do esporte que ele leva ou, sem treino, a do tipo. */
export const postTone = (type: PostType, a: Attachment | null, theme: Pick<Theme, 'modalities' | 'sports'>) => 
  type === 'sport' && a?.sport ? theme.sports[a.sport.id] : theme.modalities[type].color;

/** Músculos que o treino do post trabalhou, de 0 a 1. A lista vem de outra pessoa: exercício fora do catálogo não pinta nada. */
export const musclesOf = (a: Attachment) =>
  workoutPaint({
    modality: a.modality,
    run: a.modality === 'run' ? { distanceM: a.distanceM, elevationM: null, kind: a.kind ?? 'run' } : null,
    sets: a.exercises.flatMap((e) => Array.from({ length: Math.min(20, e.sets) }, () => ({ exercise: e.name, reps: e.reps, weightKg: 0, record: false }))),
    moves: a.moves.map((m) => ({ name: m.replace(/^\d+ /, ''), reps: null })),
  });

export type Reply = {
  comment: Comment;
  /** O comentário que ele responde foi apagado, ou é de alguém bloqueado. */
  lost: boolean;
  /** A primeira resposta a ele, que aparece ligada logo embaixo. */
  next: Comment | null;
  /** Quantas outras respostas a conversa tem, contando as respostas das respostas. */
  more: number;
};

/** A conversa vista do post (`id` nulo) ou de um comentário: o que vem antes dele e as respostas. */
export function conversation(list: Comment[], id: string | null): { above: Comment[]; focus: Comment | null; replies: Reply[] } {
  const byId = new Map(list.map((c) => [c.id, c]));
  const under = new Map<string | null, Comment[]>();
  for (const c of list) {
    const parent = c.parentId !== null && byId.has(c.parentId) ? c.parentId : null;
    under.set(parent, [...(under.get(parent) ?? []), c]);
  }
  const size = (c: Comment, seen: Set<string>): number => {
    if (seen.has(c.id)) return 0;
    seen.add(c.id);
    return 1 + (under.get(c.id) ?? []).reduce((sum, r) => sum + size(r, seen), 0);
  };
  const focus = id === null ? null : (byId.get(id) ?? null);
  const above: Comment[] = [];
  // Um dado errado no banco não pode prender o app em círculo.
  const seen = new Set<string | null>([id]);
  for (let up = focus?.parentId ?? null; up !== null && !seen.has(up) && byId.has(up); up = byId.get(up)!.parentId) {
    seen.add(up);
    above.unshift(byId.get(up)!);
  }
  const replies = (id !== null && !focus ? [] : (under.get(id) ?? [])).map((comment) => ({
    comment,
    lost: id === null && comment.parentId !== null,
    next: under.get(comment.id)?.[0] ?? null,
    more: Math.max(0, size(comment, new Set()) - 2),
  }));
  return { above, focus, replies };
}

/** "agora", "5 min", "3 h", "ontem", "qua", "16 dez". */
export function timeAgo(at: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h`;
  const day = relativeDay(at, now);
  return day === shortDate(at, now) ? day : day.toLowerCase();
}

const two = (n: number) => String(n).padStart(2, '0');
/** "13:32 · 30/12/2026", no post aberto. */
export const stampOf = (at: Date) => `${two(at.getHours())}:${two(at.getMinutes())} · ${two(at.getDate())}/${two(at.getMonth() + 1)}/${at.getFullYear()}`;

/** Texto do compartilhar. */
export function shareText(post: Post, label: string): string {
  const numbers = post.attachment ? numbersOf(post.attachment).map((n) => `${n.value} ${n.label.replace(' /km', '')}`).join(' · ') : '';
  return [`${post.name} no Fitmeleon${post.type === 'free' ? '' : ` (${label})`}`, post.text, numbers].filter(Boolean).join('\n');
}
