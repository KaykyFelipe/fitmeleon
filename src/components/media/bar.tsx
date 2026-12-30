import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { fonts, MIN_TOUCH, THEMES } from '@/theme';

/** O editor é escuro nos dois modos, para a cor da tela não mudar a da foto. */
export const DARK = THEMES.dark.colors;

export function IconButton({ icon, label, onPress, disabled = false, color = DARK.text, selected }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; color?: string; selected?: boolean }) {
  return (
    <Tap style={[styles.round, selected && styles.on, disabled && styles.off]} onPress={onPress} disabled={disabled} accessibilityLabel={label} accessibilityState={{ disabled, selected }}>
      <MaterialCommunityIcons name={icon} size={22} color={color} />
    </Tap>
  );
}

/** O alto do editor: fechar, o assunto e a ação da direita. */
export function TopBar({ title, onClose, back = 'close', closeLabel = 'Fechar', left, right }: { title?: string; onClose: () => void; back?: IconName; closeLabel?: string; left?: ReactNode; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.top, { paddingTop: insets.top + 2 }]}>
      <View style={styles.side}>
        <IconButton icon={back} label={closeLabel} onPress={onClose} />
        {left}
      </View>
      {title && (
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
      )}
      <View style={[styles.side, styles.end]}>{right}</View>
    </View>
  );
}

export function SaveButton({ label = 'Salvar', busy = false, onPress }: { label?: string; busy?: boolean; onPress: () => void }) {
  return (
    <Tap style={styles.save} hitSlop={6} onPress={onPress} disabled={busy} accessibilityLabel={label} accessibilityState={{ busy }}>
      {busy ? <ActivityIndicator size="small" color={DARK.onColor} /> : <Text style={styles.saveText}>{label}</Text>}
    </Tap>
  );
}

/** Uma ferramenta no pé do editor. */
export function Tool({ icon, label, onPress, selected = false }: { icon: IconName; label: string; onPress: () => void; selected?: boolean }) {
  return (
    <Tap style={styles.tool} onPress={onPress} accessibilityLabel={label} accessibilityState={{ selected }}>
      <MaterialCommunityIcons name={icon} size={23} color={selected ? DARK.action : DARK.text} />
      <Text style={[styles.toolText, selected && styles.toolOn]} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Tap>
  );
}
export function Tools({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.tools, { paddingBottom: Math.max(insets.bottom, 10) }]}>{children}</View>;
}

export function Chip({ label, selected, onPress, font }: { label: string; selected: boolean; onPress: () => void; font?: string }) {
  return (
    <Tap style={[styles.chip, selected && styles.chipOn]} hitSlop={{ top: 7, bottom: 7 }} onPress={onPress} accessibilityLabel={label} accessibilityState={{ selected }}>
      <Text style={[styles.chipText, font ? { fontFamily: font } : null, selected && styles.chipTextOn]} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Tap>
  );
}

/** As cores do texto e do desenho: branco, preto e as do app. */
export const INKS = ['#ffffff', '#0b0c0d', DARK.alert, DARK.warm, DARK.gold, DARK.action, THEMES.dark.modalities.run.color, THEMES.dark.modalities.gym.color, '#ff7ac8'];
const INK_NAMES = ['Branco', 'Preto', 'Vermelho', 'Laranja', 'Amarelo', 'Verde', 'Azul', 'Roxo', 'Rosa'];

export function Inks({ value, onChange }: { value: string; onChange: (ink: string) => void }) {
  return (
    <View style={styles.inks} accessibilityRole="radiogroup">
      {INKS.map((ink, i) => (
        <Tap key={ink} style={styles.ink} onPress={() => onChange(ink)} accessibilityRole="radio" accessibilityLabel={INK_NAMES[i]} accessibilityState={{ checked: value === ink }}>
          <View style={[styles.dot, { backgroundColor: ink }, ink === INKS[1] && styles.dark, value === ink && styles.dotOn]} />
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, minHeight: MIN_TOUCH + 2 },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  end: { justifyContent: 'flex-end', gap: 4 },
  title: { fontFamily: fonts.titleMedium, fontSize: 17, color: DARK.text, fontVariant: ['tabular-nums'] },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: DARK.veil },
  off: { opacity: 0.35 },
  save: { minWidth: 72, height: 32, marginRight: 8, paddingHorizontal: 15, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: DARK.action },
  saveText: { fontFamily: fonts.title, fontSize: 14.5, lineHeight: 19, color: DARK.onColor },
  tools: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 6 },
  tool: { minWidth: 74, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  toolText: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: DARK.soft },
  toolOn: { color: DARK.action },
  chip: { height: 30, paddingHorizontal: 13, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: DARK.veil },
  chipOn: { backgroundColor: DARK.text },
  chipText: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: DARK.text },
  chipTextOn: { color: DARK.onColor },
  inks: { flexDirection: 'row', justifyContent: 'center' },
  ink: { width: 38, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 22, height: 22, borderRadius: 11 },
  dark: { borderWidth: 1, borderColor: DARK.glassStrong },
  dotOn: { transform: [{ scale: 1.15 }], boxShadow: `0 0 0 2.5px ${DARK.background}, 0 0 0 4.5px ${DARK.text}` },
});
