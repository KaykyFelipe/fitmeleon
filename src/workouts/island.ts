/**
 * O treino ao vivo na Ilha Dinâmica: o que ela recebe para mostrar e o que os toques nela fazem no treino. Lógica pura, com testes em island.test.ts.
 *
 * Com o app fechado, só a parte do iPhone está acordada. Por isso ela recebe as séries que faltam já na ordem e anda nelas sozinha; os toques
 * ficam guardados e entram no treino daqui, pelas mesmas contas da tela.
 */
import { changeRest, endRest, resume, rowName, setRow, startCardio, toggleRow, turn, type LiveItem, type LiveSession } from './live.ts';
import { seriesAt, seriesOf } from './combos.ts';
import { minutesText } from './cardio.ts';

/** Os desenhos do exercício, pelo caminho deles dentro do app: o corpo e a mancha do músculo. */
export type Art = { body: string; lit: string };

export type Step = {
  item: number;
  row: number;
  name: string;
  /** "Série 2/4", "Drop-set da série 2" ou, no cardio, "20 min". */
  line: string;
  art: Art | null;
  kg: number;
  reps: number;
  /** De quanto em quanto os botões mudam a carga. */
  by: number;
  /** Depois dela vem descanso. */
  rests: boolean;
  /** Primeira vez no exercício: mudar esta muda também as de baixo, menos as do drop-set e as que a pessoa já mudou. */
  fresh: boolean;
  drop: boolean;
  own: boolean;
  /** Só no cardio: o que já correu e desde quando corre, em milissegundos. */
  cardio: { ms: number; since: number | null; /** Parou junto com o treino e volta com ele. */ held: boolean } | null;
};

export type IslandWorkout = {
  id: string;
  owner: string;
  /** O último toque que já está na conta: com um mais novo na fila, a parte do iPhone espera a próxima. */
  seen: number;
  /** De onde o relógio conta, já sem as pausas. */
  clock: number;
  pausedAt: number | null;
  restS: number;
  rest: { from: number; to: number } | null;
  /** O que falta, na ordem. Vazio: tudo feito. */
  steps: Step[];
};

const lineOf = (item: LiveItem, row: number): string => {
  if (item.cardio) return minutesText(item.cardio.goalS);
  const { series, drop } = seriesAt(item.sets, row);
  return drop === 0 ? `Série ${series + 1}/${seriesOf(item.sets).length}` : rowName(item, row);
};

/** `null` sem treino começado: a ilha some. */
export function islandWorkout(s: LiveSession, owner: string, seen: number, now: number, artOf: (name: string) => Art | null): IslandWorkout | null {
  if (s.phase !== 'live' || s.startedAt === null || s.items.length === 0) return null;
  const steps: Step[] = [];
  // Faz de conta que a pessoa marca tudo, uma por uma: a ordem e os descansos saem da mesma conta da tela.
  let next = resume({ ...s, rest: null }, now);
  for (let place = turn(next); place; place = turn(next)) {
    const { item: i, row: j } = place;
    const item = next.items[i];
    const { kg, reps, drop, own } = item.sets[j];
    const timer = s.items[i].cardio;
    next = toggleRow(next, i, j, now);
    steps.push({
      item: i, row: j, name: item.name, line: lineOf(item, j), art: artOf(item.name), kg, reps, by: item.step, rests: next.rest !== null,
      fresh: item.fresh, drop: Boolean(drop), own: Boolean(own), cardio: timer ? { ms: timer.ms, since: timer.since, held: Boolean(timer.held) } : null,
    });
  }
  const rest = s.rest && typeof s.rest.left !== 'number' && s.rest.endsAt > now ? { from: s.rest.endsAt - s.rest.total * 1000, to: s.rest.endsAt } : null;
  return { id: s.id, owner, seen, clock: s.startedAt + s.pausedMs, pausedAt: s.pausedAt, restS: s.restS, rest, steps };
}

/** Um toque na ilha, com a hora em que aconteceu. */
export type WorkoutTap = { n: number; owner: string; at: number; id: string } & (
  | { what: 'set' | 'done'; item: number; row: number; name: string; kg: number; reps: number }
  | { what: 'start'; item: number }
  | { what: 'rest'; by: number }
  | { what: 'skip' | 'resume' }
);

/** O toque entra no treino. Repetir o mesmo não muda nada; o de outro treino, também não. */
export function applyTap(s: LiveSession, tap: WorkoutTap): LiveSession {
  if (tap.id !== s.id || s.phase !== 'live') return s;
  switch (tap.what) {
    case 'rest':
      return changeRest(s, tap.by, tap.at);
    case 'skip':
      return endRest(s);
    case 'resume':
      return resume(s, tap.at);
    case 'start':
      return startCardio(s, tap.item, tap.at);
    default: {
      const item = s.items[tap.item];
      const row = item?.sets[tap.row];
      if (!row || row.done || item.name !== tap.name) return s;
      const same = item.cardio !== undefined || (row.kg === tap.kg && row.reps === tap.reps);
      const next = same ? s : setRow(s, tap.item, tap.row, { kg: tap.kg, reps: tap.reps });
      return tap.what === 'done' ? toggleRow(next, tap.item, tap.row, tap.at) : next;
    }
  }
}
