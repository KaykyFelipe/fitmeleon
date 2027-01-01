import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { useLogoOnScreen } from '@/components/hidden-logo';
import { Face } from '@/components/face';
import { Avatar } from '@/components/feed/avatar';
import { ModalityRing } from '@/components/modality-ring';
import { Cta } from '@/components/onboarding/controls';
import { PlanSheet } from '@/components/plan-invite';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Seal } from '@/components/profile/seal';
import { AppearancePicker } from '@/components/settings/appearance';
import { Group, Row, Tile } from '@/components/settings/group';
import { HealthSettings } from '@/components/settings/health';
import { NoticeSettings } from '@/components/settings/notices';
import { PrivacySettings } from '@/components/settings/privacy';
import { Tap } from '@/components/tap';
import { Toggle } from '@/components/toggle';
import { Light } from '@/components/training/light';
import { unblock, useBlocks } from '@/feed/data';
import { hasPassword, useAuth } from '@/lib/auth';
import { afterWindow } from '@/lib/leave';
import { useMyProfile, useOnboardingName } from '@/profile/data';
import { setDemo, setDemoFree, useDemo, useDemoFree } from '@/profile/demo';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

const NEON = require('@/assets/brand/fitmeleon-halter.png');
const INK = require('@/assets/brand/fitmeleon-halter-claro.png');
const RING = ['run', 'gym', 'crossfit', 'home'] as const;
const AVATAR = 58;

/** Quem está usando o app. Tocar abre o Editar perfil. */
function Me() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const profile = useMyProfile(user?.uid);
  const first = useOnboardingName(user?.uid);
  const name = (profile.status === 'ready' && profile.value?.name) || first;
  const username = profile.status === 'ready' ? profile.value?.username : null;
  return (
    <Tap style={styles.me} onPress={() => router.push('/editar-perfil')} accessibilityLabel={`${name || 'Seu perfil'}. Editar perfil`}>
      <ModalityRing size={AVATAR + 10} colors={RING.map((m) => modalities[m].color)}>
        <Face name={name} url={profile.status === 'ready' ? profile.value?.photoUrl : null} size={AVATAR} ground={colors.card} />
      </ModalityRing>
      <View style={styles.words}>
        <View style={styles.who}>
          <Text style={styles.name} numberOfLines={1}>
            {name || 'Seu perfil'}
          </Text>
          {profile.status === 'ready' && profile.value?.badge && <Seal badge={profile.value.badge} size={19} />}
        </View>
        {username && (
          <Text style={styles.handle} numberOfLines={1}>
            @{username}
          </Text>
        )}
        <Text style={styles.mail} numberOfLines={1}>
          {user?.email ?? 'Sem conta'}
        </Text>
      </View>
      <View style={styles.edit}>
        <MaterialCommunityIcons name="pencil" size={18} color={colors.text} />
      </View>
    </Tap>
  );
}

export default function ConfiguracoesScreen() {
  const { colors, dark, modalities } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const demo = useDemo();
  const demoFree = useDemoFree();
  const { mine: blocked } = useBlocks(user?.uid);
  const [leaving, setLeaving] = useState(false);
  const [plans, setPlans] = useState(false);
  /** A logo do pé da página, enquanto a rolagem mostra ela. */
  const [foot, setFoot] = useState(false);
  useLogoOnScreen(useIsFocused() && foot);
  const place = useRef({ logo: Infinity, y: 0, height: 0 });
  const look = (part: Partial<typeof place.current>) => {
    const { logo, y, height } = Object.assign(place.current, part);
    setFoot(logo + 20 < y + height);
  };

  return (
    <View style={styles.screen}>
      <Light color={colors.action} />
      <ScreenHeader title="Configurações" />
      {plans && <PlanSheet first="plus" onClose={() => setPlans(false)} />}
      <ScrollView
        showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        onLayout={(e) => look({ height: e.nativeEvent.layout.height })} onScroll={(e) => look({ y: e.nativeEvent.contentOffset.y })}>
        <Me />
        <View style={styles.part}>
          <Text style={styles.title} accessibilityRole="header">
            Aparência
          </Text>
          <AppearancePicker />
        </View>
        <HealthSettings uid={user?.uid} />
        {user && <NoticeSettings uid={user.uid} />}
        {user && <PrivacySettings uid={user.uid} />}
        {user && blocked.length > 0 && (
          <Group title="Pessoas bloqueadas">
            {blocked.map((b) => (
              <Row
                key={b.id}
                lead={
                  <Avatar id={b.id} name={b.name || 'Alguém'} size={32} />
                }
                label={b.name || 'Alguém'}
                right={
                  <Tap style={styles.pill} onPress={() => unblock(user.uid, b.id).catch(() => {})} accessibilityLabel={`Desbloquear ${b.name || 'alguém'}`}>
                    <Text style={styles.pillText}>Desbloquear</Text>
                  </Tap>
                }
              />
            ))}
          </Group>
        )}
        {user && (
          <Group title="Conta">
            <Row lead={<Tile icon="clipboard-account" color={modalities.run.color} />} label="Meus dados" onPress={() => router.push('/meus-dados')} />
            <Row lead={<Tile icon="lock" color={colors.action} />} label={hasPassword(user) ? 'Trocar senha' : 'Criar senha'} onPress={() => router.push('/senha')} />
          </Group>
        )}
        <Group title="Sobre o app">
          <Row lead={<Tile icon="star-four-points" color={modalities.meal.color} />} label="Fitmeleon Plus e PRO" onPress={() => setPlans(true)} />
          <Row lead={<Tile icon="shield-lock" color={modalities.run.color} />} label="Política de Privacidade" onPress={() => router.push('/privacidade')} />
          <Row lead={<Tile icon="file-document" color={colors.icon} />} label="Termos de Uso" onPress={() => router.push('/termos')} />
          <Row lead={<Tile icon="account-group" color={modalities.gym.color} />} label="Créditos" onPress={() => router.push('/creditos')} />
        </Group>
        {__DEV__ && (
          <Group title="Desenvolvimento">
            <Row
              lead={<Tile icon="flask" color={modalities.home.color} />} label="Dados de exemplo"
              right={<Toggle value={demo} onValueChange={setDemo} accessibilityLabel="Dados de exemplo" />}
            />
            {demo && (
              <Row lead={<Tile icon="flask-empty" color={modalities.home.color} />} label="Exemplo sem plano" right={<Toggle value={demoFree} onValueChange={setDemoFree} accessibilityLabel="Exemplo sem plano" />} />
            )}
            <Row lead={<Tile icon="lightbulb-on" color={modalities.meal.color} />} label="Vitrine" onPress={() => router.push('/vitrine')} />
          </Group>
        )}
        {user && (
          <Tap style={styles.leave} onPress={() => setLeaving(true)}>
            <MaterialCommunityIcons name="logout" size={20} color={colors.danger} />
            <Text style={styles.leaveText}>Sair da conta</Text>
          </Tap>
        )}
        {user && (
          <Tap style={styles.erase} onPress={() => router.push('/excluir-conta')}>
            <Text style={styles.eraseText}>Excluir conta</Text>
          </Tap>
        )}
        <View style={styles.end} onLayout={(e) => look({ logo: e.nativeEvent.layout.y })} accessible accessibilityLabel={`Fitmeleon, versão ${Constants.expoConfig?.version ?? '1'}`}>
          <Image source={dark ? NEON : INK} style={styles.logo} contentFit="contain" />
          <Text style={styles.version}>Fitmeleon {Constants.expoConfig?.version}</Text>
        </View>
      </ScrollView>
      {leaving && (
        <Dialog title="Sair da conta?" onClose={() => setLeaving(false)}>
          <Cta label="Ficar" onPress={() => setLeaving(false)} />
          <DialogOption
            label="Sair da conta" danger
            onPress={() => {
              setLeaving(false);
              afterWindow(() => void signOut());
            }}
          />
        </Dialog>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 26, width: '100%', maxWidth: 560, alignSelf: 'center' },
  part: { gap: 8 },
  title: { fontFamily: fonts.titleMedium, fontSize: 17, letterSpacing: -0.2, color: colors.text, marginLeft: 6 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 6 },
  words: { flex: 1, minWidth: 0 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { flexShrink: 1, fontFamily: fonts.title, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: colors.text },
  handle: { fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 20, color: colors.text },
  mail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  edit: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  pill: { minHeight: 36, borderRadius: 18, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  pillText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  leave: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: MIN_TOUCH + 8, borderRadius: 26, backgroundColor: `${colors.danger}1a` },
  leaveText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.danger },
  erase: { alignSelf: 'center', minHeight: MIN_TOUCH, paddingHorizontal: 20, marginTop: -14, justifyContent: 'center' },
  eraseText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.danger },
  end: { alignItems: 'center', gap: 6 },
  logo: { width: 96, height: 96, marginVertical: -14 },
  version: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
}));
