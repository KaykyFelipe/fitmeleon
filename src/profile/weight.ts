// Caminho com extensão: os testes rodam no Node, que não conhece o atalho `@/`.
import { scaleOf } from '../workouts/progress.ts';
import type { Period, Span } from './panel.ts';

/** Contas do registro de peso (docs/especificacao.md, seção 3). O app guarda sempre em quilos. */

export type WeightUnit = 'kg' | 'lb';
/** `day` é `aaaa-mm-dd`, no fuso do aparelho: um peso por dia. `start` é o que a pessoa disse ao criar a conta. */
export type Weight = { day: string; weightKg: number; start?: boolean };
/** Do mais antigo ao mais novo. */
export type WeightLog = { entries: Weight[]; unit: WeightUnit };

export const MIN_KG = 35;
export const MAX_KG = 250;

const LB_PER_KG = 2.20462;
const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

/** Na unidade da pessoa, com uma casa: é o que a balança mostra. */
export const toUnit = (kg: number, unit: WeightUnit) => round(unit === 'lb' ? kg * LB_PER_KG : kg, 1);
export const toKg = (value: number, unit: WeightUnit) => round(unit === 'lb' ? value / LB_PER_KG : value, 2);

export const numberText = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export const weightText = (kg: number, unit: WeightUnit) => `${numberText(toUnit(kg, unit))} ${unit}`;

/** "+0,4 kg", "−1,2 kg" ou "igual". A conta usa os números que aparecem na tela, para eles sempre baterem. */
export function changeText(nowKg: number, beforeKg: number, unit: WeightUnit): string {
  const diff = round(toUnit(nowKg, unit) - toUnit(beforeKg, unit), 1);
  return diff === 0 ? 'igual' : `${diff > 0 ? '+' : '−'}${numberText(Math.abs(diff))} ${unit}`;
}

export function dateOf(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

/** Junta o peso do começo aos registros. No mesmo dia, vale o registro. */
export function mergeStart(entries: Weight[], start: Weight | null): Weight[] {
  const all = start && !entries.some((e) => e.day === start.day) ? [...entries, start] : entries;
  return [...all].sort((a, b) => a.day.localeCompare(b.day));
}

export type WeightPoint = {
  /** O dia, a semana ou o mês. */
  span: Span;
  /** Média do que foi registrado ali. */
  weightKg: number;
  count: number;
  /** Lugar no gráfico, de 0 a 1, conforme o tempo que passou. */
  pos: number;
};

/** Um ponto por dia em 4 semanas; nos períodos maiores, a média da semana ou do mês, que esconde a variação de um dia para o outro. */
export function weightPoints(entries: Weight[], period: Period): WeightPoint[] {
  const spans = period.id === '4s' ? period.pieces : period.bars;
  const found = spans.flatMap((span, slot) => {
    const here = entries.filter((e) => dateOf(e.day) >= span.from && dateOf(e.day) < span.to);
    return here.length > 0 ? [{ span, slot, count: here.length, weightKg: here.reduce((sum, e) => sum + e.weightKg, 0) / here.length }] : [];
  });
  if (found.length === 0) return [];
  // A linha usa a largura toda: vai do primeiro ao último registro do período.
  const [first, last] = [found[0].slot, found[found.length - 1].slot];
  return found.map(({ slot, ...p }) => ({ ...p, pos: last === first ? 0.5 : (slot - first) / (last - first) }));
}

/** Linhas do eixo. Mostra pelo menos 3 kg de altura: meio quilo de um dia para o outro não pode parecer uma queda. */
export function weightScale(points: WeightPoint[], unit: WeightUnit): number[] {
  const values = points.map((p) => p.weightKg);
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const extra = Math.max(0, 3 - (max - min)) / 2;
  return scaleOf([toUnit(min - extra, unit), toUnit(max + extra, unit)]);
}
