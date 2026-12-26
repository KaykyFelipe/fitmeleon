import { Dialog, DialogOption } from '@/components/dialog';
import type { Spot } from '@/components/hold/drop';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { formatHours } from '@/profile/stats';
import { count } from '@/workouts/describe';
import { addDrop, allSets, doneSets, dropSpots, elapsedMs, finish, pause, setRest, settleIdle, type LiveSession } from '@/workouts/live';
import { ItemMenu } from './item-menu';
import { RestSheet } from './rest-sheet';

export type Popup =
  /** `spent` é o tempo de treino na hora em que o pop-up abriu: o texto não fica mudando na frente da pessoa. */
  | { kind: 'stop'; spent: number }
  | { kind: 'cancel' | 'finish' | 'rest' }
  /** Opções de um exercício, pelo lugar dele na lista. */
  | { kind: 'item'; item: number; spot: Spot }
  /** Em qual série baixar a carga. */
  | { kind: 'drop'; item: number }
  /** `idle` é há quanto tempo nada é marcado. */
  | { kind: 'idle'; idle: number };

export const stopPopup = (s: LiveSession): Popup => ({ kind: 'stop', spent: elapsedMs(s, Date.now()) });

const time = (ms: number) => formatHours(ms / 1000);
const made = (n: number) => count(n, 'série feita', 'séries feitas');

type Props = {
  popup: Popup;
  session: LiveSession;
  color: string;
  show: (popup: Popup | null) => void;
  apply: (change: (s: LiveSession) => LiveSession) => void;
  onLeave: () => void;
  onDiscard: () => void;
};

/** Perguntas do treino ao vivo: parar, cancelar, concluir antes do fim, mexer em um exercício, mudar o descanso e o tempo que passou sem ninguém marcar nada. */
export function Popups({ popup, session, color, show, apply, onLeave, onDiscard }: Props) {
  const done = doneSets(session);
  const running = session.startedAt !== null;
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
          text={done > 0 ? `${made(done)} em ${time(popup.spent)}.` : `${time(popup.spent)} de treino, nenhuma série marcada.`}
          onClose={close}>
          <Cta label="Continuar treinando" onPress={close} color={color} />
          <DialogOption
            label="Pausar e voltar depois"
            onPress={() => {
              answer(pause);
              onLeave();
            }}
          />
          {done > 0 && <DialogOption label="Terminar e salvar o que fiz" onPress={() => answer(finish)} />}
          <DialogOption label="Cancelar treino" danger onPress={() => show({ kind: 'cancel' })} />
        </Dialog>
      );
    case 'cancel': {
      const lost = done === 0 ? '' : done === 1 ? 'A série feita não será salva. ' : `As ${done} séries feitas não serão salvas. `;
      return (
        <Dialog
          title={running ? 'Deseja mesmo cancelar o treino?' : 'Descartar esta lista?'}
          text={`${lost}${session.planId ? 'A ficha continua lá para você começar de novo.' : 'Para treinar depois, é só montar outro.'}`}
          onClose={close}>
          <Cta label={running ? 'Não, continuar' : 'Não, voltar'} onPress={close} color={color} />
          <DialogOption label={running ? 'Sim, cancelar treino' : 'Sim, descartar'} danger onPress={onDiscard} />
        </Dialog>
      );
    }
    case 'finish': {
      const left = allSets(session) - done;
      return (
        <Dialog
          title={left === 1 ? 'Falta 1 série. Concluir assim mesmo?' : `Faltam ${left} séries. Concluir assim mesmo?`}
          text={`Só o que você marcou é salvo: ${made(done)}.`}
          onClose={close}>
          <Cta label="Continuar treinando" onPress={close} color={color} />
          <DialogOption label="Concluir com o que fiz" onPress={() => answer(finish)} />
        </Dialog>
      );
    }
    case 'item':
      return (
        <ItemMenu
          session={session} item={popup.item} spot={popup.spot} onMoved={(item) => show({ ...popup, item })} apply={apply} onClosed={close}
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
    case 'rest':
      return <RestSheet restS={session.restS} color={color} onDone={(seconds) => answer((x) => setRest(x, seconds))} onClose={close} />;
    case 'idle':
      return (
        <Dialog title="Você ainda está treinando?" text={`Faz ${time(popup.idle)} que você não marca nada. Esse tempo conta no treino?`}>
          <Cta label={`Descontar ${time(popup.idle)}`} onPress={() => answer((s, now) => settleIdle(s, true, now))} color={color} />
          <DialogOption label="Contar esse tempo" onPress={() => answer((s, now) => settleIdle(s, false, now))} />
          {done > 0 && <DialogOption label="Terminar e salvar o que fiz" onPress={() => answer(finish)} />}
          <DialogOption label="Cancelar treino" danger onPress={() => show({ kind: 'cancel' })} />
        </Dialog>
      );
  }
}
