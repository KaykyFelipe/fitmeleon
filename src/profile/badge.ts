/** O selo ao lado do nome (docs/especificacao.md, "Selos"). Vem do perfil, e só o painel dos donos muda. */
export const PLANS = { plus: 'Fitmeleon Plus', pro: 'Fitmeleon PRO' } as const;
export type Plan = keyof typeof PLANS;
export type Badge = 'owner' | Plan | 'vip';

export const BADGE_NAME: Record<Badge, string> = { owner: 'Criador do Fitmeleon', ...PLANS, vip: 'VIP do Fitmeleon' };
/** O que aparece ao tocar no selo. */
export const BADGE_ABOUT: Record<Badge, string> = {
  owner: 'Esta conta é de uma das pessoas que criaram o Fitmeleon. O selo preto é só delas.',
  plus: 'Quem tem o Fitmeleon Plus leva o selo azul enquanto o plano estiver em dia.',
  pro: 'Quem tem o Fitmeleon PRO leva o selo laranja enquanto o plano estiver em dia.',
  vip: 'O selo azul é de convidados do Fitmeleon.',
};

type Stamp = { toMillis?: () => number } | null | undefined;

/** Preto para os donos; laranja para o PRO e azul para o Plus, com o plano em dia. Plano sem fim traz `planUntil` nulo; vencido, o selo some sozinho. */
export function badgeOf(d: { owner?: unknown; plan?: unknown; planUntil?: unknown; vip?: unknown } | undefined, now: number): Badge | null {
  if (!d) return null;
  if (d.owner === true) return 'owner';
  if (d.plan === 'plus' || d.plan === 'pro') {
    const until = d.planUntil === null ? Infinity : ((d.planUntil as Stamp)?.toMillis?.() ?? 0);
    if (until > now) return d.plan;
  }
  return d.vip === true ? 'vip' : null;
}
