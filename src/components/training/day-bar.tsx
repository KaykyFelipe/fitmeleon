import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/pressable';
import { modalityLabel } from '@/components/profile/modality-picker';
import { useReduceMotion } from '@/lib/motion';
import { addDays, monthGrid, MONTHS } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { dayName, daysBetween } from '@/workouts/day';
import { toneOf } from '@/workouts/more-sports';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
export const DAY_BAR = 44;

type Props = {
  /** Quantos dias atrás; 0 é hoje. */
  ago: number;
  onChange: (ago: number) => void;
  now: Date;
  /** Treinos de todos os tipos, para os pontos do calendário. */
  activities: Activity[];
  color: string;
};

function Arrow({ icon, label, off = false, onPress }: { icon: 'chevron-left' | 'chevron-right'; label: string; off?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [styles.arrow, pressed && styles.pressed]} onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={label}>
      <MaterialCommunityIcons name={icon} size={28} color={off ? colors.cardBorder : colors.textSecondary} />
    </Pressable>
  );
}

/** Mês com um ponto na cor do treino de cada dia. Tocar em um dia leva a ele. */
function Calendar({ ago, onChange, now, activities, color }: Props) {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useStyles();
  const day = addDays(now, -ago);
  // Meses para trás a partir do atual.
  const [back, setBack] = useState((now.getFullYear() - day.getFullYear()) * 12 + now.getMonth() - day.getMonth());
  const month = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const cells = monthGrid(activities, month.getFullYear(), month.getMonth(), now);
  const year = month.getFullYear() === now.getFullYear() ? '' : ` ${month.getFullYear()}`;
  return (
    <View style={styles.card}>
      <View style={styles.between}>
        <Arrow icon="chevron-left" label="Mês anterior" onPress={() => setBack(back + 1)} />
        <Text style={styles.month} accessibilityLiveRegion="polite">
          {MONTHS[month.getMonth()] + year}
        </Text>
        <Arrow icon="chevron-right" label="Próximo mês" off={back === 0} onPress={() => setBack(back - 1)} />
      </View>
      <View style={styles.grid}>
        {WEEKDAYS.map((d, i) => (
          <Text key={i} style={[styles.cell, styles.weekday]} aria-hidden>
            {d}
          </Text>
        ))}
        {cells.map((c, i) => {
          if (!c) return <View key={i} style={styles.cell} />;
          const there = daysBetween(new Date(month.getFullYear(), month.getMonth(), c.day), now);
          const chosen = there === ago;
          return (
            <View key={i} style={styles.cell}>
              <Pressable
                style={({ pressed }) => [styles.day, chosen && { backgroundColor: color }, c.today && !chosen && styles.today, pressed && styles.pressed]}
                onPress={() => onChange(there)}
                disabled={c.future}
                accessibilityRole="button"
                aria-selected={chosen}
                accessibilityLabel={`Dia ${c.day}${c.today ? ', hoje' : ''}${c.future ? '' : `: ${c.modality ? modalityLabel(c.modality, c.sport) : 'sem treino'}`}`}>
                <Text style={[styles.number, { color: chosen ? colors.onColor : c.future ? colors.glassStrong : colors.text }]} maxFontSizeMultiplier={1.2}>
                  {c.day}
                </Text>
                <View style={[styles.dot, c.modality && { backgroundColor: chosen ? colors.onColor : toneOf({ modality: c.modality, sport: c.sport }, theme) }]} />
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** O dia que a tela mostra, sozinho no centro. As setas passam um dia, e o toque no nome abre o calendário. */
export function DayBar(props: Props) {
  const styles = useStyles();
  const { ago, onChange, now } = props;
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const name = dayName(addDays(now, -ago), now);

  const bar = (
    <View style={styles.bar}>
      <Arrow icon="chevron-left" label="Dia anterior" onPress={() => onChange(ago + 1)} />
      <Pressable
        style={({ pressed }) => [styles.name, pressed && styles.pressed]}
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        aria-expanded={open}
        accessibilityLabel={`${name}. Escolher outro dia`}>
        <Animated.Text key={name} entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.nameText} maxFontSizeMultiplier={1.3}>
          {name}
        </Animated.Text>
      </Pressable>
      <Arrow icon="chevron-right" label="Próximo dia" off={ago === 0} onPress={() => onChange(ago - 1)} />
    </View>
  );

  return (
    <>
      {bar}
      <Modal visible={open} transparent animationType="none" onRequestClose={close}>
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={[styles.backdrop, { paddingTop: insets.top + 11 }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Fechar o calendário" />
          {bar}
          <Animated.View entering={reduce ? undefined : FadeInUp.duration(TIME.fade)} style={styles.place}>
            <Calendar
              {...props}
              onChange={(to) => {
                onChange(to);
                close();
              }}
            />
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  bar: { height: DAY_BAR, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  arrow: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  // Largura fixa: as setas não saem do lugar quando "Hoje" vira "Anteontem".
  name: { width: 136, minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  nameText: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30, letterSpacing: -0.3, color: colors.text },
  backdrop: { flex: 1, backgroundColor: colors.backdrop },
  place: { width: '100%', maxWidth: 420, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 10 },
  card: { padding: 12, borderRadius: 26, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { fontFamily: fonts.titleMedium, fontSize: 16, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center' },
  weekday: { paddingVertical: 6, textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.textSecondary },
  day: { width: '100%', maxWidth: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center', gap: 3 },
  today: { borderWidth: 1.5, borderColor: colors.textSecondary },
  number: { fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 19 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
}));
