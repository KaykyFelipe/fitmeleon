import { useState } from 'react';

import { Cta } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { Wheel } from '@/components/wheel';
import { restChoices } from '@/workouts/live';
import { restText } from './exercise-card';

type Props = { restS: number; color: string; onDone: (seconds: number) => void; onClose: () => void };

/** Quanto descansar entre as séries: uma roda para girar com o dedo. Só vale ao tocar em Pronto. */
export function RestSheet({ restS, color, onDone, onClose }: Props) {
  const [choices] = useState(() => restChoices(restS));
  const [seconds, setSeconds] = useState(restS);
  return (
    <Sheet visible title="Descanso entre séries" color={color} perch onClose={onClose}>
      <Wheel labels={choices.map(restText)} start={choices.indexOf(restS)} onChange={(i) => setSeconds(choices[i])} color={color} accessibilityLabel="Tempo de descanso" />
      <Cta label="Pronto" color={color} onPress={() => onDone(seconds)} />
    </Sheet>
  );
}
