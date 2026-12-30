/** O que o painel e a ponte sabem da Claude CLI da VPS. `auto`: a CLI decide, como se o painel não existisse. */
export const CLI_MODELS = { auto: 'Automático', haiku: 'Haiku', sonnet: 'Sonnet', opus: 'Opus' } as const;
export const CLI_EFFORTS = { auto: 'Automático', low: 'Baixo', medium: 'Médio', high: 'Alto', xhigh: 'Muito alto' } as const;
export type CliModel = keyof typeof CLI_MODELS;
export type CliEffort = keyof typeof CLI_EFFORTS;
export type CliChoice = { model: CliModel; effort: CliEffort };

const pick = <T extends string>(all: Record<T, string>, v: unknown) => (typeof v === 'string' && Object.hasOwn(all, v) ? (v as T) : ('auto' as T));
/** O que faltar ou estiver errado no banco vira automático. */
export const choiceOf = (d: Record<string, unknown> | undefined): CliChoice => ({ model: pick(CLI_MODELS, d?.model), effort: pick(CLI_EFFORTS, d?.effort) });

/** O arquivo de ajustes que a CLI lê em /etc/claude-code. */
export const fileOf = ({ model, effort }: CliChoice) => `${JSON.stringify({ ...(model !== 'auto' && { model }), ...(effort !== 'auto' && { effortLevel: effort }) })}\n`;

/** A ponte dá sinal a cada minuto: três faltas seguidas são queda. */
export const BEAT_MS = 60_000;
export const alive = (at: Date | null, now: Date) => at !== null && now.getTime() - at.getTime() < BEAT_MS * 3;

export type Pass = { apiKey: string; projectId: string; email: string; password: string };
const START = 'fitmeleon-';
/** O código que o painel mostra e a VPS guarda. */
export const packPass = (p: Pass) => START + btoa(JSON.stringify([p.apiKey, p.projectId, p.email, p.password]));
export function openPass(code: string): Pass {
  const parts: unknown = code.trim().startsWith(START) ? JSON.parse(atob(code.trim().slice(START.length))) : null;
  if (!Array.isArray(parts) || parts.length !== 4 || !parts.every((v) => typeof v === 'string' && v)) throw new Error('código inválido');
  const [apiKey, projectId, email, password] = parts as string[];
  return { apiKey, projectId, email, password };
}
