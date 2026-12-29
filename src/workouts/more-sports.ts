import type { Theme, WorkoutModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { formatNumber } from '../lib/format.ts';

/** Os outros esportes, da página Mais esportes (docs/especificacao.md, "Mais esportes"). Só um registro: sem ficha, GPS nem relógio. Lógica pura. */

export type SportId =
  | 'futebol' | 'volei' | 'basquete' | 'handebol' | 'tenis' | 'tenis-de-mesa' | 'badminton'
  | 'muay-thai' | 'boxe' | 'judo' | 'carate'
  | 'natacao' | 'surfe' | 'remo'
  | 'ioga' | 'skate' | 'danca';

/** Números que um esporte pode guardar. As regras do banco têm a mesma lista. */
export const NUM_KEYS = [
  'us', 'them', 's1us', 's1them', 's2us', 's2them', 's3us', 's3them', 'goals', 'assists', 'points', 'rounds', 'roundS', 'restS', 'bouts', 'ippon', 'wazaari', 'yuko',
  'pool', 'laps', 'meters', 'spm', 'waves', 'waveDm', 'tricks', 'newTricks',
] as const;
export type NumKey = (typeof NUM_KEYS)[number];
export const PICK_KEYS = ['kind', 'training', 'position', 'surface', 'style', 'place', 'board', 'focus'] as const;
export type PickKey = (typeof PICK_KEYS)[number];

export type Nums = Partial<Record<NumKey, number>>;
export type Picks = Partial<Record<PickKey, string>>;
/** De 0 (muito leve) a 4 (máximo). */
export type Effort = 0 | 1 | 2 | 3 | 4;
export const EFFORTS = ['Muito leve', 'Leve', 'Médio', 'Forte', 'Máximo'] as const;

/** O que a atividade guarda. O que a pessoa não disse não aparece. O esforço fica só com ela. */
export type SportData = { id: SportId; nums: Nums; picks: Picks; effort: Effort | null };

type FieldIcon =
  | 'soccer-field' | 'soccer' | 'shoe-cleat' | 'volleyball' | 'basketball' | 'bullseye-arrow' | 'account-outline' | 'handball' | 'tennis' | 'texture-box' | 'table-tennis' | 'badminton'
  | 'timer-outline' | 'pause-circle-outline' | 'boxing-glove' | 'account-group-outline' | 'medal-outline' | 'star-outline' | 'star-half-full' | 'karate' | 'swim' | 'arrow-expand-horizontal'
  | 'repeat' | 'waves' | 'surfing' | 'rowing' | 'sync' | 'yoga' | 'scale-balance' | 'skateboarding' | 'music' | 'dance-ballroom';

/** Uma linha que se escolhe entre palavras. */
export type PickField = { pick: PickKey; label: string; icon: FieldIcon; options: readonly string[] };
/** Uma linha que se escolhe entre números. */
export type NumField = {
  num: NumKey;
  label: string;
  icon: FieldIcon;
  values: readonly number[];
  text: (n: number) => string;
  /** Já vem preenchido. Sem ele, a linha começa em zero ou, se zero não existe, vazia. */
  preset?: number;
  /** Onde a roda abre quando ainda não há número. */
  open?: number;
  /** Só faz sentido com este outro número: descanso, só com rounds. */
  needs?: NumKey;
};
export type Field = PickField | NumField;

/** O número grande do meio da tela. */
export type Hero =
  | { kind: 'versus'; labels: [us: string, them: string]; max: number; word: 'placar' | 'sets' | 'pontos' }
  /** Os três sets do tênis. */
  | { kind: 'sets' }
  | { kind: 'count'; num: NumKey; word: [one: string, many: string]; max: number }
  /** Piscinas vezes o tamanho delas. */
  | { kind: 'pool' }
  | { kind: 'meters' }
  | { kind: 'time'; word: string };

export type SportInfo = {
  label: string;
  icon: FieldIcon;
  hero: Hero;
  fields: readonly Field[];
  /** Gasto (MET) do esforço leve, do médio e do forte, do 2024 Adult Compendium of Physical Activities. */
  met: [light: number, medium: number, hard: number];
};

const range = (from: number, to: number, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const plain = (n: number) => formatNumber(n);
const count = (num: NumKey, label: string, icon: FieldIcon, max: number): NumField => ({ num, label, icon, values: range(0, max), text: plain });
const pick = (key: PickKey, label: string, icon: FieldIcon, ...options: string[]): PickField => ({ pick: key, label, icon, options });

/** "3 min", "1min30", "45 s". */
export const clockText = (s: number) => (s < 60 ? `${s} s` : s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)}min${String(s % 60).padStart(2, '0')}`);
const round = (roundS: number, restS: number): NumField[] => [
  { num: 'roundS', label: 'Cada round', icon: 'timer-outline', values: range(30, 600, 30), text: clockText, preset: roundS, needs: 'rounds' },
  { num: 'restS', label: 'Descanso', icon: 'pause-circle-outline', values: range(0, 300, 15), text: (s) => (s === 0 ? 'Sem' : clockText(s)), preset: restS, needs: 'rounds' },
];

export const MORE_SPORTS: Record<SportId, SportInfo> = {
  futebol: {
    label: 'Futebol', icon: 'soccer', hero: { kind: 'versus', labels: ['Meu time', 'Adversário'], max: 50, word: 'placar' }, met: [7, 7.8, 9.5],
    fields: [pick('kind', 'Tipo', 'soccer-field', 'Campo', 'Society', 'Futsal', 'Areia'), count('goals', 'Meus gols', 'soccer', 50), count('assists', 'Assistências', 'shoe-cleat', 50)],
  },
  volei: {
    label: 'Vôlei', icon: 'volleyball', hero: { kind: 'versus', labels: ['Meus sets', 'Sets deles'], max: 3, word: 'sets' }, met: [3, 4, 6],
    fields: [pick('kind', 'Tipo', 'volleyball', 'Quadra', 'Praia')],
  },
  basquete: {
    label: 'Basquete', icon: 'basketball', hero: { kind: 'versus', labels: ['Meu time', 'Adversário'], max: 200, word: 'placar' }, met: [6, 7.5, 8],
    fields: [pick('kind', 'Tipo', 'basketball', '5x5', '3x3', '1x1'), count('points', 'Meus pontos', 'bullseye-arrow', 100)],
  },
  // A tabela de gasto só tem um valor para o handebol de time.
  handebol: {
    label: 'Handebol', icon: 'handball', hero: { kind: 'versus', labels: ['Meu time', 'Adversário'], max: 80, word: 'placar' }, met: [8, 8, 8],
    fields: [pick('position', 'Posição', 'account-outline', 'Goleiro', 'Ponta', 'Armador', 'Central', 'Pivô'), count('goals', 'Meus gols', 'handball', 50)],
  },
  tenis: {
    label: 'Tênis', icon: 'tennis', hero: { kind: 'sets' }, met: [5, 6.8, 8],
    fields: [pick('kind', 'Jogo', 'tennis', 'Simples', 'Duplas'), pick('surface', 'Piso', 'texture-box', 'Saibro', 'Rápido', 'Grama')],
  },
  // Aqui também, um valor só.
  'tenis-de-mesa': {
    label: 'Tênis de mesa', icon: 'table-tennis', hero: { kind: 'versus', labels: ['Meus sets', 'Sets do rival'], max: 4, word: 'sets' }, met: [4, 4, 4],
    fields: [pick('kind', 'Jogo', 'table-tennis', 'Simples', 'Duplas')],
  },
  badminton: {
    label: 'Badminton', icon: 'badminton', hero: { kind: 'versus', labels: ['Meus sets', 'Sets do rival'], max: 2, word: 'sets' }, met: [5.5, 7, 9],
    fields: [pick('kind', 'Jogo', 'badminton', 'Simples', 'Duplas', 'Mistas')],
  },
  'muay-thai': {
    label: 'Muay thai', icon: 'boxing-glove', hero: { kind: 'count', num: 'rounds', word: ['round', 'rounds'], max: 30 }, met: [5.3, 7.3, 10.3],
    fields: [...round(180, 120), pick('training', 'Treino', 'boxing-glove', 'Saco', 'Manopla', 'Aparador', 'Clinch', 'Sparring', 'Luta')],
  },
  boxe: {
    label: 'Boxe', icon: 'boxing-glove', hero: { kind: 'count', num: 'rounds', word: ['round', 'rounds'], max: 30 }, met: [5.8, 7.8, 12.3],
    fields: [...round(180, 60), pick('training', 'Treino', 'boxing-glove', 'Sombra', 'Corda', 'Saco', 'Manopla', 'Sparring', 'Luta')],
  },
  // Nas lutas de quimono, o médio é o meio do caminho entre o leve e o forte da tabela.
  judo: {
    label: 'Judô', icon: 'karate', hero: { kind: 'count', num: 'bouts', word: ['luta', 'lutas'], max: 50 }, met: [5.3, 7.8, 10.3],
    fields: [
      pick('training', 'Treino', 'account-group-outline', 'Uchi-komi', 'Nage-komi', 'Randori', 'Ne-waza', 'Competição'),
      count('ippon', 'Ippon', 'medal-outline', 50), count('wazaari', 'Waza-ari', 'star-outline', 50), count('yuko', 'Yuko', 'star-half-full', 50),
    ],
  },
  carate: {
    label: 'Caratê', icon: 'karate', hero: { kind: 'versus', labels: ['Meus pontos', 'Adversário'], max: 50, word: 'pontos' }, met: [5.3, 7.8, 10.3],
    fields: [pick('training', 'Treino', 'karate', 'Kihon', 'Kata', 'Kumite')],
  },
  natacao: {
    label: 'Natação', icon: 'swim', hero: { kind: 'pool' }, met: [5.8, 7.8, 9.8],
    fields: [
      pick('style', 'Estilo', 'swim', 'Livre', 'Costas', 'Peito', 'Borboleta', 'Medley'),
      { num: 'pool', label: 'Tamanho da piscina', icon: 'arrow-expand-horizontal', values: range(10, 100), text: (n) => `${n} m`, preset: 25, needs: 'laps' },
      count('laps', 'Piscinas nadadas', 'repeat', 400),
    ],
  },
  surfe: {
    label: 'Surfe', icon: 'surfing', hero: { kind: 'count', num: 'waves', word: ['onda', 'ondas'], max: 100 }, met: [3, 4, 5],
    fields: [
      { num: 'waveDm', label: 'Altura', icon: 'waves', values: range(2, 100), text: (n) => `${formatNumber(n / 10, 1, 1)} m`, open: 10 },
      pick('board', 'Prancha', 'surfing', 'Shortboard', 'Fish', 'Funboard', 'Longboard', 'Gun'),
    ],
  },
  remo: {
    label: 'Remo', icon: 'rowing', hero: { kind: 'meters' }, met: [3.5, 5.8, 12],
    fields: [pick('place', 'Onde', 'rowing', 'Na água', 'Ergômetro'), { num: 'spm', label: 'Remadas por minuto', icon: 'sync', values: range(14, 50), text: plain, open: 24 }],
  },
  ioga: {
    label: 'Ioga', icon: 'yoga', hero: { kind: 'time', word: 'de ioga' }, met: [2.3, 2.7, 4],
    fields: [
      pick('style', 'Estilo', 'yoga', 'Hatha', 'Vinyasa', 'Ashtanga', 'Iyengar', 'Yin', 'Restaurativa'),
      pick('focus', 'Foco', 'scale-balance', 'Alongar', 'Equilíbrio', 'Força', 'Respiração', 'Relaxar'),
    ],
  },
  skate: {
    label: 'Skate', icon: 'skateboarding', hero: { kind: 'count', num: 'tricks', word: ['manobra', 'manobras'], max: 200 }, met: [5, 5, 6],
    fields: [count('newTricks', 'Novas', 'star-outline', 50), pick('place', 'Onde', 'skateboarding', 'Street', 'Park', 'Vertical', 'Downhill')],
  },
  danca: {
    label: 'Dança', icon: 'dance-ballroom', hero: { kind: 'time', word: 'de dança' }, met: [3.8, 5, 7.3],
    fields: [pick('style', 'Estilo', 'music', 'Samba', 'Forró', 'Zouk', 'Hip hop', 'Balé', 'Jazz'), pick('kind', 'Tipo', 'account-group-outline', 'Aula', 'Ensaio', 'Baile', 'Apresentação')],
  },
};

export const SPORT_IDS = Object.keys(MORE_SPORTS) as SportId[];
export const toSportId = (v: unknown): SportId | null => SPORT_IDS.find((id) => id === v) ?? null;

/** Kihon e kata não têm adversário: sem kumite, o caratê mostra o tempo. */
export const heroOf = (id: SportId, picks: Picks): Hero => (id === 'carate' && picks.training !== 'Kumite' ? { kind: 'time', word: 'de treino' } : MORE_SPORTS[id].hero);

/** O teto de cada número: o que passa disso não veio do app. */
const MAX = 100_000;

/** Lê o que veio do banco, às vezes de outra pessoa: o que não serve fica de fora. */
export function toSport(v: unknown): SportData | null {
  const d = v && typeof v === 'object' ? (v as { id?: unknown; nums?: unknown; picks?: unknown; effort?: unknown }) : {};
  const id = toSportId(d.id);
  if (!id) return null;
  const from = (x: unknown) => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
  const nums: Nums = {};
  for (const k of NUM_KEYS) {
    const n = from(d.nums)[k];
    if (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MAX) nums[k] = n;
  }
  const picks: Picks = {};
  for (const f of MORE_SPORTS[id].fields) if ('pick' in f && f.options.includes(from(d.picks)[f.pick] as string)) picks[f.pick] = from(d.picks)[f.pick] as string;
  const effort = EFFORTS.findIndex((_, i) => i === d.effort);
  return { id, nums, picks, effort: effort < 0 ? null : (effort as Effort) };
}

/** Os números de um set do tênis. */
const SETS: [NumKey, NumKey][] = [['s1us', 's1them'], ['s2us', 's2them'], ['s3us', 's3them']];
export const setKeys = (i: number) => SETS[i];
export const SET_COUNT = SETS.length;
/** O terceiro set pode ser um match tie-break, que vai a 10 com dois de diferença. */
export const setMax = (i: number) => (i === 2 ? 20 : 7);
/** Os sets que foram jogados. */
export const setsOf = (n: Nums): [us: number, them: number][] => SETS.map(([a, b]): [number, number] => [n[a] ?? 0, n[b] ?? 0]).filter(([a, b]) => a + b > 0);

export const swimMeters = ({ pool = 0, laps = 0 }: Nums) => pool * laps;

/** Ritmo do remo: quanto leva cada 500 metros. */
export const rowPace = (meters: number, seconds: number): string | null => {
  if (meters <= 0 || seconds <= 0) return null;
  const s = Math.round((seconds / meters) * 500);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} /500 m`;
};

/** O que a tela junta enquanto a pessoa escolhe. */
export type SportForm = Omit<SportData, 'id'> & { durationS: number };
const HOUR = 3600;

/** Um registro novo já vem com as escolhas do último: a piscina, a posição e a prancha quase nunca mudam. Os números do dia começam do zero. */
export function newSport(id: SportId, last?: { sport?: SportData | null; durationS: number }): SportForm {
  const nums: Nums = {};
  for (const f of MORE_SPORTS[id].fields) if ('num' in f && f.preset !== undefined) nums[f.num] = last?.sport?.nums[f.num] ?? f.preset;
  return { nums, picks: { ...last?.sport?.picks }, effort: null, durationS: last && last.durationS >= 60 ? Math.round(last.durationS / 60) * 60 : HOUR };
}

/** O que vai para o banco: só o que a pessoa disse. Zero só conta no placar, e só se ela mexeu nele: 0 x 0 é um resultado do futebol. */
export function sportData(id: SportId, form: SportForm): SportData {
  const hero = heroOf(id, form.picks);
  const keep: Nums = {};
  const put = (k: NumKey, zero = false) => {
    const n = form.nums[k];
    if (n !== undefined && (n > 0 || zero)) keep[k] = n;
  };
  if (hero.kind === 'versus' && (form.nums.us !== undefined || form.nums.them !== undefined)) Object.assign(keep, { us: form.nums.us ?? 0, them: form.nums.them ?? 0 });
  if (hero.kind === 'sets') for (const [a, b] of SETS) if ((form.nums[a] ?? 0) + (form.nums[b] ?? 0) > 0) Object.assign(keep, { [a]: form.nums[a] ?? 0, [b]: form.nums[b] ?? 0 });
  if (hero.kind === 'count') put(hero.num);
  if (hero.kind === 'meters') put('meters');
  for (const f of MORE_SPORTS[id].fields) if ('num' in f && (!f.needs || (form.nums[f.needs] ?? 0) > 0)) put(f.num, f.num === 'restS');
  return { id, nums: keep, picks: { ...form.picks }, effort: form.effort };
}

type Pair = { value: string; label: string };
const words = (n: number, [one, many]: [string, string]) => (n === 1 ? one : many);
/** Quantos sets cada lado do tênis levou. */
export function setsWon(n: Nums): [us: number, them: number] {
  const sets = setsOf(n);
  return [sets.filter(([a, b]) => a > b).length, sets.filter(([a, b]) => b > a).length];
}

/** O número que resume o treino: "3 x 2", "1.500 m", "5 rounds". `null` quando a pessoa não disse nenhum. */
export function mainNumber({ id, nums, picks }: Omit<SportData, 'effort'>): Pair | null {
  const hero = heroOf(id, picks);
  switch (hero.kind) {
    case 'versus':
      return nums.us === undefined || nums.them === undefined ? null : { value: `${nums.us} x ${nums.them}`, label: hero.word };
    case 'sets':
      return setsOf(nums).length === 0 ? null : { value: setsWon(nums).join(' x '), label: 'sets' };
    case 'count': {
      const n = nums[hero.num] ?? 0;
      return n > 0 ? { value: String(n), label: words(n, hero.word) } : null;
    }
    case 'pool':
    case 'meters': {
      const m = hero.kind === 'pool' ? swimMeters(nums) : (nums.meters ?? 0);
      return m > 0 ? { value: `${formatNumber(m)} m`, label: 'distância' } : null;
    }
    case 'time':
      return null;
  }
}

/** As linhas do detalhe, na ordem da tela do esporte, sem o tempo e sem o esforço. */
export function sportLines(s: Omit<SportData, 'effort'>, durationS: number): [label: string, value: string][] {
  const { nums, picks, id } = s;
  const lines: [string, string][] = [];
  const main = mainNumber(s);
  const hero = heroOf(id, picks);
  if (hero.kind === 'sets') setsOf(nums).forEach(([a, b], i) => lines.push([`${i + 1}º set`, `${a} x ${b}`]));
  else if (main) lines.push([main.label.charAt(0).toUpperCase() + main.label.slice(1), main.value]);
  for (const f of MORE_SPORTS[id].fields) {
    if ('pick' in f) {
      const chosen = picks[f.pick];
      if (chosen) lines.push([f.label, chosen]);
    } else {
      const n = nums[f.num];
      if (n !== undefined) lines.push([f.label, f.text(n)]);
    }
  }
  const pace = id === 'remo' && rowPace(nums.meters ?? 0, durationS);
  if (pace) lines.push(['Ritmo', pace]);
  return lines;
}

/** Sem o esforço, vale o médio. Entre os três valores da tabela, a conta liga um ao outro. */
export function sportMet({ id, effort }: Pick<SportData, 'id' | 'effort'>): number {
  const [light, medium, hard] = MORE_SPORTS[id].met;
  const e = effort ?? 2;
  return e <= 2 ? light + ((medium - light) * e) / 2 : medium + ((hard - medium) * (e - 2)) / 2;
}

const simple = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** Busca pelo nome, sem ligar para acento. */
export const findSports = (query: string) => SPORT_IDS.filter((id) => simple(MORE_SPORTS[id].label).includes(simple(query)));

/** A cor de um treino ou de um dia: a do esporte dele ou, nos quatro principais, a do tipo. */
export const toneOf = ({ modality, sport }: { modality: WorkoutModality; sport?: { id: SportId } | null }, theme: Pick<Theme, 'modalities' | 'sports'>): string =>
  sport ? theme.sports[sport.id] : theme.modalities[modality].color;
