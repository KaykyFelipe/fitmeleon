import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { FontId } from '@/media/edit';
import { FACE_NAMES } from '@/media/faces';
import { useBack } from './leave';
import { Chip, DARK, Inks, SaveButton, TopBar } from './bar';

export type Written = { text: string; font: FontId; color: string };
const MAX = 120;

/** Escrever por cima da foto: o texto grande no meio, com a letra e a cor escolhidas. */
export function TypeText({ value, onDone, onCancel }: { value: Written; onDone: (written: Written) => void; onCancel: () => void }) {
  const [text, setText] = useState(value.text);
  const [font, setFont] = useState(value.font);
  const [color, setColor] = useState(value.color);
  useBack(onCancel);
  // Texto preto sumiria no fundo escuro.
  const light = color === '#0b0c0d';
  return (
    <KeyboardAvoidingView style={[styles.screen, light && styles.light]} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <View style={styles.head}>
        <TopBar title="Texto" onClose={onCancel} closeLabel="Cancelar o texto" right={<SaveButton label="Pronto" onPress={() => onDone({ text: text.trim(), font, color })} />} />
      </View>
      <View style={styles.middle}>
        <TextInput
          style={[styles.input, { color, fontFamily: font }]} value={text} onChangeText={setText} maxLength={MAX} multiline autoFocus scrollEnabled={false} placeholder="Escreva"
          placeholderTextColor={light ? 'rgba(11, 12, 13, 0.4)' : DARK.placeholder} selectionColor={DARK.action} cursorColor={DARK.action} accessibilityLabel="Texto da foto"
        />
      </View>
      <View style={styles.foot}>
        <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.faces}>
          {FACE_NAMES.map(({ id, label }) => (
            <Chip key={id} label={label} font={id} selected={font === id} onPress={() => setFont(id)} />
          ))}
        </ScrollView>
        <Inks value={color} onChange={setColor} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11, 12, 13, 0.88)' },
  light: { backgroundColor: 'rgba(164, 169, 174, 0.94)' },
  // No fundo claro, os botões do alto continuam no escuro.
  head: { backgroundColor: DARK.background },
  middle: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  input: { fontSize: 32, lineHeight: 40, textAlign: 'center', paddingVertical: 4, outlineStyle: 'solid', outlineWidth: 0 },
  foot: { paddingVertical: 6, gap: 4, backgroundColor: DARK.background },
  faces: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 8, paddingHorizontal: 16, minHeight: 44 },
});
