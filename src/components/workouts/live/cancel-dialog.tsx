import { useState } from 'react';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { doneText, type LiveSession } from '@/workouts/live';

type Props = { session: LiveSession; color: string; onDiscard: () => void; onClose: () => void };

/** Antes de jogar o treino fora, o app diz o que se perde. */
export function CancelDialog({ session, color, onDiscard, onClose }: Props) {
  const [opened] = useState(Date.now);
  const done = doneText(session, opened);
  const running = session.startedAt !== null;
  const lost = done && `Você perde o que já fez: ${done}. `;
  return (
    <Dialog
      title={running ? 'Deseja mesmo cancelar o treino?' : 'Descartar esta lista?'}
      text={`${lost}${session.planId ? 'A ficha continua lá para você começar de novo.' : 'Para treinar depois, é só montar outro.'}`}
      onClose={onClose}>
      <Cta label={running ? 'Não, continuar' : 'Não, voltar'} onPress={onClose} color={color} />
      <DialogOption label={running ? 'Sim, cancelar treino' : 'Sim, descartar'} danger onPress={onDiscard} />
    </Dialog>
  );
}
