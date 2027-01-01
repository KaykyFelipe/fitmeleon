import { Text } from 'react-native';

import { RoutineList } from '@/components/diet/routine-list';
import { moved } from '@/nutrition/routine';
import { toggle } from '@/onboarding/flow';
import { ALLERGIES, DIET_STYLES, RESTRICTIONS } from '@/onboarding/options';
import { fonts, themed, useTheme } from '@/theme';
import { Chip, ChipRow } from '../controls';
import { Reveal } from '../reveal';
import { Step, useStep } from '../step';

export function MealsStep() {
  const { answers, set, color } = useStep();
  return (
    <Step eyebrow="Que horas você come?" title="Fale sobre a sua rotina" cta="Continuar">
      <RoutineList value={answers.routine} color={color} onMove={(move) => set({ routine: moved(answers.routine, move) })} />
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
  label: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 10 },
}));
