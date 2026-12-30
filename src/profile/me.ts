import type { Badge } from './badge';
import { useMyProfile, useOnboardingName } from './data';

/** O nome e a foto de quem está usando o app. Sem perfil salvo, o primeiro nome do cadastro, que só a própria pessoa vê. */
export function useMe(uid: string | undefined): { name: string; url: string | null; badge: Badge | null } {
  const profile = useMyProfile(uid);
  const first = useOnboardingName(uid);
  const saved = profile.status === 'ready' ? profile.value : null;
  return { name: saved?.name || first, url: saved?.photoUrl ?? null, badge: saved?.badge ?? null };
}
