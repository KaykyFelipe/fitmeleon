/** Contas do painel, sem tela nem banco. */
export type Cycle = 'month' | 'year' | 'custom' | 'lifetime';
export const CYCLES: Record<Cycle, string> = { month: 'Mensal', year: 'Anual', custom: 'Até uma data', lifetime: 'Vitalício' };

/** O mesmo dia, meses depois. 31 de janeiro mais um mês é o último dia de fevereiro. */
export function addMonths(from: Date, months: number): Date {
  const to = new Date(from);
  to.setDate(1);
  to.setMonth(to.getMonth() + months);
  to.setDate(Math.min(from.getDate(), new Date(to.getFullYear(), to.getMonth() + 1, 0).getDate()));
  return to;
}

/** Até quando vale. `null` é para sempre; `undefined`, uma data que falta ou já passou. `day` vale até o fim do dia. */
export function untilOf(cycle: Cycle, now: Date, day = ''): Date | null | undefined {
  if (cycle === 'lifetime') return null;
  if (cycle !== 'custom') return addMonths(now, cycle === 'month' ? 1 : 12);
  const [y, m, d] = day.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  const end = new Date(y, m - 1, d, 23, 59, 59);
  return end > now ? end : undefined;
}

const DAY = 86_400_000;
export const startOfDay = (now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate());
export const daysAgo = (now: Date, days: number) => new Date(now.getTime() - days * DAY);

/** As últimas semanas, de segunda a domingo, da mais antiga à atual. */
export function weeks(now: Date, count: number): { from: Date; to: Date }[] {
  const today = startOfDay(now);
  const monday = today.getDate() - ((today.getDay() + 6) % 7);
  const at = (i: number) => new Date(today.getFullYear(), today.getMonth(), monday - (count - 1 - i) * 7);
  return Array.from({ length: count }, (_, i) => ({ from: at(i), to: at(i + 1) }));
}

/** O alto do gráfico: um número redondo que divide em partes inteiras. */
export function topOf(max: number): number {
  if (max <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((n) => n * step).find((n) => n >= max && n % 2 === 0) ?? step * 10;
}
