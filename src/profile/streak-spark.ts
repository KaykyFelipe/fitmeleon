// Caminho com extensão: os testes rodam no Node.
import { addDays, startOfWeek, streak, weekGrid, type DayCell } from './stats.ts';
import type { Activity } from './types';

/** Contas da tela da Sequência (docs/especificacao.md, seção 4). Todas recebem `now` para dar para testar. */

export type Spark = {
  /** `week`: a chama ganhou uma semana. `day`: a semana já estava garantida e hoje ganhou o primeiro treino. */
  kind: 'week' | 'day';
  /** Semanas seguidas antes do treino. */
  from: number;
  /** Dia da semana que acendeu, de 0 (segunda) a 6. `null` quando o treino é de outra semana. */
  lit: number | null;
};

/** O que o treino recém-salvo acendeu. `null` quando não mudou nada: o segundo do dia, ou o de um dia que passou. */
export function spark(history: Activity[], saved: Activity, now: Date): Spark | null {
  const before = history.filter((a) => a.id !== saved.id);
  const from = streak(before, now).weeks;
  const monday = startOfWeek(now);
  const at = Array.from({ length: 7 }, (_, i) => i).find((i) => saved.startAt >= addDays(monday, i) && saved.startAt < addDays(monday, i + 1)) ?? null;
  const lit = at !== null && weekGrid(before, now)[at].modality === null ? at : null;
  if (streak([saved, ...before], now).weeks > from) return { kind: 'week', from, lit };
  return lit !== null && weekGrid(before, now)[lit].today ? { kind: 'day', from, lit } : null;
}

const MARKS: Record<number, string> = {
  4: 'Um mês inteiro sem apagar.',
  8: 'Dois meses de chama acesa.',
  12: 'Três meses seguidos.\nJá é parte de você.',
  26: 'Meio ano sem deixar apagar.',
  52: 'Um ano inteiro.\nIsso é raro.',
};

/** A frase embaixo da semana. `kind` é nulo quando a pessoa só veio olhar. */
export function phrase(kind: Spark['kind'] | null, weeks: number, week: DayCell[]): string {
  const days = week.filter((d) => d.modality).length;
  if (weeks === 0) return 'O primeiro treino acende a chama.';
  if (days === 0) return 'Um treino até domingo mantém a chama acesa.';
  if (kind === 'week') return MARKS[weeks] ?? (weeks === 1 ? 'Chama acesa.\nUm treino por semana já não deixa apagar.' : 'Semana garantida.\nO que vier agora é mais lenha.');
  if (days === 7) return 'Sete de sete.\nSemana completa.';
  if (days === 1) return 'Semana garantida.\nO que vier agora é mais lenha.';
  return `${days} dias de treino nesta semana.\nMais lenha na chama.`;
}

/** Os algarismos que rolam: de onde cada um sai e onde para, da esquerda para a direita. */
export function reels(from: number, to: number): { from: number; to: number }[] {
  const last = String(to);
  const first = String(from).padStart(last.length, '0').slice(-last.length);
  return [...last].map((d, i) => ({ from: Number(first[i]), to: Number(d) }));
}
