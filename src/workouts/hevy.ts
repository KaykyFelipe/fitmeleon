import type { Activity, Cardio, WorkoutSet } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { sameName } from './catalog.ts';
import { markRecords } from './form.ts';
import { isMachineCardio, knownName } from './hevy-names.ts';

/** Lê o arquivo de treinos que a pessoa exporta no Hevy (CSV). Lógica pura: nada sai do aparelho aqui. */

/** O começo do id de todo treino importado. */
export const HEVY = 'hevy_';
const LB = 0.45359237;
const MAX = { reps: 999, kg: 999, durationS: 24 * 3600, title: 80, name: 80 };

/** Linhas de um CSV, com aspas, vírgula e quebra de linha dentro do campo. */
export function readCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const head = clean.slice(0, clean.search(/[\r\n]|$/));
  const comma = head.split(';').length > head.split(',').length ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const endRow = () => {
    row.push(field);
    if (row.some((f) => f !== '')) rows.push(row);
    row = [];
    field = '';
  };
  for (let i = 0; i < clean.length; i += 1) {
    const c = clean[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (clean[i + 1] === '"') {
        field += '"';
        i += 1;
      } else quoted = false;
    } else if (c === '"' && field === '') quoted = true;
    else if (c === comma) {
      row.push(field);
      field = '';
    } else if (c === '\n') endRow();
    else if (c !== '\r') field += c;
  }
  endRow();
  return rows;
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, fev: 1, mar: 2, apr: 3, abr: 3, may: 4, mai: 4, jun: 5, jul: 6, aug: 7, ago: 7, sep: 8, set: 8, oct: 9, out: 9, nov: 10, dec: 11, dez: 11,
};

/** "28 Mar 2025, 17:29", "28 de mar. de 2025 17:29", "Mar 28, 2025, 5:29 PM" ou "2025-03-28 17:29". Na hora do aparelho, como o arquivo traz. */
export function readDate(text: string): Date | null {
  const clean = sameName(text);
  const time = clean.match(/(\d{1,2})[:h](\d{2})(?::\d{2})?\s*([ap])?/);
  const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let year: number, month: number | undefined, day: number;
  if (iso) [year, month, day] = [Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])];
  else {
    const date = time ? clean.slice(0, time.index) : clean;
    month = MONTHS[(date.match(/(?<![a-z])(?!de\b)[a-z]{3}/) ?? [''])[0]];
    year = Number((date.match(/\d{4}/) ?? [])[0]);
    day = Number((date.replace(/\d{4}/, '').match(/\d{1,2}/) ?? [])[0]);
  }
  if (month === undefined || !(year > 1990) || !(day >= 1 && day <= 31)) return null;
  let hour = time ? Number(time[1]) : 12;
  if (time?.[3]) hour = (hour % 12) + (time[3] === 'p' ? 12 : 0);
  const at = new Date(year, month, day, hour, time ? Number(time[2]) : 0);
  return at.getMonth() === month && !Number.isNaN(at.getTime()) ? at : null;
}

const number = (text: string | undefined): number | null => {
  const n = Number((text ?? '').trim().replace(',', '.') || NaN);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const two = (n: number) => String(n).padStart(2, '0');
const stamp = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}${two(d.getHours())}${two(d.getMinutes())}`;

export type HevyFile = {
  workouts: Activity[];
  /** Os exercícios do arquivo, com o nome de lá. `null`: não achamos o nosso. */
  names: Map<string, string | null>;
  from: Date;
  to: Date;
};

type Draft = { title: string; startAt: Date; endAt: Date | null; rows: Record<string, string>[] };

/** `null` quando o arquivo não é o dos treinos do Hevy. */
export function readHevy(text: string): HevyFile | null {
  const [head, ...lines] = readCsv(text);
  const columns = (head ?? []).map((h) => h.trim().toLowerCase());
  if (!['title', 'start_time', 'exercise_title', 'reps'].every((c) => columns.includes(c))) return null;

  const drafts = new Map<string, Draft>();
  for (const line of lines) {
    const row = Object.fromEntries(columns.map((c, i) => [c, (line[i] ?? '').trim()]));
    const startAt = readDate(row.start_time);
    if (!startAt || !row.exercise_title) continue;
    const key = `${row.start_time}\n${row.title}`;
    const draft = drafts.get(key) ?? { title: row.title, startAt, endAt: readDate(row.end_time ?? ''), rows: [] };
    draft.rows.push(row);
    drafts.set(key, draft);
  }

  const names = new Map<string, string | null>();
  const used = new Map<string, number>();
  const workouts = [...drafts.values()]
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())
    .flatMap((d) => {
      const activity = toWorkout(d, names);
      if (activity.sets.length === 0 && !activity.cardio) return [];
      const id = HEVY + stamp(d.startAt);
      const again = (used.get(id) ?? 0) + 1;
      used.set(id, again);
      return [{ ...activity, id: again > 1 ? `${id}_${again}` : id }];
    });
  if (workouts.length === 0) return null;
  return { workouts, names, from: workouts[0].startAt, to: workouts[workouts.length - 1].startAt };
}

function toWorkout({ title, startAt, endAt, rows }: Draft, names: Map<string, string | null>): Omit<Activity, 'id'> {
  // Aquecimento não conta como série no Hevy; aqui também não. Só fica se o treino inteiro foi isso.
  const real = rows.filter((r) => r.set_type !== 'warmup');
  const sets: WorkoutSet[] = [];
  const cardio: Cardio[] = [];
  let last = { name: '', group: '' };
  let joined = false;
  for (const r of real.length > 0 ? real : rows) {
    const name = r.exercise_title.slice(0, MAX.name);
    if (!names.has(name)) names.set(name, knownName(name));
    const group = r.superset_id ?? '';
    if (last.name !== name) joined = group !== '' && last.group === group;
    last = { name, group };

    const reps = Math.min(MAX.reps, Math.round(number(r.reps) ?? 0));
    const kg = number(r.weight_kg) ?? (number(r.weight_lbs) ?? 0) * LB;
    const durationS = Math.min(MAX.durationS, Math.round(number(r.duration_seconds) ?? 0));
    const km = number(r.distance_km);
    const miles = number(r.distance_miles);
    const distanceM = km !== null ? Math.round(km * 1000) : miles !== null ? Math.round(miles * 1609.344) : null;
    if (reps > 0 && !isMachineCardio(names.get(name) ?? name))
      sets.push({
        exercise: name, reps, weightKg: Math.min(MAX.kg, Math.round(kg * 100) / 100), record: false,
        ...(r.set_type === 'dropset' && { drop: true }), ...(joined && { joined: true }),
      });
    else if (durationS > 0) {
      const same = cardio.at(-1);
      // Três pranchas seguidas são uma linha só, com o tempo somado.
      if (same?.exercise === name && same.at === sets.length) {
        same.durationS += durationS;
        if (distanceM) same.distanceM = (same.distanceM ?? 0) + distanceM;
      } else cardio.push({ exercise: name, durationS, distanceM: distanceM || null, at: sets.length });
    }
  }
  const spent = endAt ? Math.round((endAt.getTime() - startAt.getTime()) / 1000) : 0;
  return {
    modality: 'gym', title: title.slice(0, MAX.title) || 'Treino de musculação', startAt, durationS: Math.max(0, Math.min(MAX.durationS, spent)),
    calories: null, run: null, sets, ...(cardio.length > 0 && { cardio }), wod: null, moves: [], rounds: null, planId: null,
  };
}

/**
 * Os treinos prontos para guardar: com os nossos nomes, os recordes marcados na ordem do tempo e sem os que já estão na conta.
 * `picked` são os parecidos que a pessoa escolheu, pelo nome de lá.
 */
export function toImport(file: HevyFile, picked: Map<string, string>, have: Activity[], imported: Set<string>): Activity[] {
  const ours = (name: string) => picked.get(name) ?? file.names.get(name) ?? name;
  const best = new Map<string, number>();
  const learn = (sets: WorkoutSet[]) => {
    for (const s of sets) {
      const key = sameName(s.exercise);
      best.set(key, Math.max(best.get(key) ?? 0, s.weightKg));
    }
  };
  const old = have.filter((a) => a.sets.length > 0).sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  let i = 0;
  const fresh: Activity[] = [];
  for (const w of file.workouts) {
    for (; i < old.length && old[i].startAt < w.startAt; i += 1) learn(old[i].sets);
    if (imported.has(w.id)) continue;
    const sets = markRecords(w.sets.map((s) => ({ ...s, exercise: ours(s.exercise) })), best);
    learn(sets);
    fresh.push({ ...w, sets, ...(w.cardio && { cardio: w.cardio.map((c) => ({ ...c, exercise: ours(c.exercise) })) }) });
  }
  return fresh;
}
