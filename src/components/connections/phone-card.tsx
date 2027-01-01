import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useConnect } from '@/components/health/connect';
import { NoAccess } from '@/components/health/no-access';
import { TextButton, type IconName } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { useSources } from '@/components/settings/health';
import { Toggle } from '@/components/toggle';
import { formatNumber } from '@/lib/format';
import { useClock } from '@/lib/now';
import { IOS, SOURCE } from '@/lib/steps/device';
import { disconnect, useDaySteps, useHealthLink } from '@/lib/steps/store';
import type { HealthPart } from '@/lib/steps/types';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

function PartChip({ label, icon, on, color, onPress }: { label: string; icon: IconName; on: boolean; color: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={styles.touch} onPress={onPress} accessibilityRole="switch" accessibilityLabel={`${label} do ${SOURCE}`} aria-checked={on}>
      <View style={[styles.chip, on && { backgroundColor: color }]}>
        <MaterialCommunityIcons name={icon} size={17} color={on ? colors.onColor : colors.textSecondary} />
        <Text style={[styles.chipText, on && { color: colors.onColor }]} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** Este celular tem o Apple Saúde ou só o contador? E o que está ligado? */
export function usePhoneLink(uid: string | undefined) {
  const { colors, modalities } = useTheme();
  const can = useSources();
  const link = useHealthLink(uid);
  const health = can?.health === 'available';
  return {
    can, link, health,
    on: health ? link?.steps === 'health' || link?.calories === true : link?.steps === 'phone',
    color: health ? modalities.crossfit.color : colors.action,
  };
}

/** O cartão do próprio celular: no iPhone, o Apple Saúde; nos outros, o contador de passos. */
export function PhoneCard({ uid, phone }: { uid: string | undefined; phone: ReturnType<typeof usePhoneLink> }) {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useStyles();
  const { can, link, health, on, color } = phone;
  const open = useConnect(uid, color);
  const now = useClock('day');
  const steps = useDaySteps(link, now);
  // A chave fica ligada enquanto a tela do celular está aberta. Se a pessoa não liberar, ela volta.
  const [asking, setAsking] = useState<HealthPart[]>([]);
  const [why, setWhy] = useState(false);

  const flip = async (parts: HealthPart[], next: boolean) => {
    if (!next) return parts.forEach((p) => void disconnect(uid, p));
    setAsking(parts);
    await open(parts, [health ? 'health' : 'phone']);
    setAsking([]);
  };
  const all: HealthPart[] = health ? ['steps', 'calories'] : ['steps'];
  const name = health ? SOURCE : 'Contador de passos';
  const has = { steps: link?.steps === 'health', calories: link?.calories === true };
  return (
    <View style={[styles.card, on && { borderColor: color }, on && theme.dark && { boxShadow: `0 0 26px -8px ${color}` }]}>
      <View style={styles.head}>
        <View style={[styles.icon, { borderColor: color }]}>
          <MaterialCommunityIcons name={health ? 'heart' : 'shoe-print'} size={23} color={color} />
        </View>
        <Text style={styles.name} maxFontSizeMultiplier={1.2}>
          {name}
        </Text>
        {can && <Toggle value={on || asking.length > 0} onValueChange={(next) => void flip(all, next)} accessibilityLabel={name} />}
      </View>
      <View style={styles.today} accessible>
        <Text style={[styles.number, typeof steps !== 'number' && { color: colors.icon }]} maxFontSizeMultiplier={1.15}>
          {typeof steps === 'number' ? formatNumber(steps) : '–'}
        </Text>
        <Text style={styles.label}>passos hoje</Text>
      </View>
      {health && (
        <View style={styles.chips}>
          <PartChip label="Passos" icon="shoe-print" color={color} on={has.steps || asking.includes('steps')} onPress={() => void flip(['steps'], !has.steps)} />
          <PartChip label="Calorias" icon="fire" color={color} on={has.calories || asking.includes('calories')} onPress={() => void flip(['calories'], !has.calories)} />
        </View>
      )}
      {IOS && can?.health === 'no_access' && <TextButton label="Por que não é o Apple Saúde?" onPress={() => setWhy(true)} />}
      {why && can && <NoAccess counts={can.phone} onClose={() => setWhy(false)} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: { padding: 18, borderRadius: 26, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 18, lineHeight: 24, color: colors.text },
  today: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 10 },
  number: { fontFamily: fonts.title, fontSize: 40, lineHeight: 46, letterSpacing: -1, color: colors.text, fontVariant: ['tabular-nums'] },
  label: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.textSecondary },
  chips: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: -4 },
  touch: { height: MIN_TOUCH, justifyContent: 'center' },
  chip: { height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 10, paddingRight: 13, borderRadius: 18, backgroundColor: colors.veil },
  chipText: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
}));
