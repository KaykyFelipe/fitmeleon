import type { SportId } from '@/workouts/more-sports';

/** Tipos de post e modalidades (docs/especificacao.md, seções 3 e 5). A cor muda com o modo: peça a `useTheme().modalities`. */
export const MODALITIES = {
  /** O post normal: não fala de treino nem de comida, e o feed não mostra o tipo. */
  free: { label: 'Post', prompt: 'O que você quer contar?' },
  meal: { label: 'Refeição', prompt: 'O que tem no prato hoje?' },
  gym: { label: 'Treino', prompt: 'Como foi o treino?' },
  run: { label: 'Corrida', prompt: 'Como foi a corrida?' },
  crossfit: { label: 'Crossfit', prompt: 'Qual foi o WOD de hoje?' },
  home: { label: 'Casa', prompt: 'O que rolou no treino em casa?' },
  sport: { label: 'Esportes', prompt: 'Conta como foi' },
  progress: { label: 'Progresso', prompt: 'Conta sua evolução' },
} as const;

export type PostType = keyof typeof MODALITIES;

/** No claro, cada cor é a mesma, mais funda: a de neon não se lê como texto em fundo branco. */
export const MODALITY_COLORS: Record<'dark' | 'light', Record<PostType, string>> = {
  dark: { free: '#ff7ac8', meal: '#ff9d2e', gym: '#a071ff', run: '#3d8bff', crossfit: '#ff5140', home: '#3ecb74', sport: '#c3cbd6', progress: '#ffffff' },
  light: { free: '#bf2a84', meal: '#d24400', gym: '#7440ee', run: '#1a69dc', crossfit: '#d6301f', home: '#12803d', sport: '#4b5560', progress: '#101214' },
};

/** Cada um dos outros esportes tem a sua cor. Foram medidas em pares, também contra as quatro de cima, para nenhuma se passar por outra. */
export const SPORT_COLORS: Record<'dark' | 'light', Record<SportId, string>> = {
  dark: {
    futebol: '#82f724', volei: '#e2c500', basquete: '#fc8e00', handebol: '#65ffd1', tenis: '#f7ff3c', 'tenis-de-mesa': '#ff7eb7',
    badminton: '#a6e3ff', 'muay-thai': '#ec349c', boxe: '#ffb39f', judo: '#b3b17e', carate: '#b87f5e', natacao: '#00c6ff',
    surfe: '#0a9da2', remo: '#8f9cc3', ioga: '#d8adff', skate: '#7d9f33', danca: '#f52dff',
  },
  light: {
    futebol: '#005a00', volei: '#a75c0a', basquete: '#a62a00', handebol: '#00444c', tenis: '#4d3a00', 'tenis-de-mesa': '#d4058e',
    badminton: '#28749a', 'muay-thai': '#69045e', boxe: '#a50055', judo: '#5d4857', carate: '#7a6a69', natacao: '#0f4899',
    surfe: '#0c6867', remo: '#7861a9', ioga: '#5c00ae', skate: '#726a00', danca: '#bb00e0',
  },
};

/** Modalidades de treino (o post normal, a refeição e o progresso não são treino). */
export type WorkoutModality = 'run' | 'gym' | 'crossfit' | 'home' | 'sport';
/** As que têm fichas e tela própria na aba Treinos. Os outros esportes são só um registro. */
export type PlanModality = Exclude<WorkoutModality, 'sport'>;

/** Ordem das opções no menu do +. */
export const POST_TYPE_ORDER: PostType[] = ['free', 'meal', 'gym', 'run', 'crossfit', 'home', 'sport', 'progress'];
