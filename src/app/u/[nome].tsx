import { getDoc } from 'firebase/firestore';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Note } from '@/components/profile/person-posts';
import { ScreenHeader } from '@/components/profile/screen-header';
import { useAuth } from '@/lib/auth';
import { DEMO_NAMES, useDemo } from '@/profile/demo';
import { nameDoc } from '@/profile/edit';
import { cleanUsername } from '@/profile/username';
import { themed, useTheme } from '@/theme';

/** Quem abriu o link de um perfil: acha de quem é o @ e vai para a pessoa. */
export default function ByUsername() {
  const { colors } = useTheme();
  const styles = useStyles();
  const nome = cleanUsername(useLocalSearchParams<{ nome: string }>().nome);
  const { user } = useAuth();
  const uid = user?.uid;
  const sample = useDemo();
  const [found, setFound] = useState<{ nome: string; id: string | null | 'error' } | null>(null);
  useEffect(() => {
    if (sample || !uid || !nome) return;
    let alive = true;
    getDoc(nameDoc(nome)).then(
      (snap) => alive && setFound({ nome, id: snap.exists() ? String(snap.data().uid) : null }),
      () => alive && setFound({ nome, id: 'error' }),
    );
    return () => {
      alive = false;
    };
  }, [nome, sample, uid]);
  const example = Object.keys(DEMO_NAMES).find((id) => cleanUsername(DEMO_NAMES[id]) === nome) ?? null;
  const id = sample ? example : !nome ? null : found?.nome === nome ? found.id : undefined;
  if (id && id !== 'error') return <Redirect href={{ pathname: '/pessoa/[id]', params: { id } }} />;
  return (
    <View style={styles.screen}>
      <ScreenHeader title={`@${nome}`} fallback="/" />
      <View style={styles.content}>
        {id === undefined ? <ActivityIndicator color={colors.action} accessibilityLabel="Carregando o perfil" /> : id === 'error' ? <Note title="Não deu para carregar o perfil" text="Confira a internet." /> : <Note title="Este perfil não está disponível" />}
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingTop: 24 },
}));
