import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '@/components/tap';
import { colors, fonts, mix, MODALITIES, type WorkoutModality } from '@/theme';
import { MODALITY_ICON } from './activity-row';

const TEXTS: Record<Exclude<WorkoutModality, 'run'>, { title: string; hint: string }> = {
  gym: { title: 'Treinar agora', hint: 'Ao vivo: marque cada série' },
  crossfit: { title: 'Registrar WOD', hint: 'Movimentos, formato e resultado' },
  home: { title: 'Registrar treino', hint: 'Exercícios e tempo' },
};

/** Começo do treino, na cor do esporte. Corrida não se registra à mão: ela explica de onde vem. */
export function StartCard({ sport, draft }: { sport: WorkoutModality; draft: boolean }) {
  const { color } = MODALITIES[sport];
  if (sport === 'run')
    return (
      <View style={[styles.box, styles.info, { borderColor: `${color}66` }]}>
        <View style={styles.watermark}>
          <MaterialCommunityIcons name={MODALITY_ICON.run} size={128} color={`${color}30`} />
        </View>
        <Text style={[styles.title, styles.light]}>Suas corridas entram sozinhas</Text>
        <Text style={[styles.hint, styles.soft]}>Elas vão chegar pela saúde do celular, com o percurso. Essa conexão ainda está em construção.</Text>
      </View>
    );
  const { title, hint } = TEXTS[sport];
  return (
    <Tap
      style={[styles.box, { backgroundColor: color, borderColor: color }]}
      onPress={() => (sport === 'gym' ? router.push('/treino-ao-vivo') : router.push({ pathname: '/registrar-treino', params: { tipo: sport } }))}
      accessibilityLabel={draft ? 'Continuar o treino de onde parou' : title}>
      <View style={styles.watermark}>
        <MaterialCommunityIcons name={MODALITY_ICON[sport]} size={128} color={mix(color, '#000000', 0.16)} />
      </View>
      <Text style={styles.title}>{draft ? 'Continuar treino' : title}</Text>
      <Text style={styles.hint}>{draft ? 'De onde você parou' : hint}</Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: 118, padding: 16, paddingRight: 116, borderRadius: 24, borderWidth: 1, justifyContent: 'flex-end', gap: 2, overflow: 'hidden' },
  info: { backgroundColor: colors.card },
  watermark: { position: 'absolute', top: -8, right: -14 },
  title: { fontFamily: fonts.title, fontSize: 22, lineHeight: 28, color: colors.onColor },
  hint: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.onColor },
  light: { color: colors.text },
  soft: { fontFamily: fonts.body, color: colors.textSecondary },
});
