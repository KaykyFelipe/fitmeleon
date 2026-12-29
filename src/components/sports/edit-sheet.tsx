import { useState } from 'react';
import { Text, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { Wheel } from '@/components/wheel';
import { fonts, themed } from '@/theme';
import type { Edit } from '@/workouts/sport-edit';

/** Uma informação do treino por vez: a roda gira com o dedo e só vale ao tocar em Pronto. O placar e o tempo têm duas rodas. */
export function EditSheet({ edit, color, onDone, onClose }: { edit: Edit; color: string; onDone: (chosen: number[]) => void; onClose: () => void }) {
  const styles = useStyles();
  const [chosen, setChosen] = useState(() => edit.columns.map((c) => c.start));
  return (
    <Sheet visible title={edit.title} color={color} perch onClose={onClose}>
      <View style={styles.row}>
        {edit.columns.map((c, i) => (
          <View key={i} style={styles.column}>
            {c.label && (
              <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.2} aria-hidden>
                {c.label}
              </Text>
            )}
            <Wheel labels={c.labels} start={c.start} onChange={(n) => setChosen((all) => all.map((was, j) => (j === i ? n : was)))} color={color} accessibilityLabel={c.label ?? edit.title} />
          </View>
        ))}
      </View>
      <Cta label="Pronto" color={color} onPress={() => onDone(chosen)} />
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  row: { flexDirection: 'row', gap: 10 },
  column: { flex: 1, gap: 4 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, textAlign: 'center', color: colors.textSecondary },
}));
