// Caminho com extensão: os testes rodam no Node.
import { addDays, startOfWeek, streak, weekGrid, type DayCell } from './stats.ts';
import type { Activity } from './types';

/** Contas da tela da Sequência (docs/especificacao.md, seção 4). Todas recebem `now` para dar para testar. */

export type Spark = {
  /** A festa inteira: o primeiro treino da semana, a chama que nasce e os dias marcantes. Nos outros, a versão curta. */
  full: boolean;
  /** Dias seguidos antes do treino. */
  from: number;
  /** Dia da semana que acendeu, de 0 (segunda) a 6. `null` quando o treino é de outra semana. */
  lit: number | null;
};

/** O que o treino recém-salvo acendeu. `null` quando a sequência não cresceu: o segundo treino do dia, ou um antigo e solto. */
export function spark(history: Activity[], saved: Activity, now: Date): Spark | null {
  const before = history.filter((a) => a.id !== saved.id);
  const from = streak(before, now).days;
  const { days } = streak([saved, ...before], now);
  if (days <= from) return null;
  const monday = startOfWeek(now);
  const at = Array.from({ length: 7 }, (_, i) => i).find((i) => saved.startAt >= addDays(monday, i) && saved.startAt < addDays(monday, i + 1)) ?? null;
  const week = weekGrid(before, now);
  return { full: from === 0 || days in MARKS || week.every((d) => !d.modality), from, lit: at !== null && !week[at].modality ? at : null };
}

const MARKS: Record<number, string> = {
  7: 'Uma semana inteira\nsem apagar.',
  14: 'Duas semanas de chama acesa.',
  30: 'Um mês inteiro.\nJá é parte de você.',
  50: 'Cinquenta dias seguidos.',
  100: 'Cem dias.\nPouca gente chega aqui.',
  200: 'Duzentos dias de chama acesa.',
  365: 'Um ano inteiro.\nIsso é raro.',
};

/** A frase embaixo da semana. `fresh`: um treino acabou de acender o dia. Sem isso, a pessoa só veio olhar. */
export function phrase(fresh: boolean, days: number, week: DayCell[]): string {
  const trained = week.filter((d) => d.modality).length;
  if (days === 0) return 'Um treino hoje acende a chama.';
  if (fresh && MARKS[days]) return MARKS[days];
  if (!week.find((d) => d.today)?.modality) return 'A chama está acesa.\nTreine hoje para ela crescer.';
  if (trained === 7) return 'Sete de sete.\nSemana completa.';
  if (days === 1) return 'Chama acesa.\nAmanhã ela cresce com você.';
  return trained > 1 ? `${trained} dias de treino nesta semana.\nMais lenha na chama.` : 'Mais um dia.\nMais lenha na chama.';
}

/** Os algarismos que rolam: de onde cada um sai e onde para, da esquerda para a direita. */
export function reels(from: number, to: number): { from: number; to: number }[] {
  const last = String(to);
  const first = String(from).padStart(last.length, '0').slice(-last.length);
  return [...last].map((d, i) => ({ from: Number(first[i]), to: Number(d) }));
}
