import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Share, Text, View } from 'react-native';

import { useConnect } from '@/components/health/connect';
import { Face } from '@/components/face';
import { FollowButton } from '@/components/feed/follow-button';
import { ModalityRing } from '@/components/modality-ring';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { useFollowsMe } from '@/feed/follows';
import { useAuth } from '@/lib/auth';
import { formatNumber } from '@/lib/format';
import { profileLink } from '@/lib/links';
import { shareLink } from '@/lib/share-link';
import { useClock } from '@/lib/now';
import { FIRST, PHONE, SOURCE } from '@/lib/steps/device';
import { useDaySteps, useHealthLink } from '@/lib/steps/store';
import type { Profile } from '@/profile/types';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { BioText } from './bio-text';
import { useCard } from './card';
import { FaceViewer, type FaceSpot } from './face-viewer';
import { Seal } from './seal';

/** Aro de quatro cores da foto do perfil: corrida, academia, crossfit e casa. */
const RING = ['run', 'gym', 'crossfit', 'home'] as const;
const AVATAR = 76;

/** Nem todo navegador sabe compartilhar; sem isso, o botão não aparece. */
const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

/** O perfil de outra pessoa, para quem está vendo. */
export type Other = {
  id: string;
  /** Quem está vendo. */
  uid: string | undefined;
  /** `null` enquanto não se sabe. */
  followers: number | null;
  following: number | null;
};

type Props = {
  /** Sem isto, é o próprio perfil. */
  other?: Other;
  name: string;
  /** `null`: a pessoa ainda não salvou o perfil. `undefined`: não deu para carregar. */
  profile: Profile | null | undefined;
  /** O número de atividades. Em conta privada de outra pessoa, ele não abre nada. */
  first: { value: number | null; label: string; open?: () => void };
};

/** Desligado, o toque abre a tela de permissão do Apple Saúde ou a do contador do celular. Ligado, mostra os passos de hoje. Fica só no próprio perfil: ninguém mais vê. */
function HealthCard() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const link = useHealthLink(user?.uid);
  const connect = useConnect(user?.uid);
  const now = useClock('day');
  const steps = useDaySteps(link, now);
  const health = link ? link.steps !== 'phone' : FIRST[0] === 'health';
  const name = health ? SOURCE : PHONE;
  return (
    <Pressable style={styles.health} onPress={() => (link ? router.push('/configuracoes') : void connect())} accessibilityRole="button">
      <View style={styles.healthIcon}>
        <MaterialCommunityIcons name={health ? 'heart' : 'shoe-print'} size={18} color={health ? '#ff2d55' : '#1a1a1a'} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.healthTitle}>{link ? `${name.charAt(0).toUpperCase()}${name.slice(1)}` : `Conectar o ${name}`}</Text>
        <Text style={styles.healthText}>
          {!link ? (health ? 'Passos e calorias' : 'Passos do dia') : typeof steps === 'number' ? `${formatNumber(steps)} passos hoje` : 'Ligado'}
        </Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
    </Pressable>
  );
}

export function ProfileHeader({ other, name, profile, first }: Props) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const de = other && { de: other.id, nome: name };
  const followsMe = useFollowsMe(other?.id, other?.uid);
  const followers = other ? other.followers : profile === undefined ? null : (profile?.followers ?? 0);
  const following = other ? other.following : profile === undefined ? null : (profile?.following ?? 0);
  const counts = [
    first,
    { label: followers === 1 ? 'seguidor' : 'seguidores', value: followers, open: () => router.push({ pathname: '/seguidores', params: { ...de } }) },
    { label: 'seguindo', value: following, open: () => router.push({ pathname: '/seguidores', params: { aba: 'Seguindo', ...de } }) },
  ];
  const edit = () => router.push('/editar-perfil');
  const handle = profile?.username ? `@${profile.username}` : name;
  // Sem @ não há página para abrir: vai só o texto.
  const message = other ? `Olha o perfil de ${name} no Fitmeleon: ${handle}.` : `Estou no Fitmeleon, o app em que cada treino tem a sua cor.${name ? ` Me procura por lá: ${handle}.` : ''}`;
  const share = () => (profile?.username ? shareLink(profileLink(profile.username)) : Share.share({ message }));
  const photo = profile?.photoUrl;
  const spot = useRef<ComponentRef<typeof View>>(null);
  const [big, setBig] = useState<FaceSpot | null>(null);
  const enlarge = () => spot.current?.measureInWindow((x, y, size) => setBig({ x, y, size }));
  const face = (
    <ModalityRing size={AVATAR + 10} colors={RING.map((m) => modalities[m].color)}>
      <View ref={spot} collapsable={false}>
        <Face name={name} url={photo} size={AVATAR} ground={colors.card} />
      </View>
    </ModalityRing>
  );

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <View style={styles.who}>
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
            {name || 'Seu perfil'}
          </Text>
          {profile?.badge && <Seal badge={profile.badge} size={21} />}
        </View>
        {!other && (
          <Pressable style={styles.gear} onPress={() => router.push('/configuracoes')} accessibilityRole="button" accessibilityLabel="Configurações">
            <MaterialCommunityIcons name="cog-outline" size={24} color={colors.text} />
          </Pressable>
        )}
      </View>

      <View style={styles.row}>
        {other && !photo ? (
          face
        ) : (
          <Tap onPress={photo ? enlarge : edit} accessibilityLabel={photo ? `Ver a foto de ${name} maior` : 'Colocar uma foto de perfil'}>
            {face}
          </Tap>
        )}
        {big && photo && <FaceViewer from={big} url={photo} name={name} onClose={() => setBig(null)} />}
        <View style={styles.counts}>
          {counts.map((c) => (
            <View key={c.label} style={styles.flex}>
              <Tap style={styles.count} onPress={c.open} disabled={!c.open} accessibilityLabel={`${c.value === null ? '' : `${formatNumber(c.value)} `}${c.label}`}>
                <Text style={styles.countValue}>{c.value === null ? '–' : formatNumber(c.value)}</Text>
                <Text style={styles.countLabel}>{c.label}</Text>
              </Tap>
            </View>
          ))}
        </View>
      </View>

      {/* No de outra pessoa, o @ está no alto da tela. */}
      {profile?.username ? (
        !other && <Text style={styles.handle}>@{profile.username}</Text>
      ) : (
        profile &&
        !other && (
          <Pressable onPress={edit} style={styles.bioEmpty} accessibilityRole="button">
            <Text style={styles.bioLink}>Escolha seu nome de usuário</Text>
          </Pressable>
        )
      )}
      {profile?.bio ? (
        <BioText text={profile.bio} />
      ) : (
        profile !== undefined &&
        !other && (
          <Pressable onPress={edit} style={styles.bioEmpty} accessibilityRole="button">
            <Text style={styles.bioLink}>{profile ? 'Escreva uma bio' : 'Complete seu perfil: nome e bio'}</Text>
          </Pressable>
        )
      )}

      {!other && <HealthCard />}

      <View style={styles.buttons}>
        {other ? (
          <FollowButton id={other.id} name={name} uid={other.uid} big back={followsMe} />
        ) : (
          <Pressable style={[card.outline, styles.button]} onPress={edit} accessibilityRole="button">
            <Text style={card.outlineText}>Editar perfil</Text>
          </Pressable>
        )}
        {canShare && (
          <Pressable
            style={[card.outline, styles.button]}
            onPress={() => {
              // Fechar a janela de compartilhar no navegador também cai no erro; não há o que avisar.
              share().catch(() => {});
            }}
            accessibilityRole="button">
            <Text style={card.outlineText}>{other ? 'Compartilhar' : 'Compartilhar perfil'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  container: { gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flexShrink: 1, fontFamily: fonts.titleMedium, fontSize: 22, color: colors.text },
  gear: { width: MIN_TOUCH, height: MIN_TOUCH, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  counts: { flex: 1, flexDirection: 'row' },
  count: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  countValue: { fontFamily: fonts.titleMedium, fontSize: 19, color: colors.text },
  countLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary },
  handle: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text, marginBottom: -8 },
  bioEmpty: { minHeight: MIN_TOUCH, justifyContent: 'center', marginVertical: -8 },
  bioLink: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.action },
  health: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1,
    borderColor: colors.cardBorder, backgroundColor: colors.card,
  },
  healthIcon: { width: 32, height: 32, borderRadius: 9, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  healthTitle: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  healthText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  buttons: { flexDirection: 'row', gap: 10 },
  /** Sem folga dos lados: ela deixaria este mais largo que o Seguir. */
  button: { flex: 1, paddingHorizontal: 0 },
}));
