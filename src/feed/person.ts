import { useMyProfile, type Remote } from '@/profile/data';
import { DEMO_BADGES, demoName, useDemo } from '@/profile/demo';
import type { Profile } from '@/profile/types';
import { cleanUsername } from '@/profile/username';

/** O perfil público de outra pessoa; `null` em quem não tem um salvo ou excluiu a conta. */
export function usePerson(id: string): Remote<Profile | null> {
  const sample = useDemo();
  const found = useMyProfile(sample ? undefined : id);
  if (!sample) return found;
  const name = demoName(id);
  if (!name) return { status: 'ready', value: null };
  return {
    status: 'ready',
    value: { name, username: cleanUsername(name), bio: 'Um treino de cada vez.', photoUrl: null, badge: DEMO_BADGES[id] ?? null, privateAccount: id === 'demo-theo', activityCount: 42, followers: 128, following: 96 },
  };
}
