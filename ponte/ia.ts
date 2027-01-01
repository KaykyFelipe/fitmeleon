/** As escolhas da IA do aplicativo e o que o painel e o servidor dela combinam. Usado pelos dois. */
export const MODELS = { haiku: 'Haiku', sonnet: 'Sonnet', opus: 'Opus' } as const;
export const EFFORTS = { low: 'Baixo', medium: 'Médio', high: 'Alto', xhigh: 'Muito alto', max: 'Máximo' } as const;
export const JOBS = { photo: 'Foto do prato', diet: 'Dieta', training: 'Treino' } as const;
export type Model = keyof typeof MODELS;
export type Effort = keyof typeof EFFORTS;
export type Job = keyof typeof JOBS;
export const JOB_IDS = Object.keys(JOBS) as Job[];

/** `cap` é o teto de gasto do mês, em dólares inteiros; com zero, a IA para. As fotos e as dietas são por pessoa, por mês. */
export type Settings = Record<Job, { model: Model; effort: Effort }> & { photosPlus: number; photosPro: number; diets: number; cap: number };
export const FIRST: Settings = {
  photo: { model: 'haiku', effort: 'medium' }, diet: { model: 'sonnet', effort: 'medium' }, training: { model: 'sonnet', effort: 'medium' }, photosPlus: 20, photosPro: 40, diets: 4, cap: 5,
};
/** Os mesmos limites das regras do banco. */
export const MOST = { photos: 500, diets: 100, cap: 1000 };
/** Mudar uma comida custa bem menos do que montar: cada dieta do mês vale tantas mudanças. */
export const CHANGES_EACH = 5;

const pick = <T extends string>(all: Record<T, string>, v: unknown, first: T) => (typeof v === 'string' && Object.hasOwn(all, v) ? (v as T) : first);
const whole = (v: unknown, most: number, first: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= most ? (v as number) : first);

/** O que faltar ou estiver errado no banco vira a escolha inicial. */
export function settingsOf(d: Record<string, unknown> | undefined): Settings {
  const job = (id: Job) => {
    const saved = (d?.[id] ?? {}) as Record<string, unknown>;
    return { model: pick(MODELS, saved.model, FIRST[id].model), effort: pick(EFFORTS, saved.effort, FIRST[id].effort) };
  };
  return {
    photo: job('photo'), diet: job('diet'), training: job('training'),
    photosPlus: whole(d?.photosPlus, MOST.photos, FIRST.photosPlus), photosPro: whole(d?.photosPro, MOST.photos, FIRST.photosPro), diets: whole(d?.diets, MOST.diets, FIRST.diets), cap: whole(d?.cap, MOST.cap, FIRST.cap),
  };
}

/** Dólares por milhão de tokens, na tabela da Anthropic de 30/12/2026. O Haiku custa cinco vezes mais acima de 100 mil tokens: `claude.ts` não deixa chegar lá. */
export const PRICE: Record<Model, { read: number; write: number }> = { haiku: { read: 0.1, write: 0.5 }, sonnet: { read: 2, write: 10 }, opus: { read: 4, write: 20 } };
/** Estimativa de tokens de cada pedido no esforço médio, até haver uso de verdade para medir. */
const SIZE: Record<Job, { read: number; write: number }> = { photo: { read: 12000, write: 2000 }, diet: { read: 14000, write: 6000 }, training: { read: 5000, write: 6000 } };

/** Quanto custam mil pedidos, em dólares. */
export const perThousand = (job: Job, model: Model) => (SIZE[job].read * PRICE[model].read + SIZE[job].write * PRICE[model].write) / 1000;
export const dollars = (v: number) => `US$ ${v.toLocaleString('pt-BR', Number.isInteger(v) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** O que mudou, para o Registro. Vazio: nada mudou. */
export function changes(from: Settings, to: Settings) {
  return [
    ...JOB_IDS.map((id) => (from[id].model !== to[id].model || from[id].effort !== to[id].effort) && `${JOBS[id]}: ${MODELS[to[id].model]}, esforço ${EFFORTS[to[id].effort].toLowerCase()}`),
    from.photosPlus !== to.photosPlus && `Plus: ${to.photosPlus} fotos`,
    from.photosPro !== to.photosPro && `PRO: ${to.photosPro} fotos`,
    from.diets !== to.diets && `Dietas: ${to.diets} por mês`,
    from.cap !== to.cap && `Teto: ${dollars(to.cap)}`,
  ].filter(Boolean).join('. ');
}

// ---------- O servidor da IA ----------

/** `ok`: a Anthropic aceitou a chave. `sem-chave`: falta colar na VPS. `recusada`: chave errada, apagada ou sem permissão. `sem-rede`: não deu para perguntar. */
export type KeyState = 'ok' | 'sem-chave' | 'recusada' | 'sem-rede';
const KEY_STATES: Record<KeyState, true> = { ok: true, 'sem-chave': true, recusada: true, 'sem-rede': true };
/** Por que um pedido não teve resposta. */
export const FAILS = {
  'sem-chave': 'Falta a chave da API na VPS.',
  recusada: 'A Anthropic recusou a chave. Crie outra e rode a instalação de novo.',
  'sem-credito': 'A conta da Anthropic está sem crédito ou chegou ao limite de gasto dela.',
  teto: 'O teto de gasto do mês não deixa fazer este pedido.',
  cheia: 'Muitos pedidos de uma vez. Espere um minuto.',
  'fora-do-ar': 'A Anthropic não respondeu. Tente de novo em alguns minutos.',
  negada: 'A IA preferiu não responder a isso.',
  cortada: 'A resposta ficou grande demais e foi cortada. Peça algo menor.',
  modelo: 'Este modelo não está disponível nesta conta.',
  erro: 'O pedido não foi aceito. Veja o registro da VPS.',
} as const;
export type Fail = keyof typeof FAILS;

/** O gasto fica em milionésimos de dólar, para somar sem erro de vírgula. */
export type AiState = { key: KeyState; month: string; spent: number; calls: number };
export const monthOf = (d: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit' }).format(d);
const count = (v: unknown) => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0);
/** O gasto de outro mês não conta neste. */
export function aiStateOf(d: Record<string, unknown> | undefined, now: Date): AiState {
  const month = monthOf(now);
  const same = d?.month === month;
  return { key: pick(KEY_STATES as never, d?.key, 'sem-chave') as KeyState, month, spent: same ? count(d?.spent) : 0, calls: same ? count(d?.calls) : 0 };
}

export const PROMPT_MAX = 1000;
export const ANSWER_MAX = 8000;
/** Um teste do painel que esperou mais do que isso já não interessa a ninguém. */
export const TEST_MS = 120_000;
