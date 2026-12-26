import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { fonts, themed, useTheme } from '@/theme';

const TILE = 32;
const PAD = 16;
const GAP = 14;

/** Linhas do mesmo assunto em um cartão só, com um fio entre elas. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  const styles = useStyles();
  const rows = Children.toArray(children);
  return (
    <View style={styles.part}>
      {title && (
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      )}
      <View style={styles.box}>
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 && <View style={styles.line} />}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

/** O quadradinho colorido do começo da linha. `paper` é o de fundo branco, para o coração do Apple Saúde. */
export function Tile({ icon, color, paper = false }: { icon: IconName; color: string; paper?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.tile, paper ? styles.paper : { backgroundColor: color }]}>
      <MaterialCommunityIcons name={icon} size={20} color={paper ? color : colors.onColor} />
    </View>
  );
}

type RowProps = {
  lead?: ReactNode;
  label: string;
  /** Só quando sem ela a pessoa não saberia o que fazer. */
  hint?: string;
  /** Leva a outra tela. */
  onPress?: () => void;
  /** Leva para fora do app. */
  away?: boolean;
  right?: ReactNode;
};

export function Row({ lead, label, hint, onPress, away = false, right }: RowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}>
      {lead}
      <View style={styles.words}>
        <Text style={styles.label}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      {right ?? (onPress && <MaterialCommunityIcons name={away ? 'arrow-top-right' : 'chevron-right'} size={22} color={colors.icon} />)}
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  part: { gap: 8 },
  title: { fontFamily: fonts.titleMedium, fontSize: 17, letterSpacing: -0.2, color: colors.text, marginLeft: 6 },
  box: { borderRadius: 24, borderCurve: 'continuous', backgroundColor: colors.card, overflow: 'hidden' },
  line: { height: StyleSheet.hairlineWidth, marginLeft: PAD + TILE + GAP, backgroundColor: colors.line },
  tile: { width: TILE, height: TILE, borderRadius: 10, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  paper: { backgroundColor: '#ffffff', boxShadow: '0 0 0 1px rgba(16, 18, 20, 0.08)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: GAP, minHeight: 58, paddingHorizontal: PAD, paddingVertical: 10 },
  pressed: { backgroundColor: colors.veil },
  words: { flex: 1, gap: 1 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
}));
