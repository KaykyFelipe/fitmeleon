import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, OptionCard } from '@/components/onboarding/controls';
import { haptic } from '@/lib/haptics';
import { fonts, themed } from '@/theme';
import { DietHeader, leave } from './header';

const YES = [
  { id: 'gravidez', label: 'Estou grávida ou amamentando' },
  { id: 'doenca', label: 'Tenho uma doença que muda o que posso comer', hint: 'Diabetes, pressão alta, problema nos rins…' },
  { id: 'transtorno', label: 'Tenho ou já tive transtorno alimentar' },
] as const;

/** A pergunta que vem antes de o app montar uma dieta (src/nutrition/care.ts). */
export function Care({ color, onClear }: { color: string; onClear: () => void }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [stopped, setStopped] = useState(false);
  return (
    <View style={styles.screen}>
      <DietHeader title="" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          {stopped ? 'Aqui é melhor um nutricionista' : 'Alguma destas vale para você?'}
        </Text>
        {stopped ? (
          <>
            <Text style={styles.text}>A dieta feita pelo app pode não servir para você. Com a orientação de um profissional, dá para montar a sua aqui à mão.</Text>
            <View style={styles.foot}>
              <Cta label="Entendi" color={color} onPress={leave} />
            </View>
          </>
        ) : (
          <View style={styles.list}>
            {YES.map(({ id, ...o }) => (
              <OptionCard
                key={id} {...o} selected={false} color={color}
                onPress={() => {
                  haptic.select();
                  setStopped(true);
                }}
              />
            ))}
            <OptionCard
              label="Nenhuma destas" selected={false} color={color}
              onPress={() => {
                haptic.select();
                onClear();
              }}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12, gap: 18 },
  title: { textAlign: 'center', fontFamily: fonts.title, fontSize: 31, lineHeight: 36, letterSpacing: -0.9, color: colors.text },
  text: { textAlign: 'center', fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text },
  list: { gap: 10 },
  foot: { marginTop: 'auto' },
}));
