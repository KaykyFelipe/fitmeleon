import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { modalityLabel } from '@/components/profile/modality-picker';
import { Tap } from '@/components/tap';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { changeOf, trailOf, type Bars } from '@/profile/panel';
import { fonts, themed, useTheme, type WorkoutModality } from '@/theme';
import { ChangeChip } from './change-chip';
import { Measure } from './measure';
import { MiniBars, Spark } from './spark';

type Props = { modality: WorkoutModality; data: Bars; selected: boolean; onPress: () => void };

/** Um esporte no período, na medida dele. Tocar mostra só ele no gráfico de cima. */
export function SportCard({ modality, data, selected, onPress }: Props) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { color } = modalities[modality];
  const change = changeOf(data, modality);
  const trail = trailOf(data);
  // WOD e treino em casa são espaçados: ligados por uma linha, pareceriam subir e cair o tempo todo.
  const line = (modality === 'gym' || modality === 'run') && trail.length > 1;
  const value = data.format(data.total);
  return (
    <Tap
      style={[styles.card, selected && { borderColor: color }]}
      onPress={onPress}
      aria-selected={selected}
      accessibilityLabel={`${modalityLabel(modality)}: ${value}${change ? `, ${change.text} sobre o período anterior` : ''}`}
      accessibilityHint={selected ? 'Volta a mostrar todos no gráfico' : 'Mostra só este esporte no gráfico'}>
      <View style={styles.name}>
        <MaterialCommunityIcons name={MODALITY_ICON[modality]} size={17} color={color} />
        <Text style={styles.nameText} numberOfLines={1}>
          {modalityLabel(modality)}
        </Text>
      </View>
      <Measure text={value} unitSize={13} style={styles.value} />
      <View style={styles.foot}>
        {change ? <ChangeChip change={change} /> : <View />}
        <View style={styles.spark}>{line ? <Spark values={trail} color={color} width={54} height={24} /> : <MiniBars values={data.bars.map((b) => b.value)} color={color} width={54} height={22} />}</View>
      </View>
    </Tap>
  );
}

const useStyles = themed(({ colors }) => ({
  card: { paddingHorizontal: 14, paddingTop: 13, paddingBottom: 12, borderRadius: 22, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card },
  name: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  nameText: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text },
  /** A unidade menor aumenta a linha: com a altura mínima, os cartões da mesma fileira ficam iguais. */
  value: { minHeight: 36, marginTop: 7, fontFamily: fonts.title, fontSize: 26, lineHeight: 31, letterSpacing: -0.6, color: colors.text },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, minHeight: 24, marginTop: 3 },
  /** Em tela estreita, corta o começo do desenho em vez de empurrar o número. */
  spark: { flexShrink: 1, alignItems: 'flex-end', overflow: 'hidden' },
}));
