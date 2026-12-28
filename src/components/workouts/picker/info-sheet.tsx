import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { Capsule } from '@/components/capsule';
import { afterWindow } from '@/components/hold/menu';
import { Sheet, SheetScroll } from '@/components/sheet';
import { Tap } from '@/components/tap';
import type { Activity } from '@/profile/types';
import { fonts, themed, useTheme } from '@/theme';
import { cardioLine, lastCardio } from '@/workouts/cardio';
import { findExercise, variantsOf } from '@/workouts/catalog';
import type { Kind } from '@/workouts/choose';
import { joinNames, kg, relativeDay } from '@/workouts/describe';
import { heaviest, lastTime } from '@/workouts/live';
import { MUSCLES } from '@/workouts/muscles';
import { openExercise } from '@/workouts/open-exercise';
import { MoveFigure, useMoveClock } from '../move-figure';
import { EquipmentTiles } from './equipment-tiles';

type Props = {
  name: string;
  kind: Kind;
  history: Activity[];
  color: string;
  chosen: (name: string) => boolean;
  taken: (name: string) => boolean;
  takenLabel: string;
  onToggle: (name: string) => void;
  onClose: () => void;
};

/** O exercício de perto, sem sair da escolha: o movimento grande, os outros aparelhos e a última vez. */
export function InfoSheet({ name: first, kind, history, color, chosen, taken, takenLabel, onToggle, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const window = useWindowDimensions();
  const [now] = useState(() => new Date());
  const [name, setName] = useState(first);
  const clock = useMoveClock();
  const e = findExercise(name);
  if (!e) return null;
  const variants = variantsOf(name).filter((v) => kind === 'moves' || v.kind === 'gym');
  const last = lastTime(history, name);
  const top = last && heaviest(last.sets);
  const past = kind === 'gym' ? lastCardio(history, name) : null;
  const size = Math.min(window.width - 72, window.height * 0.4, 380);
  return (
    <Sheet
      visible title={name} color={color} perch onClose={onClose}
      right={
        <Capsule
          label={taken(name) ? takenLabel : chosen(name) ? 'Tirar' : 'Escolher'} disabled={taken(name)} color={color}
          onPress={() => {
            onToggle(name);
            onClose();
          }}
        />
      }>
      <SheetScroll style={{ maxHeight: window.height * 0.7 }} contentContainerStyle={styles.content}>
        <View style={styles.stage} accessible accessibilityRole="image" accessibilityLabel={`Manequim fazendo ${name}`}>
          <View style={[styles.floor, { width: size * 0.62, backgroundColor: `${color}2e`, boxShadow: `0 0 40px 18px ${color}2e` }]} />
          <MoveFigure id={e.id} color={color} size={size} clock={clock} />
        </View>
        <Text style={styles.text}>
          <Text style={styles.strong}>{MUSCLES[e.primary]}</Text>
          {e.secondary.length > 0 && `, com ajuda de ${joinNames(e.secondary.map((m) => MUSCLES[m])).toLowerCase()}`}
        </Text>
        {variants.length > 1 && <EquipmentTiles names={variants.map((v) => v.name)} value={e.name} color={color} onChange={setName} />}
        <Tap
          onPress={() => {
            onClose();
            afterWindow(() => openExercise(name));
          }}
          accessibilityLabel="Ver a evolução">
          <View style={styles.past}>
            <MaterialCommunityIcons name="chart-line-variant" size={22} color={colors.text} />
            <Text style={[styles.text, styles.flex]}>
              {past ? (
                <>
                  <Text style={styles.strong}>{cardioLine(past.cardio)}</Text>, {relativeDay(past.at, now).toLowerCase()}
                </>
              ) : last && top ? (
                <>
                  <Text style={styles.strong}>{top.kg > 0 ? `${kg(top.kg)} × ${top.reps}` : `${top.reps} repetições`}</Text>, {relativeDay(last.at, now).toLowerCase()}
                </>
              ) : (
                <Text style={styles.strong}>Evolução</Text>
              )}
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </View>
        </Tap>
      </SheetScroll>
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  content: { gap: 12 },
  stage: { alignItems: 'center' },
  /** O chão aceso debaixo dos pés. */
  floor: { position: 'absolute', bottom: 16, height: 26, borderRadius: 60, transform: [{ scaleY: 0.6 }] },
  text: { fontFamily: fonts.body, fontSize: 15.5, lineHeight: 22, color: colors.soft },
  strong: { fontFamily: fonts.title, color: colors.text },
  past: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderTopWidth: 1, borderTopColor: colors.hairline, marginTop: 4 },
}));
