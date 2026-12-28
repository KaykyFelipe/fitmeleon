import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { numbersOf, type Attachment } from '@/feed/post';
import { fonts, MIN_TOUCH, mix, themed, useTheme } from '@/theme';
import { RUN_KINDS } from '@/workouts/run-kinds';

export const workoutIcon = (a: Attachment): IconName => (a.kind ? RUN_KINDS[a.kind].icon : MODALITY_ICON[a.modality]);

type Props = {
  attachment: Attachment;
  color: string;
  /** Tocar abre o treino. */
  onPress: () => void;
  /** Só na hora de postar: tira o treino. */
  onRemove?: () => void;
};

/** O treino do post em uma linha: tocar abre tudo. */
export function WorkoutChip({ attachment, color, onPress, onRemove }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const line = numbersOf(attachment).map((n) => (/^[\d,.]+$/.test(n.value) ? `${n.value} ${n.label}` : n.label === 'cardio' ? `${n.value} de cardio` : n.value)).join(' · ');
  return (
    <View style={[styles.chip, { borderColor: `${color}88`, backgroundColor: mix(color, colors.background, 0.88) }]}>
      <View style={styles.words}>
        <Tap style={styles.open} onPress={onPress} accessibilityLabel={`Ver treino: ${attachment.title}. ${line}`}>
          <View style={[styles.icon, { backgroundColor: color }]}>
            <MaterialCommunityIcons name={workoutIcon(attachment)} size={19} color={colors.onColor} />
          </View>
          <View style={styles.words}>
            <Text style={styles.title} numberOfLines={1}>
              {attachment.title || 'Treino'}
            </Text>
            {line !== '' && (
              <Text style={styles.line} numberOfLines={1}>
                {line}
              </Text>
            )}
          </View>
          <Text style={[styles.see, { color: lift(color, 0.25) }]}>{onRemove ? 'Ver' : 'Ver treino'}</Text>
        </Tap>
      </View>
      {onRemove && (
        <Tap style={styles.remove} onPress={onRemove} accessibilityLabel="Tirar o treino do post">
          <MaterialCommunityIcons name="close" size={17} color={colors.textSecondary} />
        </Tap>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  chip: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1 },
  open: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingLeft: 10, paddingRight: 12 },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minWidth: 0 },
  title: { fontFamily: fonts.titleMedium, fontSize: 14.5, lineHeight: 19, color: colors.text },
  line: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.soft },
  see: { fontFamily: fonts.bodySemiBold, fontSize: 13 },
  remove: { width: MIN_TOUCH - 8, height: MIN_TOUCH, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
}));
