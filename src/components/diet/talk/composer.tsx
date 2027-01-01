import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { TextInput, View } from 'react-native';

import { Tap } from '@/components/tap';
import { fonts, themed, useTheme } from '@/theme';

type Props = { value: string; onChange: (text: string) => void; onSend?: () => void; /** Há o que enviar. */ ready?: boolean; color: string; most: number; placeholder?: string };

/** O campo de escrever. A seta manda o que foi escrito ou escolhido e vai para a próxima. */
export function Composer({ value, onChange, onSend, ready = false, color, most, placeholder = 'Ou escreva aqui' }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <TextInput
        style={styles.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.textSecondary} accessibilityLabel={placeholder} maxLength={most} multiline rows={1} submitBehavior="blurAndSubmit"
        returnKeyType={onSend ? 'send' : 'done'} onSubmitEditing={() => ready && onSend?.()} maxFontSizeMultiplier={1.2}
      />
      {onSend && (
        <Tap style={[styles.send, { backgroundColor: ready ? color : colors.cardBorder }]} disabled={!ready} onPress={onSend} accessibilityLabel="Continuar">
          <MaterialCommunityIcons name="arrow-up" size={24} color={ready ? colors.onColor : colors.textSecondary} />
        </Tap>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: {
    flexDirection: 'row', alignItems: 'flex-end', minHeight: 54, paddingLeft: 20, paddingRight: 6, paddingVertical: 6, borderRadius: 27, borderCurve: 'continuous', borderWidth: 1.2, borderColor: colors.cardBorder, backgroundColor: colors.card,
    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
  },
  input: { flex: 1, minHeight: 42, maxHeight: 96, paddingTop: 11, paddingBottom: 9, paddingRight: 8, fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 21, color: colors.text, textAlignVertical: 'center', outlineStyle: 'solid', outlineWidth: 0 },
  send: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
}));
