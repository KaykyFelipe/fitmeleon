import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Toggle } from '@/components/toggle';
import { HealthSheet, sourceName } from '@/components/training/health-sheet';
import { unblock, useBlocks } from '@/feed/data';
import { useAuth } from '@/lib/auth';
import { useStepLink } from '@/lib/steps/store';
import { setDemo, useDemo } from '@/profile/demo';
import { fonts, MIN_TOUCH, setAppearance, themed, useAppearance, useTheme, type Appearances } from '@/theme';

function Row({ icon, label, hint, onPress, right }: { icon: IconName; label: string; hint?: string; onPress?: () => void; right?: ReactNode }) {
  const { colors } = useTheme();
  const styles = useStyles();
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

const LOOKS: { value: Appearances; label: string; icon: IconName }[] = [
  { value: 'system', label: 'Do celular', icon: 'cellphone' },
  { value: 'light', label: 'Claro', icon: 'white-balance-sunny' },
  { value: 'dark', label: 'Escuro', icon: 'weather-night' },
];

/** Claro, escuro ou o que estiver no celular. Vale na hora e fica guardado neste aparelho. */
function Look() {
  const { colors, dark } = useTheme();
  const styles = useStyles();
  const chosen = useAppearance();
  return (
    <View style={styles.look}>
      <Row
        icon="theme-light-dark"
        label="Aparência"
        hint={chosen === 'system' ? `Segue o celular, que está no modo ${dark ? 'escuro' : 'claro'}` : `Sempre no modo ${dark ? 'escuro' : 'claro'}`}
      />
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Aparência">
        {LOOKS.map(({ value, label, icon }) => {
          const on = value === chosen;
          return (
            <Pressable key={value} style={[styles.option, on && styles.optionOn]} onPress={() => setAppearance(value)} accessibilityRole="radio" aria-checked={on}>
              <MaterialCommunityIcons name={icon} size={20} color={on ? colors.action : colors.textSecondary} />
              <Text style={[styles.optionText, on && styles.optionTextOn]} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function ConfiguracoesScreen() {
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const demo = useDemo();
  const { mine: blocked } = useBlocks(user?.uid);
  const { colors } = useTheme();
  const steps = useStepLink(user?.uid);
  const [health, setHealth] = useState(false);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Configurações" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={[card.box, styles.group]}>
          <Row icon="account-outline" label="Conta" hint={user?.email ?? 'Sem conta'} />
          <Row icon="shoe-print" label="Passos e calorias" hint={steps ? `Ligado: ${sourceName(steps.source)}` : 'Desligado'} onPress={() => setHealth(true)} />
          <Row icon="heart-pulse" label="Conexões de saúde" hint="Prova: ler uma corrida com percurso" onPress={() => router.push('/prova-saude')} />
        </View>
        <View style={[card.box, styles.group]}>
          <Look />
        </View>
        <View style={[card.box, styles.group]}>
          <Row icon="file-document-outline" label="Termos de Uso" onPress={() => router.push('/termos')} />
          <Row icon="shield-lock-outline" label="Política de Privacidade" onPress={() => router.push('/privacidade')} />
          <Row icon="account-group-outline" label="Créditos" onPress={() => router.push('/creditos')} />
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
      <HealthSheet visible={health} onClose={() => setHealth(false)} color={colors.action} uid={user?.uid} />
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  group: { paddingVertical: 4, gap: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 8 },
  look: { paddingBottom: 12 },
  options: { flexDirection: 'row', gap: 8 },
  option: {
    flex: 1, minHeight: MIN_TOUCH + 16, borderRadius: 14, borderWidth: 1.5, borderColor: colors.cardBorder,
    alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4,
  },
  optionOn: { borderColor: colors.action, backgroundColor: `${colors.action}1f` },
  optionText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary },
  optionTextOn: { fontFamily: fonts.bodySemiBold, color: colors.text },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
}));
