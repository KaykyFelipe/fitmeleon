import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Face } from '@/components/face';
import { ModalityRing } from '@/components/modality-ring';
import { Cta, type IconName } from '@/components/onboarding/controls';
import { BirthSheet, birthText, ChoiceSheet, HeightSheet, heightText, ModalitiesSheet } from '@/components/profile/about-sheets';
import { useCard } from '@/components/profile/card';
import { NameVerdict } from '@/components/profile/name-verdict';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { Toggle } from '@/components/toggle';
import { chooseFace, deleteFace, uploadFace, type LocalPhoto } from '@/feed/photos';
import { useAuth } from '@/lib/auth';
import { GOALS, LEVELS, MODALITY_OPTIONS, SEXES } from '@/onboarding/options';
import { useMyProfile, useOnboardingName } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { NameTaken, saveProfile, useAbout, type About, type ProfileEdit } from '@/profile/edit';
import { setFace } from '@/profile/faces';
import { cleanUsername } from '@/profile/username';
import { nameReady, useNameCheck } from '@/profile/username-check';
import { weightText } from '@/profile/weight';
import { useMyWeights } from '@/profile/weight-store';
import { SPORTS } from '@/workouts/sports';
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

/** Um dado que abre uma escolha, no mesmo desenho dos campos de escrever. */
function Pick({ label, value, onPress }: { label: string; value: string | null | undefined; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.field, styles.flex]}>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={({ pressed }) => [styles.input, styles.pick, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${value ?? 'adicionar'}`}>
        <Text style={[styles.pickText, !value && styles.empty]} numberOfLines={1}>
          {value ?? 'Adicionar'}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={20} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const labelIn = <T extends string>(list: { value: T; label: string }[], value: T | null) => list.find((o) => o.value === value)?.label;

export default function EditarPerfilScreen() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const demo = useDemo();
  const profile = useMyProfile(user?.uid);
  const suggestion = useOnboardingName(user?.uid);
  const about = useAbout(demo ? undefined : user?.uid);
  const weights = useMyWeights(user?.uid);
  const [open, setOpen] = useState<keyof About | null>(null);
  /** Os dados pessoais mexidos agora. */
  const [told, setTold] = useState<Partial<About>>({});
  // Só o que a pessoa mexeu; o resto vem do perfil salvo.
  const [changes, setChanges] = useState<Partial<Omit<ProfileEdit, 'photoUrl'>>>({});
  /** A foto escolhida agora. `null`: tirou a que tinha. */
  const [photo, setPhoto] = useState<LocalPhoto | null | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [state, setState] = useState<'idle' | 'saving'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const saved = profile.status === 'ready' ? profile.value : null;
  const form: Omit<ProfileEdit, 'photoUrl'> = {
    username: (changes.username ?? saved?.username) || null,
    name: changes.name ?? (saved?.name || suggestion),
    bio: changes.bio ?? saved?.bio ?? '',
    privateAccount: changes.privateAccount ?? saved?.privateAccount ?? false,
  };
  const username = form.username ?? '';
  const { check, ideas } = useNameCheck(username, { own: saved?.username, uid: user?.uid, fullName: form.name });
  // Quem já tem um @ pode trocar, mas não ficar sem.
  const nameOk = nameReady(check) || (check.state === 'empty' && !saved?.username);
  const me: About = { sex: null, birth: null, goal: null, level: null, modalities: [], heightCm: null, ...(about.status === 'ready' && about.value), ...told };
  const log = weights.status === 'ready' ? weights.value : null;
  const weight = log?.entries.at(-1);
  const face = photo === undefined ? (saved?.photoUrl ?? null) : (photo?.uri ?? null);
  const change = (patch: typeof changes) => {
    setChanges((c) => ({ ...c, ...patch }));
    setMessage(null);
  };
  const tell = (patch: Partial<About>) => {
    setTold((t) => ({ ...t, ...patch }));
    setMessage(null);
  };
  const close = () => setOpen(null);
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
      await saveProfile(user.uid, { ...form, name: form.name.trim(), bio: form.bio.trim(), photoUrl }, told);
      setFace(user.uid, photoUrl);
      if (photo === null) void deleteFace(user.uid);
      if (router.canGoBack()) router.back();
      else router.replace('/perfil');
    } catch (e) {
      setMessage(e instanceof NameTaken ? `@${username} acabou de ficar com outra pessoa. Escolha outro.` : 'Não deu para salvar. Confira a internet e tente de novo.');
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
              <ModalityRing size={AVATAR + 12} strokeWidth={3.5} colors={SPORTS.map((m) => modalities[m].color)}>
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
            <Text style={styles.label}>Nome de usuário</Text>
            <View style={[styles.input, styles.pick]}>
              <Text style={styles.at}>@</Text>
              <TextInput
                style={styles.handle}
                value={username}
                onChangeText={(v) => change({ username: cleanUsername(v) })}
                placeholder="seu.nome"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                autoComplete="off"
                accessibilityLabel="Nome de usuário"
              />
            </View>
            {check.state !== 'same' && check.state !== 'empty' && <NameVerdict name={username} check={check} ideas={ideas} onPick={(v) => change({ username: v })} />}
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
          <Text style={styles.section} accessibilityRole="header">
            Dados pessoais
          </Text>
          <View style={styles.pair}>
            <Pick label="Nascimento" value={birthText(me.birth)} onPress={() => setOpen('birth')} />
            <Pick label="Gênero" value={labelIn(SEXES, me.sex)} onPress={() => setOpen('sex')} />
          </View>
          <View style={styles.pair}>
            <Pick label="Altura" value={heightText(me.heightCm)} onPress={() => setOpen('heightCm')} />
            <Pick label="Peso" value={weight && log && weightText(weight.weightKg, log.unit)} onPress={() => router.push('/peso')} />
          </View>
          <Text style={styles.section} accessibilityRole="header">
            Seu treino
          </Text>
          <Pick label="Objetivo" value={labelIn(GOALS, me.goal)} onPress={() => setOpen('goal')} />
          <Pick label="Experiência" value={labelIn(LEVELS, me.level)} onPress={() => setOpen('level')} />
          <Pick
            label="O que você treina" value={MODALITY_OPTIONS.filter((m) => me.modalities.includes(m.value)).map((m) => m.label).join(', ') || null}
            onPress={() => setOpen('modalities')}
          />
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
          <Text style={card.text}>Sua foto, seu nome, seu @ e sua bio aparecem para quem usa o Fitmeleon, mesmo com a conta privada. O resto é só seu.</Text>
          {demo && <Text style={card.text}>Os dados de exemplo estão ligados: salvar está desativado.</Text>}
          {message && (
            <Text style={styles.error} accessibilityRole="alert">
              {message}
            </Text>
          )}
          <Cta label="Salvar" onPress={save} busy={state === 'saving'} disabled={form.name.trim().length < 2 || !nameOk || demo || !user} />
        </ScrollView>
      )}
      {open === 'sex' && <ChoiceSheet title="Gênero" options={SEXES} value={me.sex} onChange={(sex) => tell({ sex })} onClose={close} />}
      {open === 'goal' && <ChoiceSheet title="Objetivo" options={GOALS} value={me.goal} onChange={(goal) => tell({ goal })} onClose={close} />}
      {open === 'level' && <ChoiceSheet title="Experiência" options={LEVELS} value={me.level} onChange={(level) => tell({ level })} onClose={close} />}
      {open === 'modalities' && <ModalitiesSheet value={me.modalities} onChange={(modalities) => tell({ modalities })} onClose={close} />}
      {open === 'birth' && <BirthSheet value={me.birth} onChange={(birth) => tell({ birth })} onClose={close} />}
      {open === 'heightCm' && user && <HeightSheet uid={user.uid} value={me.heightCm} onChange={(heightCm) => tell({ heightCm })} onClose={close} />}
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
  pick: { flexDirection: 'row', alignItems: 'center', paddingVertical: 0 },
  pickText: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.text },
  empty: { color: colors.textSecondary },
  pressed: { opacity: 0.7 },
  at: { fontFamily: fonts.body, fontSize: 16, color: colors.textSecondary },
  handle: { flex: 1, minHeight: 50, paddingVertical: 0, paddingHorizontal: 1, fontFamily: fonts.body, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 },
  pair: { flexDirection: 'row', gap: 10 },
  section: { fontFamily: fonts.titleMedium, fontSize: 17, letterSpacing: -0.2, color: colors.text, marginTop: 10 },
  bio: { minHeight: 104, textAlignVertical: 'top' },
  switchTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.danger },
}));
