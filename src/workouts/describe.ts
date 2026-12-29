// Caminho direto: os testes rodam no Node, que não conhece o atalho `@/`.
import { formatHours } from '../profile/stats.ts';
import type { Activity } from '@/profile/types';
import { formatNumber } from '../lib/format.ts';
import { cardioSeconds, minutesText } from './cardio.ts';
import { blockAt, blocksOf, comboName, countSeries } from './combos.ts';
import { mainNumber } from './more-sports.ts';
import { isRide, kmh, kmhText } from './run-kinds.ts';

/** Textos das atividades na lista e no detalhe. */

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Hoje, Ontem, o dia da semana até 6 dias atrás e, depois, a data. */
export function relativeDay(date: Date, now: Date): string {
  const days = Math.round((midnight(now) - midnight(date)) / 86_400_000);
  if (days === 0) return 'Hoje';
  if (days === 1) return 'Ontem';
  if (days > 1 && days < 7) return WEEKDAYS[date.getDay()];
  return shortDate(date, now);
}

/** "16 dez", com o ano quando não é o de hoje. */
export function shortDate(date: Date, now: Date): string {
  const year = date.getFullYear() === now.getFullYear() ? '' : ` de ${date.getFullYear()}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}${year}`;
}

export const volumeKg = (a: Activity) => a.sets.reduce((sum, s) => sum + s.reps * s.weightKg, 0);
export const kg = (n: number) => `${formatNumber(n, 2)} kg`;
export const count = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`;

/** "Ombros, tríceps e lombar" */
export function joinNames(names: string[]): string {
  const text = names.map((n, i) => (i ? n.toLowerCase() : n));
  return text.length < 2 ? text.join('') : `${text.slice(0, -1).join(', ')} e ${text[text.length - 1]}`;
}

/** "Bi-set com rosca direta". `null` para o exercício que se faz sozinho. */
export function comboText(list: { name: string; joined?: boolean }[], i: number): string | null {
  const block = blocksOf(list)[blockAt(list, i)];
  if (!block || block.length < 2) return null;
  return `${comboName(block.length)} com ${joinNames(block.filter((k) => k !== i).map((k) => list[k].name)).toLowerCase()}`;
}

export function pace(meters: number, seconds: number): string {
  const total = Math.round(seconds / (meters / 1000));
  return `${Math.floor(total / 60)}'${String(total % 60).padStart(2, '0')}"/km`;
}

/** Ritmo a pé e velocidade de bicicleta. */
export const rate = (a: Activity) => {
  const meters = a.run?.distanceM ?? 0;
  return isRide(a) ? `${kmhText(kmh(meters, a.durationS))} km/h` : pace(meters, a.durationS);
};

/** Linha de números embaixo do título: os mais importantes de cada modalidade. */
export function activityLine(a: Activity): string {
  const time = formatHours(a.durationS);
  const parts: (string | false | undefined)[] = (() => {
    switch (a.modality) {
      case 'run': {
        const meters = a.run?.distanceM ?? 0;
        return [
          meters > 0 && `${formatNumber(meters / 1000, 1)} km`,
          time,
          meters > 0 && a.durationS > 0 && rate(a),
        ];
      }
      case 'gym': {
        const records = a.sets.filter((s) => s.record).length;
        const volume = Math.round(volumeKg(a));
        const cardio = cardioSeconds(a);
        return [time, volume > 0 ? kg(volume) : (a.sets.length > 0 || cardio === 0) && count(countSeries(a.sets), 'série', 'séries'), cardio > 0 && `${minutesText(cardio)} de cardio`, records > 0 && count(records, 'recorde', 'recordes')];
      }
      case 'crossfit':
        return [a.wod?.result || time, a.moves.map((m) => m.name).join(' e ') || false, a.wod ? (a.wod.rx ? 'RX' : 'Adaptado') : false];
      case 'home':
        return [time, a.moves.length > 0 && count(a.moves.length, 'exercício', 'exercícios'), a.calories !== null && `${a.calories} kcal`];
      case 'sport':
        return [a.sport && mainNumber(a.sport)?.value, time];
    }
  })();
  return parts.filter(Boolean).join(' · ');
}
