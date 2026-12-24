import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { SheetBody } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { block, report, REPORT_REASONS } from '@/feed/data';
import { fonts, themed, TIME, useTheme } from '@/theme';
import { Drop, MENU_WIDTH, menuHeight, placeMenu, Shade, type Box, type Option, type Spot } from './drop';
import { Lift, type Lifted } from './lift';

/** Do que a pessoa abriu o menu: um post ou um comentário. */
export type Target = { postId: string; authorId: string; name: string; commentId?: string };

type Props = {
  /** Onde a pessoa tocou: o menu abre ali. */
  spot: Spot;
  /** Quem segurou vê o post se soltar da lista. Os três pontinhos abrem só o menu. */
  lifted?: Lifted;
  target: Target;
  uid: string;
  mine: boolean;
  /** Dono do post tira comentário dos outros. */
  canDelete?: boolean;
  /** Já dentro de uma janela, como a foto em tela cheia: o iPhone não abre uma por cima da outra. */
  inside?: boolean;
  /** Começou a fechar. */
  onLeave: () => void;
  onClosed: () => void;
  onOpen?: () => void;
  onDelete: () => void;
};

type Step = 'menu' | 'delete' | 'report' | 'reported' | 'block' | 'blocked';

const EDGE = 12;

/** As opções de um post ou comentário: excluir o que é seu; denunciar e bloquear o que é dos outros. */
export function PostMenu({ spot, lifted, target, uid, mine, canDelete = mine, inside = false, onLeave, onClosed, onOpen, onDelete }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [step, setStep] = useState<Step>('menu');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [place, setPlace] = useState<{ box: Box; born: Spot } | null>(null);
  const leave = useSharedValue(0);
  const stage = useSharedValue(0);
  const hover = useSharedValue(-1);
  const leaving = useRef(false);
  const what = target.commentId ? 'comentário' : 'post';

  /** Fecha com calma e só então faz o que falta: o iPhone não troca de tela com uma janela aberta. */
  const close = (then?: () => void) => {
    if (leaving.current) return;
    leaving.current = true;
    onLeave();
    const finish = () => {
      onClosed();
      then?.();
    };
    leave.set(withTiming(1, { duration: 150 }, () => scheduleOnRN(finish)));
  };
  /** Denunciar e bloquear seguem em uma folha, na mesma janela. */
  const follow = (next: Step) => {
    onLeave();
    leave.set(withTiming(1, { duration: TIME.fade }));
    setStep(next);
  };
  const done = () => {
    onLeave();
    onClosed();
  };

  const run = async (work: () => Promise<unknown>, next: Step) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await work();
      setStep(next);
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
          { label: 'Denunciar', icon: 'flag-outline', onPress: () => follow('report') },
          { label: `Bloquear ${target.name}`, icon: 'account-cancel-outline', danger: !canDelete, onPress: () => follow('block') },
        ] as const)),
  ];
  const height = menuHeight(options.length);
  const room = { left: EDGE, right: window.width - EDGE, top: insets.top + 8, bottom: window.height - Math.max(insets.bottom, EDGE) - 4 };
  const at = lifted ? place : { box: placeMenu(spot, height, room), born: spot };

  // Sem cartão, o fundo só escurece na hora da pergunta.
  const dim = useAnimatedStyle(() => ({ opacity: Math.min(1, stage.get()) * (1 - leave.get()) }));

  const drop = at && (
    <Drop
      options={options}
      born={at.born}
      box={at.box}
      leave={leave}
      stage={stage}
      hover={hover}
      onPick={(i) => step === 'menu' && options[i]?.onPress()}
      question={step === 'delete' ? <Question what={what} onYes={() => close(onDelete)} onNo={() => close()} /> : null}
    />
  );
  const choosing = step === 'menu' || step === 'delete';
  // Uma janela só para tudo: o iPhone não abre uma enquanto a outra fecha.
  const all = (
    <>
      <View style={[StyleSheet.absoluteFill, { pointerEvents: choosing ? 'auto' : 'none' }]}>
        {lifted ? (
          <Lift
            lifted={lifted}
            room={room}
            menu={{ width: MENU_WIDTH, height, left: spot.x > window.width / 2 ? room.right - MENU_WIDTH : room.left }}
            onPlace={(box, born) => setPlace({ box, born })}
            leave={leave}
            hover={hover}
            options={options.length}
            onPick={(i) => step === 'menu' && options[i]?.onPress()}
            onOpen={() => close(step === 'menu' ? onOpen : undefined)}
            onClose={() => close()}>
            <Shade style={dim} />
            {drop}
          </Lift>
        ) : (
          <>
            <Shade style={dim} />
            <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityRole="button" accessibilityLabel="Fechar o menu" />
            {drop}
          </>
        )}
      </View>
      {!choosing && <SheetBody title={TITLES[step](target.name)} onClose={done}>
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
              <Cta label="Fechar" onPress={done} />
            </>
          )}
          {step === 'block' && (
            <>
              <Text style={card.text}>Você não vê mais os posts e comentários de {target.name}, nem {target.name} os seus. Dá para desfazer em Configurações.</Text>
              <Cta label="Bloquear" color={colors.danger} busy={busy} onPress={() => run(() => block(uid, { id: target.authorId, name: target.name }), 'blocked')} />
              <DialogOption label="Voltar" onPress={done} />
            </>
          )}
          {step === 'blocked' && <Cta label="Fechar" onPress={done} />}
        </View>
      </SheetBody>}
    </>
  );
  if (inside) return <View style={StyleSheet.absoluteFill}>{all}</View>;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => (choosing ? close() : done())}>
      <GestureHandlerRootView style={styles.fill}>{all}</GestureHandlerRootView>
    </Modal>
  );
}

const TITLES: Record<Exclude<Step, 'menu' | 'delete'>, (name: string) => string> = {
  report: () => 'O que está errado?',
  reported: () => 'Denúncia enviada',
  block: (name) => `Bloquear ${name}?`,
  blocked: (name) => `${name} sumiu do seu mural`,
};

/** A última pergunta antes de excluir, com as duas respostas lado a lado. */
function Question({ what, onYes, onNo }: { what: string; onYes: () => void; onNo: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <Text style={styles.title} accessibilityRole="header">
        Excluir {what}
      </Text>
      <Text style={styles.text}>Tem certeza de que deseja excluir este {what}?</Text>
      <View style={styles.answers}>
        <View style={styles.fill}>
          <Tap style={styles.answer} onPress={onNo}>
            <Text style={styles.answerText}>Cancelar</Text>
          </Tap>
        </View>
        <View style={styles.fill}>
          <Tap style={styles.answer} onPress={onYes}>
            <Text style={[styles.answerText, { color: colors.danger }]}>Excluir</Text>
          </Tap>
        </View>
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  fill: { flex: 1 },
  list: { gap: 10 },
  box: { padding: 14, paddingTop: 22 },
  title: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.soft, textAlign: 'center', marginTop: 6, marginBottom: 22, paddingHorizontal: 18 },
  answers: { flexDirection: 'row', gap: 8 },
  answer: { height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  answerText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
}));
