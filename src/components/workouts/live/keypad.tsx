import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View, type DimensionValue } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';

import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME, useTheme } from '@/theme';
import type { Equipment } from '@/workouts/catalog';
import { number, type Field } from './exercise-card';
import { Barbell } from './load-art';

type Props = {
  field: Field;
  /** "Série 4 de Puxada na frente" */
  title: string;
  kg: number;
  step: number;
  equipment: Equipment | undefined;
  /** Sobra altura para o desenho das anilhas. */
  roomy: boolean;
  color: string;
  bottom: number;
  /** Texto do botão grande: ir para as repetições, marcar a série ou fechar. */
  next: string;
  onKey: (key: string) => void;
  onErase: () => void;
  onStep: (by: number) => void;
  onNext: () => void;
  onClose: () => void;
};

/** Teclado de números do próprio app: teclas grandes, para a mão suada, e o passo da carga ao lado. */
export function Keypad({ field, title, kg, step, equipment, roomy, color, bottom, next, onKey, onErase, onStep, onNext, onClose }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const light = lift(color, 0.45);
  const by = field === 'reps' ? 1 : step;
  const unit = field === 'reps' ? 'repetição' : field === 'km' ? 'quilômetro' : by === 1 ? 'quilo' : 'quilos';
  const decimal = field !== 'reps';

  const key = (label: string, onPress: () => void, spoken = label, tint: string = colors.text, width: DimensionValue = '23.5%') => (
    <View key={spoken} style={{ width }}>
      <Tap style={styles.key} onPress={onPress} accessibilityLabel={spoken}>
        {label === 'apagar' ? (
          <MaterialCommunityIcons name="backspace-outline" size={24} color={tint} />
        ) : (
          <Text style={[styles.keyText, { color: tint }, label.length > 2 && styles.small]} maxFontSizeMultiplier={1.1}>
            {label}
          </Text>
        )}
      </Tap>
    </View>
  );
  const digits = (keys: string) => [...keys].map((k) => key(k, () => onKey(k)));

  return (
    <Animated.View entering={reduce ? undefined : SlideInDown.duration(TIME.swap)} style={[styles.pad, { paddingBottom: bottom + 12 }]}>
      <View style={styles.top}>
        <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        <Tap style={styles.close} onPress={onClose} accessibilityLabel="Fechar teclado">
          <MaterialCommunityIcons name="chevron-down" size={26} color={colors.textSecondary} />
        </Tap>
      </View>
      {field === 'kg' && equipment === 'Barra' && <Barbell kg={kg} art={roomy} />}
      <View style={styles.keys}>
        {digits('123')}
        {key('apagar', onErase, 'Apagar')}
        {digits('456')}
        {key(`−${number(by)}`, () => onStep(-by), `Menos ${number(by)} ${unit}`, light)}
        {digits('789')}
        {key(`+${number(by)}`, () => onStep(by), `Mais ${number(by)} ${unit}`, light)}
        {decimal && key(',', () => onKey(','), 'Vírgula')}
        {digits('0')}
        <View style={decimal ? styles.half : styles.most}>
          <Tap style={[styles.key, { backgroundColor: color }]} onPress={onNext}>
            <Text style={styles.next} maxFontSizeMultiplier={1.2}>
              {next}
            </Text>
          </Tap>
        </View>
      </View>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  pad: { width: '100%', maxWidth: 560, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.pad, paddingHorizontal: 12, paddingTop: 4 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 8 },
  title: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSecondary },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  keys: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 7 },
  key: { height: 52, borderRadius: 17, backgroundColor: colors.key, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontFamily: fonts.title, fontSize: 23 },
  small: { fontSize: 18 },
  half: { width: '49%' },
  most: { width: '74.5%' },
  next: { fontFamily: fonts.title, fontSize: 17, color: colors.onColor },
}));
