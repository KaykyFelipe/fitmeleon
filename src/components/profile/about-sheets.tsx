import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Cta, OptionCard, type IconName } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { Wheel } from '@/components/wheel';
import { ageOn, daysInMonth, MIN_AGE, toggle, type BirthDate, type Modality } from '@/onboarding/flow';
import { MODALITY_OPTIONS } from '@/onboarding/options';
import { allowBodyData, useBodyAllowed } from '@/profile/weight-store';
import { fonts, themed, useTheme } from '@/theme';

type Choice<T> = { value: T; label: string; icon: IconName; hint?: string };

/** Uma escolha só: tocar já responde e fecha. */
export function ChoiceSheet<T extends string>({ title, options, value, onChange, onClose }: { title: string; options: Choice<T>[]; value: T | null; onChange: (v: T) => void; onClose: () => void }) {
  const styles = useStyles();
  return (
    <Sheet visible title={title} onClose={onClose}>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {options.map((o) => (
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

/** O que a pessoa treina: uma ou mais. */
export function ModalitiesSheet({ value, onChange, onClose }: { value: Modality[]; onChange: (v: Modality[]) => void; onClose: () => void }) {
  const styles = useStyles();
  const [picked, setPicked] = useState(value);
  return (
    <Sheet visible title="O que você treina" onClose={onClose}>
      <View style={styles.options}>
        {MODALITY_OPTIONS.map((o) => (
          <OptionCard key={o.value} {...o} multiple selected={picked.includes(o.value)} onPress={() => setPicked((l) => toggle(l, o.value))} />
        ))}
        <Cta
          label="Pronto" disabled={picked.length === 0}
          onPress={() => {
            onChange(picked);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const two = (n: number) => String(n).padStart(2, '0');
export const birthText = (b: BirthDate | null) => (b ? `${two(b.day)}/${two(b.month)}/${b.year}` : null);

export function BirthSheet({ value, onChange, onClose }: { value: BirthDate | null; onChange: (b: BirthDate) => void; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [today] = useState(() => new Date());
  const [birth, setBirth] = useState<BirthDate>(value ?? { day: 15, month: 6, year: 2000 });
  const oldest = today.getFullYear() - 100;
  // Ninguém com menos de 16 usa o app: a roda acaba no ano em que dá.
  const years = Array.from({ length: 100 - MIN_AGE + 1 }, (_, i) => String(oldest + i));
  const days = daysInMonth(birth.month, birth.year);
  const enough = ageOn(birth, today) >= MIN_AGE;
  // 31 de janeiro para fevereiro: o dia cai para o último do mês.
  const change = (patch: Partial<BirthDate>) =>
    setBirth((b) => {
      const next = { ...b, ...patch };
      return { ...next, day: Math.min(next.day, daysInMonth(next.month, next.year)) };
    });
  return (
    <Sheet visible title="Nascimento" onClose={onClose}>
      <View style={styles.options}>
        <View style={styles.wheels}>
          <View style={styles.flex}>
            <Wheel key={days} labels={Array.from({ length: days }, (_, i) => two(i + 1))} start={birth.day - 1} onChange={(i) => change({ day: i + 1 })} color={colors.action} accessibilityLabel="Dia" />
          </View>
          <View style={styles.flex}>
            <Wheel labels={MONTHS} start={birth.month - 1} onChange={(i) => change({ month: i + 1 })} color={colors.action} accessibilityLabel="Mês" />
          </View>
          <View style={styles.flex}>
            <Wheel labels={years} start={Math.min(years.length - 1, Math.max(0, birth.year - oldest))} onChange={(i) => change({ year: oldest + i })} color={colors.action} accessibilityLabel="Ano" />
          </View>
        </View>
        {!enough && <Text style={styles.error}>O Fitmeleon é para quem tem 16 anos ou mais.</Text>}
        <Cta
          label="Pronto" disabled={!enough}
          onPress={() => {
            onChange(birth);
            onClose();
          }}
        />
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
          <Text style={styles.text}>Altura e peso são dados sensíveis. Você autoriza o Fitmeleon a guardar os seus? Eles nunca aparecem para outras pessoas, e saem com a conta ou quando você pedir por e-mail.</Text>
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
  flex: { flex: 1 },
  wheels: { flexDirection: 'row', gap: 8 },
  wait: { marginVertical: 60 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text, marginBottom: 6 },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.alert },
}));
