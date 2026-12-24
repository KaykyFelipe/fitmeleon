import { Text, View } from 'react-native';
import Animated, { Keyframe } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, useTheme } from '@/theme';

/** Cai grande e bate no lugar, como carimbo no papel. */
const Press = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 2.2 }, { rotate: '9deg' }] },
  55: { opacity: 1, transform: [{ scale: 0.94 }, { rotate: '-1deg' }] },
  100: { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
});

type Props = { text: string; color?: string; size?: number; delay?: number };

/** Carimbo de conquista, com letra à mão. Só para o que a pessoa acabou de conquistar. */
export function Stamp({ text, color: given, size = 34, delay = 0 }: Props) {
  const { colors } = useTheme();
  const color = given ?? colors.text;
  const styles = useStyles();
  const reduce = useReduceMotion();
  return (
    <View style={styles.tilt} accessible accessibilityRole="alert" accessibilityLabel={text}>
      <Animated.View entering={reduce ? undefined : Press.duration(340).delay(delay)} style={[styles.paper, { backgroundColor: color, borderRadius: size * 0.36 }]}>
        <Text style={[styles.text, { fontSize: size, lineHeight: size * 1.2 }]}>{text}</Text>
      </Animated.View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  tilt: { alignSelf: 'center', transform: [{ rotate: '-5deg' }] },
  paper: { paddingHorizontal: 18, paddingVertical: 6 },
  text: { fontFamily: fonts.handwriting, color: colors.onColor },
}));
