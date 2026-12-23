import { StyleSheet, View } from 'react-native';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { formatHours } from '@/profile/stats';
import { count } from '@/workouts/describe';
import {
  allSets, canDefer, canRemoveRow, deferItem, doneSets, elapsedMs, finish, madeSets, markAll, moveItem, pause, removeItem, removeRow, setRest, settleIdle, skipItem, type LiveSession,
} from '@/workouts/live';
import { openExercise } from '@/workouts/open-exercise';
import { restText } from './exercise-card';

/** Descansos para escolher, em segundos. */
const RESTS = [30, 60, 90, 120, 180];

export type Popup =
  /** `spent` é o tempo de treino na hora em que o pop-up abriu: o texto não fica mudando na frente da pessoa. */
  | { kind: 'stop'; spent: number }
  | { kind: 'cancel' | 'finish' | 'rest' }
  /** Opções de um exercício, pelo lugar dele na lista. */
  | { kind: 'item'; item: number }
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
    case 'item': {
      const i = popup.item;
      const item = session.items[i];
      const open = item.sets.some((r) => !r.done);
      const size = session.items.length;
      /** O pop-up continua aberto: dá para subir ou descer vários lugares. */
      const move = (label: string, to: number) =>
        session.items[to] && (
          <View style={styles.half}>
            <DialogOption
              label={label}
              onPress={() => {
                apply((s) => moveItem(s, i, to, Date.now()));
                show({ kind: 'item', item: to });
              }}
            />
          </View>
        );
      return (
        <Dialog title={item.name} text={size > 1 ? `${i + 1}º de ${size} exercícios` : undefined} onClose={close}>
          <DialogOption
            label="Evolução e como se faz"
            onPress={() => {
              close();
              openExercise(item.name);
            }}
          />
          {open && <DialogOption label="Já fiz: marcar todas as séries" onPress={() => answer((s, now) => markAll(s, i, now))} />}
          {size > 1 && (
            <View style={styles.pair}>
              {move('Subir', i - 1)}
              {move('Descer', i + 1)}
            </View>
          )}
          {canDefer(session, i) && <DialogOption label="Deixar para o final" onPress={() => answer((s, now) => deferItem(s, i, now))} />}
          {open && !item.skipped && <DialogOption label="Pular por hoje" onPress={() => answer((s, now) => skipItem(s, i, now))} />}
          {!item.skipped && canRemoveRow(item) && <DialogOption label="Tirar a última série" onPress={() => answer((s) => removeRow(s, i))} />}
          {madeSets(item).length === 0 && <DialogOption label="Tirar do treino" onPress={() => answer((s) => removeItem(s, i))} />}
          <TextButton label="Voltar" onPress={close} />
        </Dialog>
      );
    }
    case 'rest':
      return (
        <Dialog title="Quanto descansar?" text="Vale para todos os exercícios deste treino, a partir da próxima série." onClose={close}>
          {RESTS.map((s) => (
            <DialogOption key={s} label={`${restText(s)}${s === session.restS ? ' (atual)' : ''}`} onPress={() => answer((x) => setRest(x, s))} />
          ))}
          <TextButton label="Voltar" onPress={close} />
        </Dialog>
      );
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


const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
});
