import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Toggle } from '@/components/toggle';
import { useAuth } from '@/lib/auth';
import { saveProfile, useMyProfile, useOnboardingName, type ProfileEdit } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { fonts, themed, useTheme } from '@/theme';

const MAX_NAME = 40;
const MAX_BIO = 150;

export default function EditarPerfilScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const demo = useDemo();
  const profile = useMyProfile(user?.uid);
  const suggestion = useOnboardingName(user?.uid);
  // Só o que a pessoa mexeu; o resto vem do perfil salvo.
  const [changes, setChanges] = useState<Partial<ProfileEdit>>({});
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle');

  const saved = profile.status === 'ready' ? profile.value : null;
  const form: ProfileEdit = {
    name: changes.name ?? (saved?.name || suggestion),
    bio: changes.bio ?? saved?.bio ?? '',
    privateAccount: changes.privateAccount ?? saved?.privateAccount ?? false,
  };
  const change = (patch: Partial<ProfileEdit>) => {
    setChanges((c) => ({ ...c, ...patch }));
    setState('idle');
  };

  const save = async () => {
    if (!user) return;
    setState('saving');
    try {
      await saveProfile(user.uid, { ...form, name: form.name.trim(), bio: form.bio.trim() }, saved !== null);
      if (router.canGoBack()) router.back();
      else router.replace('/perfil');
    } catch {
      setState('error');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Editar perfil" />
      {profile.status === 'loading' ? (
        <ActivityIndicator style={styles.loading} color={colors.action} />
      ) : profile.status === 'error' ? (
        <Text style={[card.text, styles.notice]}>Não deu para carregar seu perfil. Confira a internet e tente de novo.</Text>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.field}>
            <Text style={styles.label}>Nome</Text>
            <TextInput
              style={styles.input}
              value={form.name}
              onChangeText={(name) => change({ name })}
              maxLength={MAX_NAME}
              placeholder="Como você quer aparecer"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="words"
              accessibilityLabel="Nome"
            />
          </View>
          <View style={styles.field}>
            <View style={styles.between}>
              <Text style={styles.label}>Bio</Text>
              <Text style={styles.label}>
                {form.bio.length}/{MAX_BIO}
              </Text>
            </View>
            <TextInput
              style={[styles.input, styles.bio]}
              value={form.bio}
              onChangeText={(bio) => change({ bio })}
              maxLength={MAX_BIO}
              multiline
              placeholder="O que você treina e o que está buscando"
              placeholderTextColor={colors.textSecondary}
              accessibilityLabel="Bio"
            />
          </View>
          <View style={[card.box, styles.between]}>
            <View style={styles.flex}>
              <Text style={styles.switchTitle}>Conta privada</Text>
              <Text style={card.text}>Só quem você aceitar vê seus totais e sua sequência.</Text>
            </View>
            <Toggle
              value={form.privateAccount}
              onValueChange={(privateAccount) => change({ privateAccount })}
              accessibilityLabel="Conta privada"
            />
          </View>
          <Text style={card.text}>Seu nome e sua bio aparecem para quem usa o Fitmeleon, mesmo com a conta privada.</Text>
          {demo && <Text style={card.text}>Os dados de exemplo estão ligados: salvar está desativado.</Text>}
          {state === 'error' && (
            <Text style={styles.error} accessibilityRole="alert">
              Não deu para salvar. Confira a internet e tente de novo.
            </Text>
          )}
          <Cta label="Salvar" onPress={save} busy={state === 'saving'} disabled={form.name.trim().length < 2 || demo || !user} />
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  field: { gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary },
  input: {
    minHeight: 52, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.cardBorder,
    backgroundColor: colors.card, color: colors.text, fontFamily: fonts.body, fontSize: 16, outlineStyle: 'solid', outlineWidth: 0,
  },
  bio: { minHeight: 104, textAlignVertical: 'top' },
  switchTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.danger },
}));
