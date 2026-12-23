import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { formatHours } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { colors, fonts } from '@/theme';
import { count } from '@/workouts/describe';
import { onlyDecimal, onlyDigits, parseNumber, type SetForm } from '@/workouts/form';
import {
  canDefer, deferItem, doneSets, elapsedMs, finish, lastSets, MAX_KG, MAX_REPS, missingSets, pause, roomFor, settleIdle, skipItem, type DoneSet, type LiveSession,
} from '@/workouts/live';
import { AddButton, IconButton, Input } from '../fields';

export type Popup =
  /** `spent` é o tempo de treino na hora em que o pop-up abriu: o texto não fica mudando na frente da pessoa. */
  | { kind: 'stop'; spent: number }
  | { kind: 'cancel' | 'skip' | 'log' }
  /** `idle` é há quanto tempo nada é marcado. */
  | { kind: 'idle'; idle: number };

export const stopPopup = (s: LiveSession): Popup => ({ kind: 'stop', spent: elapsedMs(s, Date.now()) });

const time = (ms: number) => formatHours(ms / 1000);
const made = (n: number) => count(n, 'série feita', 'séries feitas');

/** Séries feitas sem marcar na hora: já vêm preenchidas, e a pessoa só corrige. */
function LogSets({ session, history, color, onSave, onBack }: {
  session: LiveSession; history: Activity[]; color: string; onSave: (sets: DoneSet[]) => void; onBack: () => void;
}) {
  const { name } = session.items[session.at];
  const [sets, setSets] = useState<SetForm[]>(() => missingSets(session, history).map((s) => ({ reps: String(s.reps), kg: s.kg > 0 ? String(s.kg).replace('.', ',') : '' })));
  const [problem, setProblem] = useState<string | null>(null);
  const change = (i: number, patch: Partial<SetForm>) => {
    setProblem(null);
    setSets(sets.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  };
  const save = () => {
    const read = sets.map((s) => ({ reps: parseNumber(s.reps, MAX_REPS), kg: s.kg === '' ? 0 : parseNumber(s.kg, MAX_KG, 2) }));
    const good = read.filter((s): s is DoneSet => s.reps !== null && s.reps > 0 && s.kg !== null);
    if (good.length === read.length) onSave(good);
    else setProblem(`Confira os números: de 1 a ${MAX_REPS} repetições e até ${MAX_KG} kg.`);
  };
  return (
    <Dialog
      title={name}
      text={lastSets(history, name).length > 0 ? 'Preenchido com a última vez. Corrija o que mudou hoje.' : 'Corrija com o que você fez. Sem carga, deixe em branco.'}
      onClose={onBack}>
      <View style={styles.row} aria-hidden>
        <Text style={[styles.head, styles.index]}>Série</Text>
        <Text style={[styles.head, styles.cell]}>Repetições</Text>
        <Text style={[styles.head, styles.cell]}>Carga (kg)</Text>
        <View style={styles.gap} />
      </View>
      {sets.map((set, i) => {
        const n = session.items[session.at].done.length + i + 1;
        return (
          <View key={i} style={styles.row}>
            <Text style={[styles.index, styles.number]}>{n}</Text>
            <Input
              style={[styles.cell, styles.input]} value={set.reps} onChangeText={(t) => change(i, { reps: onlyDigits(t) })} inputMode="numeric" maxLength={3}
              placeholder="0" accessibilityLabel={`Repetições da série ${n}`}
            />
            <Input
              style={[styles.cell, styles.input]} value={set.kg} onChangeText={(t) => change(i, { kg: onlyDecimal(t) })} inputMode="decimal" maxLength={6}
              placeholder="0" accessibilityLabel={`Carga da série ${n}`}
            />
            {sets.length > 1 ? (
              <IconButton icon="close" label={`Tirar a série ${n}`} onPress={() => setSets(sets.filter((_, j) => j !== i))} />
            ) : (
              <View style={styles.gap} />
            )}
          </View>
        );
      })}
      {sets.length < roomFor(session) && <AddButton label="Mais uma série" color={color} onPress={() => setSets([...sets, sets[sets.length - 1]])} />}
      {problem && (
        <Text style={styles.problem} accessibilityRole="alert">
          {problem}
        </Text>
      )}
      <Cta label={`Marcar ${count(sets.length, 'série', 'séries')}`} onPress={save} color={color} />
      <TextButton label="Voltar" onPress={onBack} />
    </Dialog>
  );
}

type Props = {
  popup: Popup;
  session: LiveSession;
  history: Activity[];
  color: string;
  show: (popup: Popup | null) => void;
  apply: (change: (s: LiveSession) => LiveSession) => void;
  onLog: (sets: DoneSet[]) => void;
  onLeave: () => void;
  onDiscard: () => void;
};

/** Imprevistos do treino ao vivo: parar, cancelar, pular e o tempo que passou sem ninguém marcar nada. */
export function Popups({ popup, session, history, color, show, apply, onLog, onLeave, onDiscard }: Props) {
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
    case 'skip': {
      const item = session.items[session.at];
      const n = item.done.length;
      const kept = n === 1 ? 'A série que você já marcou continua valendo.' : `As ${n} séries que você já marcou continuam valendo.`;
      return (
        <Dialog
          title={`Pular ${item.name}?`}
          text={n > 0 ? kept : 'Se você já fez hoje, dá para anotar a carga e as repetições.'}
          onClose={close}>
          {roomFor(session) > 0 && <Cta label="Já fiz: anotar as séries" onPress={() => show({ kind: 'log' })} color={color} />}
          {canDefer(session) && <DialogOption label="Deixar para o final" onPress={() => answer(deferItem)} />}
          <DialogOption label="Pular por hoje" onPress={() => answer(skipItem)} />
          <TextButton label="Voltar" onPress={close} />
        </Dialog>
      );
    }
    case 'log':
      return <LogSets session={session} history={history} color={color} onSave={onLog} onBack={() => show({ kind: 'skip' })} />;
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // `minWidth: 0` deixa o campo encolher em telas estreitas no navegador.
  cell: { flex: 1, minWidth: 0, textAlign: 'center' },
  input: { fontFamily: fonts.titleMedium },
  head: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary },
  index: { width: 32, textAlign: 'center' },
  number: { fontFamily: fonts.titleMedium, fontSize: 16, color: colors.text },
  gap: { width: 44 },
  problem: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: '#ff8a7d', textAlign: 'center' },
});
