import type { StepSource } from './types';

/**
 * O que está ligado neste aparelho, para esta conta. Os números são lidos na hora e nunca saem do celular; no banco fica só o consentimento.
 * As calorias vêm sempre do Apple Saúde: o contador do aparelho não tem nenhuma.
 */
export type HealthLink = { steps: StepSource | null; calories: boolean; consentId: string | null };

/** O que estava guardado no aparelho. Texto estragado vale como nada ligado. */
export function toLink(text: string | null): HealthLink | null {
  try {
    const saved = JSON.parse(text ?? 'null');
    const steps = saved?.steps === 'health' || saved?.steps === 'phone' ? saved.steps : null;
    const calories = saved?.calories === true;
    return steps || calories ? { steps, calories, consentId: typeof saved.consentId === 'string' ? saved.consentId : null } : null;
  } catch {
    return null;
  }
}

/** O que sobra em um celular sem app de saúde para ler: o contador dele. Vale para quem ligou o Health Connect em uma versão que ainda o lia. */
export const phoneOnly = (link: HealthLink): HealthLink =>
  link.steps === 'health' || link.calories ? { ...link, steps: link.steps === 'phone' ? 'phone' : null, calories: false } : link;
