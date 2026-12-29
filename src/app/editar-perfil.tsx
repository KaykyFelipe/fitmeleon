import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Disc } from '@/components/disc';
import { Face } from '@/components/face';
import { ModalityRing } from '@/components/modality-ring';
import type { IconName } from '@/components/onboarding/controls';
import { TailUnderline } from '@/components/onboarding/handwriting';
import { GenderSheet, heightText, HeightSheet } from '@/components/profile/about-sheets';
import { useCard } from '@/components/profile/card';
import { HandleCard } from '@/components/profile/handle-card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { Toggle } from '@/components/toggle';
import { Light } from '@/components/training/light';
import { chooseFace, deleteFace, uploadFace, type LocalPhoto } from '@/feed/photos';
import { codeOf } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import type { Sex } from '@/onboarding/flow';
import { useMyProfile, useOnboardingName } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { NameTaken, saveProfile, useAbout, type About, type ProfileEdit } from '@/profile/edit';
import { setFace } from '@/profile/faces';
import { cleanUsername } from '@/profile/username';
import { nameReady, useNameCheck } from '@/profile/username-check';
import { weightText } from '@/profile/weight';
import { useMyWeights } from '@/profile/weight-store';
import { fonts, themed, useTheme } from '@/theme';

const MAX_NAME = 40;
const MAX_BIO = 150;
const AVATAR = 116;
const RING = ['run', 'gym', 'crossfit', 'home'] as const;

type Changes = Partial<Omit<ProfileEdit, 'photoUrl'> & About>;

/** Um dado da pessoa: o ícone na cor, o valor grande e o nome dele. Vazio, um + convida a preencher. */
function Fact({ icon, color, label, value, onPress }: { icon: IconName; color: string; label: string; value: string | null; onPress: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.flex}>
      <Tap style={styles.fact} onPress={onPress} accessibilityLabel={`${label}: ${value ?? 'adicionar'}`}>
        <Disc icon={icon} color={color} />
        <Text style={[styles.factValue, !value && { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.2}>
          {value ?? '+'}
        </Text>
        <Text style={styles.small} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
      </Tap>
    </View>
  );
}

/** No bloco cabe pouco: quem prefere não dizer vê só que respondeu. */
const GENDER: Record<Sex, string> = { feminino: 'Feminino', masculino: 'Masculino', outro: 'Outro', nao_dizer: 'Não digo' };

export default function EditarPerfilScreen() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const profile = useMyProfile(uid);
  const suggestion = useOnboardingName(uid);
  const about = useAbout(demo ? undefined : uid);
  const weights = useMyWeights(uid);
  // Só o que a pessoa mexeu; o resto vem do que está salvo.
  const [changes, setChanges] = useState<Changes>({});
  /** A foto escolhida agora. `null`: tirou a que tinha. */
  const [photo, setPhoto] = useState<LocalPhoto | null | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState<'gender' | 'height' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const saved = profile.status === 'ready' ? profile.value : null;
  const name = changes.name ?? (saved?.name || suggestion);
  const bio = changes.bio ?? saved?.bio ?? '';
  const username = changes.username ?? saved?.username ?? '';
  const privateAccount = changes.privateAccount ?? saved?.privateAccount ?? false;
  const known = about.status === 'ready' ? about.value : null;
  const sex = changes.sex ?? known?.sex ?? null;
  const heightCm = changes.heightCm ?? known?.heightCm ?? null;
  const log = weights.status === 'ready' ? weights.value : null;
  const weight = log?.entries.at(-1);
  const face = photo === undefined ? (saved?.photoUrl ?? null) : (photo?.uri ?? null);

  const { check, ideas } = useNameCheck(username, { own: saved?.username, uid, fullName: name });
  // Quem já tem um @ pode trocar, mas não ficar sem.
  const nameOk = nameReady(check) || (check.state === 'empty' && !saved?.username);
  const touched = Object.keys(changes).length > 0 || photo !== undefined;
  const busy = picking || saving;
  const canSave = touched && nameOk && name.trim().length >= 2 && !busy && !demo && Boolean(uid);

  const change = (patch: Changes) => {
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
    if (!uid) return;
    setSaving(true);
    setMessage(null);
    let photoUrl = photo === null ? null : (saved?.photoUrl ?? null);
    if (photo) {
      try {
        photoUrl = await uploadFace(uid, photo);
      } catch (e) {
        const code = codeOf(e);
        setMessage(`A foto não subiu, e nada foi salvo ainda. Confira a internet e tente de novo.${code ? ` (${code})` : ''}`);
        return setSaving(false);
      }
    }
    try {
      await saveProfile(uid, { name: name.trim(), username: username || null, bio: bio.trim(), privateAccount, photoUrl }, { sex: changes.sex, heightCm: changes.heightCm });
      setFace(uid, photoUrl);
      if (photo === null) void deleteFace(uid);
      if (router.canGoBack()) router.back();
      else router.replace('/perfil');
    } catch (e) {
      setMessage(e instanceof NameTaken ? `@${username} acabou de ficar com outra pessoa. Escolha outro.` : 'Não deu para salvar. Confira a internet e tente de novo.');
      setSaving(false);
    }
  };

  const ready = profile.status === 'ready';

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Light color={colors.action} />
      <ScreenHeader
        title="Editar perfil"
        right={
          <Tap style={[styles.save, canSave && styles.saveOn]} onPress={save} disabled={!canSave} accessibilityLabel="Salvar">
            {saving ? <ActivityIndicator color={colors.text} /> : <Text style={[styles.saveText, !canSave && styles.off]}>Salvar</Text>}
          </Tap>
        }
      />
      {profile.status === 'loading' && <ActivityIndicator style={styles.loading} color={colors.action} />}
      {profile.status === 'error' && <Text style={[card.text, styles.notice]}>Não deu para carregar seu perfil. Confira a internet e tente de novo.</Text>}
      {ready && (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.photo}>
            <Tap onPress={() => choose('gallery')} disabled={busy} accessibilityLabel="Escolher uma foto da galeria">
              <Disc icon="image-outline" color={modalities.gym.color} size={50} />
            </Tap>
            <View>
              <Tap onPress={() => choose('gallery')} disabled={busy} accessibilityLabel={face ? 'Trocar a foto de perfil' : 'Escolher uma foto de perfil'}>
                <ModalityRing size={AVATAR + 16} strokeWidth={4} colors={RING.map((m) => modalities[m].color)}>
                  <Face name={name} url={face} size={AVATAR} ground={colors.card} />
                  {picking && (
                    <View style={[StyleSheet.absoluteFill, styles.picking]}>
                      <ActivityIndicator color={colors.action} />
                    </View>
                  )}
                </ModalityRing>
              </Tap>
              {face && (
                <Tap style={styles.remove} hitSlop={8} onPress={() => setPhoto(photo && saved?.photoUrl ? undefined : null)} disabled={busy} accessibilityLabel="Remover a foto de perfil">
                  <MaterialCommunityIcons name="close" size={18} color={colors.text} />
                </Tap>
              )}
            </View>
            {Platform.OS === 'web' ? (
              <View style={styles.noCamera} />
            ) : (
              <Tap onPress={() => choose('camera')} disabled={busy} accessibilityLabel="Tirar uma foto com a câmera">
                <Disc icon="camera-outline" color={modalities.run.color} size={50} />
              </Tap>
            )}
          </View>

          <View style={styles.name}>
            <TextInput
              style={styles.nameInput} value={name} onChangeText={(v) => change({ name: v })} maxLength={MAX_NAME} placeholder="Seu nome" placeholderTextColor={colors.textSecondary}
              autoCapitalize="words" accessibilityLabel="Nome" maxFontSizeMultiplier={1.2}
            />
            <TailUnderline width={150} delay={250} />
          </View>

          {message && (
            <Text style={styles.error} accessibilityRole="alert">
              {message}
            </Text>
          )}

          <HandleCard name={username} onChange={(v) => change({ username: cleanUsername(v) })} check={check} ideas={ideas} />

          <View style={styles.bio}>
            <View style={styles.bioTop}>
              <Text style={styles.title}>Bio</Text>
              {bio.length > 0 && (
                <Text style={styles.small}>
                  {bio.length}/{MAX_BIO}
                </Text>
              )}
            </View>
            <TextInput
              style={styles.bioInput} value={bio} onChangeText={(v) => change({ bio: v })} maxLength={MAX_BIO} multiline placeholder="O que você treina e o que está buscando"
              placeholderTextColor={colors.textSecondary} accessibilityLabel="Bio"
            />
          </View>

          <View style={styles.facts}>
            <Fact icon="account-outline" color={modalities.gym.color} label="Gênero" value={sex && GENDER[sex]} onPress={() => setOpen('gender')} />
            <Fact icon="human-male-height" color={modalities.run.color} label="Altura" value={heightText(heightCm)} onPress={() => setOpen('height')} />
            <Fact icon="scale-bathroom" color={modalities.meal.color} label="Peso" value={weight && log ? weightText(weight.weightKg, log.unit) : null} onPress={() => router.push('/peso')} />
          </View>

          <View style={styles.private}>
            <Disc icon={privateAccount ? 'lock-outline' : 'lock-open-variant-outline'} color={privateAccount ? colors.action : colors.icon} lit={privateAccount} />
            <View style={styles.flex}>
              <Text style={styles.title}>Conta privada</Text>
              <Text style={styles.small}>Só quem você aceitar vê seus totais e sua sequência.</Text>
            </View>
            <Toggle value={privateAccount} onValueChange={(v) => change({ privateAccount: v })} accessibilityLabel="Conta privada" />
          </View>
          {demo && <Text style={card.text}>Os dados de exemplo estão ligados: salvar está desativado.</Text>}
        </ScrollView>
      )}
      {open === 'gender' && <GenderSheet value={sex} onChange={(v) => change({ sex: v })} onClose={() => setOpen(null)} />}
      {open === 'height' && uid && <HeightSheet uid={uid} value={heightCm} onChange={(v) => change({ heightCm: v })} onClose={() => setOpen(null)} />}
    </KeyboardAvoidingView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  flex: { flex: 1, gap: 2 },
  save: { minWidth: 82, minHeight: 38, marginRight: 8, paddingHorizontal: 16, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  saveOn: { backgroundColor: colors.action },
  saveText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
  off: { color: colors.textSecondary },
  photo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 26, paddingTop: 6 },
  noCamera: { width: 50 },
  picking: { borderRadius: AVATAR, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.shade },
  remove: {
    position: 'absolute', right: 2, top: 2, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 3,
    borderColor: colors.background, backgroundColor: colors.raised,
  },
  name: { alignItems: 'center', marginTop: -8 },
  nameInput: {
    width: '100%', minHeight: 48, paddingVertical: 0, textAlign: 'center', fontFamily: fonts.title, fontSize: 32, letterSpacing: -0.8, color: colors.text,
    outlineStyle: 'solid', outlineWidth: 0,
  },
  title: { fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  bio: { borderRadius: 26, borderCurve: 'continuous', backgroundColor: colors.card, paddingHorizontal: 18, paddingTop: 15, paddingBottom: 8 },
  bioTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bioInput: {
    minHeight: 58, paddingVertical: 6, paddingHorizontal: 0, fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text, textAlignVertical: 'top',
    outlineStyle: 'solid', outlineWidth: 0,
  },
  facts: { flexDirection: 'row', gap: 10 },
  fact: { width: '100%', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 6, borderRadius: 26, borderCurve: 'continuous', backgroundColor: colors.card },
  factValue: { fontFamily: fonts.title, fontSize: 19, lineHeight: 25, letterSpacing: -0.4, color: colors.text, marginTop: 10 },
  private: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 26, borderCurve: 'continuous', backgroundColor: colors.card },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.alert, textAlign: 'center' },
}));
