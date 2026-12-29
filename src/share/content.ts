import type { WorkoutModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { drawing, numbersOf, type Attachment } from '../feed/post.ts';
import { formatPace } from '../lib/format.ts';
import { kg, pace } from '../workouts/describe.ts';
import { exerciseText } from '../workouts/plans.ts';
import { mainNumber, MORE_SPORTS, sportLines, type SportId } from '../workouts/more-sports.ts';
import { kmh, kmhText, RUN_KINDS } from '../workouts/run-kinds.ts';
import { kmText } from '../workouts/run.ts';

/** O que cada modelo de Compartilhar treino escreve (docs/especificacao.md, "Compartilhar treino"). Lógica pura. */

export type ShareModel = 'list' | 'clean' | 'band' | 'summary' | 'neon' | 'numbers' | 'card' | 'frame';

/** Na ordem em que aparecem para escolher. */
export const SHARE_MODELS: { id: ShareModel; label: string }[] = [
  { id: 'list', label: 'Lista' },
  { id: 'clean', label: 'Limpo' },
  { id: 'band', label: 'Faixa' },
  { id: 'summary', label: 'Resumo' },
  { id: 'neon', label: 'Neon' },
  { id: 'numbers', label: 'Números' },
  { id: 'card', label: 'Cartão' },
  { id: 'frame', label: 'Moldura' },
];

/** Modelos em que a letra fica direto na foto: só neles faz sentido trocar entre branca e preta. */
export const INKED: ReadonlySet<ShareModel> = new Set<ShareModel>(['list', 'clean', 'numbers']);

export type ShareContent = {
  modality: WorkoutModality;
  /** Nos outros esportes, qual foi: dá a cor. */
  sport: SportId | null;
  title: string;
  /** Até três, do mais importante ao menos. */
  numbers: { value: string; label: string }[];
  /** Nome e número, para o modelo Lista. */
  lines: [string, string][];
  /** Uma linha só com os números, para o Resumo. */
  summary: string;
  /** Quilômetros, exercícios ou movimentos. */
  rows: [string, string][];
  /** Quantos ficaram de fora de `rows`. */
  more: number;
  /** O percurso só como desenho, sem as pontas. Vazio sem mapa. */
  shape: string[];
};

const MAX_ROWS = 9;
const NAMES: Record<Exclude<WorkoutModality, 'run'>, string> = { gym: 'Treino', crossfit: 'Crossfit', home: 'Treino em casa', sport: 'Esporte' };

/** "46min 54s", "1h 02min". */
export function longTime(seconds: number): string {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}min`;
  if (m === 0) return `${s}s`;
  return s > 0 ? `${m}min ${s}s` : `${m}min`;
}

/** Separa o número da unidade, que sai menor no desenho. */
export function parts(value: string): [string, string] {
  const found = /^(.*\d)( km| t| kg|min)$/.exec(value);
  return found ? [found[1], found[2]] : [value, ''];
}

type Line = [string, string];
const only = (list: (Line | false)[]) => list.filter((l): l is Line => l !== false);

function linesOf(a: Attachment): Line[] {
  const time: Line | false = a.durationS > 0 && ['Tempo', longTime(a.durationS)];
  const cardio = a.exercises.reduce((sum, e) => sum + (e.minutes ?? 0), 0);
  switch (a.modality) {
    case 'run': {
      const paced = a.distanceM > 0 && a.durationS > 0;
      const rate: Line = a.kind === 'ride' ? ['Velocidade', `${kmhText(kmh(a.distanceM, a.durationS))} km/h`] : ['Ritmo', formatPace(a.distanceM, a.durationS)];
      return only([a.distanceM > 0 && ['Distância', `${kmText(a.distanceM)} km`], paced && rate, time]);
    }
    case 'gym':
      return only([a.volumeKg > 0 && ['Carga', kg(a.volumeKg)], cardio > 0 ? ['Cardio', `${cardio}min`] : a.sets > 0 && ['Séries', String(a.sets)], time]);
    case 'crossfit':
      return only([a.wod?.result ? ['Resultado', a.wod.result] : time, a.wod !== null && ['WOD', a.wod.format], a.wod !== null && ['Nível', a.wod.rx ? 'RX' : 'Adaptado']]);
    case 'home':
      return only([a.moves.length > 0 && ['Exercícios', String(a.moves.length)], !!a.rounds && ['Rounds', String(a.rounds)], time]);
    case 'sport': {
      const main = a.sport && mainNumber(a.sport);
      const rest = a.sport ? sportLines(a.sport, a.durationS).filter(([, value]) => value !== main?.value) : [];
      return only([!!main && [main.label.charAt(0).toUpperCase() + main.label.slice(1), main.value], time, rest[0] ?? false]);
    }
  }
}

function rowsOf(a: Attachment): Line[] {
  switch (a.modality) {
    case 'run': {
      const rate = (s: number) => (a.kind === 'ride' ? `${kmhText(kmh(1000, s))} km/h` : pace(1000, s).replace('/km', ''));
      return a.splits.map((s, i) => [`Quilômetro ${i + 1}`, rate(s)]);
    }
    case 'gym':
      return a.exercises.map((e) => [e.name, exerciseText('gym', e)]);
    default:
      return a.moves.map((m) => {
        const [, reps, name] = /^(\d+) (.+)$/.exec(m) ?? [null, '', m];
        return [name, reps];
      });
  }
}

const summaryOf = (numbers: ShareContent['numbers']) =>
  numbers
    .map(({ value, label }) => {
      if (label === 'ritmo /km') return `${value} /km`;
      if (label === 'km/h' || /^(séries?|exercícios?|rounds?)$/.test(label)) return `${value} ${label}`;
      if (label === 'cardio') return `${value} de cardio`;
      return value === 'RX' || value === 'Adaptado' ? `${label} ${value}` : value;
    })
    .join(' · ');

export function shareContent(a: Attachment): ShareContent {
  const numbers = numbersOf(a);
  const rows = rowsOf(a);
  const shown = rows.length > MAX_ROWS ? rows.slice(0, MAX_ROWS - 1) : rows;
  return {
    modality: a.modality,
    sport: a.sport?.id ?? null,
    title: a.title.trim() || (a.modality === 'run' ? RUN_KINDS[a.kind ?? 'run'].label : a.sport ? MORE_SPORTS[a.sport.id].label : NAMES[a.modality]),
    numbers,
    lines: linesOf(a),
    summary: summaryOf(numbers),
    rows: shown,
    more: rows.length - shown.length,
    shape: drawing(a.route),
  };
}
