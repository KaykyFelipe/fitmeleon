/** Tipos de post e modalidades, cada um com a sua cor (docs/especificacao.md, seções 3 e 5). */
export const MODALITIES = {
  meal: { label: 'Refeição', color: '#ff9d2e', prompt: 'O que tem no prato hoje?' },
  gym: { label: 'Treino', color: '#a071ff', prompt: 'Como foi o treino?' },
  run: { label: 'Corrida', color: '#3d8bff', prompt: 'Como foi a corrida?' },
  crossfit: { label: 'Crossfit', color: '#ff5140', prompt: 'Qual foi o WOD de hoje?' },
  home: { label: 'Casa', color: '#3ecb74', prompt: 'O que rolou no treino em casa?' },
  progress: { label: 'Progresso', color: '#ffffff', prompt: 'Conta sua evolução' },
} as const;

export type PostType = keyof typeof MODALITIES;

/** Modalidades de treino (a refeição e o progresso não são treino). */
export type WorkoutModality = 'run' | 'gym' | 'crossfit' | 'home';

/** Ordem das opções no menu do +. */
export const POST_TYPE_ORDER: PostType[] = ['meal', 'gym', 'run', 'crossfit', 'home', 'progress'];
