import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { notify } from '@/components/toast';
import { CONTACT } from '@/legal/documents';
import { useAuth } from '@/lib/auth';
import { formatDay } from '@/lib/format';
import { fonts, themed, useTheme } from '@/theme';

/** A conta suspensa só abre esta tela. A pessoa ainda pode pedir uma revisão, sair e excluir a conta. */
export default function SuspensaScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { suspension, signOut } = useAuth();
  const ask = () => void Linking.openURL(`mailto:${CONTACT}?subject=${encodeURIComponent('Revisão da suspensão')}`).catch(() => notify(`Escreva para ${CONTACT}`));
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.main}>
        <MaterialCommunityIcons name="account-lock-outline" size={64} color={colors.alert} />
        <Text style={styles.title} accessibilityRole="header">
          Sua conta está suspensa
        </Text>
        <Text style={styles.text}>{suspension?.until ? `Até ${formatDay(suspension.until, true)}` : 'Sem prazo para voltar'}</Text>
        {suspension?.reason ? (
          <View style={styles.reason}>
            <Text style={styles.label}>Motivo</Text>
            <Text style={styles.words}>{suspension.reason}</Text>
          </View>
        ) : null}
        {suspension?.again === false && <Text style={styles.text}>Você não pode criar outra conta.</Text>}
      </View>
      <Cta label="Pedir revisão" color={colors.action} onPress={ask} />
      <TextButton label="Sair da conta" onPress={() => void signOut()} />
      <TextButton label="Excluir minha conta" onPress={() => router.push('/excluir-suspensa')} />
    </ScrollView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingHorizontal: 24, gap: 8, width: '100%', maxWidth: 560, alignSelf: 'center' },
  main: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 24 },
  title: { marginTop: 10, fontFamily: fonts.title, fontSize: 26, lineHeight: 32, letterSpacing: -0.5, textAlign: 'center', color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, textAlign: 'center', color: colors.textSecondary },
  reason: { alignSelf: 'stretch', marginVertical: 14, padding: 18, gap: 4, borderRadius: 20, backgroundColor: colors.card },
  label: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  words: { fontFamily: fonts.bodyMedium, fontSize: 16.5, lineHeight: 24, color: colors.text },
}));
