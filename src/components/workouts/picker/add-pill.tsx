import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass, type Target } from '@/components/glass';
import { Tap } from '@/components/tap';
import { fonts, themed, useTheme } from '@/theme';

const HEIGHT = 58;
/** Espaço que a lista deixa no fim, para o último item não ficar debaixo do botão. */
export const PILL_ROOM = HEIGHT + 40;

/** Adicionar, em vidro, solto em cima da lista e perto do dedo. `target` é a lista que passa por baixo. */
export function AddPill({ label, color, target, onPress }: { label: string; color: string; target: Target; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.place, { bottom: Math.max(insets.bottom, 14) }]}>
      <Tap onPress={onPress}>
        <View style={styles.pill}>
          <Glass radius={HEIGHT / 2} target={target} />
          <View style={[styles.plus, { backgroundColor: color, boxShadow: `0 0 18px ${color}66` }]}>
            <MaterialCommunityIcons name="plus" size={26} color={colors.onColor} />
          </View>
          <Text style={styles.label} maxFontSizeMultiplier={1.2}>
            {label}
          </Text>
        </View>
      </Tap>
    </View>
  );
}

const useStyles = themed(({ colors, shadow }) => ({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
  pill: {
    height: HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 7, paddingRight: 24, borderRadius: HEIGHT / 2, borderWidth: 1, borderColor: colors.hairline,
    boxShadow: `0 14px 40px ${shadow(0.5)}`,
  },
  plus: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.title, fontSize: 17, letterSpacing: -0.3, color: colors.text },
}));
