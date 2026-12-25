import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef, type ComponentRef } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { LinearTransition, ZoomIn, ZoomOut } from 'react-native-reanimated';

import { Capsule } from '@/components/capsule';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME, useTheme } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { MoveFigure } from '../move-figure';

type Props = { names: string[]; color: string; /** Não cabe mais nenhum. */ full: boolean; onDrop: (name: string) => void; onAdd: () => void };

/** Os escolhidos, na ordem, em cima dos filtros da doca. Tocar em um tira; a cápsula põe todos de uma vez. */
export function Chosen({ names, color, full, onDrop, onAdd }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const narrow = useWindowDimensions().width < 360;
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        {/* O último escolhido fica sempre à vista. */}
        <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} style={styles.flex} contentContainerStyle={styles.strip} onContentSizeChange={() => strip.current?.scrollToEnd({ animated: !reduce })}>
          {names.map((n) => {
            const known = findExercise(n);
            return (
              <Animated.View key={n} entering={reduce ? undefined : ZoomIn.springify().damping(16).stiffness(220)} exiting={reduce ? undefined : ZoomOut.duration(TIME.fade)} layout={reduce ? undefined : LinearTransition.duration(180)}>
                <Tap onPress={() => onDrop(n)} accessibilityLabel={`Tirar ${n}`}>
                  <View style={styles.one}>
                    {known ? <MoveFigure id={known.id} color={color} size={50} /> : <MaterialCommunityIcons name="dumbbell" size={24} color={color} />}
                    <View style={styles.x}>
                      <MaterialCommunityIcons name="close" size={11} color={colors.background} />
                    </View>
                  </View>
                </Tap>
              </Animated.View>
            );
          })}
        </ScrollView>
        <Capsule label={narrow ? `Pôr ${names.length}` : `Adicionar ${names.length}`} color={color} onPress={onAdd} />
      </View>
      {full && <Text style={styles.full}>Não cabe mais nenhum</Text>}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { borderBottomWidth: 1, borderBottomColor: colors.hairline, marginHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  flex: { flex: 1 },
  strip: { gap: 6, paddingRight: 8 },
  one: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  x: { position: 'absolute', right: 0, top: 0, width: 17, height: 17, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft },
  full: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 16, color: colors.soft, textAlign: 'center', paddingBottom: 8 },
}));
