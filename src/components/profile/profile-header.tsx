import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';

import { ModalityRing } from '@/components/modality-ring';
import { HealthSheet, SOURCE, sourceName } from '@/components/training/health-sheet';
import { useAuth } from '@/lib/auth';
import { useDaySteps, useStepLink } from '@/lib/steps/store';
import type { Profile } from '@/profile/types';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { useCard } from './card';

/** Aro de quatro cores da foto do perfil: corrida, academia, crossfit e casa. */
const RING = ['run', 'gym', 'crossfit', 'home'] as const;
const AVATAR = 76;

/** Nem todo navegador sabe compartilhar; sem isso, o botão não aparece. */
const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

type Props = {
  name: string;
  /** `null`: a pessoa ainda não salvou o perfil. `undefined`: não deu para carregar. */
  profile: Profile | null | undefined;
  activityCount: number | null;
};

/** Convida a ligar os passos ou, já ligados, mostra os de hoje. Fica só no próprio perfil: ninguém mais vê. */
function HealthCard() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const link = useStepLink(user?.uid);
  const [now] = useState(() => new Date());
  const steps = useDaySteps(link, now);
  const [open, setOpen] = useState(false);
  const name = link ? sourceName(link.source) : SOURCE;
  return (
    <>
      <Pressable style={styles.health} onPress={() => setOpen(true)} accessibilityRole="button">
        <View style={styles.healthIcon}>
          <MaterialCommunityIcons name="heart" size={18} color="#ff2d55" />
        </View>
        <View style={styles.flex}>
          <Text style={styles.healthTitle}>{link ? `${name.charAt(0).toUpperCase()}${name.slice(1)}` : `Conectar o ${name}`}</Text>
          <Text style={styles.healthText}>
            {!link ? 'Para trazer seus passos e calorias' : typeof steps === 'number' ? `${steps.toLocaleString('pt-BR')} passos hoje. Só você vê` : 'Ligado. Só você vê'}
          </Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
      </Pressable>
      <HealthSheet visible={open} onClose={() => setOpen(false)} color={colors.action} uid={user?.uid} />
    </>
  );
}

export function ProfileHeader({ name, profile, activityCount }: Props) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const counts = [
    { label: activityCount === 1 ? 'atividade' : 'atividades', value: activityCount },
    { label: profile?.followers === 1 ? 'seguidor' : 'seguidores', value: profile === undefined ? null : (profile?.followers ?? 0) },
    { label: 'seguindo', value: profile === undefined ? null : (profile?.following ?? 0) },
  ];
  const edit = () => router.push('/editar-perfil');

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {name || 'Seu perfil'}
        </Text>
        <Pressable style={styles.gear} onPress={() => router.push('/configuracoes')} accessibilityRole="button" accessibilityLabel="Configurações">
          <MaterialCommunityIcons name="cog-outline" size={24} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.row}>
        <ModalityRing size={AVATAR + 10} colors={RING.map((m) => modalities[m].color)}>
          <View style={styles.avatar}>
            {name ? (
              <Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text>
            ) : (
              <MaterialCommunityIcons name="account" size={34} color={colors.textSecondary} />
            )}
          </View>
        </ModalityRing>
        <View style={styles.counts}>
          {counts.map((c) => (
            <View key={c.label} style={styles.count} accessible>
              <Text style={styles.countValue}>{c.value === null ? '–' : c.value.toLocaleString('pt-BR')}</Text>
              <Text style={styles.countLabel}>{c.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {profile?.bio ? (
        <Text style={styles.bio}>{profile.bio}</Text>
      ) : (
        profile !== undefined && (
          <Pressable onPress={edit} style={styles.bioEmpty} accessibilityRole="button">
            <Text style={styles.bioLink}>{profile ? 'Escreva uma bio' : 'Complete seu perfil: nome e bio'}</Text>
          </Pressable>
        )
      )}

      <HealthCard />

      <View style={styles.buttons}>
        <Pressable style={[card.outline, styles.button]} onPress={edit} accessibilityRole="button">
          <Text style={card.outlineText}>Editar perfil</Text>
        </Pressable>
        {canShare && (
          <Pressable
            style={[card.outline, styles.button]}
            onPress={() => {
              // Fechar a janela de compartilhar no navegador também cai no erro; não há o que avisar.
              Share.share({ message: `Estou no Fitmeleon, o app em que cada treino tem a sua cor.${name ? ` Me procura por lá: ${name}.` : ''}` }).catch(() => {});
            }}
            accessibilityRole="button">
            <Text style={card.outlineText}>Compartilhar perfil</Text>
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
  title: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 22, color: colors.text },
  gear: { width: MIN_TOUCH, height: MIN_TOUCH, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.title, fontSize: 30, color: colors.text },
  counts: { flex: 1, flexDirection: 'row' },
  count: { flex: 1, alignItems: 'center' },
  countValue: { fontFamily: fonts.titleMedium, fontSize: 19, color: colors.text },
  countLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary },
  bio: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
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
  button: { flex: 1 },
}));
