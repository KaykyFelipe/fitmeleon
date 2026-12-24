import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ActivityIndicator, Text, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

type CapsuleProps = { label: string; color: string; disabled?: boolean; busy?: boolean; onPress: () => void };

/** A ação principal de uma tela ou folha, no alto, à direita do título. */
export function Capsule({ label, color, disabled = false, busy = false, onPress }: CapsuleProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Tap onPress={onPress} disabled={disabled || busy} hitSlop={6} accessibilityLabel={label} accessibilityState={{ disabled: disabled || busy, busy }}>
      <View style={[styles.capsule, disabled ? styles.off : { backgroundColor: color, boxShadow: `0 0 18px ${color}55` }]}>
        {/* O nome continua segurando a largura enquanto a rodinha gira. */}
        <Text style={[styles.label, { color: disabled ? colors.textSecondary : colors.onColor }, busy && styles.hidden]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
        {busy && <ActivityIndicator style={styles.busy} size="small" color={colors.onColor} />}
      </View>
    </Tap>
  );
}

type OrbProps = { icon: IconName; label: string; /** Escrito embaixo. Sem ele, só o ícone. */ caption?: string; color?: string; fill?: string; disabled?: boolean; onPress: () => void };

/** Ação redonda, solta em cima do vidro. */
export function Orb({ icon, label, caption, color, fill, disabled = false, onPress }: OrbProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = color ?? colors.text;
  return (
    <Tap onPress={onPress} disabled={disabled} accessibilityLabel={label}>
      <View style={[styles.orbBox, disabled && styles.dim]}>
        <View style={[styles.orb, fill ? { backgroundColor: fill, boxShadow: `0 0 16px ${fill}55` } : null]}>
          <MaterialCommunityIcons name={icon} size={22} color={fill ? colors.onColor : tint} />
        </View>
        {caption && (
          <Text style={[styles.caption, color ? { color } : null]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {caption}
          </Text>
        )}
      </View>
    </Tap>
  );
}

const useStyles = themed(({ colors }) => ({
  capsule: { height: 40, minWidth: 76, paddingHorizontal: 18, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  off: { backgroundColor: colors.veil },
  label: { fontFamily: fonts.title, fontSize: 15.5, letterSpacing: -0.2 },
  hidden: { opacity: 0 },
  busy: { position: 'absolute' },
  orbBox: { alignItems: 'center', gap: 5 },
  dim: { opacity: 0.4 },
  orb: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 16, color: colors.soft },
}));
