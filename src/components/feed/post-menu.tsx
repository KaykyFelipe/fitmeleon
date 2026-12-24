import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { SheetBody } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { block, report, REPORT_REASONS } from '@/feed/data';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts, TIME } from '@/theme';
import { Balloon, DANGER, type Option, type Spot } from './balloon';

/** Do que a pessoa abriu o menu: um post ou um comentário. */
export type Target = { postId: string; authorId: string; name: string; commentId?: string };

type Props = {
  /** Onde a pessoa tocou: o menu abre ali. */
  spot: Spot;
  target: Target;
  uid: string;
  mine: boolean;
  onClose: () => void;
  onDelete: () => Promise<void>;
  /** Dono do post tira comentário dos outros. */
  canDelete?: boolean;
};

type Step = 'menu' | 'delete' | 'report' | 'reported' | 'block' | 'blocked';

/** Menu "…", em cima do ponto tocado: excluir o que é seu; denunciar e bloquear o que é dos outros. */
export function PostMenu({ spot, target, uid, mine, onClose, onDelete, canDelete = mine }: Props) {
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

  const options: Option[] = [
    ...(canDelete ? [{ label: `Excluir ${what}`, icon: 'trash-can-outline', danger: true, onPress: () => setStep('delete') } as const] : []),
    ...(mine
      ? []
      : ([
          { label: 'Denunciar', icon: 'flag-outline', onPress: () => setStep('report') },
          { label: `Bloquear ${target.name}`, icon: 'account-cancel-outline', danger: !canDelete, onPress: () => setStep('block') },
        ] as const)),
  ];
  const TITLES: Record<Exclude<Step, 'menu' | 'delete'>, string> = {
    report: 'O que está errado?',
    reported: 'Denúncia enviada',
    block: `Bloquear ${target.name}?`,
    blocked: `${target.name} sumiu do seu mural`,
  };
  // Uma janela só para tudo: o iPhone não abre uma enquanto a outra fecha.
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {step === 'menu' ? (
        <Balloon spot={spot} options={options} onClose={onClose} />
      ) : step === 'delete' ? (
        <Confirm what={what} busy={busy} failed={failed} onYes={() => run(onDelete)} onNo={onClose} />
      ) : (
        <SheetBody title={TITLES[step]} onClose={onClose}>
          {failed && <Text style={card.text}>Não deu certo. Confira a internet e tente de novo.</Text>}
          <View style={styles.list}>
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
        </SheetBody>
      )}
    </Modal>
  );
}

type ConfirmProps = { what: string; busy: boolean; failed: boolean; onYes: () => void; onNo: () => void };

/** A última pergunta antes de excluir, com as duas respostas lado a lado. */
function Confirm({ what, busy, failed, onYes, onNo }: ConfirmProps) {
  const reduce = useReduceMotion();
  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onNo} accessibilityRole="button" accessibilityLabel="Fechar" />
      <Animated.View entering={reduce ? undefined : ZoomIn.duration(TIME.fade)} style={styles.box} accessibilityViewIsModal>
        <Text style={styles.title} accessibilityRole="header">
          Excluir {what}
        </Text>
        <Text style={styles.text} accessibilityLiveRegion="polite">
          {failed ? 'Não deu certo. Confira a internet e tente de novo.' : `Tem certeza de que deseja excluir este ${what}?`}
        </Text>
        <View style={styles.answers}>
          <View style={styles.half}>
            <Tap style={styles.answer} onPress={onNo}>
              <Text style={styles.answerText}>Cancelar</Text>
            </Tap>
          </View>
          <View style={styles.half}>
            <Tap style={styles.answer} onPress={onYes} disabled={busy} accessibilityState={{ busy }}>
              {busy ? <ActivityIndicator color={DANGER} /> : <Text style={[styles.answerText, { color: DANGER }]}>Excluir</Text>}
            </Tap>
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(9, 10, 11, 0.7)' },
  box: { width: '100%', maxWidth: 304, padding: 14, paddingTop: 22, borderRadius: 34, borderWidth: 1, borderColor: '#3a3e44', backgroundColor: '#22252a' },
  title: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: '#b3b8bf', textAlign: 'center', marginTop: 6, marginBottom: 22, paddingHorizontal: 18 },
  answers: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  answer: { height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#32363c' },
  answerText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
});
