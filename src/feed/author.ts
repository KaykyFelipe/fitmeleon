import { useMyProfile, useOnboardingName } from '@/profile/data';

/** Quem ainda não tem nome nenhum, ou cujo nome ainda não chegou. */
export const NOBODY = 'Alguém';

/** Nome que vai no post e no comentário. Sem perfil salvo, o primeiro nome do cadastro: ele só fica público quando a pessoa posta. */
export function useAuthor(uid: string | undefined): { name: string; private: boolean; ready: boolean } {
  const profile = useMyProfile(uid);
  const first = useOnboardingName(uid);
  const saved = profile.status === 'ready' ? profile.value : null;
  return { name: (saved?.name || first || NOBODY).slice(0, 60), private: saved?.privateAccount === true, ready: !uid || profile.status !== 'loading' };
}
