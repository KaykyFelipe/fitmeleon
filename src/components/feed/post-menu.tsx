import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { block, report, REPORT_REASONS } from '@/feed/data';

/** Do que a pessoa abriu o menu: um post ou um comentário. */
export type Target = { postId: string; authorId: string; name: string; commentId?: string };

type Props = {
  target: Target;
  uid: string;
  mine: boolean;
  onClose: () => void;
  onDelete: () => Promise<void>;
  /** Dono do post tira comentário dos outros. */
  canDelete?: boolean;
};

type Step = 'menu' | 'delete' | 'report' | 'reported' | 'block' | 'blocked';

/** Menu "…": apagar o que é seu; denunciar e bloquear o que é dos outros. */
export function PostMenu({ target, uid, mine, onClose, onDelete, canDelete = mine }: Props) {
  const [step, setStep] = useState<Step>('menu');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const what = target.commentId ? 'comentário' : 'post';

  const run = async (work: () => Promise<unknown>, next?: Step) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await work();
      if (next) setStep(next);
      else onClose();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const TITLES: Record<Step, string> = {
    menu: mine ? `Seu ${what}` : `${what === 'post' ? 'Post' : 'Comentário'} de ${target.name}`,
    delete: `Apagar este ${what}?`,
    report: 'O que está errado?',
    reported: 'Denúncia enviada',
    block: `Bloquear ${target.name}?`,
    blocked: `${target.name} sumiu do seu mural`,
  };
  return (
    <Sheet visible title={TITLES[step]} onClose={onClose}>
      {failed && <Text style={card.text}>Não deu certo. Confira a internet e tente de novo.</Text>}
      <View style={styles.list}>
        {step === 'menu' && (
          <>
            {canDelete && <DialogOption label={`Apagar ${what}`} danger onPress={() => setStep('delete')} />}
            {!mine && <DialogOption label="Denunciar" onPress={() => setStep('report')} />}
            {!mine && <DialogOption label={`Bloquear ${target.name}`} danger onPress={() => setStep('block')} />}
          </>
        )}
        {step === 'delete' && (
          <>
            <Text style={card.text}>{what === 'post' ? 'Some para todo mundo, com os comentários. O treino continua no seu histórico.' : 'Some para todo mundo.'}</Text>
            <Cta label="Apagar" color="#ff8a7d" busy={busy} onPress={() => run(onDelete)} />
            <DialogOption label="Deixar como está" onPress={onClose} />
          </>
        )}
        {step === 'report' &&
          REPORT_REASONS.map((reason) => (
            <DialogOption
              key={reason}
              label={reason}
              onPress={() => run(() => report(uid, { postId: target.postId, authorId: target.authorId, commentId: target.commentId }, reason), 'reported')}
            />
          ))}
        {step === 'reported' && (
          <>
            <Text style={card.text}>Obrigado por avisar. A equipe vai olhar. {target.name} não fica sabendo quem denunciou.</Text>
            <DialogOption label={`Bloquear ${target.name}`} danger onPress={() => setStep('block')} />
            <Cta label="Fechar" onPress={onClose} />
          </>
        )}
        {step === 'block' && (
          <>
            <Text style={card.text}>Você não vê mais os posts e comentários de {target.name}, nem {target.name} os seus. Dá para desfazer em Configurações.</Text>
            <Cta label="Bloquear" color="#ff8a7d" busy={busy} onPress={() => run(() => block(uid, { id: target.authorId, name: target.name }), 'blocked')} />
            <DialogOption label="Voltar" onPress={onClose} />
          </>
        )}
        {step === 'blocked' && <Cta label="Fechar" onPress={onClose} />}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ list: { gap: 10 } });
