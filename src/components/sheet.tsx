import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME } from '@/theme';

type Props = { visible: boolean; title: string; /** No lugar do título simples. */ header?: ReactNode; /** Contorno na cor do assunto. */ color?: string; onClose: () => void; children: ReactNode };

/** Folha que sobe de baixo, para uma escolha curta ou uma explicação. Fecha fora dela ou com o voltar do celular. */
export function Sheet({ visible, onClose, ...props }: Props) {
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <SheetBody onClose={onClose} {...props} />
    </Modal>
  );
}

/** A folha sem a janela, para quem já está dentro de um `Modal`: o iPhone não abre uma janela enquanto outra fecha. */
export function SheetBody({ title, header, color, onClose, children }: Omit<Props, 'visible'>) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar" />
      <Animated.View entering={reduce ? undefined : SlideInDown.duration(TIME.swap)} style={[styles.sheet, { paddingBottom: insets.bottom + 20 }, color ? { borderColor: `${color}99`, boxShadow: `0 0 28px ${color}44` } : null]}>
        <View style={styles.handle} />
        {header ?? (
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
        )}
        {children}
      </Animated.View>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.backdrop },
  sheet: {
    width: '100%', maxWidth: 560, alignSelf: 'center', gap: 14, paddingTop: 10, paddingHorizontal: 20, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    borderWidth: 1, borderBottomWidth: 0, borderColor: colors.line, backgroundColor: colors.raised,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.glassStrong },
  title: { fontFamily: fonts.title, fontSize: 21, lineHeight: 27, color: colors.text },
}));
