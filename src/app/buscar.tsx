import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FollowButton } from '@/components/feed/follow-button';
import { PersonRow } from '@/components/feed/person-row';
import { ScreenHeader } from '@/components/profile/screen-header';
import { MIN_SEARCH, usePeople } from '@/feed/people';
import { useAuth } from '@/lib/auth';
import { cleanUsername } from '@/profile/username';
import { fonts, themed, useTheme } from '@/theme';

/** Achar alguém pelo @ e seguir. É por aqui que se chega a quem tem conta privada, que não aparece no Para você. */
export default function BuscarScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [typed, setTyped] = useState('');
  const wanted = cleanUsername(typed);
  const found = usePeople(user?.uid, wanted);
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Buscar pessoas" fallback="/" />
      <View style={styles.box}>
        <MaterialCommunityIcons name="magnify" size={22} color={colors.textSecondary} />
        <View style={styles.flex}>
          <TextInput
            style={styles.input} value={typed} onChangeText={setTyped} autoFocus autoCapitalize="none" autoCorrect={false} autoComplete="off" spellCheck={false} returnKeyType="search" maxLength={24}
            placeholder="@ da pessoa" placeholderTextColor={colors.textSecondary} accessibilityLabel="Nome de usuário da pessoa"
          />
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}>
        {wanted.length >= MIN_SEARCH &&
          (found.status === 'loading' ? (
            <ActivityIndicator color={colors.action} style={styles.wait} />
          ) : found.status === 'error' ? (
            <Text style={styles.text}>Não deu para buscar. Confira a internet.</Text>
          ) : found.value.length === 0 ? (
            <Text style={styles.text}>Ninguém com esse @</Text>
          ) : (
            found.value.map((p) => (
              <PersonRow key={p.id} id={p.id} name={p.name} text={`@${p.username}`}>
                <FollowButton id={p.id} name={p.name} uid={user?.uid} />
              </PersonRow>
            ))
          ))}
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  box: {
    flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, marginHorizontal: 16, paddingHorizontal: 14, borderRadius: 24, backgroundColor: colors.card,
    width: 'auto', maxWidth: 560,
  },
  input: { height: 46, fontFamily: fonts.body, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 },
  list: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8 },
  wait: { marginTop: 48 },
  text: { marginTop: 48, fontFamily: fonts.body, fontSize: 15.5, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
}));
