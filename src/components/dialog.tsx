import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HiddenLogo } from '@/components/hidden-logo';
import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME } from '@/theme';

type Props = {
  title: string;
  text?: string;
  /** Fora dele, no voltar do celular ou no Esc. Sem isso, só um dos botões fecha. */
  onClose?: () => void;
  children: ReactNode;
};

/** Pop-up no meio da tela, para uma pergunta que a pessoa precisa responder antes de seguir. */
export function Dialog({ title, text, onClose, children }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} disabled={!onClose} accessibilityRole="button" accessibilityLabel="Fechar" />
        <KeyboardAvoidingView
          style={[styles.place, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Animated.View entering={reduce ? undefined : ZoomIn.duration(TIME.fade)} style={styles.box} accessibilityViewIsModal>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              {text && <Text style={styles.text}>{text}</Text>}
              {children}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
        <HiddenLogo />
      </Animated.View>
    </Modal>
  );
}

/** Escolha de menor peso que o botão principal. `danger` é a que faz perder alguma coisa. */
export function DialogOption({ label, onPress, danger = false }: { label: string; onPress: () => void; danger?: boolean }) {
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [styles.option, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      <Text style={[styles.optionText, danger && styles.danger]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  backdrop: { flex: 1, backgroundColor: colors.backdrop },
  place: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, pointerEvents: 'box-none' },
  box: { width: '100%', maxWidth: 400, maxHeight: '100%', borderRadius: 28, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised, overflow: 'hidden' },
  content: { padding: 20, gap: 10 },
  title: { fontFamily: fonts.title, fontSize: 22, lineHeight: 28, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center', marginBottom: 6 },
  option: { minHeight: 50, paddingHorizontal: 16, borderRadius: 25, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text, textAlign: 'center' },
  danger: { color: colors.danger },
  pressed: { opacity: 0.7 },
}));
