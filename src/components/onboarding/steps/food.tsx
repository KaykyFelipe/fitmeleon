import { Text, View } from 'react-native';

import { toggle } from '@/onboarding/flow';
import { ALLERGIES, DIET_STYLES, MEALS, RESTRICTIONS } from '@/onboarding/options';
import { fonts, themed, useTheme } from '@/theme';
import { Chip, ChipRow } from '../controls';
import { Reveal } from '../reveal';
import { Step, useStep } from '../step';

export function MealsStep() {
  const styles = useStyles();
  const { answers, set, color } = useStep();
  const count = answers.meals.length;
  return (
    <Step eyebrow="Num dia comum" title="Quais refeições você faz?" cta={count === 0 ? 'Continuar' : count === 1 ? '1 refeição por dia' : `${count} refeições por dia`}>
      <View style={styles.wrap}>
        {MEALS.map((m, i) => (
          <Reveal key={m.value} index={i + 2} pop>
            <Chip label={m.label} icon={m.icon} color={color} selected={answers.meals.includes(m.value)} onPress={() => set({ meals: toggle(answers.meals, m.value) })} />
          </Reveal>
        ))}
      </View>
    </Step>
  );
}

export function DietStep() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { answers, set, color } = useStep();
  const free = answers.restrictions.length === 0 && answers.allergies.length === 0;
  return (
    <Step eyebrow="Última sobre comida" title="Como você come?" cta={free ? 'Como de tudo' : 'Continuar'}>
      <Reveal index={2}>
        <Text style={styles.label}>Estilo</Text>
        <ChipRow>
          {DIET_STYLES.map((o) => (
            <Chip key={o.value} single label={o.label} color={color} selected={answers.dietStyle === o.value} onPress={() => set({ dietStyle: o.value })} />
          ))}
        </ChipRow>
      </Reveal>
      <Reveal index={3}>
        <Text style={styles.label}>Não como</Text>
        <ChipRow>
          {RESTRICTIONS.map((o) => (
            <Chip key={o.value} label={o.label} color={color} selected={answers.restrictions.includes(o.value)} onPress={() => set({ restrictions: toggle(answers.restrictions, o.value) })} />
          ))}
        </ChipRow>
      </Reveal>
      {/* Alergia é dado de saúde: só aparece para quem autorizou. */}
      {answers.bodyConsent === true && (
        <Reveal index={4}>
          <Text style={styles.label}>Tenho alergia ou intolerância</Text>
          <ChipRow>
            {ALLERGIES.map((o) => (
              <Chip key={o.value} label={o.label} color={colors.alert} selected={answers.allergies.includes(o.value)} onPress={() => set({ allergies: toggle(answers.allergies, o.value) })} />
            ))}
          </ChipRow>
        </Reveal>
      )}
    </Step>
  );
}

const useStyles = themed(({ colors }) => ({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 10 },
}));
