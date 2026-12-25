import { useRef, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { frameOf, Holdable, type Row } from '@/components/hold/holdable';
import { notify } from '@/components/toast';
import { useReduceMotion } from '@/lib/motion';
import { isDemo } from '@/profile/demo';
import { TIME } from '@/theme';
import { PostMenu, type Target } from './post-menu';

type Props = {
  target: Target;
  uid: string | undefined;
  mine: boolean;
  canDelete?: boolean;
  /** O que o cartão mostra: o próprio post, com as respostas embaixo. */
  preview: (width: number) => ReactNode;
  /** Foto ou mapa: segurar em cima levanta só ele. */
  media?: { box: RefObject<ComponentRef<typeof View> | null>; radius: number; preview: (width: number) => ReactNode };
  /** Tocar no cartão levantado. */
  onOpen?: () => void;
  remove: () => Promise<void>;
  /** A tela que mostra só este post fecha antes de ele ser apagado. */
  onDeleted?: () => void;
  children: (row: Row) => ReactNode;
  /** O que abre por cima da tela e também exclui, como a foto do post. Fica fora da área de toque. */
  over?: (erase: () => void) => ReactNode;
};

const Over = ({ show, erase }: { show: (erase: () => void) => ReactNode; erase: () => void }) => show(erase);

/** Um post ou comentário que se deixa segurar. Excluído, apaga e a lista fecha o espaço. */
export function Held({ target, uid, mine, canDelete, preview, media, onOpen, remove, onDeleted, children, over }: Props) {
  const reduce = useReduceMotion();
  const box = useRef<ComponentRef<typeof View>>(null);
  const off = useSharedValue(0);
  const shut = useSharedValue(0);
  const height = useSharedValue(0);
  const signed = Boolean(uid) || isDemo();

  const erase = async () => {
    // A tela só dele sai antes: ela não teria mais o que mostrar.
    if (onDeleted) onDeleted();
    else if (!reduce) {
      const frame = await frameOf(box.current);
      height.set(frame?.height ?? 0);
      // Um tubo de neon que falha e apaga. Só então a lista fecha o espaço.
      off.set(withSequence(withTiming(0.75, { duration: 45 }), withTiming(0.15, { duration: 55 }), withTiming(0.85, { duration: 45 }), withTiming(0.4, { duration: 45 }), withTiming(1, { duration: TIME.fade })));
      shut.set(withDelay(TIME.swap, withTiming(1, { duration: 260 })));
      await new Promise((done) => setTimeout(done, TIME.swap + 270));
    }
    const what = target.commentId ? 'Comentário' : 'Post';
    try {
      await remove();
      notify(`${what} excluído`);
    } catch (error) {
      const late = error instanceof Error && error.message === 'tempo esgotado';
      notify(late ? `Sem internet. O ${what.toLowerCase()} some quando ela voltar.` : 'Não deu para excluir. Confira a internet e tente de novo.', { bad: true });
      off.set(withTiming(0, { duration: TIME.fade }));
      shut.set(withTiming(0, { duration: TIME.fade }));
    }
  };

  const gone = useAnimatedStyle(() => (shut.get() > 0 ? { opacity: 1 - off.get(), height: height.get() * (1 - shut.get()) } : { opacity: 1 - off.get(), height: 'auto' }));

  return (
    <>
      <Animated.View ref={box} style={[styles.clip, gone]} collapsable={false}>
        <Holdable
          enabled={signed}
          preview={preview}
          media={media}
          menu={(opened, done) => signed && <PostMenu {...opened} {...done} target={target} uid={uid ?? ''} mine={mine} canDelete={canDelete} onOpen={onOpen} onDelete={erase} />}>
          {children}
        </Holdable>
      </Animated.View>
      {over && <Over show={over} erase={erase} />}
    </>
  );
}

const styles = StyleSheet.create({ clip: { width: '100%' } });
