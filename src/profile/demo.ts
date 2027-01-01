import { useSyncExternalStore } from 'react';

import type { Badge } from './badge';
import type { Point } from '@/lib/geo';
import type { PlanModality, WorkoutModality } from '@/theme';
import { dayId } from '@/workouts/form';
import type { Plan, PlanExercise } from '@/workouts/plans';
import type { Ranked } from './rank';
import type { Activity, Profile } from './types';
import type { Weight } from './weight';

/**
 * Dados de exemplo, só no desenvolvimento, para ver o Perfil cheio como no protótipo.
 * Liga em Configurações, vale até recarregar o app e nunca grava nada no Firestore.
 */
let on = false;
const listeners = new Set<() => void>();

export function setDemo(next: boolean) {
  on = __DEV__ && next;
  listeners.forEach((l) => l());
}

export const isDemo = () => on;

/** Nos dados de exemplo, a conta tem o Plus. Isto mostra o app de quem não tem plano. */
let free = false;
export function setDemoFree(next: boolean) {
  free = next;
  listeners.forEach((l) => l());
}

export function useDemo(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => on,
    () => false,
  );
}
export function useDemoFree(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => free,
    () => false,
  );
}

export const DEMO_PROFILE: Profile = {
  name: 'Diego',
  username: 'diego.treina',
  bio: 'Corrida, musculação e crossfit. Treinando para a primeira meia maratona.',
  photoUrl: null,
  badge: 'owner',
  privateAccount: false,
  activityCount: 129, followers: 1284,
  following: 312,
};

/** Quem tem o selo nos dados de exemplo. */
export const DEMO_BADGES: Record<string, Badge> = { eu: 'owner', 'demo-bia': 'pro' };
/** Como se chamam as pessoas inventadas do feed. */
export const DEMO_NAMES: Record<string, string> = { 'demo-caio': 'Caio', 'demo-bia': 'Bia', 'demo-lu': 'Lu', 'demo-theo': 'Théo', 'demo-nina': 'Nina', 'demo-rafa': 'Rafa' };

const TITLES: Record<WorkoutModality, string> = { run: 'Volta no lago do Ibira', gym: 'Costas e bíceps', crossfit: 'WOD 21-15-9', home: '5 rounds na sala', sport: 'Futebol' };
const EXERCISES = ['Puxada na frente', 'Remada curvada', 'Remada baixa', 'Rosca direta'];

const plan = (modality: PlanModality, letter: string, name: string, exercises: PlanExercise[], more: Partial<Plan> = {}): Plan => ({
  id: `demo-${modality}-${letter}`, modality, letter, name, exercises, format: null, rounds: null, ...more,
});
const sets = (...names: string[]) => names.map((name) => ({ name, sets: 4, reps: 10 }));
const reps = (...moves: [string, number][]) => moves.map(([name, n]) => ({ name, sets: 1, reps: n }));
const legs = (...parts: [string, number, number][]) => parts.map(([name, times, meters]) => ({ name, sets: times, reps: 1, meters }));

/** Os treinos de exemplo são da ficha B: a próxima da vez é a C. */
export const DEMO_PLANS: Plan[] = [
  plan('gym', 'A', 'Perna pesada', sets('Agachamento livre', 'Leg press', 'Cadeira extensora')),
  plan('gym', 'B', 'A', sets(...EXERCISES)),
  plan('gym', 'C', 'Segunda-feira', sets('Supino reto', 'Supino inclinado', 'Desenvolvimento', 'Elevação lateral', 'Tríceps na polia')),
  plan('run', 'A', 'Longão de domingo', legs(['Ritmo leve', 1, 12000])),
  plan('run', 'B', 'Tiros na pista', legs(['Aquecimento', 1, 2000], ['Tiro', 6, 400], ['Desaquecimento', 1, 1000])),
  plan('run', 'C', 'Regenerativo', legs(['Ritmo leve', 1, 5000])),
  plan('crossfit', 'A', 'Quarta', reps(['Kettlebell swing', 100], ['Box jump', 50]), { format: 'AMRAP' }),
  plan('crossfit', 'B', 'Cindy', reps(['Barra fixa', 5], ['Flexão', 10], ['Agachamento', 15]), { format: 'AMRAP' }),
  plan('crossfit', 'C', '21-15-9', reps(['Thruster', 45], ['Barra fixa', 45]), { format: 'For Time' }),
  plan('home', 'A', 'Sem barulho', reps(['Prancha', 1], ['Afundo', 12]), { rounds: 4 }),
  plan('home', 'B', 'Mobilidade', reps(['Agachamento', 10]), { rounds: 3 }),
  plan('home', 'C', 'Antes do banho', reps(['Agachamento', 15], ['Flexão', 10], ['Mountain climber', 20]), { rounds: 5 }),
];

const PATTERN: (WorkoutModality | null)[] = ['run', 'gym', 'crossfit', 'home', 'gym', 'run', 'run', 'gym', 'home', 'crossfit', 'gym', 'run', null];

/** Quase seis meses: dá para comparar 12 semanas com as 12 anteriores. */
const DAYS = 176;
/** Quanto a pessoa ainda não tinha melhorado: cai rápido no fim e devagar no começo da história. */
const behind = (ago: number, recent: number) => Math.min(ago, 84) * recent + (Math.max(0, ago - 84) * recent) / 4;

/** Carga de exemplo: sobe aos poucos, com um dia mais fraco de vez em quando. */
const load = (ago: number, exercise: number) => Math.round(([48, 42, 45, 16][exercise] * (1 - behind(ago, 0.0045) - (ago % 5 === 0 ? 0.05 : 0))) / 2) * 2;
const heaviestBefore = (ago: number, exercise: number) => Math.max(0, ...Array.from({ length: DAYS - ago - 1 }, (_, i) => (PATTERN[(ago + 1 + i) % PATTERN.length] === 'gym' ? load(ago + 1 + i, exercise) : 0)));

/** Quilômetros de exemplo: começa devagar e aperta no fim. */
const demoSplits = (meters: number, seconds: number) =>
  Array.from({ length: Math.floor(meters / 1000) }, (_, i) => Math.round((seconds / meters) * 1000 * (1.04 - i * 0.012 + Math.sin(i * 2.1) * 0.02)));

/** Percurso de exemplo: uma volta torta, inventada, com o comprimento pedido. */
export function demoRoute(meters: number): Point[] {
  const at = (u: number) => {
    const angle = u * 2 * Math.PI * 0.94;
    const radius = 1 + 0.24 * Math.sin(angle * 2 + 0.6) + 0.13 * Math.sin(angle * 3) + 0.05 * Math.sin(angle * 5 + 1);
    return { x: Math.cos(angle) * radius * 1.35, y: Math.sin(angle) * radius };
  };
  const turn = Array.from({ length: 361 }, (_, i) => at(i / 360));
  const length = turn.reduce((sum, p, i) => (i ? sum + Math.hypot(p.x - turn[i - 1].x, p.y - turn[i - 1].y) : 0), 0);
  const degrees = meters / length / 111_195;
  // Em volta do Parque Ibirapuera, em São Paulo. Longe do equador, um grau de longitude é mais curto.
  const [lat, lng] = [-23.5874, -46.6576];
  return turn.map(({ x, y }) => ({ lat: lat + y * degrees, lng: lng + (x * degrees) / Math.cos((lat * Math.PI) / 180) }));
}

export function demoActivities(now: Date): Activity[] {
  const list: Activity[] = [];
  const weekday = (now.getDay() + 6) % 7;
  for (let ago = 0; ago < DAYS; ago++) {
    const modality = PATTERN[ago % PATTERN.length];
    // Uma semana parada, para a sequência ficar em seis semanas.
    const week = Math.max(0, Math.ceil((ago - weekday) / 7));
    // E outra bem antes, com menos treinos no começo.
    if (!modality || week === 6 || week === 17 || (ago > 100 && ago % 3 === 0)) continue;
    const wave = 1 + Math.sin(ago * 1.7) * 0.3 - behind(ago, 0.004);
    list.push({
      id: `demo-${ago}`,
      modality,
      title: TITLES[modality],
      startAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago, 6, 40),
      durationS: Math.round((modality === 'home' ? 1500 : 2700) * wave),
      calories: Math.round(320 * wave),
      run: modality === 'run' ? { distanceM: 8200 * wave, elevationM: Math.round(38 * wave), altitudeM: Math.round(742 + 6 * wave), splits: demoSplits(8200 * wave, 2700 * wave) } : null,
      sets: modality === 'gym' ? Array.from({ length: 16 }, (_, i) => ({ exercise: EXERCISES[i >> 2], reps: [12, 10, 10, 8][i % 4], weightKg: load(ago, i >> 2), record: i % 4 === 0 && ago < DAYS - 14 && load(ago, i >> 2) > heaviestBefore(ago, i >> 2) })) : [],
      wod: modality === 'crossfit' ? { name: '21-15-9', format: 'For Time', result: '8:42', rx: true, record: ago < 7 } : null,
      moves:
        modality === 'crossfit'
          ? [{ name: 'Thruster 40 kg', reps: 45 }, { name: 'Barra fixa', reps: 45 }]
          : modality === 'home'
            ? [{ name: 'Agachamento', reps: 75 }, { name: 'Flexão', reps: 50 }]
            : [],
      rounds: modality === 'home' ? 3 + (ago % 3) : null,
      planId: modality === 'run' ? null : `demo-${modality}-B`,
    });
  }
  return list;
}

/** Peso de exemplo: desce devagar, sobe e desce de um registro para o outro, e tem semanas sem nenhum. */
export function demoWeights(now: Date): Weight[] {
  return Array.from({ length: DAYS }, (_, i) => DAYS - 1 - i)
    .filter((ago) => ago % 4 === 1 && !(ago > 60 && ago < 75))
    .map((ago) => ({
      day: dayId(new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago)),
      weightKg: Math.round((74.2 + ago * 0.022 + Math.sin(ago * 2.3) * 0.5) * 10) / 10,
      start: ago === DAYS - 3,
    }));
}

/** Passos de exemplo de um dia. Os de verdade só existem com a conexão de saúde. */
export const demoSteps = (day: Date) => 6200 + ((day.getDate() * 1373 + day.getMonth() * 911) % 6100);

/** A conta de exemplo não tem código de usuário: no Ranking ela é esta. */
export const DEMO_ME = 'eu';

/** O nome de uma pessoa de exemplo. No Ranking Geral, o id é o próprio nome. */
export const demoName = (id: string): string | undefined => DEMO_NAMES[id] ?? demoRanking('Geral', new Date(0)).find((p) => p.id === id)?.name;

export function demoRanking(circle: 'Seguindo' | 'Geral', now: Date): Ranked[] {
  const rows: [string, number, Ranked['modality']][] =
    circle === 'Geral'
      ? [['Malu', 212, 'run'], ['Davi', 187, 'gym'], ['Iara', 164, 'home'], ['Beto', 151, 'crossfit'], ['Tom', 148, 'home'], ['Gabi', 139, 'gym']]
      : [['Bia', 48, 'gym'], ['Nina', 35, 'home'], ['Théo', 21, 'crossfit'], [DEMO_PROFILE.name, 12, 'gym'], ['Caio', 9, 'run'], ['Lu', 7, 'home'], ['Rafa', 3, 'run']];
  const until = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
  return rows.map(([name, days, modality]) => ({ id: name === DEMO_PROFILE.name ? DEMO_ME : Object.keys(DEMO_NAMES).find((id) => DEMO_NAMES[id] === name) ?? name, name, days, record: days, modality, until }));
}
