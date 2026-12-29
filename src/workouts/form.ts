import type { Activity, Move, Wod, WorkoutSet } from '@/profile/types';
// Caminho com extensão: os testes rodam no Node.
import { sameName } from './catalog.ts';

/**
 * Registro manual de treino (docs/especificacao.md, seção 3). Lógica pura, sem tela nem banco.
 * Os campos ficam como texto enquanto a pessoa digita; os números só saem na hora de salvar.
 */

/** Corrida não entra: na versão 1 ela só vem da saúde do celular. */
export const MANUAL = ['gym', 'crossfit', 'home'] as const;
export type ManualModality = (typeof MANUAL)[number];

/** `drop` e `joined` só vêm do treino ao vivo. */
export type SetForm = { reps: string; kg: string; drop?: boolean };
export type ExerciseForm = { name: string; sets: SetForm[]; joined?: boolean };
export type MoveForm = { name: string; reps: string };

export type WorkoutForm = {
  /** Criado junto com o rascunho: salvar duas vezes grava no mesmo lugar, sem duplicar. */
  id: string;
  modality: ManualModality;
  /** Ficha de onde veio o treino, se foi uma. */
  planId: string | null;
  title: string;
  /** Dia do treino, `aaaa-mm-dd`, no fuso do aparelho. */
  day: string;
  minutes: string;
  calories: string;
  rounds: string;
  exercises: ExerciseForm[];
  moves: MoveForm[];
  format: Wod['format'];
  result: string;
  rx: boolean;
  record: boolean;
};

export const EMPTY_SET: SetForm = { reps: '', kg: '' };
export const EMPTY_EXERCISE: ExerciseForm = { name: '', sets: [EMPTY_SET] };
export const EMPTY_MOVE: MoveForm = { name: '', reps: '' };

export const dayId = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const newForm = (modality: ManualModality, id: string, now: Date): WorkoutForm => ({
  id, modality, planId: null, title: '', day: dayId(now), minutes: '', calories: '', rounds: '', exercises: [EMPTY_EXERCISE], moves: [EMPTY_MOVE],
  format: 'For Time', result: '', rx: true, record: false,
});

/** Já tem algo digitado? Só assim vale guardar o rascunho. */
export const hasContent = (f: WorkoutForm) =>
  Boolean(f.title || f.minutes || f.calories || f.rounds || f.result) ||
  f.exercises.some((e) => e.name || e.sets.some((s) => s.reps || s.kg)) ||
  f.moves.some((m) => m.name || m.reps);

/** Aceita vírgula ou ponto. `null` se não for um número até `max`. */
export function parseNumber(text: string, max: number, decimals = 0): number | null {
  const clean = text.trim().replace(',', '.');
  const pattern = decimals > 0 ? new RegExp(`^\\d+(\\.\\d{1,${decimals}})?$`) : /^\d+$/;
  if (!pattern.test(clean)) return null;
  const value = Number(clean);
  return value <= max ? value : null;
}

/** Deixa só o que cabe num campo de número, enquanto a pessoa digita. */
export const onlyDigits = (text: string) => text.replace(/\D/g, '');
export const onlyDecimal = (text: string) => text.replace(/[^\d.,]/g, '').replace('.', ',').replace(/(,.*?),/g, '$1');

const MAX = { minutes: 600, calories: 5000, rounds: 99, reps: 999, kg: 999, moveReps: 9999 };

const usedSets = (e: ExerciseForm) => e.sets.filter((s) => s.reps || s.kg);

/** O primeiro problema que impede de salvar, já no texto que aparece na tela. */
export function formProblem(f: WorkoutForm): string | null {
  const minutes = parseNumber(f.minutes, MAX.minutes);
  if (!minutes) return `Diga quanto durou, de 1 a ${MAX.minutes} minutos.`;
  if (f.calories && parseNumber(f.calories, MAX.calories) === null) return `As calorias vão até ${MAX.calories}.`;
  if (f.rounds && !parseNumber(f.rounds, MAX.rounds)) return `Os rounds vão de 1 a ${MAX.rounds}.`;

  if (f.modality === 'gym') {
    const used = f.exercises.filter((e) => e.name.trim() || usedSets(e).length > 0);
    if (used.length === 0) return 'Coloque pelo menos um exercício.';
    for (const e of used) {
      const name = e.name.trim();
      if (!name) return 'Falta o nome de um exercício.';
      if (usedSets(e).length === 0) return `Coloque uma série em ${name}.`;
      for (const s of usedSets(e)) {
        if (!parseNumber(s.reps, MAX.reps)) return `Confira as repetições de ${name}.`;
        if (s.kg && parseNumber(s.kg, MAX.kg, 2) === null) return `Confira a carga de ${name}.`;
      }
    }
    return null;
  }

  const used = f.moves.filter((m) => m.name.trim() || m.reps);
  if (used.some((m) => !m.name.trim())) return 'Falta o nome de um movimento.';
  if (used.some((m) => m.reps && !parseNumber(m.reps, MAX.moveReps))) return 'Confira as repetições dos movimentos.';
  if (f.modality === 'crossfit' && !f.title.trim() && used.length === 0) return 'Dê um nome ao WOD ou coloque um movimento.';
  return null;
}

/** Maior carga de cada exercício nos treinos anteriores. */
export function bestLoads(activities: Activity[]): Map<string, number> {
  const best = new Map<string, number>();
  for (const a of activities)
    for (const s of a.sets) {
      const key = sameName(s.exercise);
      best.set(key, Math.max(best.get(key) ?? 0, s.weightKg));
    }
  return best;
}

/** Só a série mais pesada de cada exercício pode ser recorde. A primeira vez no exercício não conta. */
export function markRecords(sets: Omit<WorkoutSet, 'record'>[], before: Map<string, number>): WorkoutSet[] {
  const beaten = new Map(before);
  const winner = new Map<string, number>();
  sets.forEach((s, i) => {
    const key = sameName(s.exercise);
    const best = beaten.get(key);
    if (best === undefined || s.weightKg <= best) return;
    beaten.set(key, s.weightKg);
    winner.set(key, i);
  });
  return sets.map((s, i) => ({ ...s, record: winner.get(sameName(s.exercise)) === i }));
}

/** O treino de hoje terminou agora; o de outro dia fica ao meio-dia. */
function startOf(day: string, minutes: number, now: Date): Date {
  const [y, m, d] = day.split('-').map(Number);
  if (day !== dayId(now)) return new Date(y, m - 1, d, 12);
  // De madrugada, "agora menos a duração" cairia em ontem.
  return new Date(Math.max(now.getTime() - minutes * 60_000, new Date(y, m - 1, d).getTime()));
}

const DEFAULT_TITLE: Record<ManualModality, string> = { gym: 'Treino de musculação', crossfit: 'WOD', home: 'Treino em casa' };

/** Só chame quando `formProblem` devolver `null`. `previous` são os treinos já salvos, para achar recordes. */
export function toActivity(f: WorkoutForm, previous: Activity[], now: Date): Omit<Activity, 'id'> {
  const minutes = parseNumber(f.minutes, MAX.minutes) ?? 0;
  const startAt = startOf(f.day, minutes, now);
  const gym = f.modality === 'gym';
  const sets = f.exercises.flatMap((e) =>
    usedSets(e).map((s) => ({
      exercise: e.name.trim(),
      reps: parseNumber(s.reps, MAX.reps) ?? 0,
      weightKg: parseNumber(s.kg, MAX.kg, 2) ?? 0,
      ...(s.drop && { drop: true }),
      ...(e.joined && { joined: true }),
    })),
  );
  const moves: Move[] = f.moves
    .filter((m) => m.name.trim())
    .map((m) => ({ name: m.name.trim(), reps: parseNumber(m.reps, MAX.moveReps) }));
  const title = f.title.trim() || DEFAULT_TITLE[f.modality];
  return {
    modality: f.modality,
    title,
    startAt,
    durationS: minutes * 60,
    calories: parseNumber(f.calories, MAX.calories),
    run: null,
    sets: gym ? markRecords(sets, bestLoads(previous.filter((a) => a.id !== f.id && a.startAt < startAt))) : [],
    wod: f.modality === 'crossfit' ? { name: title, format: f.format, result: f.result.trim(), rx: f.rx, record: f.record } : null,
    moves: gym ? [] : moves,
    rounds: f.modality === 'home' ? parseNumber(f.rounds, MAX.rounds) : null,
    planId: f.planId,
  };
}
