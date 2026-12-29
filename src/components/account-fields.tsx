import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ComponentRef, type Ref } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

import { Pressable } from '@/components/pressable';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

type Field = Pick<TextInputProps, 'value' | 'onChangeText' | 'onSubmitEditing' | 'returnKeyType' | 'autoFocus'> & { ref?: Ref<ComponentRef<typeof TextInput>>; color?: string };

export function EmailField({ color, ...props }: Field) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      style={[styles.input, { borderColor: focused ? (color ?? colors.action) : colors.cardBorder }]}
      placeholder="E-mail"
      accessibilityLabel="E-mail"
      placeholderTextColor={colors.textSecondary}
      autoCapitalize="none"
      autoComplete="email"
      keyboardType="email-address"
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      {...props}
    />
  );
}

type PasswordProps = Field & {
  label: string;
  hint?: string;
  /** Uma senha que está sendo criada: o celular oferece uma forte em vez da guardada. */
  fresh?: boolean;
  /** O nome fica em cima do campo, para quando há mais de uma senha na tela. */
  titled?: boolean;
};

/** Senha com o olho de mostrar. */
export function PasswordField({ color, fresh = false, titled = false, label, hint, ...props }: PasswordProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const field = (
    <View style={[styles.input, styles.password, { borderColor: focused ? (color ?? colors.action) : colors.cardBorder }]}>
      <TextInput
        style={styles.passwordInput}
        placeholder={titled ? hint : hint ? `${label} (${hint})` : label}
        accessibilityLabel={label}
        placeholderTextColor={colors.textSecondary}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoComplete={fresh ? 'new-password' : 'current-password'}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...props}
      />
      <Pressable style={styles.eye} onPress={() => setVisible((v) => !v)} accessibilityRole="button" accessibilityLabel={visible ? 'Esconder senha' : 'Mostrar senha'}>
        <MaterialCommunityIcons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
  if (!titled) return field;
  return (
    <View style={styles.titled}>
      <Text style={styles.label}>{label}</Text>
      {field}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  input: {
    minHeight: 54, borderRadius: 16, borderWidth: 1.5, backgroundColor: colors.card, paddingHorizontal: 16,
    fontFamily: fonts.body, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0,
  },
  titled: { gap: 6 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSecondary, marginLeft: 4 },
  password: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
  passwordInput: { flex: 1, minHeight: 50, fontFamily: fonts.body, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 },
  eye: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
}));
