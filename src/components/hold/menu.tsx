import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Modal, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { HiddenLogo } from '@/components/hidden-logo';
import { Pressable } from '@/components/pressable';
import { TIME } from '@/theme';
import { Drop, menuSize, placeMenu, Shade, type Box, type Option, type Spot, type Top } from './drop';
import { Lift, type Lifted } from './lift';

const EDGE = 12;

/** Espera a janela que acabou de fechar sair de verdade: enquanto ela sai, o iPhone ignora a que tenta abrir. */
export const afterWindow = (run: () => void) => setTimeout(run, Platform.OS === 'ios' ? 90 : 0);

/** O que quem segurou recebe para abrir o menu. */
export type Opened = {
  /** Onde a pessoa tocou: o menu abre ali. */
  spot: Spot;
  /** Quem segurou vê a coisa se soltar da lista. Os três pontinhos abrem só o menu. */
  lifted?: Lifted;
  /** O dedo arrastou em vez de escolher: o menu sai da frente. */
  dropped?: boolean;
};
/** `onLeave`: começou a fechar. */
export type Done = { onLeave: () => void; onClosed: () => void };

/** Abrir, fechar e transformar o menu de vidro. O mesmo em todo o app. */
export function useMenu({ onLeave, onClosed, dropped = false }: Done & Pick<Opened, 'dropped'>) {
  const leave = useSharedValue(0);
  const stage = useSharedValue(0);
  const hover = useSharedValue(-1);
  const leaving = useSharedValue(false);
  /** Fecha com calma e só então faz o que falta: o iPhone não troca de tela com uma janela aberta. */
  const close = (then?: () => void) => {
    if (leaving.get()) return;
    leaving.set(true);
    onLeave();
    const finish = () => {
      onClosed();
      if (then) afterWindow(then);
    };
    leave.set(withTiming(1, { duration: 150 }, () => scheduleOnRN(finish)));
  };
  /** O menu some, e uma folha continua o assunto na mesma janela. */
  const follow = () => {
    onLeave();
    leave.set(withTiming(1, { duration: TIME.fade }));
  };
  /** Fecha a folha que continuava o assunto. */
  const done = () => {
    onLeave();
    onClosed();
  };
  const carry = useEffectEvent(() => close());
  useEffect(() => {
    if (dropped) carry();
  }, [dropped]);
  return { leave, stage, hover, close, follow, done };
}

type Props = Opened & {
  menu: ReturnType<typeof useMenu>;
  options: Option[];
  /** Só no menu dos três pontinhos: quem segura escolhe escorregando o dedo, e para isso as linhas são todas iguais. */
  top?: Top;
  /** A pergunta em que o menu se transforma. */
  question?: ReactNode;
  /** Altura do meio da pergunta, em parte da tela. */
  middle?: number;
  /** A folha que toma o lugar do menu, na mesma janela. */
  sheet?: ReactNode;
  /** Já dentro de uma janela, como a foto em tela cheia: o iPhone não abre uma por cima da outra. */
  inside?: boolean;
  /** Tocar no cartão levantado. */
  open?: { label: string; onPress?: () => void };
};

/** O menu de vidro e, para quem segurou, o que se soltou da lista. Uma janela só para tudo: o iPhone não abre uma enquanto a outra fecha. */
export function HoldMenu({ spot, lifted, menu, options, top, question = null, middle, sheet, inside = false, open }: Props) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [place, setPlace] = useState<{ box: Box; born: Spot } | null>(null);
  const { leave, stage, hover, close, done } = menu;
  const { width, height } = menuSize(options, top);
  const room = { left: EDGE, right: window.width - EDGE, top: insets.top + 8, bottom: window.height - Math.max(insets.bottom, EDGE) - 4 };
  const at = lifted ? place : { box: placeMenu(spot, { width, height }, room), born: spot };
  const pick = (i: number) => {
    if (!question && !sheet) options[i]?.onPress();
  };

  // Sem cartão, o fundo só escurece na hora da pergunta.
  const dim = useAnimatedStyle(() => ({ opacity: Math.min(1, stage.get()) * (1 - leave.get()) }));

  const drop = at && <Drop options={options} top={top} born={at.born} box={at.box} leave={leave} stage={stage} hover={hover} onPick={pick} question={question} middle={middle} />;
  const all = (
    <>
      <View style={[StyleSheet.absoluteFill, { pointerEvents: sheet ? 'none' : 'auto' }]}>
        {lifted ? (
          <Lift
            lifted={lifted}
            room={room}
            menu={{ width, height, left: spot.x > window.width / 2 ? room.right - width : room.left }}
            onPlace={(box, born) => setPlace({ box, born })}
            leave={leave}
            hover={hover}
            options={options.length}
            label={open?.label ?? 'Fechar o menu'}
            onPick={pick}
            onOpen={() => close(question ? undefined : open?.onPress)}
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
      {sheet}
    </>
  );
  if (inside) return <View style={StyleSheet.absoluteFill}>{all}</View>;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => (sheet ? done() : close())}>
      <GestureHandlerRootView style={styles.fill}>
        {all}
        <HiddenLogo />
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
