import { createContext, useContext } from 'react';

import { goToTab } from '@/components/with-tabs';
import { useAuth } from '@/lib/auth';
import { openOnce } from '@/lib/leave';
import { useDemo } from '@/profile/demo';

/** De quem é o perfil que está na tela: ali, tocar na pessoa não abre outro igual. */
export const PersonHere = createContext<string | null>(null);

/** O toque que abre o perfil de alguém. O da própria pessoa é a aba Perfil. */
export function useOpenPerson(id: string | undefined): (() => void) | undefined {
  const { user } = useAuth();
  const me = useDemo() ? 'eu' : user?.uid;
  const here = useContext(PersonHere);
  if (!id || here === id) return undefined;
  return () => (id === me ? goToTab('perfil') : openOnce({ pathname: '/pessoa/[id]', params: { id } }));
}
