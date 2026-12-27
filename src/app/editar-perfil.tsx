import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Face } from '@/components/face';
import { ModalityRing } from '@/components/modality-ring';
import { Cta, type IconName } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { Toggle } from '@/components/toggle';
import { chooseFace, deleteFace, uploadFace, type LocalPhoto } from '@/feed/photos';
import { useAuth } from '@/lib/auth';
import { saveProfile, useMyProfile, useOnboardingName, type ProfileEdit } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { setFace } from '@/profile/faces';
import { MODALITY_ORDER } from '@/profile/stats';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

const MAX_NAME = 40;
const MAX_BIO = 150;

const AVATAR = 112;

function PhotoButton({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Tap style={styles.choice} onPress={onPress} disabled={disabled} accessibilityLabel={`${label}: foto de perfil`}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.text} />
      <Text style={styles.choiceText}>{label}</Text>
    </Tap>
  );
}

export default function EditarPerfilScreen() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const demo = useDemo();
  const profile = useMyProfile(user?.uid);
  const suggestion = useOnboardingName(user?.uid);
  // Só o que a pessoa mexeu; o resto vem do perfil salvo.
  const [changes, setChanges] = useState<Partial<Omit<ProfileEdit, 'photoUrl'>>>({});
  /** A foto escolhida agora. `null`: tirou a que tinha. */
  const [photo, setPhoto] = useState<LocalPhoto | null | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [state, setState] = useState<'idle' | 'saving'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const saved = profile.status === 'ready' ? profile.value : null;
  const form: Omit<ProfileEdit, 'photoUrl'> = {
    name: changes.name ?? (saved?.name || suggestion),
    bio: changes.bio ?? saved?.bio ?? '',
    privateAccount: changes.privateAccount ?? saved?.privateAccount ?? false,
  };
  const face = photo === undefined ? (saved?.photoUrl ?? null) : (photo?.uri ?? null);
  const change = (patch: typeof changes) => {
    setChanges((c) => ({ ...c, ...patch }));
    setMessage(null);
  };
  const choose = async (from: 'gallery' | 'camera') => {
    setPicking(true);
    setMessage(null);
    try {
      const found = await chooseFace(from);
      if (found) setPhoto(found);
      else if (found === null) setMessage('O Fitmeleon está sem acesso à câmera. Libere nos Ajustes do celular ou escolha uma foto da galeria.');
    } catch {
      setMessage('Não deu para abrir essa foto. Tente outra.');
    } finally {
      setPicking(false);
    }
  };

  const save = async () => {
    if (!user) return;
    setState('saving');
    setMessage(null);
    let photoUrl = photo === null ? null : (saved?.photoUrl ?? null);
    if (photo) {
      try {
        photoUrl = await uploadFace(user.uid, photo);
      } catch (e) {
        const code = e && typeof e === 'object' && 'code' in e ? ` (${e.code})` : '';
        setMessage(`A foto não subiu, e nada foi salvo ainda. Confira a internet e tente de novo.${code}`);
        return setState('idle');
      }
    }
    try {
      await saveProfile(user.uid, { ...form, name: form.name.trim(), bio: form.bio.trim(), photoUrl }, saved !== null);
      setFace(user.uid, photoUrl);
      if (photo === null) void deleteFace(user.uid);
      if (router.canGoBack()) router.back();
      else router.replace('/perfil');
    } catch {
      setMessage('Não deu para salvar. Confira a internet e tente de novo.');
      setState('idle');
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
          <View style={styles.photo}>
            <Tap onPress={() => choose('gallery')} disabled={picking || state === 'saving'} accessibilityLabel={face ? 'Trocar a foto de perfil' : 'Escolher uma foto de perfil'}>
              <ModalityRing size={AVATAR + 12} strokeWidth={3.5} colors={MODALITY_ORDER.map((m) => modalities[m].color)}>
                <Face name={form.name} url={face} size={AVATAR} ground={colors.card} />
                {picking && (
                  <View style={[StyleSheet.absoluteFill, styles.picking]}>
                    <ActivityIndicator color={colors.action} />
                  </View>
                )}
              </ModalityRing>
            </Tap>
            <View style={styles.choices}>
              <PhotoButton icon="image-outline" label="Galeria" onPress={() => choose('gallery')} disabled={picking || state === 'saving'} />
              {Platform.OS !== 'web' && <PhotoButton icon="camera-outline" label="Câmera" onPress={() => choose('camera')} disabled={picking || state === 'saving'} />}
              {face && <PhotoButton icon="trash-can-outline" label="Remover" onPress={() => setPhoto(photo && saved?.photoUrl ? undefined : null)} disabled={picking || state === 'saving'} />}
            </View>
          </View>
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
          <Text style={card.text}>Sua foto, seu nome e sua bio aparecem para quem usa o Fitmeleon, mesmo com a conta privada.</Text>
          {demo && <Text style={card.text}>Os dados de exemplo estão ligados: salvar está desativado.</Text>}
          {message && (
            <Text style={styles.error} accessibilityRole="alert">
              {message}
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
  photo: { alignItems: 'center', gap: 14, paddingBottom: 4 },
  picking: { borderRadius: AVATAR, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.shade },
  choices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  choice: {
    flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: MIN_TOUCH, paddingHorizontal: 15, borderRadius: MIN_TOUCH / 2, borderWidth: 1,
    borderColor: colors.cardBorder, backgroundColor: colors.card,
  },
  choiceText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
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
