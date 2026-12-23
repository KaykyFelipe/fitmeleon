import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Toggle } from '@/components/toggle';
import { unblock, useBlocks } from '@/feed/data';
import { useAuth } from '@/lib/auth';
import { setDemo, useDemo } from '@/profile/demo';
import { colors, fonts } from '@/theme';

function Row({ icon, label, hint, onPress, right }: { icon: IconName; label: string; hint?: string; onPress?: () => void; right?: ReactNode }) {
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}>
      <MaterialCommunityIcons name={icon} size={22} color={colors.textSecondary} />
      <View style={styles.flex}>
        <Text style={styles.label}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      {right ?? (onPress && <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />)}
    </Pressable>
  );
}

export default function ConfiguracoesScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const demo = useDemo();
  const { mine: blocked } = useBlocks(user?.uid);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Configurações" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={[card.box, styles.group]}>
          <Row icon="account-outline" label="Conta" hint={user?.email ?? 'Sem conta'} />
          <Row icon="heart-pulse" label="Conexões de saúde" hint="Prova: ler uma corrida com percurso" onPress={() => router.push('/prova-saude')} />
        </View>
        <View style={[card.box, styles.group]}>
          <Row icon="file-document-outline" label="Termos de Uso" onPress={() => router.push('/termos')} />
          <Row icon="shield-lock-outline" label="Política de Privacidade" onPress={() => router.push('/privacidade')} />
        </View>
        {user && blocked.length > 0 && (
          <View style={[card.box, styles.group]}>
            {blocked.map((b) => (
              <Row key={b.id} icon="account-cancel-outline" label={b.name || 'Alguém'} hint="Bloqueio seu. Toque para desbloquear" onPress={() => unblock(user.uid, b.id).catch(() => {})} />
            ))}
          </View>
        )}
        {__DEV__ && (
          <View style={[card.box, styles.group]}>
            <Row
              icon="flask-outline"
              label="Dados de exemplo"
              hint="Só no desenvolvimento. Mostra o Perfil e o mural cheios e não grava nada."
              right={
                <Toggle
                  value={demo}
                  onValueChange={setDemo}
                  accessibilityLabel="Dados de exemplo"
                />
              }
            />
            <Row icon="lightbulb-on-outline" label="Vitrine" hint="Só no desenvolvimento. As peças em neon, em todos os estados." onPress={() => router.push('/vitrine')} />
          </View>
        )}
        {user && (
          <Pressable style={card.outline} onPress={signOut} accessibilityRole="button">
            <Text style={card.outlineText}>Sair da conta</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  group: { paddingVertical: 4, gap: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 8 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
});
