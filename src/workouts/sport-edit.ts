// Caminhos com extensão: os testes rodam no Node.
import { formatNumber } from '../lib/format.ts';
import { EFFORTS, heroOf, MORE_SPORTS, setKeys, setMax, type Effort, type Nums, type SportForm, type SportId } from './more-sports.ts';

/** O que a folha com a roda mostra e o que muda no treino depois dela (docs/especificacao.md, "Mais esportes"). Lógica pura. */

/** O que a pessoa tocou: o número grande, um set do tênis, uma linha da lista, o tempo ou "Como foi". */
export type Target = 'hero' | 'time' | 'effort' | { set: number } | { field: number };
type Column = { label?: string; labels: string[]; start: number };
export type Edit = { title: string; columns: Column[]; apply: (chosen: number[]) => Partial<SportForm> };

const upTo = (max: number) => Array.from({ length: max + 1 }, (_, i) => i);
const said = (list: readonly number[]) => list.map((n) => formatNumber(n));
const near = (list: readonly number[], n: number) => list.reduce((best, v, i) => (Math.abs(v - n) < Math.abs(list[best] - n) ? i : best), 0);

const HOURS = upTo(12);
const MINUTES = upTo(59);
/** O remo escolhe os quilômetros e, na outra roda, os metros, de 50 em 50. */
const KM = upTo(50);
const METERS = Array.from({ length: 20 }, (_, i) => i * 50);
const three = (n: number) => String(n).padStart(3, '0');
const MINUTE = 60;

export function editOf(id: SportId, form: SportForm, target: Target): Edit {
  const { nums, picks } = form;
  const set = (more: Nums): Partial<SportForm> => ({ nums: { ...nums, ...more } });
  if (target === 'effort') return { title: 'Como foi', columns: [{ labels: [...EFFORTS], start: form.effort ?? 2 }], apply: ([i]) => ({ effort: i as Effort }) };

  const time = (): Edit => {
    const minutes = Math.round(form.durationS / MINUTE);
    return {
      title: 'Tempo',
      columns: [
        { label: 'Horas', labels: said(HOURS), start: Math.min(HOURS.length - 1, Math.floor(minutes / 60)) },
        { label: 'Minutos', labels: MINUTES.map((m) => String(m).padStart(2, '0')), start: minutes % 60 },
      ],
      // Treino de zero minuto não existe.
      apply: ([h, m]) => ({ durationS: Math.max(1, h * 60 + m) * MINUTE }),
    };
  };
  if (target === 'time') return time();

  if (typeof target === 'object' && 'set' in target) {
    const [us, them] = setKeys(target.set);
    const values = upTo(setMax(target.set));
    return {
      title: `${target.set + 1}º set`,
      columns: [{ label: 'Eu', labels: said(values), start: nums[us] ?? 0 }, { label: 'Rival', labels: said(values), start: nums[them] ?? 0 }],
      apply: ([a, b]) => set({ [us]: a, [them]: b }),
    };
  }

  const field = (i: number): Edit => {
    const f = MORE_SPORTS[id].fields[i];
    if ('pick' in f) {
      const start = Math.max(0, f.options.indexOf(picks[f.pick] ?? ''));
      return { title: f.label, columns: [{ labels: [...f.options], start }], apply: ([n]) => ({ picks: { ...picks, [f.pick]: f.options[n] } }) };
    }
    return { title: f.label, columns: [{ labels: f.values.map(f.text), start: near(f.values, nums[f.num] ?? f.open ?? 0) }], apply: ([n]) => set({ [f.num]: f.values[n] }) };
  };
  if (typeof target === 'object') return field(target.field);

  const hero = heroOf(id, picks);
  switch (hero.kind) {
    case 'versus': {
      const values = upTo(hero.max);
      const [us, them] = hero.labels;
      return {
        title: hero.word.charAt(0).toUpperCase() + hero.word.slice(1),
        columns: [{ label: us, labels: said(values), start: nums.us ?? 0 }, { label: them, labels: said(values), start: nums.them ?? 0 }],
        apply: ([a, b]) => set({ us: a, them: b }),
      };
    }
    case 'count': {
      const many = hero.word[1];
      return { title: many.charAt(0).toUpperCase() + many.slice(1), columns: [{ labels: said(upTo(hero.max)), start: nums[hero.num] ?? 0 }], apply: ([n]) => set({ [hero.num]: n }) };
    }
    case 'pool':
      return field(MORE_SPORTS[id].fields.findIndex((f) => 'num' in f && f.num === 'laps'));
    case 'meters': {
      const m = nums.meters ?? 0;
      return {
        title: 'Distância',
        columns: [{ label: 'Quilômetros', labels: said(KM), start: Math.min(KM.length - 1, Math.floor(m / 1000)) }, { label: 'Metros', labels: METERS.map(three), start: near(METERS, m % 1000) }],
        apply: ([km, rest]) => set({ meters: km * 1000 + METERS[rest] }),
      };
    }
    // Cada set se toca sozinho: o número grande do tênis abre o primeiro.
    case 'sets':
      return editOf(id, form, { set: 0 });
    case 'time':
      return time();
  }
}
