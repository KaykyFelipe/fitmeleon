import { useState } from 'react';

import { Dialog, DialogOption } from '@/components/dialog';
import type { Spot } from '@/components/hold/drop';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { formatHours } from '@/profile/stats';
import { addDrop, doneText, dropSpots, elapsedMs, finish, leftText, pause, setCardioGoal, setRest, settleIdle, type LiveSession } from '@/workouts/live';
import { CancelDialog } from './cancel-dialog';
import { ItemMenu } from './item-menu';
import { MinutesSheet } from './minutes-sheet';
import { RestSheet } from './rest-sheet';

export type Popup =
  /** `spent` é o tempo de treino na hora em que o pop-up abriu: o texto não fica mudando na frente da pessoa. */
  | { kind: 'stop'; spent: number }
  | { kind: 'cancel' | 'finish' | 'rest' }
  /** Opções de um exercício, pelo lugar dele na lista. */
  | { kind: 'item'; item: number; spot: Spot }
  /** Em qual série baixar a carga. */
  | { kind: 'drop'; item: number }
  /** O tempo de um cardio. */
  | { kind: 'minutes'; item: number }
  /** `idle` é há quanto tempo nada é marcado. */
  | { kind: 'idle'; idle: number };

export const stopPopup = (s: LiveSession): Popup => ({ kind: 'stop', spent: elapsedMs(s, Date.now()) });

const time = (ms: number) => formatHours(ms / 1000);

type Props = {
  popup: Popup;
  session: LiveSession;
  color: string;
  show: (popup: Popup | null) => void;
  apply: (change: (s: LiveSession) => LiveSession) => void;
  onLeave: () => void;
  onDiscard: () => void;
  /** Escolher outro exercício para o lugar deste. */
  onReplace: (item: number) => void;
};

/** Perguntas do treino ao vivo: parar, cancelar, concluir antes do fim, mexer em um exercício, mudar o descanso e o tempo que passou sem ninguém marcar nada. */
export function Popups({ popup, session, color, show, apply, onLeave, onDiscard, onReplace }: Props) {
  const [opened] = useState(Date.now);
  const done = doneText(session, opened);
  const close = () => show(null);
  /** Responde e fecha. */
  const answer = (change: (s: LiveSession, now: number) => LiveSession) => {
    close();
    apply((s) => change(s, Date.now()));
  };

  switch (popup.kind) {
    case 'stop':
      return (
        <Dialog
          title="Parar o treino?"
          text={done ? `${done} em ${time(popup.spent)}.` : `${time(popup.spent)} de treino, nada marcado.`}
          onClose={close}>
          <Cta label="Continuar treinando" onPress={close} color={color} />
          <DialogOption
            label="Pausar e voltar depois"
            onPress={() => {
              answer(pause);
              onLeave();
            }}
          />
          {done !== '' && <DialogOption label="Terminar e salvar o que fiz" onPress={() => answer(finish)} />}
          <DialogOption label="Cancelar treino" danger onPress={() => show({ kind: 'cancel' })} />
        </Dialog>
      );
    case 'cancel':
      return <CancelDialog session={session} color={color} onDiscard={onDiscard} onClose={close} />;
    case 'finish': {
      const left = leftText(session);
      return (
        <Dialog
          title={`${/^1 [^ ]+$/.test(left) ? 'Falta' : 'Faltam'} ${left}. Concluir assim mesmo?`}
          text={`Só o que você fez é salvo: ${done}.`}
          onClose={close}>
          <Cta label="Continuar treinando" onPress={close} color={color} />
          <DialogOption label="Concluir com o que fiz" onPress={() => answer(finish)} />
        </Dialog>
      );
    }
    case 'item':
      return (
        <ItemMenu
          session={session} item={popup.item} spot={popup.spot} onMoved={(item) => show({ ...popup, item })} apply={apply} onReplace={onReplace} onClosed={close}
        />
      );
    case 'drop': {
      const spots = dropSpots(session, popup.item);
      const many = new Set(spots.map((s) => s.item)).size > 1;
      return (
        <Dialog title="Drop-set em qual série?" text="A carga baixa 20%, e você segue sem descansar." onClose={close}>
          {spots.map(({ item, series, now }) => (
            <DialogOption
              key={`${item}-${series}`}
              label={`${now ? `Agora, na série ${series + 1}` : 'Na última série'}${many ? ` de ${session.items[item].name.toLowerCase()}` : ''}`}
              onPress={() => answer((s, at) => addDrop(s, item, series, at))}
            />
          ))}
          <TextButton label="Voltar" onPress={close} />
        </Dialog>
      );
    }
    case 'minutes': {
      const item = session.items[popup.item];
      return (
        <MinutesSheet
          name={item.name} minutes={(item.cardio?.goalS ?? 0) / 60} color={color} onDone={(minutes) => answer((s, now) => setCardioGoal(s, popup.item, minutes, now))} onClose={close}
        />
      );
    }
    case 'rest':
      return <RestSheet restS={session.restS} color={color} onDone={(seconds) => answer((x) => setRest(x, seconds))} onClose={close} />;
    case 'idle':
      return (
        <Dialog title="Você ainda está treinando?" text={`Faz ${time(popup.idle)} que você não marca nada. Esse tempo conta no treino?`}>
          <Cta label={`Descontar ${time(popup.idle)}`} onPress={() => answer((s, now) => settleIdle(s, true, now))} color={color} />
          <DialogOption label="Contar esse tempo" onPress={() => answer((s, now) => settleIdle(s, false, now))} />
          {done !== '' && <DialogOption label="Terminar e salvar o que fiz" onPress={() => answer(finish)} />}
          <DialogOption label="Cancelar treino" danger onPress={() => show({ kind: 'cancel' })} />
        </Dialog>
      );
  }
}
