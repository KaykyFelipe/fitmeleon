import { useRef } from 'react';
import { Pressable as Base, type GestureResponderEvent, type PressableProps } from 'react-native';

export type { PressableProps };

/** Até onde o dedo pode escorregar e o toque ainda valer. */
const SLIP = 70;

/**
 * As animações do Android mudam a tela direto, e o app só fica sabendo do lugar novo cerca de um segundo depois
 * (`ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS`, no package.json). Nesse meio-tempo, o botão do React Native acharia que o dedo saiu de cima
 * dele e perderia o toque. Aqui ele não confere o lugar: quem cancela é o quanto o dedo andou.
 */
export function Pressable({ onPressIn, onPress, ...props }: PressableProps) {
  const from = useRef({ x: 0, y: 0 });
  return (
    <Base
      {...props}
      pressRetentionOffset={10_000}
      onPressIn={(e: GestureResponderEvent) => {
        from.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
        onPressIn?.(e);
      }}
      onPress={
        onPress &&
        ((e: GestureResponderEvent) => {
          const { pageX, pageY } = e.nativeEvent;
          // O toque do leitor de tela não tem lugar, e sempre vale.
          if (!(Math.hypot(pageX - from.current.x, pageY - from.current.y) > SLIP)) onPress(e);
        })
      }
    />
  );
}
