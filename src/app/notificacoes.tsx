import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FollowButton } from '@/components/feed/follow-button';
import { PersonRow } from '@/components/feed/person-row';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { answerFollow, useFollowers, type Follower } from '@/feed/follows';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { useDemo } from '@/profile/demo';
import { useName } from '@/profile/faces';
import { fonts, themed, useTheme } from '@/theme';

function Row({ who, uid }: { who: Follower; uid: string | undefined }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const sample = useDemo();
  const name = useName(who.id) || 'Alguém';
  const [busy, setBusy] = useState(false);
  const answer = async (yes: boolean) => {
    setBusy(true);
    if (yes) haptic.success();
    try {
      await answerFollow(uid, who.id, yes, sample);
    } catch (error) {
      if (!(error instanceof Error && error.message === 'tempo esgotado')) notify('Não deu certo. Tente de novo em instantes.', { bad: true });
    } finally {
      setBusy(false);
    }
  };
  if (who.status === 'accepted') {
    return (
      <PersonRow id={who.id} name={name} text="segue você">
        <FollowButton id={who.id} name={name} uid={uid} back />
      </PersonRow>
    );
  }
  return (
    <PersonRow id={who.id} name={name} text="quer seguir você">
      <Tap hitSlop={5} disabled={busy} onPress={() => void answer(false)} accessibilityLabel={`Recusar o pedido de ${name}`}>
        <View style={[styles.button, { borderColor: colors.cardBorder }]}>
          <Text style={[styles.label, { color: colors.text }]}>Recusar</Text>
        </View>
      </Tap>
      <Tap hitSlop={5} disabled={busy} onPress={() => void answer(true)} accessibilityLabel={`Aceitar o pedido de ${name}`}>
        <View style={[styles.button, { borderColor: colors.text, backgroundColor: colors.text }]}>
          <Text style={[styles.label, { color: colors.background }]}>Aceitar</Text>
        </View>
      </Tap>
    </PersonRow>
  );
}

/** O que o sino abre: os pedidos para seguir, de quem tem conta privada, e quem segue a pessoa. */
export default function Notifications() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const followers = useFollowers(user?.uid);
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Notificações" fallback="/" />
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}>
        {followers.status === 'loading' && user && <ActivityIndicator color={colors.action} style={styles.loading} />}
        {followers.status === 'error' && <Text style={styles.text}>Não deu para carregar. Confira a internet.</Text>}
        {((followers.status === 'ready' && followers.value.length === 0) || (followers.status === 'loading' && !user)) && <Text style={styles.text}>Nada novo por aqui.</Text>}
        {followers.status === 'ready' && followers.value.map((f) => <Row key={f.id} who={f} uid={user?.uid} />)}
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 4 },
  loading: { marginTop: 60 },
  text: { marginTop: 60, fontFamily: fonts.body, fontSize: 15.5, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  button: { height: 32, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
}));
