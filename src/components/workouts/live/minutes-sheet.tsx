import { useState } from 'react';

import { Cta } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { Wheel } from '@/components/wheel';
import { clampMinutes, MINUTE_CHOICES } from '@/workouts/cardio';

type Props = { name: string; minutes: number; color: string; onDone: (minutes: number) => void; onClose: () => void };

/** Quanto tempo de cardio: qualquer minuto, na mesma roda do descanso. Só vale ao tocar em Pronto. */
export function MinutesSheet({ name, minutes, color, onDone, onClose }: Props) {
  const [chosen, setChosen] = useState(() => clampMinutes(minutes));
  return (
    <Sheet visible title={name} color={color} perch onClose={onClose}>
      <MinutesWheel start={chosen} color={color} onChange={setChosen} />
      <Cta label="Pronto" color={color} onPress={() => onDone(chosen)} />
    </Sheet>
  );
}

/** `start` só diz onde a roda abre. */
export function MinutesWheel({ start, color, onChange }: { start: number; color: string; onChange: (minutes: number) => void }) {
  const [first] = useState(() => MINUTE_CHOICES.indexOf(clampMinutes(start)));
  return <Wheel labels={LABELS} start={first} onChange={(i) => onChange(MINUTE_CHOICES[i])} color={color} accessibilityLabel="Tempo de cardio" />;
}

const LABELS = MINUTE_CHOICES.map((n) => `${n} min`);
