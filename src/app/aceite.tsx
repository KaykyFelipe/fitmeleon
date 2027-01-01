import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Link } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/pressable';
import { useAuth } from '@/lib/auth';
import { acceptTerms } from '@/lib/consent';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (next: boolean) => void; children: ReactNode }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={styles.checkbox} onPress={() => onChange(!checked)} accessibilityRole="checkbox" aria-checked={checked}>
      <MaterialCommunityIcons
        name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'}
        size={24}
        color={checked ? colors.action : colors.textSecondary}
      />
      <Text style={styles.checkboxText}>{children}</Text>
    </Pressable>
  );
}

/** Aparece depois de criar a conta (e-mail ou Google) e sempre que os textos mudam de versão. */
export default function AceiteScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user, terms, signOut } = useAuth();
  const [read, setRead] = useState(false);
  const [oldEnough, setOldEnough] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const unavailable = terms === 'unavailable';
  const canAccept = read && oldEnough && !busy && !unavailable;

  const accept = async () => {
    if (!user) return;
    setBusy(true);
    setError(false);
    try {
      await acceptTerms(user.uid);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <Text style={styles.title} accessibilityRole="header">
        Antes de começar
      </Text>
      <Text style={styles.text}>Leia os textos abaixo. Você precisa aceitar para usar o Fitmeleon.</Text>

      <Link href="/termos" style={styles.link}>
        Termos de Uso
      </Link>
      <Link href="/privacidade" style={styles.link}>
        Política de Privacidade
      </Link>

      <Checkbox checked={read} onChange={setRead}>
        Aceito os Termos de Uso e li a Política de Privacidade.
      </Checkbox>
      <Checkbox checked={oldEnough} onChange={setOldEnough}>
        Tenho 16 anos ou mais. Se tenho 16 ou 17, meu responsável sabe e concorda.
      </Checkbox>

      <Text style={styles.text}>
        Este aceite não libera seus dados de saúde. O app pede essa permissão à parte, se você quiser conectar.
      </Text>

      {unavailable && <Text style={styles.error}>Sem conexão com o servidor. Confira a internet e abra o app de novo.</Text>}
      {error && <Text style={styles.error}>Não deu para salvar o aceite. Tente de novo.</Text>}

      <Pressable
        style={[styles.primary, !canAccept && styles.disabled]}
        disabled={!canAccept}
        onPress={accept}
        accessibilityRole="button">
        {busy ? <ActivityIndicator color={colors.onColor} /> : <Text style={styles.primaryText}>Aceitar e continuar</Text>}
      </Pressable>
      <Pressable style={styles.secondary} disabled={busy} onPress={signOut} accessibilityRole="button">
        <Text style={styles.secondaryText}>Não aceito, sair</Text>
      </Pressable>
    </ScrollView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { fontFamily: fonts.title, fontSize: 26, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  link: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 16,
    lineHeight: MIN_TOUCH,
    color: colors.action,
    textDecorationLine: 'underline',
  },
  checkbox: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TOUCH },
  checkboxText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  error: { fontFamily: fonts.body, fontSize: 14, color: colors.alert },
  primary: { minHeight: 48, borderRadius: 24, backgroundColor: colors.action, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  primaryText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.onColor },
  secondary: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
}));
