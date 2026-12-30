import { useState, type ReactNode } from 'react';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { useAuth } from '@/lib/auth';
import { afterWindow, openOnce } from '@/lib/leave';
import { useMyActivities } from '@/profile/data';
import type { Activity } from '@/profile/types';
import { useTheme } from '@/theme';
import { relativeDay } from '@/workouts/describe';
import { toneOf } from '@/workouts/more-sports';
import { lastToPost } from './post';

/** "hoje, 7:12". */
export const momentOf = (at: Date, now: Date) => `${relativeDay(at, now).toLowerCase()}, ${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`;

/** Começar um post. Com um treino das últimas 24 horas ainda não publicado, pergunta se é sobre ele; sem, abre o post normal. */
export function useNewPost(): { start: () => void; question: ReactNode } {
  const theme = useTheme();
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const [found, setFound] = useState<{ last: Activity; at: Date } | null>(null);

  const start = () => {
    // Os treinos ainda não chegaram: a tela espera por eles e já traz o último anexado, com o "x" para tirar.
    if (user && activities.status === 'loading') return openOnce('/novo-post');
    const at = new Date();
    const last = activities.status === 'ready' ? lastToPost(activities.value, at.getTime()) : undefined;
    if (last) setFound({ last, at });
    else openOnce({ pathname: '/novo-post', params: { tipo: 'free' } });
  };
  const go = (params: { tipo: string; treino?: string }) => {
    setFound(null);
    afterWindow(() => openOnce({ pathname: '/novo-post', params }));
  };
  return {
    start,
    question: found && (
      <Dialog
        title="Deseja postar sobre o seu último treino?"
        text={`${found.last.title || theme.modalities[found.last.modality].label} · ${momentOf(found.last.startAt, found.at)}`}
        onClose={() => setFound(null)}>
        <Cta label="Sim" color={toneOf(found.last, theme)} onPress={() => go({ tipo: found.last.modality, treino: found.last.id })} />
        <DialogOption label="Não" onPress={() => go({ tipo: 'free' })} />
      </Dialog>
    ),
  };
}
