import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpace } from '@/components/pill-tab-bar';
import { card } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { ActivityRow, ModalityIcon } from '@/components/workouts/activity-row';
import { useAuth } from '@/lib/auth';
import { useMyActivities } from '@/profile/data';
import { colors, fonts, MODALITIES } from '@/theme';
import { MANUAL, type ManualModality } from '@/workouts/form';
import { openDrafts } from '@/workouts/save';

const HINT: Record<ManualModality, string> = {
  gym: 'Exercícios, séries e cargas',
  crossfit: 'WOD, movimentos e resultado',
  home: 'Exercícios e tempo',
};

export default function TreinosScreen() {
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();
  const { user } = useAuth();
  const uid = user?.uid;
  const activities = useMyActivities(uid);
  const [drafts, setDrafts] = useState<ManualModality[]>([]);
  const [now, setNow] = useState(() => new Date());

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setNow(new Date());
      (uid ? openDrafts(uid) : Promise.resolve([])).then((d) => {
        if (alive) setDrafts(d);
      });
      return () => {
        alive = false;
      };
    }, [uid]),
  );

  const recent = activities.status === 'ready' ? activities.value.slice(0, 3) : [];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: bottom + 8 }]}>
      <View>
        <Text style={styles.title} accessibilityRole="header">
          Treinos
        </Text>
        <Text style={card.text}>O que você treinou?</Text>
      </View>

      {MANUAL.map((m) => {
        const draft = drafts.includes(m);
        const { color } = MODALITIES[m];
        return (
          <Pressable
            key={m}
            style={({ pressed }) => [styles.option, { borderColor: draft ? color : colors.cardBorder }, pressed && styles.pressed]}
            onPress={() => router.push({ pathname: '/registrar-treino', params: { tipo: m } })}
            accessibilityRole="button"
            accessibilityLabel={`${draft ? 'Continuar' : 'Registrar'} ${modalityLabel(m)}`}>
            <ModalityIcon modality={m} />
            <View style={styles.flex}>
              <Text style={styles.optionTitle}>{modalityLabel(m)}</Text>
              <Text style={[styles.hint, draft && { color }]}>{draft ? 'Continuar de onde parou' : HINT[m]}</Text>
            </View>
            <MaterialCommunityIcons name={draft ? 'pencil' : 'plus'} size={24} color={color} />
          </Pressable>
        );
      })}

      <Text style={card.text}>Corrida não se registra à mão: ela vai chegar pela saúde do celular, com o percurso.</Text>

      {recent.length > 0 && (
        <>
          <View style={styles.head}>
            <Text style={styles.section}>Últimos treinos</Text>
            <Pressable
              style={styles.all}
              onPress={() => router.navigate({ pathname: '/perfil', params: { aba: 'Atividades', vez: String(Date.now()) } })}
              accessibilityRole="button">
              <Text style={styles.allText}>Ver todos</Text>
            </Pressable>
          </View>
          {recent.map((a, i) => (
            <ActivityRow key={a.id} activity={a} now={now} index={i} />
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  flex: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.text },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, borderWidth: 1, backgroundColor: colors.card },
  pressed: { opacity: 0.7 },
  optionTitle: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  section: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  all: { minHeight: 44, justifyContent: 'center', paddingLeft: 12 },
  allText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.action },
});
