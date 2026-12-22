import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Link, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ModalityRing } from '@/components/modality-ring';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { colors, fonts, MIN_TOUCH, MODALITIES } from '@/theme';

/** Aro de quatro cores da foto do perfil: corrida, academia, crossfit e casa. */
const RING = [MODALITIES.run.color, MODALITIES.gym.color, MODALITIES.crossfit.color, MODALITIES.home.color];

export default function PerfilScreen() {
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();
  const { user, signOut } = useAuth();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: bottom }]}>
      <View style={styles.header}>
        <ModalityRing size={AVATAR + 12} colors={RING}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.email ?? '?').charAt(0).toUpperCase()}</Text>
          </View>
        </ModalityRing>
        <Text style={styles.name}>{user?.email ?? 'Sem conta'}</Text>
        <Text style={styles.secondary}>Resumo, atividades e medalhas chegam nas etapas 2 e 4.</Text>
      </View>

      {!isFirebaseConfigured && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Firebase não configurado</Text>
          <Text style={[styles.secondary, styles.left]}>
            Copie o arquivo .env.example para .env, preencha com os dados do projeto e reinicie o app.
          </Text>
        </View>
      )}

      <Pressable
        style={styles.linkRow}
        onPress={() => router.push('/prova-saude')}
        accessibilityRole="button">
        <MaterialCommunityIcons name="heart-pulse" size={22} color={MODALITIES.run.color} />
        <View style={styles.flex}>
          <Text style={styles.cardTitle}>Conexões de saúde</Text>
          <Text style={[styles.secondary, styles.left]}>Prova: ler uma corrida com percurso</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
      </Pressable>

      <View style={styles.legal}>
        <Link href="/termos" style={styles.legalLink}>
          Termos de Uso
        </Link>
        <Link href="/privacidade" style={styles.legalLink}>
          Política de Privacidade
        </Link>
      </View>

      {user && (
        <Pressable style={styles.button} onPress={signOut} accessibilityRole="button">
          <Text style={styles.buttonText}>Sair da conta de teste</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const AVATAR = 88;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 16 },
  header: { alignItems: 'center', gap: 8 },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.title, fontSize: 32, color: colors.text },
  name: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
  secondary: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary, textAlign: 'center' },
  left: { textAlign: 'left' },
  flex: { flex: 1, gap: 2 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  card: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.cardBorder, padding: 16, gap: 6 },
  cardTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  legal: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24 },
  legalLink: { fontFamily: fonts.body, fontSize: 14, lineHeight: MIN_TOUCH, color: colors.textSecondary, textDecorationLine: 'underline' },
  button: {
    minHeight: MIN_TOUCH,
    borderRadius: MIN_TOUCH / 2,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
});
