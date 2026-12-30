/** O selo ao lado do nome (docs/especificacao.md, "Selos"). Vem do perfil, e só o painel dos donos muda. */
export const PLANS = { plus: 'Fitmeleon Plus', pro: 'Fitmeleon PRO' } as const;
export type Plan = keyof typeof PLANS;
export type Badge = 'owner' | Plan | 'vip';

export const BADGE_NAME: Record<Badge, string> = { owner: 'Dono do Fitmeleon', ...PLANS, vip: 'VIP' };

type Stamp = { toMillis?: () => number } | null | undefined;

/** Dourado para os donos; azul para quem tem um plano em dia. Plano sem fim traz `planUntil` nulo; vencido, o selo some sozinho. */
export function badgeOf(d: { owner?: unknown; plan?: unknown; planUntil?: unknown; vip?: unknown } | undefined, now: number): Badge | null {
  if (!d) return null;
  if (d.owner === true) return 'owner';
  if (d.plan === 'plus' || d.plan === 'pro') {
    const until = d.planUntil === null ? Infinity : ((d.planUntil as Stamp)?.toMillis?.() ?? 0);
    if (until > now) return d.plan;
  }
  return d.vip === true ? 'vip' : null;
}
