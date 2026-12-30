import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { haptic } from '@/lib/haptics';
import { BADGE_ABOUT, BADGE_NAME, type Badge } from '@/profile/badge';
import { useBadge } from '@/profile/faces';
import { fonts, themed, useTheme } from '@/theme';

/** Doze ondas em volta do círculo. */
const EDGE = (() => {
  const at = (i: number, r: number) => {
    const a = (i * Math.PI) / 12 - Math.PI / 2;
    return `${(12 + Math.cos(a) * r).toFixed(2)} ${(12 + Math.sin(a) * r).toFixed(2)}`;
  };
  return `M${at(-1, 9.6)} ${Array.from({ length: 12 }, (_, i) => `Q${at(i * 2, 12.9)} ${at(i * 2 + 1, 9.6)}`).join(' ')} Z`;
})();

/** Do amarelo claro ao laranja, na diagonal, como metal. */
const GOLD = ['#ffd766', '#f7a21b', '#d9730a'] as const;

function Drawing({ gold, size }: { gold: boolean; size: number }) {
  const { modalities } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {gold && (
        <Defs>
          <LinearGradient id="dourado" x1="0" y1="0" x2="1" y2="1">
            {GOLD.map((c, i) => (
              <Stop key={c} offset={i / 2} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
      )}
      <Path d={EDGE} fill={gold ? 'url(#dourado)' : modalities.run.color} />
      <Path d="M7.7 12.4 L10.7 15.3 L16.4 9.2" stroke={gold ? '#3a1c00' : '#ffffff'} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Dourado para os donos do app, azul para quem tem um plano. Tocar explica o que ele quer dizer. */
export function Seal({ badge, size = 17 }: { badge: Badge; size?: number }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const gold = badge === 'owner';
  return (
    <>
      <Pressable
        hitSlop={12}
        onPress={() => {
          haptic.tap();
          setOpen(true);
        }}
        accessibilityRole="button" accessibilityLabel={BADGE_NAME[badge]} accessibilityHint="Explica o selo">
        <Drawing gold={gold} size={size} />
      </Pressable>
      {open && (
        <Sheet
          visible title={BADGE_NAME[badge]} color={gold ? GOLD[1] : modalities.run.color} onClose={() => setOpen(false)}
          header={
            <View style={styles.about}>
              <Drawing gold={gold} size={76} />
              <Text style={styles.title} accessibilityRole="header">
                {BADGE_NAME[badge]}
              </Text>
              <Text style={styles.text}>{BADGE_ABOUT[badge]}</Text>
            </View>
          }>
          {null}
        </Sheet>
      )}
    </>
  );
}

/** O mesmo selo, ao lado do nome de qualquer pessoa. Vem do perfil dela: aparece e some em todos os posts de uma vez. */
export function VipSeal({ id, size }: { id: string | undefined; size?: number }) {
  const badge = useBadge(id);
  return badge && <Seal badge={badge} size={size} />;
}

const useStyles = themed(({ colors }) => ({
  about: { alignItems: 'center', gap: 8, paddingTop: 4, paddingBottom: 10, paddingHorizontal: 12 },
  title: { marginTop: 8, fontFamily: fonts.title, fontSize: 23, lineHeight: 29, letterSpacing: -0.4, textAlign: 'center', color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, textAlign: 'center', color: colors.textSecondary },
}));
