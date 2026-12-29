import { useMyProfile, useOnboardingName } from './data';

/** O nome e a foto de quem está usando o app. Sem perfil salvo, o primeiro nome do cadastro, que só a própria pessoa vê. */
export function useMe(uid: string | undefined): { name: string; url: string | null } {
  const profile = useMyProfile(uid);
  const first = useOnboardingName(uid);
  const saved = profile.status === 'ready' ? profile.value : null;
  return { name: saved?.name || first, url: saved?.photoUrl ?? null };
}
