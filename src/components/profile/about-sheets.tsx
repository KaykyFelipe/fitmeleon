import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Cta, OptionCard } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { Wheel } from '@/components/wheel';
import type { Sex } from '@/onboarding/flow';
import { SEXES } from '@/onboarding/options';
import { allowBodyData, useBodyAllowed } from '@/profile/weight-store';
import { fonts, themed, useTheme } from '@/theme';

export function GenderSheet({ value, onChange, onClose }: { value: Sex | null; onChange: (v: Sex) => void; onClose: () => void }) {
  const styles = useStyles();
  return (
    <Sheet visible title="Gênero" onClose={onClose}>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {SEXES.map((o) => (
          <OptionCard
            key={o.value} {...o} selected={o.value === value}
            onPress={() => {
              onChange(o.value);
              onClose();
            }}
          />
        ))}
      </View>
    </Sheet>
  );
}

const [MIN, MAX, USUAL] = [120, 220, 170];
const meters = (cm: number) => `${(cm / 100).toFixed(2).replace('.', ',')} m`;
export const heightText = (cm: number | null) => (cm ? meters(cm) : null);
const LABELS = Array.from({ length: MAX - MIN + 1 }, (_, i) => meters(MIN + i));

/** Altura é dado do corpo: quem não autorizou no cadastro autoriza aqui, antes de responder (LGPD). */
export function HeightSheet({ uid, value, onChange, onClose }: { uid: string; value: number | null; onChange: (cm: number) => void; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const allowed = useBodyAllowed(uid);
  const [cm, setCm] = useState(Math.min(MAX, Math.max(MIN, value ?? USUAL)));
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle');
  const allow = () => {
    setState('saving');
    allowBodyData(uid).then(() => setState('idle'), () => setState('error'));
  };
  return (
    <Sheet visible title="Altura" onClose={onClose}>
      {allowed.status === 'loading' ? (
        <ActivityIndicator style={styles.wait} color={colors.text} />
      ) : allowed.status === 'error' ? (
        <Text style={styles.text}>Não deu para carregar. Confira a internet e tente de novo.</Text>
      ) : allowed.value ? (
        <View style={styles.options}>
          <Wheel labels={LABELS} start={cm - MIN} onChange={(i) => setCm(MIN + i)} color={colors.action} accessibilityLabel="Altura" />
          <Cta
            label="Pronto"
            onPress={() => {
              onChange(cm);
              onClose();
            }}
          />
        </View>
      ) : (
        <View style={styles.options}>
          <Text style={styles.text}>Altura e peso são dados sensíveis. Você autoriza o Fitmeleon a guardar os seus? Eles nunca aparecem para outras pessoas, e dá para apagar em Configurações.</Text>
          {state === 'error' && (
            <Text style={styles.error} accessibilityRole="alert">
              Não deu para salvar a autorização. Confira a internet e tente de novo.
            </Text>
          )}
          <Cta label="Autorizar" onPress={allow} busy={state === 'saving'} />
        </View>
      )}
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  options: { gap: 10 },
  wait: { marginVertical: 60 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text, marginBottom: 6 },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.alert },
}));
