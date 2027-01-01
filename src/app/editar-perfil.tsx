import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Face } from '@/components/face';
import { ModalityRing } from '@/components/modality-ring';
import { Tail } from '@/components/neon';
import type { IconName } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Seal } from '@/components/profile/seal';
import { Tap } from '@/components/tap';
import { Toggle } from '@/components/toggle';
import { chooseFace, deleteFace, uploadFace, type LocalPhoto } from '@/feed/photos';
import { codeOf } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { menuTail } from '@/lib/tail';
import { MAX_BIO, tidyBio, typeBio } from '@/profile/bio';
import { useMyProfile, useOnboardingName } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { NameTaken, saveProfile, type ProfileEdit } from '@/profile/edit';
import { setFace } from '@/profile/faces';
import { cleanUsername } from '@/profile/username';
import { nameReady, useNameCheck } from '@/profile/username-check';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

const MAX_NAME = 40;
const SIDE = 16;
const RING_SIZE = 72;
const RING = ['run', 'gym', 'crossfit', 'home'] as const;
/** A cauda desce do meio da foto. */
const LINE = SIDE + RING_SIZE / 2;
const NODE = 26;
const ROW = 46;
const CURL = 18;
/** Entre a foto e a primeira linha. */
const GAP = 16;
const DROP = 12;
/** Três linhas de bio já abertas; cada Enter abre mais uma. */
const BIO_TALL = 82;

type NodeProps = { icon: IconName; color: string; first?: boolean; onTall: (height: number) => void; children: ReactNode };

/** Uma linha presa na cauda. Ela conta a altura dela, porque a bio cresce e empurra as de baixo. */
function Node({ icon, color, first = false, onTall, children }: NodeProps) {
  const styles = useStyles();
  return (
    <View style={styles.node} onLayout={(e) => onTall(e.nativeEvent.layout.height)}>
      <View style={[styles.disc, { borderColor: color }]} aria-hidden>
        <MaterialCommunityIcons name={icon} size={14} color={color} />
      </View>
      <View style={[styles.body, first && styles.first]}>{children}</View>
    </View>
  );
}

export default function EditarPerfilScreen() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const demo = useDemo();
  const profile = useMyProfile(user?.uid);
  const suggestion = useOnboardingName(user?.uid);
  // Só o que a pessoa mexeu; o resto vem do perfil salvo.
  const [changes, setChanges] = useState<Partial<Omit<ProfileEdit, 'photoUrl'>>>({});
  /** A foto escolhida agora. `null`: tirou a que tinha. */
  const [photo, setPhoto] = useState<LocalPhoto | null | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [bioTall, setBioTall] = useState(BIO_TALL);
  /** A altura de cada linha. */
  const [talls, setTalls] = useState<number[]>([]);

  const ready = profile.status === 'ready';
  const saved = ready ? profile.value : null;
  const name = changes.name ?? (saved?.name || suggestion);
  const username = changes.username ?? saved?.username ?? '';
  const bio = changes.bio ?? saved?.bio ?? '';
  const privateAccount = changes.privateAccount ?? saved?.privateAccount ?? true;
  const face = photo === undefined ? (saved?.photoUrl ?? null) : (photo?.uri ?? null);

  const { check, ideas } = useNameCheck(username, { own: saved?.username, uid: user?.uid, fullName: name });
  // Quem já tem um @ pode trocar, mas não ficar sem.
  const nameOk = nameReady(check) || (check.state === 'empty' && !saved?.username);
  const wrong = check.state === 'taken' || check.state === 'bad';
  const busy = picking || saving;
  const touched = Object.keys(changes).length > 0 || photo !== undefined;
  const canSave = touched && nameOk && name.trim().length >= 2 && !busy && !demo && Boolean(user);

  const drawn = useSharedValue(reduce ? 1 : 0);
  const laid = talls.filter(Boolean).length === 4;
  useEffect(() => {
    if (laid && !reduce) drawn.set(withDelay(120, withTiming(1, { duration: 800 })));
  }, [drawn, laid, reduce]);
  const tall = (i: number) => (height: number) => setTalls((all) => (all[i] === height ? all : Object.assign([...all], { [i]: height })));

  const change = (patch: typeof changes) => {
    setChanges((c) => ({ ...c, ...patch }));
    setMessage(null);
  };
  const choose = async (from: 'gallery' | 'camera') => {
    setPicking(true);
    setMessage(null);
    try {
      const found = await chooseFace(from);
      if (found) {
        setPhoto(found);
        setChoosing(false);
      } else if (found === null) setMessage('O Fitmeleon está sem acesso à câmera. Libere nos Ajustes do celular ou escolha uma foto da galeria.');
    } catch {
      setMessage('Não deu para abrir essa foto. Tente outra.');
    } finally {
      setPicking(false);
    }
  };
  const remove = () => {
    setPhoto(photo && saved?.photoUrl ? undefined : null);
    setChoosing(false);
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    setMessage(null);
    let photoUrl = photo === null ? null : (saved?.photoUrl ?? null);
    if (photo) {
      try {
        photoUrl = await uploadFace(user.uid, photo);
      } catch (e) {
        const code = codeOf(e);
        setMessage(`A foto não subiu, e nada foi salvo ainda. Confira a internet e tente de novo.${code ? ` (${code})` : ''}`);
        return setSaving(false);
      }
    }
    try {
      await saveProfile(user.uid, { name: name.trim(), username: username || null, bio: tidyBio(bio), privateAccount, photoUrl });
      setFace(user.uid, photoUrl);
      if (photo === null) void deleteFace(user.uid);
      if (router.canGoBack()) router.back();
      else router.replace('/perfil');
    } catch (e) {
      setMessage(e instanceof NameTaken ? `@${username} acabou de ficar com outra pessoa. Escolha outro.` : 'Não deu para salvar. Confira a internet e tente de novo.');
      setSaving(false);
    }
  };

  const tints = [modalities.meal.color, colors.action, modalities.gym.color, modalities.run.color];
  const nodes = laid ? talls.map((_, i) => talls.slice(0, i).reduce((sum, h) => sum + h, RING_SIZE + GAP) + ROW / 2) : [];
  const from = RING_SIZE - 1;
  const last = nodes[3] ?? 0;
  const note = check.state === 'taken' ? 'Já tem dono. Livres:' : check.state === 'bad' ? check.why : check.state === 'unknown' ? 'Não deu para conferir agora. A resposta vem ao salvar.' : null;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader
        title="Editar perfil"
        right={
          <Tap style={styles.save} onPress={save} disabled={!canSave} accessibilityLabel="Salvar">
            {saving ? <ActivityIndicator color={colors.action} /> : <Text style={[styles.saveText, !canSave && styles.off]}>Salvar</Text>}
          </Tap>
        }
      />
      {profile.status === 'loading' && <ActivityIndicator style={styles.loading} color={colors.action} />}
      {profile.status === 'error' && <Text style={[card.text, styles.notice]}>Não deu para carregar seu perfil. Confira a internet e tente de novo.</Text>}
      {ready && (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.tree}>
            {laid && (
              <Tail
                slim path={menuTail(LINE, from, nodes, CURL, { sway: 11, drop: DROP, turns: 1.5 })} width={LINE + 60} height={last + DROP + CURL * 2 + 6} style={styles.tail}
                colors={tints} stops={nodes.map((y) => (y - from) / (last - from))} from={[0, from]} to={[0, last]} drawn={drawn}
              />
            )}
            <View style={styles.head}>
              <Tap onPress={() => setChoosing((c) => !c)} disabled={busy} accessibilityLabel={face ? 'Trocar a foto de perfil' : 'Escolher uma foto de perfil'}>
                <ModalityRing size={RING_SIZE} strokeWidth={2.5} colors={RING.map((m) => modalities[m].color)}>
                  <Face name={name} url={face} size={RING_SIZE - 10} ground={colors.card} />
                  {picking && (
                    <View style={[StyleSheet.absoluteFill, styles.picking]}>
                      <ActivityIndicator color={colors.action} />
                    </View>
                  )}
                </ModalityRing>
              </Tap>
              <View style={styles.who}>
                <View style={styles.line}>
                  <Text style={styles.name} numberOfLines={1}>
                    {name || 'Seu nome'}
                  </Text>
                  {saved?.badge && <Seal badge={saved.badge} size={18} />}
                </View>
                <View style={styles.actions}>
                  {choosing ? (
                    <>
                      <PhotoAction label="Galeria" onPress={() => choose('gallery')} disabled={busy} />
                      {Platform.OS !== 'web' && <PhotoAction label="Câmera" onPress={() => choose('camera')} disabled={busy} />}
                      {face && <PhotoAction label="Remover" onPress={remove} disabled={busy} danger />}
                    </>
                  ) : (
                    <PhotoAction label={face ? 'Trocar foto' : 'Colocar foto'} onPress={() => setChoosing(true)} disabled={busy} />
                  )}
                </View>
              </View>
            </View>

            <Node icon="pencil-outline" color={tints[0]} first onTall={tall(0)}>
              <View style={styles.row}>
                <Text style={styles.label}>Nome</Text>
                <TextInput
                  style={styles.input} value={name} onChangeText={(v) => change({ name: v })} maxLength={MAX_NAME} placeholder="Seu nome" placeholderTextColor={colors.textSecondary}
                  autoCapitalize="words" accessibilityLabel="Nome"
                />
              </View>
            </Node>
            <Node icon="at" color={wrong ? colors.alert : tints[1]} onTall={tall(1)}>
              <View style={styles.row}>
                <Text style={styles.label}>Usuário</Text>
                <TextInput
                  style={styles.input} value={username && `@${username}`} onChangeText={(v) => change({ username: cleanUsername(v) })} placeholder="@seu.nome"
                  placeholderTextColor={colors.textSecondary} autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off" accessibilityLabel="Nome de usuário"
                />
                {check.state === 'checking' && <ActivityIndicator size="small" color={colors.textSecondary} />}
                {check.state === 'free' && <MaterialCommunityIcons name="check" size={18} color={colors.action} accessibilityLabel="Está livre" />}
                {wrong && <MaterialCommunityIcons name="close" size={18} color={colors.alert} />}
              </View>
              {note && (
                <View style={styles.note} accessibilityLiveRegion="polite">
                  <Text style={[styles.small, wrong && styles.wrong]}>{note}</Text>
                  {ideas.length > 0 && (
                    <View style={styles.ideas}>
                      {ideas.map((idea, i) => (
                        <Tap key={idea} hitSlop={6} style={styles.idea} onPress={() => change({ username: idea })} accessibilityLabel={`Usar @${idea}`}>
                          <Text style={styles.ideaText}>
                            <Text style={{ color: [modalities.run.color, modalities.gym.color, modalities.meal.color][i] }}>@</Text>
                            {idea}
                          </Text>
                        </Tap>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </Node>
            <Node icon="text" color={tints[2]} onTall={tall(2)}>
              <View style={styles.row}>
                <Text style={[styles.label, styles.flex]}>Bio</Text>
                <Text style={styles.small}>
                  {bio.length}/{MAX_BIO}
                </Text>
              </View>
              {/* No celular o campo cresce sozinho com o texto; no navegador, quem diz a altura é a medida. */}
              <TextInput
                style={[styles.bio, Platform.OS === 'web' && { height: bioTall }]} value={bio} onChangeText={(v) => change({ bio: typeBio(v) })} multiline scrollEnabled={false}
                onContentSizeChange={(e) => setBioTall(Math.max(BIO_TALL, e.nativeEvent.contentSize.height))} placeholder="O que você treina e o que está buscando"
                placeholderTextColor={colors.textSecondary} accessibilityLabel="Bio"
              />
            </Node>
            <Node icon="lock-outline" color={tints[3]} onTall={tall(3)}>
              <View style={styles.row}>
                <Text style={[styles.label, styles.flex]}>Conta privada</Text>
                <Toggle value={privateAccount} onValueChange={(v) => change({ privateAccount: v })} accessibilityLabel="Conta privada" />
              </View>
              <Text style={[styles.small, styles.sees]}>{privateAccount ? 'Só quem você aceitar vê seus posts.' : 'Todo mundo do app pode ver e seguir você.'}</Text>
            </Node>
          </View>
          {demo && <Text style={[styles.small, styles.under]}>Os dados de exemplo estão ligados: salvar está desativado.</Text>}
          {message && (
            <Text style={[styles.small, styles.wrong, styles.under]} accessibilityRole="alert">
              {message}
            </Text>
          )}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

function PhotoAction({ label, onPress, disabled, danger = false }: { label: string; onPress: () => void; disabled: boolean; danger?: boolean }) {
  const styles = useStyles();
  return (
    <Tap hitSlop={8} style={styles.action} onPress={onPress} disabled={disabled} accessibilityLabel={`${label}: foto de perfil`}>
      <Text style={[styles.actionText, danger && styles.wrong]}>{label}</Text>
    </Tap>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  content: { paddingTop: 6, width: '100%', maxWidth: 560, alignSelf: 'center' },
  save: { minHeight: MIN_TOUCH, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.action },
  off: { color: colors.textSecondary },
  tree: { paddingBottom: DROP + CURL * 2 + 14 },
  tail: { position: 'absolute', left: 0, top: 0 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: SIDE, height: RING_SIZE, marginBottom: GAP },
  picking: { borderRadius: RING_SIZE, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.shade },
  who: { flex: 1, minWidth: 0 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { flexShrink: 1, fontFamily: fonts.titleMedium, fontSize: 18, lineHeight: 24, letterSpacing: -0.2, color: colors.text },
  actions: { flexDirection: 'row', gap: 18 },
  action: { minHeight: 26, justifyContent: 'center' },
  actionText: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, color: colors.action },
  node: { flexDirection: 'row', paddingLeft: LINE - NODE / 2, paddingRight: 20 },
  disc: {
    width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 2, marginTop: (ROW - NODE) / 2, marginRight: 13, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.background,
  },
  body: { flex: 1, minWidth: 0, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  first: { borderTopWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: ROW },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 20, color: colors.text },
  input: {
    flex: 1, minWidth: 0, minHeight: ROW, paddingVertical: 0, paddingHorizontal: 0, textAlign: 'right', fontFamily: fonts.body, fontSize: 15, color: colors.soft,
    outlineStyle: 'solid', outlineWidth: 0,
  },
  /** Passa ao lado da ponta da cauda. */
  sees: { paddingLeft: 18 },
  small: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  wrong: { color: colors.alert },
  under: { paddingHorizontal: 20, paddingTop: 4 },
  note: { gap: 2, paddingBottom: 10, marginTop: -4 },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  idea: { minHeight: 32, justifyContent: 'center' },
  ideaText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  bio: {
    minHeight: BIO_TALL, marginTop: -4, marginBottom: 14, paddingHorizontal: 12, paddingTop: 9, paddingBottom: 9, borderRadius: 14, borderCurve: 'continuous', backgroundColor: colors.card,
    fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.text, textAlignVertical: 'top', overflow: 'hidden', outlineStyle: 'solid', outlineWidth: 0,
  },
}));
