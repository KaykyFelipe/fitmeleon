import { useState } from 'react';
import { Text, View } from 'react-native';

import { DialogOption } from '@/components/dialog';
import { Question, type Option } from '@/components/hold/drop';
import { HoldMenu, useMenu, type Done, type Opened } from '@/components/hold/menu';
import { Cta } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { SheetBody } from '@/components/sheet';
import { block, report, REPORT_REASONS } from '@/feed/data';
import { useFollow } from '@/feed/follows';
import { themed, useTheme } from '@/theme';

/** Do que a pessoa abriu o menu: um post ou um comentário. */
export type Target = { postId: string; authorId: string; name: string; commentId?: string };

type Props = Opened & Done & {
  target: Target;
  uid: string;
  mine: boolean;
  /** Dono do post tira comentário dos outros. */
  canDelete?: boolean;
  /** Já dentro de uma janela, como a foto em tela cheia: o iPhone não abre uma por cima da outra. */
  inside?: boolean;
  onOpen?: () => void;
  onDelete: () => void;
};

type Step = 'menu' | 'delete' | 'report' | 'reported' | 'block' | 'blocked' | 'unfollow';

/** As opções de um post ou comentário: excluir o que é seu; seguir, denunciar e bloquear o que é dos outros. */
export function PostMenu({ spot, lifted, target, uid, mine, canDelete = mine, inside = false, onLeave, onClosed, onOpen, onDelete }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const menu = useMenu({ onLeave, onClosed });
  const [step, setStep] = useState<Step>('menu');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const what = target.commentId ? 'comentário' : 'post';
  const { close, done } = menu;
  const follow = useFollow({ id: target.authorId, name: target.name }, uid);

  /** Denunciar e bloquear seguem em uma folha, na mesma janela. */
  const go = (next: Step) => {
    menu.follow();
    setStep(next);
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
    ...(follow
      ? [
          {
            label: { none: 'Seguir', pending: 'Cancelar pedido', accepted: 'Deixar de seguir' }[follow.state],
            icon: follow.state === 'none' ? 'account-plus-outline' : 'account-minus-outline',
            onPress: () => (follow.state === 'accepted' ? setStep('unfollow') : close(() => void follow.press(true))),
          } as const,
        ]
      : []),
    ...(canDelete ? [{ label: `Excluir ${what}`, icon: 'trash-can-outline', danger: true, onPress: () => setStep('delete') } as const] : []),
    ...(mine
      ? []
      : ([
          { label: 'Denunciar', icon: 'flag-outline', onPress: () => go('report') },
          { label: 'Bloquear', icon: 'account-cancel-outline', danger: !canDelete, onPress: () => go('block') },
        ] as const)),
  ];
  const sheet = step !== 'menu' && step !== 'delete' && step !== 'unfollow' && (
    <SheetBody title={TITLES[step](target.name)} onClose={done}>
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
            <DialogOption label="Bloquear" danger onPress={() => setStep('block')} />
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
    </SheetBody>
  );
  return (
    <HoldMenu
      spot={spot}
      lifted={lifted}
      menu={menu}
      options={options}
      inside={inside}
      open={{ label: `Abrir o ${what}`, onPress: onOpen }}
      question={step === 'unfollow' ? <Question title={`Deixar de seguir ${target.name}?`} text={follow?.warning} yes="Sim, deixar" danger onYes={() => close(() => void follow?.press(true))} onNo={() => close()} /> : step === 'delete' ? <Question title={`Excluir ${what}`} text={`Tem certeza de que deseja excluir este ${what}?`} yes="Excluir" danger onYes={() => close(onDelete)} onNo={() => close()} /> : null}
      sheet={sheet || null}
    />
  );
}

const TITLES: Record<Exclude<Step, 'menu' | 'delete' | 'unfollow'>, (name: string) => string> = {
  report: () => 'O que está errado?',
  reported: () => 'Denúncia enviada',
  block: (name) => `Bloquear ${name}?`,
  blocked: (name) => `${name} sumiu do seu mural`,
};

const useStyles = themed(() => ({ list: { gap: 10 } }));
