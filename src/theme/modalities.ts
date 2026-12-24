/** Tipos de post e modalidades (docs/especificacao.md, seções 3 e 5). A cor muda com o modo: peça a `useTheme().modalities`. */
export const MODALITIES = {
  meal: { label: 'Refeição', prompt: 'O que tem no prato hoje?' },
  gym: { label: 'Treino', prompt: 'Como foi o treino?' },
  run: { label: 'Corrida', prompt: 'Como foi a corrida?' },
  crossfit: { label: 'Crossfit', prompt: 'Qual foi o WOD de hoje?' },
  home: { label: 'Casa', prompt: 'O que rolou no treino em casa?' },
  progress: { label: 'Progresso', prompt: 'Conta sua evolução' },
} as const;

export type PostType = keyof typeof MODALITIES;

/** No claro, cada cor é a mesma, mais funda: a de neon não se lê como texto em fundo branco. */
export const MODALITY_COLORS: Record<'dark' | 'light', Record<PostType, string>> = {
  dark: { meal: '#ff9d2e', gym: '#a071ff', run: '#3d8bff', crossfit: '#ff5140', home: '#3ecb74', progress: '#ffffff' },
  light: { meal: '#b35700', gym: '#7440ee', run: '#1a69dc', crossfit: '#d6301f', home: '#12803d', progress: '#101214' },
};

/** Modalidades de treino (a refeição e o progresso não são treino). */
export type WorkoutModality = 'run' | 'gym' | 'crossfit' | 'home';

/** Ordem das opções no menu do +. */
export const POST_TYPE_ORDER: PostType[] = ['meal', 'gym', 'run', 'crossfit', 'home', 'progress'];
