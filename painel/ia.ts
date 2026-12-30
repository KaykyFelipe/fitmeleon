export const MODELS = { haiku: 'Haiku', sonnet: 'Sonnet', opus: 'Opus' } as const;
export const EFFORTS = { low: 'Baixo', medium: 'Médio', high: 'Alto', xhigh: 'Muito alto', max: 'Máximo' } as const;
/** Quem pode usar. Abrir para os assinantes depende da Política de Privacidade: por isso ainda não é uma escolha. */
export const ACCESS = { off: 'Desligada', owners: 'Só os donos' } as const;
export const JOBS = { photo: 'Foto do prato', diet: 'Dieta', training: 'Treino' } as const;
export type Model = keyof typeof MODELS;
export type Effort = keyof typeof EFFORTS;
export type Access = keyof typeof ACCESS;
export type Job = keyof typeof JOBS;
export const JOB_IDS = Object.keys(JOBS) as Job[];

/** `cap` é o teto de gasto do mês, em dólares inteiros. As fotos são por pessoa, por mês. */
export type Settings = Record<Job, { model: Model; effort: Effort }> & { access: Access; photosPlus: number; photosPro: number; cap: number };
export const FIRST: Settings = {
  access: 'off', photo: { model: 'haiku', effort: 'medium' }, diet: { model: 'sonnet', effort: 'medium' }, training: { model: 'sonnet', effort: 'medium' }, photosPlus: 20, photosPro: 40, cap: 5,
};
/** Os mesmos limites das regras do banco. */
export const MOST = { photos: 500, cap: 1000 };

const pick = <T extends string>(all: Record<T, string>, v: unknown, first: T) => (typeof v === 'string' && Object.hasOwn(all, v) ? (v as T) : first);
const whole = (v: unknown, most: number, first: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= most ? (v as number) : first);

/** O que faltar ou estiver errado no banco vira a escolha inicial. */
export function settingsOf(d: Record<string, unknown> | undefined): Settings {
  const job = (id: Job) => {
    const saved = (d?.[id] ?? {}) as Record<string, unknown>;
    return { model: pick(MODELS, saved.model, FIRST[id].model), effort: pick(EFFORTS, saved.effort, FIRST[id].effort) };
  };
  return {
    access: pick(ACCESS, d?.access, 'off'), photo: job('photo'), diet: job('diet'), training: job('training'),
    photosPlus: whole(d?.photosPlus, MOST.photos, FIRST.photosPlus), photosPro: whole(d?.photosPro, MOST.photos, FIRST.photosPro), cap: whole(d?.cap, MOST.cap, FIRST.cap),
  };
}

/** Dólares por milhão de tokens, na tabela da Anthropic de 30/12/2026. */
const PRICE: Record<Model, { read: number; write: number }> = { haiku: { read: 0.1, write: 0.5 }, sonnet: { read: 2, write: 10 }, opus: { read: 4, write: 20 } };
/** Estimativa de tokens de cada pedido no esforço médio, até haver uso de verdade para medir. */
const SIZE: Record<Job, { read: number; write: number }> = { photo: { read: 3000, write: 1000 }, diet: { read: 5000, write: 6000 }, training: { read: 5000, write: 6000 } };

/** Quanto custam mil pedidos, em dólares. */
export const perThousand = (job: Job, model: Model) => (SIZE[job].read * PRICE[model].read + SIZE[job].write * PRICE[model].write) / 1000;
export const dollars = (v: number) => `US$ ${v.toLocaleString('pt-BR', Number.isInteger(v) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** O que mudou, para o Registro. Vazio: nada mudou. */
export function changes(from: Settings, to: Settings) {
  return [
    from.access !== to.access && ACCESS[to.access],
    ...JOB_IDS.map((id) => (from[id].model !== to[id].model || from[id].effort !== to[id].effort) && `${JOBS[id]}: ${MODELS[to[id].model]}, esforço ${EFFORTS[to[id].effort].toLowerCase()}`),
    from.photosPlus !== to.photosPlus && `Plus: ${to.photosPlus} fotos`,
    from.photosPro !== to.photosPro && `PRO: ${to.photosPro} fotos`,
    from.cap !== to.cap && `Teto: ${dollars(to.cap)}`,
  ].filter(Boolean).join('. ');
}
